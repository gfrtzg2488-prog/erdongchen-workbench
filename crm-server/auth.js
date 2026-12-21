/* 启程 CRM · 会话（服务端存储，HttpOnly Cookie） */
'use strict';

const crypto = require('node:crypto');
const { store, persist } = require('./db');

const TTL = 7 * 24 * 3600 * 1000;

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

function createSession(userId) {
  const sid = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  store.sessions[sid] = { userId: userId, createdAt: now, expiresAt: now + TTL };
  persist();
  return sid;
}

function getSessionUser(sid) {
  if (!sid) return null;
  const s = store.sessions[sid];
  if (!s) return null;
  if (s.expiresAt < Date.now()) {
    delete store.sessions[sid];
    persist();
    return null;
  }
  const u = store.users.find(x => x.id === s.userId && x.active !== 0);
  return publicUser(u);
}

function destroySession(sid) {
  if (!sid || !store.sessions[sid]) return;
  delete store.sessions[sid];
  persist();
}

function gcSessions() {
  const now = Date.now();
  let changed = false;
  Object.keys(store.sessions).forEach(k => {
    if (store.sessions[k].expiresAt < now) { delete store.sessions[k]; changed = true; }
  });
  if (changed) persist();
}

module.exports = { parseCookies, createSession, getSessionUser, destroySession, gcSessions, publicUser, TTL };
