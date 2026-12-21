/* 启程 CRM · B/S 服务端（HTTP + REST API + 服务端权限校验） */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {
  store, persist, META, defaultPerms, verifyPassword, hashPassword,
  nextSeq, userById, username, teamById, permsOf, isPersistent
} = require('./db');
const { parseCookies, createSession, getSessionUser, destroySession, gcSessions, TTL_SECONDS } = require('./auth');

const PORT = +(process.env.PORT || 3000);
const PUB = path.join(__dirname, 'public');
const COOKIE = 'sid';

gcSessions();

/* ── 工具 ─────────────────────────────────── */
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 1024 * 1024) { reject(new Error('请求体过大')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new Error('JSON 解析失败')); }
    });
    req.on('error', reject);
  });
}
function pick(v, list, fb) { return list.indexOf(v) >= 0 ? v : fb; }
function clip(s, n) { return String(s === null || s === undefined ? '' : s).slice(0, n); }
function today() { return new Date().toISOString().slice(0, 10); }

/* ── 权限 ─────────────────────────────────── */
function can(user, key) { return !!(user && permsOf(user.role)[key]); }
function scopeOf(role) { return (META.roles[role] && META.roles[role].scope) || 'self'; }
function inScope(user, ownerId) {
  const s = scopeOf(user.role);
  if (s === 'all') return true;
  if (!ownerId) return false;
  if (s === 'self') return ownerId === user.id;
  const o = userById(ownerId);
  return !!o && o.team === user.team;
}

/* ── 快照 ─────────────────────────────────── */
function bootstrap(user) {
  const canPool = can(user, 'cust.pool');
  const customers = store.customers.filter(c => (c.status === '公海' ? canPool : inScope(user, c.owner)));
  const visible = {};
  customers.forEach(c => { visible[c.id] = 1; });

  const out = {
    ok: true,
    user: user,
    meta: META,
    teams: store.teams,
    users: store.users.map(u => ({
      id: u.id, name: u.name, username: u.username, role: u.role, team: u.team, post: u.post
    })),
    customers: customers,
    projects: store.projects.filter(p => visible[p.customerId] && inScope(user, p.owner)),
    foresees: store.foresees.filter(f => visible[f.customerId] && inScope(user, f.owner)),
    follows: store.follows.filter(f => visible[f.customerId]),
    perms: permsOf(user.role),
    serverTime: new Date().toISOString(),
    persistent: isPersistent()
  };
  if (can(user, 'set.role')) {
    out.allPerms = { admin: permsOf('admin'), manager: permsOf('manager'), sales: permsOf('sales') };
  }
  return out;
}

/* ── 业务动作 ─────────────────────────────── */
function fail(msg, code) {
  const e = new Error(msg);
  e.status = code || 400;
  return e;
}

