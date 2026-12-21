'use strict';
/**
 * 会话：无状态签名令牌 + 撤销表（登出立即失效，重启后仍失效）
 */
const crypto = require('crypto');
const db = require('./db');

const TTL_MS = 30 * 24 * 3600 * 1000;
const TTL_SECONDS = Math.floor(TTL_MS / 1000);
const SECRET = process.env.CRM_SECRET || 'qicheng-crm-session-key-v1-7f3a9c';
const COOKIE = 'crm_sid';

function b64u(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64u(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64').toString('utf8');
}

function sign(payload) {
  return b64u(crypto.createHmac('sha256', SECRET).update(payload).digest());
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function createSession(userId, role) {
  const payload = b64u(JSON.stringify({ u: userId, r: role, e: Date.now() + TTL_MS }));
  return payload + '.' + sign(payload);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  String(header).split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i < 0) return;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function getSessionUser(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') < 0) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const payload = parts[0];
  const sig = parts[1];
  const expect = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const store = db.getStore();
  const revoked = store.revoked || {};
  const key = hashToken(token);
  if (revoked[key] && revoked[key] > Date.now()) return null;

  let data;
  try {
    data = JSON.parse(unb64u(payload));
  } catch (e) {
    return null;
  }
  if (!data || !data.e || data.e < Date.now()) return null;
  const user = db.userById(data.u);
  if (!user || !user.active) return null;
  return user;
}

function destroySession(token) {
  if (!token) return;
  const store = db.getStore();
  if (!store.revoked) store.revoked = {};
  store.revoked[hashToken(token)] = Date.now() + TTL_MS;
  db.persist();
}

function gcSessions() {
  const store = db.getStore();
  const revoked = store.revoked || {};
  const now = Date.now();
  let changed = false;
  Object.keys(revoked).forEach(k => {
    if (revoked[k] <= now) {
      delete revoked[k];
      changed = true;
    }
  });
  if (changed) db.persist();
}

module.exports = {
  COOKIE,
  TTL_SECONDS,
  parseCookies,
  createSession,
  getSessionUser,
  destroySession,
  gcSessions
};
