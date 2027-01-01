import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { verifyTotpCode } from './totp.js';

const DEFAULT_TOKEN_TTL = '12h';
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
  if (!verifyTotpCode(cleanCode, secret)) return false;

  const now = Date.now();
  for (const [key, exp] of usedTotpCodes.entries()) {
    if (exp <= now) usedTotpCodes.delete(key);
  }

  const windowBucket = Math.floor(now / 30000);
  const cacheKey = `${cleanCode}:${windowBucket}`;
  if (usedTotpCodes.has(cacheKey)) return false;

  usedTotpCodes.set(cacheKey, now + 95 * 1000);
  return true;
}

export function adminLoginHandler(req, res) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const jwtSecret = process.env.JWT_SECRET;
  const totpSecret = process.env.ADMIN_TOTP_SECRET;
  const tokenTtl = process.env.ADMIN_TOKEN_TTL || DEFAULT_TOKEN_TTL;

  if (!adminPassword || !jwtSecret) {
    return res.status(500).json({ error: 'Server auth is not configured.' });
  }

  const { password, totp, otp, code: bodyCode, totpCode } = req.body || {};
  const code = totp ?? otp ?? bodyCode ?? totpCode ?? '';

  if (!password || !safeEqual(password, adminPassword)) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }

  if (totpSecret && !consumeTotpOnce(code, totpSecret)) {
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