const ACTIONS = {
  'customer.save': (user, p) => {
    if (!can(user, 'cust.edit')) throw fail('无客户编辑权限', 403);
    const name = clip(p.name, 80).trim();
    if (!name) throw fail('客户名称必填');

    const editing = p.id ? store.customers.find(c => c.id === p.id) : null;
    if (p.id && !editing) throw fail('客户不存在', 404);
    if (editing && !inScope(user, editing.owner)) throw fail('无权修改该客户', 403);

    let owner = p.owner || user.id;
    if (scopeOf(user.role) === 'self') owner = user.id;
    const ownerUser = userById(owner);
    if (!ownerUser) { owner = user.id; }
    const team = (userById(owner) || {}).team || user.team;

    const approval = can(user, 'cust.approve')
      ? pick(p.approval, META.approval, editing ? editing.approval : '待审批')
      : (editing ? editing.approval : '待审批');

    const contacts = Array.isArray(p.contacts) && p.contacts.length
      ? p.contacts.slice(0, 12).map(c => ({
        name: clip(c.name, 40), title: pick(c.title, META.titles, '其他'),
        phone: clip(c.phone, 32), decision: pick(c.decision, META.decision, '决策人'),
        blood: pick(c.blood, META.blood, '中')
      })) : [];

    const fields = {
      name: name,
      role: pick(p.role, META.roleList, META.roleList[0]),
      industry: pick(p.industry, META.industries, META.industries[0]),
      scale: pick(p.scale, META.scales, '中型'),
      tier: pick(p.tier, META.tiers, '普通客户'),
      province: clip(p.province, 30), city: clip(p.city, 30), address: clip(p.address, 160),
      nature: pick(p.nature, META.natures, META.natures[0]),
      products: clip(p.products, 80),
      contact: clip(p.contact || (contacts[0] ? contacts[0].name : ''), 40),
      title: pick(p.title, META.titles, '其他'),
      phone: clip(p.phone, 32),
      decision: pick(p.decision, META.decision, '决策人'),
      blood: pick(p.blood, META.blood, '中'),
      intent: pick(p.intent, META.intents, '中'),
      amount: Math.max(0, Math.min(1e9, +p.amount || 0)),
      dealAmount: Math.max(0, Math.min(1e9, +p.dealAmount || 0)),
      source: pick(p.source, META.sources, META.sources[0]),
      owner: owner, team: team,
      status: pick(p.status, META.status, '跟进中'),
      approval: approval,
      lastFollow: p.lastFollow || null,
      nextFollow: p.nextFollow || null,
      remark: clip(p.remark, 500),
      contacts: contacts
    };

    if (editing) {
      Object.keys(fields).forEach(k => { editing[k] = fields[k]; });
      persist();
      return { ok: true, id: editing.id };
    }

    let id;
    do { id = 'c' + nextSeq('c'); } while (store.customers.some(c => c.id === id));
    const code = clip(p.code, 24).trim() || ('K' + String(1000 + store.customers.length + 1));
    store.customers.unshift(Object.assign({
      id: id, code: code, createdAt: today(), collaborators: []
    }, fields));
    persist();
    return { ok: true, id: id };
  },

  'customer.delete': (user, p) => {
    if (!can(user, 'cust.del')) throw fail('无客户删除权限', 403);
    const c = store.customers.find(x => x.id === p.id);
    if (!c) throw fail('客户不存在', 404);
    if (!inScope(user, c.owner)) throw fail('无权删除该客户', 403);
    store.customers = store.customers.filter(x => x.id !== p.id);
    store.follows = store.follows.filter(x => x.customerId !== p.id);
    persist();
    return { ok: true };
  },

  'customer.follow': (user, p) => {
    if (!can(user, 'cust.edit')) throw fail('无客户编辑权限', 403);
    const c = store.customers.find(x => x.id === p.customerId);
    if (!c) throw fail('客户不存在', 404);
    if (!inScope(user, c.owner)) throw fail('无权跟进该客户', 403);
    const content = clip(p.content, 800).trim();
    if (!content) throw fail('跟进内容必填');
    const at = p.at || today();
    store.follows.unshift({
      id: 'fl' + nextSeq('fl'), customerId: c.id, at: at,
      by: user.id, way: pick(p.way, META.ways, '电话'), content: content, nextAt: p.nextAt || null
    });
    c.lastFollow = at;
    if (p.nextAt) c.nextFollow = p.nextAt;
    persist();
    return { ok: true };
  },

  'customer.transfer': (user, p) => {
    if (!can(user, 'cust.edit')) throw fail('无客户编辑权限', 403);
    if (scopeOf(user.role) === 'self') throw fail('销售权限不能转移客户', 403);
    const c = store.customers.find(x => x.id === p.customerId);
    if (!c) throw fail('客户不存在', 404);
    if (!inScope(user, c.owner)) throw fail('无权操作该客户', 403);
    const target = userById(p.owner);
    if (!target || target.active === 0) throw fail('目标负责人不存在');
    if (scopeOf(user.role) === 'team' && target.team !== user.team) throw fail('只能转移给本团队成员', 403);
    c.owner = target.id;
    c.team = target.team;
    if (p.reason) {
      store.follows.unshift({
        id: 'fl' + nextSeq('fl'), customerId: c.id, at: today(), by: user.id, way: '其他',
        content: '客户转移给 ' + target.name + '。' + clip(p.reason, 300), nextAt: null
      });
    }
    persist();
    return { ok: true };
  },

  'customer.approve': (user, p) => {
    if (!can(user, 'cust.approve')) throw fail('无客户审批权限', 403);
    const c = store.customers.find(x => x.id === p.customerId);
    if (!c) throw fail('客户不存在', 404);
    if (!inScope(user, c.owner)) throw fail('无权审批该客户', 403);
    const to = pick(p.to, ['已通过', '已驳回'], null);
    if (!to) throw fail('审批结论无效');
    c.approval = to;
    persist();
    return { ok: true };
  },

  'customer.toPool': (user, p) => {
    if (!can(user, 'cust.edit')) throw fail('无客户编辑权限', 403);
    const c = store.customers.find(x => x.id === p.customerId);
    if (!c) throw fail('客户不存在', 404);
    if (!inScope(user, c.owner)) throw fail('无权操作该客户', 403);
    c.status = '公海';
    c.owner = '';
    persist();
    return { ok: true };
  },

  'customer.claim': (user, p) => {
    if (!can(user, 'cust.pool')) throw fail('无公海领取权限', 403);
    const c = store.customers.find(x => x.id === p.customerId);
    if (!c) throw fail('客户不存在', 404);
    if (c.status !== '公海') throw fail('该客户不在公海');
    c.owner = user.id;
    c.team = user.team;
    c.status = '跟进中';
    c.approval = '待审批';
    persist();
    return { ok: true };
  },

  'project.save': (user, p) => {
    if (!can(user, 'proj.edit')) throw fail('无项目编辑权限', 403);
    const name = clip(p.name, 100).trim();
    if (!name) throw fail('项目名称必填');
    const cust = store.customers.find(c => c.id === p.customerId);
    if (!cust) throw fail('所属客户不存在');
    if (!inScope(user, cust.owner) && cust.status !== '公海') throw fail('无权在该客户下报备项目', 403);
    if (META.catKeys.indexOf(p.cat) < 0) throw fail('项目类别无效');

    const editing = p.id ? store.projects.find(x => x.id === p.id) : null;
    if (p.id && !editing) throw fail('项目不存在', 404);
    if (editing && !inScope(user, editing.owner)) throw fail('无权修改该项目', 403);

    let owner = p.owner || user.id;
    if (scopeOf(user.role) === 'self') owner = user.id;
    if (!userById(owner)) owner = user.id;
    const team = (userById(owner) || {}).team || user.team;
    const approval = can(user, 'proj.approve')
      ? pick(p.approval, META.approval, editing ? editing.approval : '待审批')
      : (editing ? editing.approval : '待审批');
    const cat = (!editing || can(user, 'proj.cat')) ? p.cat : editing.cat;

    const fields = {
      name: name, customerId: cust.id, cat: cat,
      type: pick(p.type, META.ptypes, META.ptypes[0]),
      amount: Math.max(0, Math.min(1e9, +p.amount || 0)),
      province: clip(p.province, 30), city: clip(p.city, 30), address: clip(p.address, 160),
      bidAt: p.bidAt || null, reportAt: p.reportAt || null, renewAt: p.renewAt || null,
      approval: approval, owner: owner, team: team
    };

    if (editing) {
      Object.keys(fields).forEach(k => { editing[k] = fields[k]; });
      persist();
      return { ok: true, id: editing.id };
    }
    let id;
    do { id = 'p' + nextSeq('p'); } while (store.projects.some(x => x.id === id));
    store.projects.unshift(Object.assign({
      id: id, lastContact: today(), createdAt: today(),
      logs: [{ at: today(), by: owner, cat: cat, text: '项目报备提交，等待审批。' }]
    }, fields));
    persist();
    return { ok: true, id: id };
  },

  'project.log': (user, p) => {
    if (!can(user, 'proj.edit')) throw fail('无项目编辑权限', 403);
    const pr = store.projects.find(x => x.id === p.projectId);
    if (!pr) throw fail('项目不存在', 404);
    if (!inScope(user, pr.owner)) throw fail('无权记录该项目', 403);
    const text = clip(p.text, 800).trim();
    if (!text) throw fail('沟通内容必填');
    const cat = (p.cat && can(user, 'proj.cat') && META.catKeys.indexOf(p.cat) >= 0) ? p.cat : pr.cat;
    const at = p.at || today();
    pr.logs = pr.logs || [];
    pr.logs.push({ at: at, by: user.id, cat: cat, text: text });
    pr.lastContact = at;
    pr.cat = cat;
    persist();
    return { ok: true };
  },

  'project.cat': (user, p) => {
    if (!can(user, 'proj.cat')) throw fail('无类别调整权限', 403);
    const pr = store.projects.find(x => x.id === p.projectId);
    if (!pr) throw fail('项目不存在', 404);
    if (!inScope(user, pr.owner)) throw fail('无权操作该项目', 403);
    if (META.catKeys.indexOf(p.cat) < 0) throw fail('项目类别无效');
    const old = pr.cat;
    pr.logs = pr.logs || [];
    pr.logs.push({
      at: today(), by: user.id, cat: p.cat,
      text: '项目类别由 ' + old + ' ' + META.cats[old].name + ' 调整为 ' + p.cat + ' ' + META.cats[p.cat].name +
        (p.reason ? '。原因：' + clip(p.reason, 200) : '')
    });
    pr.cat = p.cat;
    persist();
    return { ok: true };
  },

  'project.approve': (user, p) => {
    if (!can(user, 'proj.approve')) throw fail('无项目审批权限', 403);
    const pr = store.projects.find(x => x.id === p.projectId);
    if (!pr) throw fail('项目不存在', 404);
    if (!inScope(user, pr.owner)) throw fail('无权审批该项目', 403);
    const to = pick(p.to, ['已通过', '已驳回'], null);
    if (!to) throw fail('审批结论无效');
    pr.approval = to;
    pr.logs = pr.logs || [];
    pr.logs.push({
      at: today(), by: user.id, cat: pr.cat,
      text: '项目报备审批' + (to === '已通过' ? '通过。' : '驳回，需补充材料后重新报备。')
    });
    persist();
    return { ok: true };
  },

  'foresee.save': (user, p) => {
    if (!can(user, 'proj.edit')) throw fail('无项目编辑权限', 403);
    const name = clip(p.name, 100).trim();
    if (!name) throw fail('项目名称必填');
    const cust = store.customers.find(c => c.id === p.customerId);
    if (!cust) throw fail('所属客户不存在');
    if (!inScope(user, cust.owner) && cust.status !== '公海') throw fail('无权在该客户下创建', 403);
    let owner = p.owner || user.id;
    if (scopeOf(user.role) === 'self') owner = user.id;
    if (!userById(owner)) owner = user.id;
    const team = (userById(owner) || {}).team || user.team;

    const editing = p.id ? store.foresees.find(x => x.id === p.id) : null;
    if (p.id && !editing) throw fail('记录不存在', 404);
    if (editing && !inScope(user, editing.owner)) throw fail('无权修改', 403);

    const fields = {
      name: name, customerId: cust.id, type: pick(p.type, META.ptypes, META.ptypes[0]),
      amount: Math.max(0, Math.min(1e9, +p.amount || 0)),
      stage: pick(p.stage, META.stages, '线索'), expectAt: p.expectAt || null,
      confidence: pick(p.confidence, META.fconf, '中'), owner: owner, team: team,
      note: clip(p.note, 400)
    };
    if (editing) {
      Object.keys(fields).forEach(k => { editing[k] = fields[k]; });
      persist();
      return { ok: true, id: editing.id };
    }
    let id;
    do { id = 'f' + nextSeq('f'); } while (store.foresees.some(x => x.id === id));
    store.foresees.unshift(Object.assign({
      id: id, status: '跟进中', createdAt: today()
    }, fields));
    persist();
    return { ok: true, id: id };
  },

  'foresee.convert': (user, p) => {
    if (!can(user, 'proj.edit')) throw fail('无项目编辑权限', 403);
    const f = store.foresees.find(x => x.id === p.id);
    if (!f) throw fail('记录不存在', 404);
    if (!inScope(user, f.owner)) throw fail('无权操作', 403);
    if (f.status === '已转化') throw fail('该机会已转化');
    let pid;
    do { pid = 'p' + nextSeq('p'); } while (store.projects.some(x => x.id === pid));
    store.projects.unshift({
      id: pid, name: f.name, customerId: f.customerId, cat: 'D', type: f.type, amount: f.amount,
      province: '', city: '', address: '', bidAt: null, reportAt: today(), renewAt: null,
      approval: '待审批', owner: f.owner, team: f.team, lastContact: today(), createdAt: today(),
      logs: [{ at: today(), by: f.owner, cat: 'D', text: '由可预见项目「' + f.name + '」转化而来。' }]
    });
    f.status = '已转化';
    persist();
    return { ok: true, id: pid };
  },

  'perm.toggle': (user, p) => {
    if (!can(user, 'set.role')) throw fail('无权限配置权限', 403);
    if (!META.roles[p.role]) throw fail('角色无效');
    if (!META.perms.some(x => x.key === p.key)) throw fail('权限项无效');
    store.perms[p.role] = store.perms[p.role] || {};
    store.perms[p.role][p.key] = !!p.granted;
    persist();
    return { ok: true };
  },

  'perm.reset': (user) => {
    if (!can(user, 'set.role')) throw fail('无权限配置权限', 403);
    ['admin', 'manager', 'sales'].forEach(role => {
      store.perms[role] = defaultPerms(role);
    });
    persist();
    return { ok: true };
  }
};

