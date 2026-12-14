const crypto = require('node:crypto');

const SESSION_COOKIE_NAME = 'cravematch_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

function createSessionToken(email, secret, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({
      email: String(email || '').trim().toLowerCase(),
      expiresAt: now + SESSION_TTL_SECONDS * 1000,
    })
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readSessionEmail(cookieHeader, secret, now = Date.now()) {
  const token = String(cookieHeader || '')
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE_NAME}=`))
    ?.slice(SESSION_COOKIE_NAME.length + 1);
  if (!token || !secret) return null;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;

  const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest();
  const actualSignature = Buffer.from(signature, 'base64url');
  if (
    actualSignature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      typeof data.email !== 'string' ||
      !data.email ||
      !Number.isFinite(data.expiresAt) ||
      data.expiresAt <= now
    ) {
      return null;
    }
    return data.email;
  } catch {
    return null;
  }
}

function serializeSessionCookie(token, production = false) {
  const sameSite = production ? 'None' : 'Lax';
  const secure = production ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

function clearSessionCookie(production = false) {
  const sameSite = production ? 'None' : 'Lax';
  const secure = production ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}

module.exports = {
  SESSION_TTL_SECONDS,
  clearSessionCookie,
  createSessionToken,
  readSessionEmail,
  serializeSessionCookie,
};
