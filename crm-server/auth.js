/* 启程 CRM · 会话（无状态签名令牌，服务重启/多实例都不掉线） */
'use strict';

const crypto = require('node:crypto');
const { store, persist, userById } = require('./db');

/* 会话有效期：30 天 */
const TTL_MS = 30 * 24 * 3600 * 1000;
const TTL_SECONDS = Math.floor(TTL_MS / 1000);

/* 签名密钥：生产环境请用环境变量 CRM_SECRET 覆盖，多实例必须一致 */
const SECRET = process.env.CRM_SECRET || 'qicheng-crm-session-key-v1-7f3a9c';

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  header.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) return;
    try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
  });
  return out;
}

function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, username: u.username, role: u.role, team: u.team, post: u.post };
}

function b64u(str) {
  return Buffer.from(str, 'utf8').toString('base64url');
}
function sign(payload) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

/* 签发：payload.signature，不落库 */
function createSession(userId, role) {
  const payload = b64u(JSON.stringify({ u: userId, r: role, e: Date.now() + TTL_MS }));
  return payload + '.' + sign(payload);
}

/* 校验：签名 + 有效期 + 是否已登出，然后回查用户（用户数据来自种子/持久化文件，重启后 id 不变） */
function hashToken(t) {
  return crypto.createHash('sha256').update(t).digest('hex');
}

function getSessionUser(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const idx = token.lastIndexOf('.');
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  if (!payload || !sig) return null;
  const expect = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (store.revoked && store.revoked[hashToken(token)] > Date.now()) return null;
  let data = null;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch (e) { return null; }
  if (!data || !data.e || data.e < Date.now()) return null;
  const u = userById(data.u);
  if (!u || u.active === 0) return null;
  return publicUser(u);
}

/* 登出：把当前令牌写入撤销表（持久化，重启后仍生效），只影响这一个令牌 */
function destroySession(token) {
  if (!token || token.indexOf('.') < 0) return;
  const now = Date.now();
  if (!store.revoked) store.revoked = {};
  Object.keys(store.revoked).forEach(k => {
    if (!(store.revoked[k] > now)) delete store.revoked[k];
  });
  store.revoked[hashToken(token)] = now + TTL_MS;
  persist();
}

function gcSessions() {
  if (!store.revoked) return;
  const now = Date.now();
  let changed = false;
  Object.keys(store.revoked).forEach(k => {
    if (!(store.revoked[k] > now)) { delete store.revoked[k]; changed = true; }
  });
  if (changed) persist();
}

module.exports = {
  parseCookies, createSession, getSessionUser, destroySession, gcSessions,
  publicUser, TTL_MS, TTL_SECONDS
};
