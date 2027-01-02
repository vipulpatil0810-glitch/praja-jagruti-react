import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { verifyTotpCode, getTotpRemainingSeconds } from './totp.js';

const DEFAULT_TOKEN_TTL = '12h';
const MFA_CHALLENGE_TTL = '2m';
const MIN_TOTP_REMAINING_SEC = 2;
const usedTotpCodes = new Map(); // key: `${code}:${stepWindow}` -> expiresAt

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

function safeEqual(a = '', b = '') {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function consumeTotpOnce(code, secret) {
  const cleanCode = String(code || '').replace(/\D/g, '').trim();
  const remainingSec = getTotpRemainingSeconds(30, Date.now());

  // 5 seconds ya usse kam bache hon toh current OTP reject
  if (remainingSec <= MIN_TOTP_REMAINING_SEC) {
    return false;
  }

  // Strict current 30s slot only (no ±30s grace window)
  if (!verifyTotpCode(cleanCode, secret, { window: 0 })) return false;

  const now = Date.now();
  for (const [key, exp] of usedTotpCodes.entries()) {
    if (exp <= now) usedTotpCodes.delete(key);
  }

  const windowBucket = Math.floor(now / 30000);
  const cacheKey = `${cleanCode}:${windowBucket}`;
  if (usedTotpCodes.has(cacheKey)) return false;

  usedTotpCodes.set(cacheKey, now + 35 * 1000);
  return true;
}

// Step 1: Verify password -> return 2-minute challengeToken (if 2FA enabled)
export function adminPasswordStepHandler(req, res) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const jwtSecret = process.env.JWT_SECRET;
  const totpSecret = process.env.ADMIN_TOTP_SECRET;
  const tokenTtl = process.env.ADMIN_TOKEN_TTL || DEFAULT_TOKEN_TTL;

  if (!adminPassword || !jwtSecret) {
    return res.status(500).json({ error: 'Server auth is not configured.' });
  }

  const { password } = req.body || {};
  if (!password || !safeEqual(password, adminPassword)) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }

  if (!totpSecret) {
    const token = jwt.sign(
      { role: 'admin', mfa: false },
      jwtSecret,
      { expiresIn: tokenTtl }
    );
    return res.json({
      requiresOtp: false,
      token,
      expiresIn: tokenTtl,
      mfaEnabled: false,
    });
  }

  const challengeToken = jwt.sign(
    { role: 'admin_mfa_pending' },
    jwtSecret,
    { expiresIn: MFA_CHALLENGE_TTL }
  );

  return res.json({
    requiresOtp: true,
    challengeToken,
  });
}

// Step 2: Verify challengeToken (or direct password) + TOTP -> return final admin JWT
export function adminLoginHandler(req, res) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const jwtSecret = process.env.JWT_SECRET;
  const totpSecret = process.env.ADMIN_TOTP_SECRET;
  const tokenTtl = process.env.ADMIN_TOKEN_TTL || DEFAULT_TOKEN_TTL;

  if (!adminPassword || !jwtSecret) {
    return res.status(500).json({ error: 'Server auth is not configured.' });
  }

  const { password, challengeToken, totp, otp, code: bodyCode, totpCode } = req.body || {};
  const code = totp ?? otp ?? bodyCode ?? totpCode ?? '';

  if (challengeToken) {
    try {
      const payload = jwt.verify(challengeToken, jwtSecret);
      if (payload.role !== 'admin_mfa_pending') {
        return res.status(401).json({ error: 'Invalid login session. Enter password again.' });
      }
    } catch {
      return res.status(401).json({ error: 'Session expired. Enter password again.' });
    }
  } else if (!password || !safeEqual(password, adminPassword)) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }

  if (totpSecret && !consumeTotpOnce(code, totpSecret)) {
    const remainingSec = getTotpRemainingSeconds(30, Date.now());
    if (remainingSec <= MIN_TOTP_REMAINING_SEC) {
      return res.status(401).json({
        error: 'OTP expiring soon (<= 2s left). Wait for the new code.',
      });
    }
    return res.status(401).json({ error: 'Invalid or expired Authenticator code.' });
  }

  const token = jwt.sign(
    { role: 'admin', mfa: Boolean(totpSecret) },
    jwtSecret,
    { expiresIn: tokenTtl }
  );

  return res.json({
    token,
    expiresIn: tokenTtl,
    mfaEnabled: Boolean(totpSecret),
  });
}

export function requireAdmin(req, res, next) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(500).json({ error: 'JWT_SECRET is not configured.' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Missing admin token.' });
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin token.' });
  }
}