const TOKEN_KEY = 'dpj_admin_token';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const MIN_OTP_SECONDS_LEFT = 2;

export function getAdminToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export async function verifyAdminPassword(password) {
  const res = await fetch(`${API_BASE_URL}/api/admin/login/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Invalid admin password.');
  }

  if (!data.requiresOtp && data.token) {
    setAdminToken(data.token);
  }
  return data;
}

export async function verifyAdminOtp(challengeToken, totp) {
  const remainingSec = 30 - (Math.floor(Date.now() / 1000) % 30);
  if (remainingSec <= MIN_OTP_SECONDS_LEFT) {
    return null;
  }

  const cleanTotp = String(totp || '').replace(/\D/g, '').trim();
  const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      challengeToken,
      totp: cleanTotp,
      otp: cleanTotp,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Invalid or expired Authenticator code.');
  }

  setAdminToken(data.token);
  return data;
}

// Backward-compatible wrapper (direct password + TOTP)
export async function loginAdmin(password, totp = '') {
  const cleanTotp = String(totp || '').replace(/\D/g, '').trim();
  const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      password,
      totp: cleanTotp,
      otp: cleanTotp,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Login failed');
  }

  setAdminToken(data.token);
  return data;
}

export function getAdminAuthHeaders(extra = {}) {
  const token = getAdminToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}