'use strict';
/**
 * 启程 CRM · B/S 服务端
 * 零第三方依赖，Node 18+ 可直接运行
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const db = require('./db');
const auth = require('./auth');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const S = () => db.getStore();

/* ---------------- 工具 ---------------- */

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('JSON 解析失败'));
      }
    });
    req.on('error', reject);
  });
}

function clip(v, n) {
  if (v === null || v === undefined) return '';
  const s = String(v).trim();
  return s.length > n ? s.slice(0, n) : s;
}

function pick(v, list, fb) {
  return list.indexOf(v) >= 0 ? v : fb;
}

function num(v, fb) {
  const n = Number(v);
  if (!isFinite(n)) return fb || 0;
  return Math.max(0, Math.min(1e9, n));
}

function dateStr(v) {
  if (!v) return '';
  const s = String(v).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function daysSince(dateText) {
  if (!dateText) return null;
  const t = Date.parse(dateText + 'T00:00:00');
  if (isNaN(t)) return null;
  return Math.floor((Date.now() - t) / 86400000);
}

/* ---------------- 权限 ---------------- */

function can(user, key) {
  return db.can(user, key);
}

function denyForbidden(res, msg) {
  sendJson(res, 403, { ok: false, error: msg || '无权限执行此操作' });
}

/* ---------------- 快照 ---------------- */

function bootstrap(user) {
  const store = S();
  const scope = db.scopeOf(user);
  const canPool = can(user, 'cust.pool');

  const customers = store.customers.filter(c => {
    if (c.status === '公海') return canPool && (scope === 'all' || scope === 'team' ? true : false);
    return db.inScope(user, c);
  });
  const custIds = new Set(customers.map(c => c.id));

  const projects = store.projects.filter(p => db.inScopeProject(user, p) || custIds.has(p.customerId));
  const foresees = store.foresees.filter(f => db.inScopeProject(user, f) || custIds.has(f.customerId));
  const follows = store.follows.filter(f => custIds.has(f.customerId));

  const users = store.users.map(u => ({
    id: u.id, username: u.username, name: u.name, role: u.role, team: u.team, active: u.active
  }));

  const out = {
    ok: true,
    user: { id: user.id, username: user.username, name: user.name, role: user.role, team: user.team, scope },
    meta: db.META,
    teams: store.teams,
    users,
    customers,
    projects,
    foresees,
    follows,
    perms: db.permsOf(user.role),
    serverTime: Date.now(),
    persistent: db.isPersistent()
  };
  if (can(user, 'set.role')) out.allPerms = store.perms;
  return out;
}

/* ---------------- 业务动作 ---------------- */

const ACTIONS = {
  /* --- 客户 --- */
  'customer.save'(user, p) {
    if (!can(user, 'cust.edit')) return { code: 403, error: '无客户编辑权限' };
    const store = S();
    const id = Number(p.id) || 0;
    let row = id ? db.byId(store.customers, id) : null;
    if (id && !row) return { code: 404, error: '客户不存在' };
    if (row && !db.inScope(user, row)) return { code: 403, error: '超出数据范围' };

    const data = {
      name: clip(p.name, 60),
      shortName: clip(p.shortName, 20),
      ctype: pick(p.ctype, db.META.ctypes, db.META.ctypes[0]),
      level: pick(p.level, db.META.levels, db.META.levels[2]),
      region: pick(p.region, db.META.regions, db.META.regions[0]),
      province: clip(p.province, 20),
      city: clip(p.city, 20),
      industry: pick(p.industry, db.META.industries, db.META.industries[0]),
      source: pick(p.source, db.META.sources, db.META.sources[0]),
      channel: pick(p.channel, db.META.channels, db.META.channels[0]),
      decisionMaker: clip(p.decisionMaker, 20),
      contact: clip(p.contact, 20),
      contactTitle: clip(p.contactTitle, 20),
      phone: clip(p.phone, 30),
      email: clip(p.email, 60),
      address: clip(p.address, 120),
      annualAmount: num(p.annualAmount, 0),
      coStatus: pick(p.coStatus, db.META.coStatuses, db.META.coStatuses[0]),
      tags: clip(p.tags, 40),
      remark: clip(p.remark, 300),
      nextFollow: dateStr(p.nextFollow)
    };
    if (!data.name) return { code: 400, error: '客户名称不能为空' };

    if (!row) {
      const newId = db.nextSeq('c');
      row = Object.assign({
        id: newId,
        code: 'KH' + String(newId).padStart(4, '0'),
        status: '私海',
        owner: user.id,
        team: user.team,
        firstContact: today(),
        lastFollow: '',
        followCount: 0,
        dealAmount: 0,
        createdAt: today()
      }, data);
      store.customers.push(row);
    } else {
      Object.assign(row, data);
    }
    db.persist();
    return { ok: true, id: row.id };
  },

  'customer.delete'(user, p) {
    if (!can(user, 'cust.del')) return { code: 403, error: '无删除权限' };
    const store = S();
    const row = db.byId(store.customers, p.id);
    if (!row) return { code: 404, error: '客户不存在' };
    if (!db.inScope(user, row)) return { code: 403, error: '超出数据范围' };
    store.customers = store.customers.filter(c => c.id !== row.id);
    store.projects = store.projects.filter(x => x.customerId !== row.id);
    store.foresees = store.foresees.filter(x => x.customerId !== row.id);
    store.follows = store.follows.filter(x => x.customerId !== row.id);
    db.persist();
    return { ok: true };
  },

  'customer.follow'(user, p) {
    if (!can(user, 'cust.edit')) return { code: 403, error: '无跟进权限' };
    const store = S();
    const row = db.byId(store.customers, p.id);
    if (!row) return { code: 404, error: '客户不存在' };
    if (!db.inScope(user, row)) return { code: 403, error: '超出数据范围' };
    const text = clip(p.text, 300);
    if (!text) return { code: 400, error: '跟进内容不能为空' };
    store.follows.push({
      id: db.nextSeq('fl'),
      customerId: row.id,
      user: user.id,
      type: pick(p.type, ['电话', '拜访', '微信', '邮件'], '电话'),
      text,
      at: Date.now(),
      nextAt: dateStr(p.nextAt)
    });
    row.lastFollow = today();
    row.followCount = (row.followCount || 0) + 1;
    if (p.nextAt) row.nextFollow = dateStr(p.nextAt);
    db.persist();
    return { ok: true };
  },

  'customer.transfer'(user, p) {
    if (!can(user, 'cust.edit')) return { code: 403, error: '无分配权限' };
    const store = S();
    const row = db.byId(store.customers, p.id);
    if (!row) return { code: 404, error: '客户不存在' };
    const target = db.userById(p.owner);
    if (!target) return { code: 400, error: '目标销售不存在' };
    if (db.scopeOf(user) === 'self') return { code: 403, error: '销售角色不能转移客户' };
    if (db.scopeOf(user) === 'team' && target.team !== user.team) {
      return { code: 403, error: '只能转给本团队' };
    }
    row.owner = target.id;
    row.team = target.team;
    row.status = '私海';
    db.persist();
    return { ok: true };
  },

  'customer.toPool'(user, p) {
    if (!can(user, 'cust.edit')) return { code: 403, error: '无权限' };
    const store = S();
    const row = db.byId(store.customers, p.id);
    if (!row) return { code: 404, error: '客户不存在' };
    if (!db.inScope(user, row) && !can(user, 'cust.approve')) {
      return { code: 403, error: '超出数据范围' };
    }
    row.status = '公海';
    row.owner = null;
    db.persist();
    return { ok: true };
  },

  'customer.claim'(user, p) {
    if (!can(user, 'cust.pool')) return { code: 403, error: '无公海权限' };
    const store = S();
    const row = db.byId(store.customers, p.id);
    if (!row) return { code: 404, error: '客户不存在' };
    if (row.status !== '公海') return { code: 400, error: '该客户不在公海' };
    row.status = '私海';
    row.owner = user.id;
    row.team = user.team;
    db.persist();
    return { ok: true };
  },

  /* --- 项目 --- */
  'project.save'(user, p) {
    if (!can(user, 'proj.edit')) return { code: 403, error: '无项目编辑权限' };
    const store = S();
    const id = Number(p.id) || 0;
    let row = id ? db.byId(store.projects, id) : null;
    if (id && !row) return { code: 404, error: '项目不存在' };
    if (row && !db.inScopeProject(user, row)) return { code: 403, error: '超出数据范围' };

    const cust = db.byId(store.customers, p.customerId);
    const data = {
      name: clip(p.name, 60),
      customerId: cust ? cust.id : null,
      stage: pick(p.stage, db.META.stages, db.META.stages[0]),
      bidAmount: num(p.bidAmount, 0),
      dealAmount: num(p.dealAmount, 0),
      bidAt: dateStr(p.bidAt),
      contacts: clip(p.contacts, 40),
      competitor: clip(p.competitor, 40)
    };
    if (!data.name) return { code: 400, error: '项目名称不能为空' };
    if (!data.customerId) return { code: 400, error: '请选择所属客户' };

    if (!row) {
      const newId = db.nextSeq('p');
      row = Object.assign({
        id: newId,
        code: 'XM' + String(newId).padStart(4, '0'),
        cat: 'C',
        catLocked: false,
        lastContact: today(),
        winRate: 50,
        owner: user.id,
        team: user.team,
        collaborators: [],
        logs: [],
        approved: false,
        createdAt: today()
      }, data);
      store.projects.push(row);
    } else {
      Object.assign(row, data);
    }
    db.persist();
    return { ok: true, id: row.id };
  },

  'project.cat'(user, p) {
    if (!can(user, 'proj.cat')) return { code: 403, error: '无调整类别权限' };
    const store = S();
    const row = db.byId(store.projects, p.id);
    if (!row) return { code: 404, error: '项目不存在' };
    if (!db.inScopeProject(user, row)) return { code: 403, error: '超出数据范围' };
    const cat = pick(p.cat, Object.keys(db.META.cats), row.cat);
    row.cat = cat;
    row.winRate = [90, 75, 60, 40, 25, 0][Object.keys(db.META.cats).indexOf(cat)];
    row.lastContact = today();
    if (cat === 'A' || cat === 'B') {
      row.dealAmount = row.dealAmount || row.bidAmount || 0;
      const cust = db.byId(store.customers, row.customerId);
      if (cust) {
        cust.dealAmount = store.projects
          .filter(x => x.customerId === cust.id && (x.cat === 'A' || x.cat === 'B'))
          .reduce((a, x) => a + (x.dealAmount || 0), 0);
      }
    }
    db.persist();
    return { ok: true };
  },

  'project.log'(user, p) {
    if (!can(user, 'proj.edit')) return { code: 403, error: '无权限' };
    const store = S();
    const row = db.byId(store.projects, p.id);
    if (!row) return { code: 404, error: '项目不存在' };
    if (!db.inScopeProject(user, row)) return { code: 403, error: '超出数据范围' };
    const text = clip(p.text, 300);
    if (!text) return { code: 400, error: '沟通内容不能为空' };
    if (!Array.isArray(row.logs)) row.logs = [];
    row.logs.unshift({ at: Date.now(), user: user.id, text });
    if (row.logs.length > 50) row.logs.length = 50;
    row.lastContact = today();
    db.persist();
    return { ok: true };
  },

  'project.approve'(user, p) {
    if (!can(user, 'proj.approve')) return { code: 403, error: '无审批权限' };
    const store = S();
    const row = db.byId(store.projects, p.id);
    if (!row) return { code: 404, error: '项目不存在' };
    row.approved = !!p.approved;
    db.persist();
    return { ok: true };
  },

  /* --- 可预见项目 --- */
  'foresee.save'(user, p) {
    if (!can(user, 'proj.edit')) return { code: 403, error: '无权限' };
    const store = S();
    const id = Number(p.id) || 0;
    let row = id ? db.byId(store.foresees, id) : null;
    if (id && !row) return { code: 404, error: '可预见项目不存在' };
    if (row && !db.inScopeProject(user, row)) return { code: 403, error: '超出数据范围' };
    const cust = db.byId(store.customers, p.customerId);
    if (!cust) return { code: 400, error: '请选择所属客户' };
    const data = {
      name: clip(p.name, 60),
      customerId: cust.id,
      estAmount: num(p.estAmount, 0),
      estMonth: clip(p.estMonth, 7),
      confidence: Math.max(0, Math.min(100, Number(p.confidence) || 0)),
      remark: clip(p.remark, 200)
    };
    if (!data.name) return { code: 400, error: '名称不能为空' };
    if (!row) {
      const newId = db.nextSeq('f');
      row = Object.assign({
        id: newId,
        code: 'KY' + String(newId).padStart(4, '0'),
        owner: user.id,
        team: user.team,
        converted: false,
        createdAt: today()
      }, data);
      store.foresees.push(row);
    } else {
      Object.assign(row, data);
    }
    db.persist();
    return { ok: true, id: row.id };
  },

  'foresee.convert'(user, p) {
    if (!can(user, 'proj.edit')) return { code: 403, error: '无权限' };
    const store = S();
    const row = db.byId(store.foresees, p.id);
    if (!row) return { code: 404, error: '可预见项目不存在' };
    if (row.converted) return { code: 400, error: '该项目已转正' };
    const newId = db.nextSeq('p');
    const proj = {
      id: newId,
      code: 'XM' + String(newId).padStart(4, '0'),
      name: row.name,
      customerId: row.customerId,
      cat: 'C',
      stage: '信息收集',
      bidAmount: row.estAmount,
      dealAmount: 0,
      bidAt: '',
      lastContact: today(),
      winRate: row.confidence,
      owner: row.owner,
      team: row.team,
      collaborators: [],
      competitor: '',
      contacts: '',
      logs: [{ at: Date.now(), user: user.id, text: '由可预见项目转正。' }],
      approved: false,
      createdAt: today()
    };
    store.projects.push(proj);
    row.converted = true;
    row.convertedId = proj.id;
    db.persist();
    return { ok: true, id: proj.id };
  },

  /* --- 设置 --- */
  'perm.toggle'(user, p) {
    if (!can(user, 'set.role')) return { code: 403, error: '无权限配置权限' };
    const store = S();
    const role = p.role;
    const key = p.key;
    if (!db.META.roles[role] || role === 'admin') return { code: 400, error: '该角色不可调整' };
    if (!db.META.permKeys.some(k => k.key === key)) return { code: 400, error: '权限键不存在' };
    if (!store.perms[role]) store.perms[role] = {};
    store.perms[role][key] = !!p.value;
    db.persist();
    return { ok: true, value: store.perms[role][key] };
  },

  'perm.reset'(user, p) {
    if (!can(user, 'set.role')) return { code: 403, error: '无权限' };
    const store = S();
    const role = p.role;
    if (!db.META.roles[role] || role === 'admin') return { code: 400, error: '该角色不可重置' };
    store.perms[role] = Object.assign({}, db.defaultPerms[role]);
    db.persist();
    return { ok: true, perms: store.perms[role] };
  },

  'user.save'(user, p) {
    if (!can(user, 'set.user')) return { code: 403, error: '无用户管理权限' };
    const store = S();
    const id = Number(p.id) || 0;
    let row = id ? db.userById(id) : null;
    if (id && !row) return { code: 404, error: '用户不存在' };
    const username = clip(p.username, 20);
    const name = clip(p.name, 20);
    const role = pick(p.role, Object.keys(db.META.roles), 'sales');
    const team = Number(p.team) || 1;
    if (!username) return { code: 400, error: '登录名不能为空' };
    if (!name) return { code: 400, error: '姓名不能为空' };
    const dup = store.users.find(u => u.username === username && (!row || u.id !== row.id));
    if (dup) return { code: 400, error: '登录名已被占用' };

    if (!row) {
      const newId = Math.max(0, ...store.users.map(u => u.id)) + 1;
      row = {
        id: newId, username, name, role, team,
        pwd: db.hashPassword(clip(p.password, 40) || db.DEFAULT_PWD),
        active: true
      };
      store.users.push(row);
    } else {
      row.username = username;
      row.name = name;
      row.role = role;
      row.team = team;
      if (p.password) row.pwd = db.hashPassword(clip(p.password, 40));
    }
    db.persist();
    return { ok: true, id: row.id };
  },

  'user.toggle'(user, p) {
    if (!can(user, 'set.user')) return { code: 403, error: '无用户管理权限' };
    const store = S();
    const row = db.userById(p.id);
    if (!row) return { code: 404, error: '用户不存在' };
    if (row.id === user.id) return { code: 400, error: '不能停用自己' };
    if (row.id === 1) return { code: 400, error: '内置管理员不可停用' };
    row.active = !row.active;
    db.persist();
    return { ok: true, active: row.active };
  }
};

/* ---------------- 静态文件 ---------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300'
    });
    res.end(buf);
  });
}

/* ---------------- 路由 ---------------- */

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = decodeURIComponent(parsed.pathname);
  const method = req.method.toUpperCase();

  try {
    /* 登录 */
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody(req);
      const u = String(body.username || '').trim();
      const pwd = String(body.password || '');
      const store = S();
      const row = store.users.find(x => x.username === u);
      if (!row || !row.active || !db.verifyPassword(pwd, row.pwd)) {
        return sendJson(res, 401, { ok: false, error: '账号或密码不正确' });
      }
      const token = auth.createSession(row.id, row.role);
      res.setHeader('Set-Cookie',
        auth.COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + auth.TTL_SECONDS);
      return sendJson(res, 200, { ok: true, user: { id: row.id, name: row.name, role: row.role } });
    }

    /* 登出 */
    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = auth.parseCookies(req.headers.cookie);
      auth.destroySession(cookies[auth.COOKIE]);
      res.setHeader('Set-Cookie', auth.COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
      return sendJson(res, 200, { ok: true });
    }

    const cookies = auth.parseCookies(req.headers.cookie);
    const user = auth.getSessionUser(cookies[auth.COOKIE]);

    /* 会话探测（永远 200） */
    if (pathname === '/api/session' && method === 'GET') {
      if (!user) return sendJson(res, 200, { ok: true, loggedIn: false });
      return sendJson(res, 200, Object.assign({ loggedIn: true }, bootstrap(user)));
    }

    /* 快照 */
    if (pathname === '/api/bootstrap' && method === 'GET') {
      if (!user) return sendJson(res, 401, { ok: false, error: '未登录' });
      return sendJson(res, 200, bootstrap(user));
    }

    /* 写操作 */
    if (pathname === '/api/action' && method === 'POST') {
      if (!user) return sendJson(res, 401, { ok: false, error: '未登录' });
      const body = await readBody(req);
      const handler = ACTIONS[body.type];
      if (!handler) return sendJson(res, 400, { ok: false, error: '未知操作：' + body.type });
      const result = handler(user, body.payload || {});
      if (result && result.code) {
        return sendJson(res, result.code, { ok: false, error: result.error });
      }
      return sendJson(res, 200, result || { ok: true });
    }

    /* 导出 CSV */
    if (pathname === '/api/export/customers.csv' && method === 'GET') {
      if (!user) return sendJson(res, 401, { ok: false, error: '未登录' });
      if (!can(user, 'cust.export')) return denyForbidden(res, '无导出权限');
      const snap = bootstrap(user);
      const heads = db.META.regHeads;
      const lines = [heads.join(',')];
      snap.customers.forEach(c => {
        const row = [
          c.code, c.name, c.shortName, c.ctype, c.level, c.region, c.province, c.city,
          c.industry, c.source, c.channel, c.decisionMaker, c.contact, c.contactTitle,
          c.phone, c.email, c.address,
          snap.projects.filter(p => p.customerId === c.id).length,
          c.annualAmount, c.dealAmount, c.coStatus, c.status,
          c.owner ? db.username(c.owner) : '—',
          (db.teamById(c.team) || {}).name || '—',
          c.firstContact, c.lastFollow, c.nextFollow || '', c.followCount, c.tags, c.remark, c.createdAt
        ];
        lines.push(row.map(v => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"').join(','));
      });
      const csv = '\ufeff' + lines.join('\r\n');
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="customers.csv"'
      });
      return res.end(csv);
    }

    /* 静态资源 */
    if (method === 'GET' || method === 'HEAD') {
      if (pathname.startsWith('/api/')) return sendJson(res, 404, { ok: false, error: '接口不存在' });
      return serveStatic(req, res, pathname);
    }

    sendJson(res, 405, { ok: false, error: '不支持的请求方法' });
  } catch (err) {
    console.log('[err]', err && err.message);
    sendJson(res, 500, { ok: false, error: '服务端异常：' + (err && err.message) });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('启程 CRM 已启动：http://localhost:' + PORT);
  console.log('数据文件：' + db.DB_FILE);
  console.log('数据持久化：' + (db.isPersistent() ? '已启用' : '未启用（内存模式）'));
  console.log('默认账号：admin / ' + db.DEFAULT_PWD);
});

auth.gcSessions();