/* ── API ──────────────────────────────────── */
async function handleApi(req, res, url) {
  const p = url.pathname;
  const cookies = parseCookies(req.headers.cookie);
  const user = getSessionUser(cookies[COOKIE]);

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const row = username(clip(body.username, 40).trim());
    if (!row || row.active === 0 || !verifyPassword(String(body.password || ''), row.pwd)) {
      return json(res, 401, { ok: false, error: '账号或密码错误' });
    }
    const token = createSession(row.id, row.role);
    res.setHeader('Set-Cookie', COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + TTL_SECONDS);
    const u = { id: row.id, name: row.name, username: row.username, role: row.role, team: row.team, post: row.post };
    return json(res, 200, bootstrap(u));
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    destroySession(cookies[COOKIE]);
    res.setHeader('Set-Cookie', COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    return json(res, 200, { ok: true });
  }

  if (p === '/api/session' && req.method === 'GET') {
    if (!user) return json(res, 200, { ok: true, loggedIn: false });
    return json(res, 200, Object.assign({ loggedIn: true }, bootstrap(user)));
  }

  if (!user) return json(res, 401, { ok: false, error: '未登录或会话已过期' });

  if (p === '/api/bootstrap' && req.method === 'GET') return json(res, 200, bootstrap(user));

  if (p === '/api/action' && req.method === 'POST') {
    const body = await readBody(req);
    const fn = ACTIONS[body.type];
    if (!fn) return json(res, 400, { ok: false, error: '未知操作：' + body.type });
    try {
      return json(res, 200, Object.assign({ ok: true }, fn(user, body.payload || {})));
    } catch (e) {
      return json(res, e.status || 400, { ok: false, error: e.message });
    }
  }

  if (p === '/api/export/customers.csv' && req.method === 'GET') {
    if (!can(user, 'cust.export')) return json(res, 403, { ok: false, error: '无导出权限' });
    const canPool = can(user, 'cust.pool');
    const rows = store.customers.filter(c => (c.status === '公海' ? canPool : inScope(user, c.owner)));
    const nameOf = id => (userById(id) || {}).name || '';
    const teamName = id => (teamById(id) || {}).name || '';
    const lines = [META.regHeads.join(',')];
    rows.forEach((c, i) => {
      const coll = (c.collaborators || []).map(nameOf).join('、');
      const days = c.lastFollow ? Math.round((Date.now() - new Date(c.lastFollow).getTime()) / 86400000) : '';
      const cells = [
        i + 1, c.name, c.code, c.role, c.industry, c.scale, c.tier, c.province, c.city, c.address,
        c.nature, c.products, c.contact, c.title, c.phone, c.decision, c.blood, c.intent,
        c.amount, c.dealAmount, c.source, nameOf(c.owner), teamName(c.team),
        coll || '—', c.status, c.approval, c.lastFollow, c.nextFollow, days, c.createdAt, c.remark || ''
      ];
      lines.push(cells.map(v => {
        const s = v === null || v === undefined ? '' : String(v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(','));
    });
    const body = Buffer.from('\ufeff' + lines.join('\n'), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="customers-' + today() + '.csv"'
    });
    return res.end(body);
  }

  return json(res, 404, { ok: false, error: '接口不存在' });
}

/* ── 静态文件 ─────────────────────────────── */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

function serveStatic(req, res, pathname) {
  let p = decodeURIComponent(pathname);
  if (p === '/' || p === '') p = '/index.html';
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(buf);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (url.pathname.startsWith('/api/')) {
    req.on('error', () => {});
    handleApi(req, res, url).catch(err => {
      if (res.headersSent) return;
      json(res, 500, { ok: false, error: err.message || '服务器内部错误' });
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); return res.end('Method Not Allowed');
  }
  serveStatic(req, res, url.pathname);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('启程 CRM 服务已启动：http://localhost:' + PORT);
  console.log('演示账号（密码均为 ' + '123456' + '）：admin / manager / sales01 / sales02 / sales03 / manager2');
  console.log('数据持久化：' + (isPersistent() ? '已启用（' + require('./db').DB_FILE + '）' : '内存模式'));
});

process.on('SIGTERM', () => { server.close(); process.exit(0); });
process.on('SIGINT', () => { server.close(); process.exit(0); });
