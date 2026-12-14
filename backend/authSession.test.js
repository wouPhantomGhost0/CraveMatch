const assert = require('node:assert/strict');
const test = require('node:test');
const {
  SESSION_TTL_SECONDS,
  clearSessionCookie,
  createSessionToken,
  readSessionEmail,
  serializeSessionCookie,
} = require('./authSession');

test('reads an unexpired signed session cookie', () => {
  const token = createSessionToken(' User@Gmail.com ', 'test-secret', 1000);
  const cookie = serializeSessionCookie(token);

  assert.equal(readSessionEmail(cookie, 'test-secret', 1001), 'user@gmail.com');
});

test('rejects altered, expired, and incorrectly signed sessions', () => {
  const token = createSessionToken('user@gmail.com', 'test-secret', 1000);
  const cookie = serializeSessionCookie(token);
  const [payload, signature] = token.split('.');
  const tamperedToken = `${payload}.${signature.slice(0, -1)}x`;
  const tamperedCookie = serializeSessionCookie(tamperedToken);

  assert.equal(readSessionEmail(cookie, 'wrong-secret', 1001), null);
  assert.equal(readSessionEmail(tamperedCookie, 'test-secret', 1001), null);
  assert.equal(
    readSessionEmail(cookie, 'test-secret', 1000 + SESSION_TTL_SECONDS * 1000),
    null
  );
});

test('session cookies are HttpOnly and cleared with an expired cookie', () => {
  assert.match(serializeSessionCookie('signed-value'), /HttpOnly/);
  assert.match(clearSessionCookie(), /Max-Age=0/);
});
