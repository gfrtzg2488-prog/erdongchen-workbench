'use strict';
/* 启程 CRM · 前端 */

/* ---------------- 状态 ---------------- */
const DB = { snap: null, meta: null, user: null, route: 'dashboard', custView: 'list', board: false };

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

/* ---------------- 工具 ---------------- */
function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function money(n) {
  n = Number(n) || 0;
  if (n >= 100000000) return (n / 100000000).toFixed(2) + ' 亿';
  if (n >= 10000) return (n / 10000).toFixed(1) + ' 万';
  return String(n);
}
function moneyFull(n) {
  return (Number(n) || 0).toLocaleString('zh-CN');
}
function daysSince(d) {
  if (!d) return null;
  const t = Date.parse(String(d).slice(0, 10) + 'T00:00:00');
  if (isNaN(t)) return null;
  return Math.floor((Date.now() - t) / 86400000);
}
function fmtDate(d) {
  return d ? String(d).slice(0, 10) : '—';
}
function fmtTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
function toast(msg, isErr) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.className = ''; }, 2200);
}
function catInfo(k) { return (DB.meta && DB.meta.cats[k]) || { name: k, freq: null, color: 'gray' }; }
function userName(id) {
  if (!id) return '—';
  const u = (DB.snap.users || []).find(x => x.id === id);
  return u ? u.name : '—';
}
function teamName(id) {
  const t = (DB.snap.teams || []).find(x => x.id === id);
  return t ? t.name : '—';
}
function custName(id) {
  const c = (DB.snap.customers || []).find(x => x.id === id);
  return c ? c.name : '—';
}
function can(key) { return DB.snap.perms && DB.snap.perms[key] === true; }

/* 沟通逾期：返回剩余天数（负数为逾期天数） */
function commLeft(p) {
  const freq = catInfo(p.cat).freq;
  if (!freq) return null;
  const d = daysSince(p.lastContact);
  if (d === null) return -999;
  return freq - d;
}
function commBadge(p) {
  const left = commLeft(p);
  if (left === null) return '<span class="tag gray">不考核</span>';
  if (left < 0) return '<span class="tag red">逾期 ' + Math.abs(left) + ' 天</span>';
  if (left <= 2) return '<span class="tag orange">剩 ' + left + ' 天</span>';
  return '<span class="tag green">剩 ' + left + ' 天</span>';
}
function catBadge(cat) {
  const c = catInfo(cat);
  return '<span class="tag ' + c.color + '">' + cat + ' ' + esc(c.name) + '</span>';
}

/* ---------------- API ---------------- */
const API = {
  async request(path, opt) {
    const res = await fetch(path, Object.assign({ credentials: 'same-origin' }, opt || {}));
    let data = null;
    try { data = await res.json(); } catch (e) { data = { ok: false, error: '响应解析失败' }; }
    return { status: res.status, data };
  },
  async session() {
    return this.request('/api/session');
  },
  async login(username, password) {
    return this.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
  },
  async logout() {
    return this.request('/api/auth/logout', { method: 'POST' });
  },
  async bootstrap() {
    return this.request('/api/bootstrap');
  },
  async act(type, payload) {
    const r = await this.request('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload: payload || {} })
    });
    if (!r.data.ok) {
      toast(r.data.error || '操作失败', true);
      return false;
    }
    await App.reload();
    return true;
  }
};

/* ---------------- 布局 ---------------- */
const NAV = [
  { group: '工作台', items: [{ key: 'dashboard', name: '首页驾驶舱', ico: '◈' }] },
  {
    group: '业务', items: [
      { key: 'customers', name: '客户管理', ico: '☰' },
      {
        key: 'projects', name: '项目管理', ico: '▣', children: [
          { key: 'projects', name: '项目' },
          { key: 'foresee', name: '可预见项目' }
        ]
      }
    ]
  },
  {
    group: '设置', items: [
      { key: 'roles', name: '角色权限', ico: '⚙', perm: 'set.role' },
      { key: 'users', name: '用户团队', ico: '☺', perm: 'set.user' }
    ]
  }
];

function renderNav() {
  const html = NAV.map(g => {
    const items = g.items.filter(it => !it.perm || can(it.perm)).map(it => {
      const on = DB.route === it.key;
      let s = '<div class="nav-item' + (on ? ' on' : '') + '" data-go="' + it.key + '">' +
        '<span class="ico">' + it.ico + '</span><span>' + it.name + '</span></div>';
      if (it.children) {
        s += '<div class="nav-sub">' + it.children.map(c =>
          '<div class="nav-item' + (DB.route === c.key ? ' on' : '') + '" data-go="' + c.key + '">' +
          '<span>' + c.name + '</span></div>').join('') + '</div>';
      }
      return s;
    }).join('');
    return items ? '<div class="nav-group">' + g.group + '</div>' + items : '';
  }).join('');
  $('#nav').innerHTML = html;

  const u = DB.snap.user;
  $('#meAvatar').textContent = (u.name || '?').slice(0, 1);
  $('#meName').textContent = u.name;
  $('#meRole').textContent = (DB.meta.roles[u.role] || {}).name || u.role;
}

function renderTopbar() {
  const map = {
    dashboard: ['工作台', '首页驾驶舱'],
    customers: ['业务', '客户管理'],
    projects: ['项目管理', '项目'],
    foresee: ['项目管理', '可预见项目'],
    roles: ['设置', '角色权限'],
    users: ['设置', '用户团队']
  };
  const [a, b] = map[DB.route] || ['', ''];
  $('#crumb').innerHTML = '<span>' + a + '</span><span style="color:#c2cad8">/</span><b>' + b + '</b>';
  const right = [];
  right.push('<span class="pill' + (DB.snap.persistent ? ' ok' : ' warn') + '">' +
    (DB.snap.persistent ? '数据持久化正常' : '内存模式') + '</span>');
  right.push('<span class="pill">' + (DB.meta.roles[DB.snap.user.role] || {}).name + '</span>');
  $('#topbarRight').innerHTML = right.join('');
}

/* ---------------- 驾驶舱 ---------------- */
function pageDashboard() {
  const { customers, projects, foresees, follows } = DB.snap;
  const won = projects.filter(p => p.cat === 'A' || p.cat === 'B');
  const wonAmount = won.reduce((a, p) => a + (p.dealAmount || 0), 0);
  const overdue = projects.filter(p => { const l = commLeft(p); return l !== null && l < 0; });
  const pool = customers.filter(c => c.status === '公海');
  const month = today().slice(0, 7);
  const newCust = customers.filter(c => (c.createdAt || '').slice(0, 7) === month).length;

  const catCount = {};
  Object.keys(DB.meta.cats).forEach(k => { catCount[k] = projects.filter(p => p.cat === k).length; });

  const rankMap = {};
  customers.forEach(c => {
    if (!c.owner) return;
    rankMap[c.owner] = rankMap[c.owner] || { id: c.owner, count: 0, amount: 0 };
    rankMap[c.owner].count++;
    rankMap[c.owner].amount += c.dealAmount || 0;
  });
  const rank = Object.values(rankMap).sort((a, b) => b.amount - a.amount).slice(0, 5);
  const maxAmount = rank.length ? Math.max(...rank.map(r => r.amount)) || 1 : 1;

  const kpi = (k, v, s, color) =>
    '<div class="card kpi"><div class="kpi-bar ' + (color || '') + '"></div>' +
    '<div class="kpi-k">' + k + '</div><div class="kpi-v">' + v + '</div>' +
    '<div class="kpi-s">' + s + '</div></div>';

  const overdueRows = overdue.slice(0, 6).map(p =>
    '<tr data-proj="' + p.id + '"><td><b>' + esc(p.name) + '</b></td>' +
    '<td>' + esc(custName(p.customerId)) + '</td>' +
    '<td>' + catBadge(p.cat) + '</td>' +
    '<td>' + commBadge(p) + '</td>' +
    '<td class="mono">' + esc(userName(p.owner)) + '</td></tr>').join('');

  const rankHtml = rank.map((r, i) =>
    '<div class="rank-row"><span class="rank-no' + (i === 0 ? ' top' : '') + '">' + (i + 1) + '</span>' +
    '<span style="width:64px">' + esc(userName(r.id)) + '</span>' +
    '<span class="rank-bar"><i style="width:' + Math.round(r.amount / maxAmount * 100) + '%"></i></span>' +
    '<span class="rank-val">' + money(r.amount) + '</span></div>').join('') ||
    '<div class="empty">暂无成交数据</div>';

  const catHtml = Object.keys(DB.meta.cats).map(k => {
    const c = DB.meta.cats[k];
    const n = catCount[k] || 0;
    const pct = projects.length ? Math.round(n / projects.length * 100) : 0;
    return '<div class="rank-row"><span class="tag ' + c.color + '">' + k + '</span>' +
      '<span style="width:44px;color:var(--txt2)">' + esc(c.name) + '</span>' +
      '<span class="rank-bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="rank-val">' + n + ' 个</span></div>';
  }).join('');

  return '<div class="page-head"><div><h1 class="page-title">首页驾驶舱</h1>' +
    '<div class="page-desc">按类别自动核算沟通频次，逾期项目优先处理</div></div>' +
    '<div class="page-actions"><button class="btn" data-go="customers">客户台账</button>' +
    '<button class="btn pri" data-go="projects">项目看板</button></div></div>' +

    '<div class="grid g4" style="margin-bottom:12px">' +
    kpi('客户总数', customers.length, '其中公海 ' + pool.length + ' 家', '') +
    kpi('本月新增客户', newCust, '按创建时间统计', 'green') +
    kpi('在手项目', projects.length, '可预见储备 ' + foresees.filter(f => !f.converted).length + ' 个', 'purple') +
    kpi('已成交金额', money(wonAmount), won.length + ' 个项目结单/成交', 'orange') +
    '</div>' +

    '<div class="grid g2" style="margin-bottom:12px">' +
    '<div class="card"><div class="card-head"><span class="card-title">沟通逾期预警</span>' +
    '<span class="pill warn" style="margin-left:auto">' + overdue.length + ' 个待处理</span></div>' +
    '<div style="overflow:auto;max-height:300px">' +
    (overdue.length ? '<table><thead><tr><th>项目</th><th>客户</th><th>类别</th><th>考核</th><th>负责人</th></tr></thead><tbody>' +
      overdueRows + '</tbody></table>' : '<div class="empty"><div class="big">✓</div>暂无逾期项目</div>') +
    '</div></div>' +

    '<div class="card"><div class="card-head"><span class="card-title">项目类别分布</span></div>' +
    '<div class="card-body" style="max-height:300px;overflow:auto">' + catHtml + '</div></div>' +
    '</div>' +

    '<div class="grid g2">' +
    '<div class="card"><div class="card-head"><span class="card-title">销售成交排名</span>' +
    '<span style="margin-left:auto;font-size:11.5px;color:var(--txt3)">按已成交金额</span></div>' +
    '<div class="card-body">' + rankHtml + '</div></div>' +

    '<div class="card"><div class="card-head"><span class="card-title">最近跟进</span></div>' +
    '<div class="card-body" style="max-height:260px;overflow:auto">' +
    (follows.slice().sort((a, b) => b.at - a.at).slice(0, 6).map(f =>
      '<div style="padding:7px 0;border-bottom:1px solid var(--line2)">' +
      '<div style="font-size:12.5px"><b>' + esc(custName(f.customerId)) + '</b> ' +
      '<span class="tag gray">' + esc(f.type) + '</span></div>' +
      '<div style="font-size:12px;color:var(--txt2);margin-top:2px">' + esc(f.text) + '</div>' +
      '<div class="tl-time">' + esc(userName(f.user)) + ' · ' + fmtTime(f.at) + '</div></div>').join('') ||
      '<div class="empty">暂无跟进记录</div>') +
    '</div></div></div>';
}

/* ---------------- 客户 ---------------- */
const CUST_FILTER = { kw: '', level: '', region: '', status: '' };

function filteredCustomers() {
  let list = DB.snap.customers.slice();
  if (CUST_FILTER.kw) {
    const kw = CUST_FILTER.kw.toLowerCase();
    list = list.filter(c => (c.name + c.code + c.contact + c.decisionMaker).toLowerCase().indexOf(kw) >= 0);
  }
  if (CUST_FILTER.level) list = list.filter(c => c.level === CUST_FILTER.level);
  if (CUST_FILTER.region) list = list.filter(c => c.region === CUST_FILTER.region);
  if (CUST_FILTER.status) list = list.filter(c => c.status === CUST_FILTER.status);
  return list;
}

function pageCustomers() {
  const list = filteredCustomers();
  const regions = DB.meta.regions;
  const levels = DB.meta.levels;

  const toolbar = '<div class="toolbar">' +
    '<input type="search" id="fKw" placeholder="搜索客户名称 / 编号 / 联系人" value="' + esc(CUST_FILTER.kw) + '">' +
    '<select id="fLevel"><option value="">全部等级</option>' +
    levels.map(l => '<option value="' + esc(l) + '"' + (CUST_FILTER.level === l ? ' selected' : '') + '>' + esc(l) + '</option>').join('') +
    '</select>' +
    '<select id="fRegion"><option value="">全部区域</option>' +
    regions.map(r => '<option value="' + esc(r) + '"' + (CUST_FILTER.region === r ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
    '</select>' +
    '<select id="fStatus"><option value="">全部状态</option>' +
    ['私海', '公海'].map(s => '<option value="' + s + '"' + (CUST_FILTER.status === s ? ' selected' : '') + '>' + s + '</option>').join('') +
    '</select>' +
    '<span class="spacer"></span>' +
    '<button class="btn sm" data-view="' + (DB.custView === 'list' ? 'reg' : 'list') + '">' +
    (DB.custView === 'list' ? '切换登记表视图' : '切换台账视图') + '</button>' +
    (can('cust.export') ? '<a class="btn sm" href="/api/export/customers.csv">导出 CSV</a>' : '') +
    (can('cust.edit') ? '<button class="btn pri sm" data-act="custNew">新建客户</button>' : '') +
    '</div>';

  let body = '';
  if (DB.custView === 'reg') {
    const heads = DB.meta.regHeads;
    body = '<div class="tbl-wrap"><table><thead><tr>' +
      heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
      (list.length ? list.map(c => '<tr data-cust="' + c.id + '">' +
        '<td class="mono">' + esc(c.code) + '</td>' +
        '<td><b>' + esc(c.name) + '</b></td>' +
        '<td>' + esc(c.shortName) + '</td>' +
        '<td>' + esc(c.ctype) + '</td>' +
        '<td>' + esc(c.level) + '</td>' +
        '<td>' + esc(c.region) + '</td>' +
        '<td>' + esc(c.province) + '</td>' +
        '<td>' + esc(c.city) + '</td>' +
        '<td>' + esc(c.industry) + '</td>' +
        '<td>' + esc(c.source) + '</td>' +
        '<td>' + esc(c.channel) + '</td>' +
        '<td>' + esc(c.decisionMaker) + '</td>' +
        '<td>' + esc(c.contact) + '</td>' +
        '<td>' + esc(c.contactTitle) + '</td>' +
        '<td>' + esc(c.phone) + '</td>' +
        '<td>' + esc(c.email) + '</td>' +
        '<td>' + esc(c.address) + '</td>' +
        '<td class="num">' + DB.snap.projects.filter(p => p.customerId === c.id).length + '</td>' +
        '<td class="num">' + money(c.annualAmount) + '</td>' +
        '<td class="num">' + money(c.dealAmount) + '</td>' +
        '<td>' + esc(c.coStatus) + '</td>' +
        '<td><span class="tag ' + (c.status === '公海' ? 'gray' : 'blue') + '">' + esc(c.status) + '</span></td>' +
        '<td>' + esc(userName(c.owner)) + '</td>' +
        '<td>' + esc(teamName(c.team)) + '</td>' +
        '<td class="mono">' + fmtDate(c.firstContact) + '</td>' +
        '<td class="mono">' + fmtDate(c.lastFollow) + '</td>' +
        '<td class="mono">' + fmtDate(c.nextFollow) + '</td>' +
        '<td class="num">' + (c.followCount || 0) + '</td>' +
        '<td>' + esc(c.tags) + '</td>' +
        '<td style="max-width:160px;overflow:hidden;text-overflow:ellipsis">' + esc(c.remark) + '</td>' +
        '<td class="mono">' + fmtDate(c.createdAt) + '</td>' +
        '</tr>').join('') : '<tr><td colspan="' + heads.length + '"><div class="empty">没有匹配的客户</div></td></tr>') +
      '</tbody></table></div>';
  } else {
    body = '<div class="tbl-wrap"><table><thead><tr>' +
      '<th>编号</th><th>客户名称</th><th>等级</th><th>类型</th><th>区域</th><th>项目</th>' +
      '<th>已成交</th><th>状态</th><th>归属销售</th><th>最近跟进</th><th>距上次跟进</th>' +
      '</tr></thead><tbody>' +
      (list.length ? list.map(c => {
        const idle = daysSince(c.lastFollow);
        const idleHtml = idle === null ? '<span class="tag gray">未跟进</span>' :
          (idle > 30 ? '<span class="tag red">' + idle + ' 天</span>' :
            (idle > 14 ? '<span class="tag orange">' + idle + ' 天</span>' : '<span class="tag green">' + idle + ' 天</span>'));
        return '<tr data-cust="' + c.id + '">' +
          '<td class="mono">' + esc(c.code) + '</td>' +
          '<td><b>' + esc(c.name) + '</b></td>' +
          '<td>' + esc(c.level) + '</td>' +
          '<td>' + esc(c.ctype) + '</td>' +
          '<td>' + esc(c.region) + '</td>' +
          '<td class="num">' + DB.snap.projects.filter(p => p.customerId === c.id).length + '</td>' +
          '<td class="num">' + money(c.dealAmount) + '</td>' +
          '<td><span class="tag ' + (c.status === '公海' ? 'gray' : 'blue') + '">' + esc(c.status) + '</span></td>' +
          '<td>' + esc(userName(c.owner)) + '</td>' +
          '<td class="mono">' + fmtDate(c.lastFollow) + '</td>' +
          '<td>' + idleHtml + '</td></tr>';
      }).join('') : '<tr><td colspan="11"><div class="empty">没有匹配的客户</div></td></tr>') +
      '</tbody></table></div>';
  }

  return '<div class="page-head"><div><h1 class="page-title">客户管理</h1>' +
    '<div class="page-desc">共 ' + DB.snap.customers.length + ' 家客户，当前筛选 ' + list.length + ' 家</div></div></div>' +
    '<div class="card"><div class="card-body" style="padding-bottom:0">' + toolbar + '</div>' + body + '</div>';
}

/* ---------------- 项目 ---------------- */
const PROJ_FILTER = { kw: '', cat: '' };

function filteredProjects() {
  let list = DB.snap.projects.slice();
  if (PROJ_FILTER.kw) {
    const kw = PROJ_FILTER.kw.toLowerCase();
    list = list.filter(p => (p.name + p.code + custName(p.customerId)).toLowerCase().indexOf(kw) >= 0);
  }
  if (PROJ_FILTER.cat) list = list.filter(p => p.cat === PROJ_FILTER.cat);
  return list;
}

function pageProjects() {
  const list = filteredProjects();
  const toolbar = '<div class="toolbar">' +
    '<input type="search" id="pKw" placeholder="搜索项目 / 客户" value="' + esc(PROJ_FILTER.kw) + '">' +
    '<select id="pCat"><option value="">全部类别</option>' +
    Object.keys(DB.meta.cats).map(k => '<option value="' + k + '"' + (PROJ_FILTER.cat === k ? ' selected' : '') + '>' +
      k + ' ' + esc(DB.meta.cats[k].name) + '</option>').join('') + '</select>' +
    '<span class="spacer"></span>' +
    '<button class="btn sm" data-act="toggleBoard">' + (DB.board ? '切换台账视图' : '切换看板视图') + '</button>' +
    (can('proj.edit') ? '<button class="btn pri sm" data-act="projNew">新建项目</button>' : '') +
    '</div>';

  let body;
  if (DB.board) {
    body = '<div class="board">' + Object.keys(DB.meta.cats).map(k => {
      const c = DB.meta.cats[k];
      const items = list.filter(p => p.cat === k);
      return '<div class="col"><div class="col-head"><span class="tag ' + c.color + '">' + k + '</span>' +
        '<span>' + esc(c.name) + '</span><span class="cnt">' + items.length + '</span></div>' +
        (items.map(p => '<div class="mini" data-proj="' + p.id + '">' +
          '<div class="mini-t">' + esc(p.name) + '</div>' +
          '<div class="mini-s"><span>' + esc(custName(p.customerId)).slice(0, 8) + '</span>' +
          '<span>' + money(p.bidAmount) + '</span></div>' +
          '<div class="mini-s" style="margin-top:3px"><span>' + esc(userName(p.owner)) + '</span>' +
          '<span>' + (commLeft(p) === null ? '—' : (commLeft(p) < 0 ? '逾期' : commLeft(p) + '天')) + '</span></div>' +
          '</div>').join('') || '<div style="text-align:center;color:#b9c2d2;font-size:11.5px;padding:14px 0">暂无</div>') +
        '</div>';
    }).join('') + '</div>';
  } else {
    body = '<div class="tbl-wrap"><table><thead><tr>' +
      '<th>编号</th><th>项目名称</th><th>客户</th><th>类别</th><th>阶段</th><th>投标金额</th>' +
      '<th>已成交</th><th>最近沟通</th><th>沟通考核</th><th>负责人</th><th>审批</th>' +
      '</tr></thead><tbody>' +
      (list.length ? list.map(p => '<tr data-proj="' + p.id + '">' +
        '<td class="mono">' + esc(p.code) + '</td>' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td>' + esc(custName(p.customerId)) + '</td>' +
        '<td>' + catBadge(p.cat) + '</td>' +
        '<td>' + esc(p.stage) + '</td>' +
        '<td class="num">' + money(p.bidAmount) + '</td>' +
        '<td class="num">' + money(p.dealAmount) + '</td>' +
        '<td class="mono">' + fmtDate(p.lastContact) + '</td>' +
        '<td>' + commBadge(p) + '</td>' +
        '<td>' + esc(userName(p.owner)) + '</td>' +
        '<td>' + (p.approved ? '<span class="tag green">已报备</span>' : '<span class="tag gray">待报备</span>') + '</td>' +
        '</tr>').join('') : '<tr><td colspan="11"><div class="empty">没有匹配的项目</div></td></tr>') +
      '</tbody></table></div>';
  }

  const overdue = DB.snap.projects.filter(p => { const l = commLeft(p); return l !== null && l < 0; }).length;

  return '<div class="page-head"><div><h1 class="page-title">项目</h1>' +
    '<div class="page-desc">类别决定沟通频次：A/B/C 每 7 天、D 每 14 天、E 每 21 天、F 不考核</div></div>' +
    '<div class="page-actions"><span class="pill warn">逾期 ' + overdue + ' 个</span></div></div>' +
    '<div class="card"><div class="card-body" style="padding-bottom:0">' + toolbar + '</div>' + body + '</div>';
}

/* ---------------- 可预见项目 ---------------- */
function pageForesee() {
  const list = DB.snap.foresees;
  const active = list.filter(f => !f.converted);
  const total = active.reduce((a, f) => a + (f.estAmount || 0), 0);

  const body = '<div class="tbl-wrap"><table><thead><tr>' +
    '<th>编号</th><th>名称</th><th>客户</th><th>预估金额</th><th>预计月份</th>' +
    '<th>把握度</th><th>负责人</th><th>状态</th><th>操作</th>' +
    '</tr></thead><tbody>' +
    (list.length ? list.map(f => '<tr>' +
      '<td class="mono">' + esc(f.code) + '</td>' +
      '<td><b>' + esc(f.name) + '</b></td>' +
      '<td>' + esc(custName(f.customerId)) + '</td>' +
      '<td class="num">' + money(f.estAmount) + '</td>' +
      '<td class="mono">' + esc(f.estMonth || '—') + '</td>' +
      '<td>' + '<span class="tag ' + (f.confidence >= 60 ? 'green' : (f.confidence >= 40 ? 'orange' : 'gray')) + '">' +
        f.confidence + '%</span></td>' +
      '<td>' + esc(userName(f.owner)) + '</td>' +
      '<td>' + (f.converted ? '<span class="tag blue">已转项目</span>' : '<span class="tag gray">储备中</span>') + '</td>' +
      '<td>' + (!f.converted && can('proj.edit') ?
        '<button class="btn sm" data-act="convert" data-fore="' + f.id + '">转为项目</button>' : '—') + '</td>' +
      '</tr>').join('') : '<tr><td colspan="9"><div class="empty">暂无可预见项目</div></td></tr>') +
    '</tbody></table></div>';

  return '<div class="page-head"><div><h1 class="page-title">可预见项目</h1>' +
    '<div class="page-desc">储备池合计 ' + money(total) + '，共 ' + active.length + ' 个待转正</div></div>' +
    '<div class="page-actions">' + (can('proj.edit') ? '<button class="btn pri" data-act="foreNew">新增可预见项目</button>' : '') + '</div></div>' +
    '<div class="card">' + body + '</div>';
}

/* ---------------- 设置 ---------------- */
function pageRoles() {
  const keys = DB.meta.permKeys;
  const perms = DB.snap.allPerms || {};
  const roles = Object.keys(DB.meta.roles);

  const head = '<tr><th style="width:230px">权限项</th>' +
    roles.map(r => '<th>' + esc(DB.meta.roles[r].name) + '<div style="font-weight:400;color:var(--txt3);font-size:10.5px">' +
      esc(DB.meta.roles[r].scope) + ' 范围</div></th>').join('') + '</tr>';

  let rows = '';
  const groups = {};
  keys.forEach(k => {
    groups[k.group] = groups[k.group] || [];
    groups[k.group].push(k);
  });
  Object.keys(groups).forEach(g => {
    rows += '<tr><td colspan="' + (roles.length + 1) + '" style="background:#fafbfd;font-weight:600;font-size:12px">' + esc(g) + ' 模块</td></tr>';
    groups[g].forEach(k => {
      rows += '<tr><td>' + esc(k.name) + '<div style="font-size:10.5px;color:var(--txt3)">' + esc(k.key) + '</div></td>' +
        roles.map(r => {
          const on = r === 'admin' ? true : !!(perms[r] && perms[r][k.key]);
          const dis = r === 'admin';
          return '<td><span class="switch' + (on ? ' on' : '') + (dis ? ' dis' : '') + '"' +
            (dis ? '' : ' data-perm="' + r + '|' + k.key + '"') + '></span></td>';
        }).join('') + '</tr>';
    });
  });

  return '<div class="page-head"><div><h1 class="page-title">角色权限</h1>' +
    '<div class="page-desc">设置权限固定全开；管理权限看本团队；销售权限只看本人</div></div>' +
    '<div class="page-actions"><button class="btn sm" data-act="resetPerm" data-role="manager">重置管理权限</button>' +
    '<button class="btn sm" data-act="resetPerm" data-role="sales">重置销售权限</button></div></div>' +
    '<div class="card"><div class="card-body" style="padding:0;overflow:auto;max-height:calc(100vh - 200px)">' +
    '<table class="matrix"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div></div>';
}

function pageUsers() {
  const users = DB.snap.users;
  const rows = users.map(u => '<tr>' +
    '<td class="num">' + u.id + '</td>' +
    '<td><b>' + esc(u.name) + '</b></td>' +
    '<td class="mono">' + esc(u.username) + '</td>' +
    '<td><span class="tag ' + (u.role === 'admin' ? 'purple' : (u.role === 'manager' ? 'blue' : 'gray')) + '">' +
      esc((DB.meta.roles[u.role] || {}).name || u.role) + '</span></td>' +
    '<td>' + esc(teamName(u.team)) + '</td>' +
    '<td>' + (u.active ? '<span class="tag green">启用</span>' : '<span class="tag gray">停用</span>') + '</td>' +
    '<td>' + (can('set.user') && u.id !== 1 ?
      '<button class="btn sm" data-act="toggleUser" data-uid="' + u.id + '">' + (u.active ? '停用' : '启用') + '</button>' : '—') + '</td>' +
    '</tr>').join('');

  return '<div class="page-head"><div><h1 class="page-title">用户团队</h1>' +
    '<div class="page-desc">共 ' + users.length + ' 个账号，' + DB.snap.teams.length + ' 个团队</div></div>' +
    '<div class="page-actions">' + (can('set.user') ? '<button class="btn pri" data-act="userNew">新增用户</button>' : '') + '</div></div>' +
    '<div class="card"><div class="tbl-wrap"><table><thead><tr>' +
    '<th>ID</th><th>姓名</th><th>登录名</th><th>角色</th><th>团队</th><th>状态</th><th>操作</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    '<div class="card" style="margin-top:12px"><div class="card-head"><span class="card-title">团队</span></div>' +
    '<div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap">' +
    DB.snap.teams.map(t => '<div style="border:1px solid var(--line);border-radius:8px;padding:8px 12px;font-size:12.5px">' +
      '<b>' + esc(t.name) + '</b><span style="color:var(--txt3);margin-left:8px">负责人 ' + esc(userName(t.leader)) + '</span></div>').join('') +
    '</div></div>';
}

/* ---------------- 渲染 ---------------- */
const PAGES = {
  dashboard: pageDashboard,
  customers: pageCustomers,
  projects: pageProjects,
  foresee: pageForesee,
  roles: pageRoles,
  users: pageUsers
};

function render() {
  if (!DB.snap) return;
  renderNav();
  renderTopbar();
  const fn = PAGES[DB.route] || pageDashboard;
  $('#view').innerHTML = fn();
}

/* ---------------- 抽屉 / 弹窗 ---------------- */
function closeDrawer() {
  $('#drawer').hidden = true;
  $('#drawerMask').hidden = true;
}
function closeModal() {
  $('#modal').hidden = true;
  $('#modalMask').hidden = true;
}
function openDrawer(title, sub, bodyHtml, footHtml) {
  $('#drawer').innerHTML =
    '<div class="drawer-head"><div><div class="drawer-title">' + title + '</div>' +
    '<div class="drawer-sub">' + (sub || '') + '</div></div>' +
    '<button class="ico-btn" style="margin-left:auto" data-close="drawer">✕</button></div>' +
    '<div class="drawer-body">' + bodyHtml + '</div>' +
    '<div class="drawer-foot">' + (footHtml || '') + '</div>';
  $('#drawer').hidden = false;
  $('#drawerMask').hidden = false;
}
function openModal(title, bodyHtml, footHtml) {
  $('#modal').innerHTML =
    '<div class="drawer-head"><div class="drawer-title">' + title + '</div>' +
    '<button class="ico-btn" style="margin-left:auto" data-close="modal">✕</button></div>' +
    '<div class="drawer-body">' + bodyHtml + '</div>' +
    '<div class="drawer-foot">' + (footHtml || '') + '</div>';
  $('#modal').hidden = false;
  $('#modalMask').hidden = false;
}

/* ---------------- 客户详情 ---------------- */
function openCustomer(id) {
  const c = DB.snap.customers.find(x => x.id === Number(id));
  if (!c) return;
  const projs = DB.snap.projects.filter(p => p.customerId === c.id);
  const fls = DB.snap.follows.filter(f => f.customerId === c.id).sort((a, b) => b.at - a.at);
  const idle = daysSince(c.lastFollow);

  const kv = (k, v) => '<div class="k">' + k + '</div><div class="v">' + (v || '—') + '</div>';

  const body =
    '<div class="sec-title">客户档案</div><div class="kv">' +
    kv('客户编号', esc(c.code)) + kv('客户名称', '<b>' + esc(c.name) + '</b>') +
    kv('客户类型', esc(c.ctype)) + kv('客户等级', esc(c.level)) +
    kv('所属区域', esc(c.region) + ' · ' + esc(c.province) + ' · ' + esc(c.city)) +
    kv('所属行业', esc(c.industry)) + kv('决策人', esc(c.decisionMaker) + ' ' + esc(c.contactTitle)) +
    kv('联系人', esc(c.contact)) + kv('联系电话', esc(c.phone)) +
    kv('客户来源', esc(c.source) + ' / ' + esc(c.channel)) +
    kv('合作状态', esc(c.coStatus)) +
    kv('归属', esc(userName(c.owner)) + ' · ' + esc(teamName(c.team))) +
    kv('客户状态', '<span class="tag ' + (c.status === '公海' ? 'gray' : 'blue') + '">' + esc(c.status) + '</span>') +
    kv('预估年采购', money(c.annualAmount)) + kv('已成交', money(c.dealAmount)) +
    kv('首次接触', fmtDate(c.firstContact)) + kv('最近跟进', fmtDate(c.lastFollow)) +
    kv('下次跟进', fmtDate(c.nextFollow)) + kv('跟进次数', String(c.followCount || 0)) +
    kv('距上次跟进', idle === null ? '未跟进' : idle + ' 天') +
    kv('标签', esc(c.tags)) + kv('备注', esc(c.remark)) +
    '</div>' +

    '<div class="sec-title">关联项目（' + projs.length + '）</div>' +
    (projs.length ? '<table><thead><tr><th>项目</th><th>类别</th><th>金额</th><th>考核</th></tr></thead><tbody>' +
      projs.map(p => '<tr data-proj="' + p.id + '"><td>' + esc(p.name) + '</td><td>' + catBadge(p.cat) + '</td>' +
        '<td class="num">' + money(p.bidAmount) + '</td><td>' + commBadge(p) + '</td></tr>').join('') + '</tbody></table>'
      : '<div style="color:var(--txt3);font-size:12.5px">暂无关联项目</div>') +

    '<div class="sec-title">跟进记录（' + fls.length + '）</div>' +
    (fls.length ? '<div class="timeline">' + fls.map(f =>
      '<div class="tl-item"><div><span class="tag gray">' + esc(f.type) + '</span> ' + esc(f.text) + '</div>' +
      '<div class="tl-time">' + esc(userName(f.user)) + ' · ' + fmtTime(f.at) + '</div></div>').join('') + '</div>'
      : '<div style="color:var(--txt3);font-size:12.5px">暂无跟进记录</div>');

  const foot = [];
  if (can('cust.edit')) foot.push('<button class="btn" data-act="custEdit" data-id="' + c.id + '">编辑资料</button>');
  if (can('cust.edit')) foot.push('<button class="btn pri" data-act="custFollow" data-id="' + c.id + '">记录跟进</button>');
  if (can('cust.edit') && c.status !== '公海') foot.push('<button class="btn" data-act="custPool" data-id="' + c.id + '">转入公海</button>');
  if (can('cust.pool') && c.status === '公海') foot.push('<button class="btn" data-act="custClaim" data-id="' + c.id + '">领取客户</button>');
  if (can('cust.del')) foot.push('<button class="btn danger" data-act="custDel" data-id="' + c.id + '">删除</button>');

  openDrawer(esc(c.name), esc(c.code) + ' · ' + esc(c.ctype), body, foot.join(''));
}

/* ---------------- 客户表单 ---------------- */
function custForm(c) {
  c = c || {};
  const sel = (id, label, list, val) => '<div class="field"><label>' + label + '</label><select id="' + id + '">' +
    list.map(o => '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>').join('') +
    '</select></div>';
  const inp = (id, label, val, full, ph) => '<div class="field' + (full ? ' full' : '') + '"><label>' + label + '</label>' +
    '<input id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"></div>';

  const body = '<div class="form-grid">' +
    inp('cName', '客户名称 *', c.name, true, '如：华澜酒店管理集团') +
    inp('cShort', '客户简称', c.shortName) +
    inp('cDecision', '决策人', c.decisionMaker) +
    sel('cType', '客户类型', DB.meta.ctypes, c.ctype || DB.meta.ctypes[0]) +
    sel('cLevel', '客户等级', DB.meta.levels, c.level || DB.meta.levels[2]) +
    sel('cRegion', '所属区域', DB.meta.regions, c.region || DB.meta.regions[0]) +
    inp('cProvince', '省份', c.province) +
    inp('cCity', '城市', c.city) +
    sel('cIndustry', '所属行业', DB.meta.industries, c.industry || DB.meta.industries[0]) +
    sel('cSource', '客户来源', DB.meta.sources, c.source || DB.meta.sources[0]) +
    sel('cChannel', '渠道类型', DB.meta.channels, c.channel || DB.meta.channels[0]) +
    inp('cContact', '联系人', c.contact) +
    inp('cTitle', '职位', c.contactTitle) +
    inp('cPhone', '联系电话', c.phone) +
    inp('cEmail', '邮箱', c.email) +
    sel('cCo', '合作状态', DB.meta.coStatuses, c.coStatus || DB.meta.coStatuses[0]) +
    inp('cAnnual', '预估年采购额', c.annualAmount) +
    inp('cNext', '下次跟进日期', c.nextFollow, false, 'YYYY-MM-DD') +
    inp('cTags', '客户标签', c.tags) +
    inp('cAddr', '详细地址', c.address, true) +
    '<div class="field full"><label>备注</label><textarea id="cRemark" rows="3">' + esc(c.remark || '') + '</textarea></div>' +
    '</div>';

  openModal(c.id ? '编辑客户' : '新建客户', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="custSave" data-id="' + (c.id || '') + '">保存</button>');
}

function custFollowForm(id) {
  const body = '<div class="form-grid">' +
    '<div class="field"><label>跟进方式</label><select id="flType">' +
    ['电话', '拜访', '微信', '邮件'].map(t => '<option>' + t + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>下次跟进日期</label><input id="flNext" placeholder="YYYY-MM-DD"></div>' +
    '<div class="field full"><label>跟进内容 *</label><textarea id="flText" rows="4" placeholder="沟通了什么、客户反馈、下一步动作"></textarea></div>' +
    '</div>';
  openModal('记录跟进', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="custFollowSave" data-id="' + id + '">保存</button>');
}

/* ---------------- 项目详情 / 表单 ---------------- */
function openProject(id) {
  const p = DB.snap.projects.find(x => x.id === Number(id));
  if (!p) return;
  const c = DB.snap.customers.find(x => x.id === p.customerId);
  const logs = (p.logs || []).slice(0, 20);
  const kv = (k, v) => '<div class="k">' + k + '</div><div class="v">' + (v || '—') + '</div>';

  const body = '<div class="sec-title">项目信息</div><div class="kv">' +
    kv('项目编号', esc(p.code)) + kv('项目名称', '<b>' + esc(p.name) + '</b>') +
    kv('所属客户', c ? '<a href="javascript:void(0)" data-cust="' + c.id + '">' + esc(c.name) + '</a>' : '—') +
    kv('项目类别', catBadge(p.cat) + ' <span style="color:var(--txt3);font-size:11.5px">' +
      (catInfo(p.cat).freq ? '每 ' + catInfo(p.cat).freq + ' 天沟通' : '不考核') + '</span>') +
    kv('当前阶段', esc(p.stage)) + kv('投标金额', money(p.bidAmount)) +
    kv('已成交金额', money(p.dealAmount)) + kv('投标时间', fmtDate(p.bidAt)) +
    kv('最近沟通', fmtDate(p.lastContact)) + kv('沟通考核', commBadge(p)) +
    kv('赢单概率', (p.winRate || 0) + '%') +
    kv('负责人', esc(userName(p.owner)) + ' · ' + esc(teamName(p.team))) +
    kv('客户联系人', esc(p.contacts)) + kv('竞争对手', esc(p.competitor)) +
    kv('报备状态', p.approved ? '<span class="tag green">已报备</span>' : '<span class="tag gray">待报备</span>') +
    '</div>' +

    '<div class="sec-title">沟通记录（' + (p.logs || []).length + '）</div>' +
    (logs.length ? '<div class="timeline">' + logs.map(l =>
      '<div class="tl-item"><div>' + esc(l.text) + '</div>' +
      '<div class="tl-time">' + esc(userName(l.user)) + ' · ' + fmtTime(l.at) + '</div></div>').join('') + '</div>'
      : '<div style="color:var(--txt3);font-size:12.5px">暂无沟通记录</div>');

  const foot = [];
  if (can('proj.edit')) foot.push('<button class="btn" data-act="projEdit" data-id="' + p.id + '">编辑项目</button>');
  if (can('proj.edit')) foot.push('<button class="btn pri" data-act="projLog" data-id="' + p.id + '">记沟通</button>');
  if (can('proj.cat')) foot.push('<button class="btn" data-act="projCat" data-id="' + p.id + '">调整类别</button>');
  if (can('proj.approve')) foot.push('<button class="btn" data-act="projApprove" data-id="' + p.id + '" data-val="' + (p.approved ? '0' : '1') + '">' +
    (p.approved ? '取消报备' : '通过报备') + '</button>');

  openDrawer(esc(p.name), esc(p.code) + ' · ' + esc(custName(p.customerId)), body, foot.join(''));
}

function projForm(p) {
  p = p || {};
  const custs = DB.snap.customers.filter(c => c.status !== '公海');
  const body = '<div class="form-grid">' +
    '<div class="field full"><label>项目名称 *</label><input id="prName" value="' + esc(p.name || '') + '" placeholder="如：华澜酒店项目一期"></div>' +
    '<div class="field full"><label>所属客户 *</label><select id="prCust">' +
    custs.map(c => '<option value="' + c.id + '"' + (p.customerId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
    '</select></div>' +
    '<div class="field"><label>当前阶段</label><select id="prStage">' +
    DB.meta.stages.map(s => '<option' + (p.stage === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>投标金额</label><input id="prBid" value="' + esc(p.bidAmount || '') + '" placeholder="0"></div>' +
    '<div class="field"><label>已成交金额</label><input id="prDeal" value="' + esc(p.dealAmount || '') + '" placeholder="0"></div>' +
    '<div class="field"><label>投标时间</label><input id="prBidAt" value="' + esc(p.bidAt || '') + '" placeholder="YYYY-MM-DD"></div>' +
    '<div class="field"><label>客户联系人</label><input id="prContacts" value="' + esc(p.contacts || '') + '"></div>' +
    '<div class="field"><label>竞争对手</label><input id="prComp" value="' + esc(p.competitor || '') + '"></div>' +
    '</div>';
  openModal(p.id ? '编辑项目' : '新建项目', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="projSave" data-id="' + (p.id || '') + '">保存</button>');
}

function projLogForm(id) {
  openModal('记录沟通', '<div class="field"><label>沟通内容 *</label>' +
    '<textarea id="lgText" rows="4" placeholder="本次沟通要点、客户反馈、下一步"></textarea></div>',
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="projLogSave" data-id="' + id + '">保存</button>');
}

function projCatForm(id) {
  const p = DB.snap.projects.find(x => x.id === Number(id));
  const body = '<div class="field"><label>调整项目类别</label><select id="catSel">' +
    Object.keys(DB.meta.cats).map(k => '<option value="' + k + '"' + (p && p.cat === k ? ' selected' : '') + '>' +
      k + ' ' + esc(DB.meta.cats[k].name) + '（' + (DB.meta.cats[k].freq ? '每 ' + DB.meta.cats[k].freq + ' 天沟通' : '不考核') + '）' +
      '</option>').join('') + '</select></div>' +
    '<div style="font-size:12px;color:var(--txt3)">调整后沟通考核周期立即生效；转为 A/B 时会自动回写客户成交金额。</div>';
  openModal('调整类别', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="projCatSave" data-id="' + id + '">确认调整</button>');
}

/* ---------------- 可预见表单 ---------------- */
function foreForm() {
  const custs = DB.snap.customers.filter(c => c.status !== '公海');
  const body = '<div class="form-grid">' +
    '<div class="field full"><label>名称 *</label><input id="foName" placeholder="如：某某酒店储备项目"></div>' +
    '<div class="field full"><label>所属客户 *</label><select id="foCust">' +
    custs.map(c => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>预估金额</label><input id="foAmount" placeholder="0"></div>' +
    '<div class="field"><label>预计月份</label><input id="foMonth" placeholder="YYYY-MM"></div>' +
    '<div class="field"><label>把握度 %</label><input id="foConf" placeholder="60"></div>' +
    '<div class="field"><label>备注</label><input id="foRemark"></div>' +
    '</div>';
  openModal('新增可预见项目', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="foreSave">保存</button>');
}

/* ---------------- 用户表单 ---------------- */
function userForm() {
  const body = '<div class="form-grid">' +
    '<div class="field"><label>姓名 *</label><input id="uName"></div>' +
    '<div class="field"><label>登录名 *</label><input id="uUsername"></div>' +
    '<div class="field"><label>角色</label><select id="uRole">' +
    Object.keys(DB.meta.roles).map(r => '<option value="' + r + '">' + esc(DB.meta.roles[r].name) + '</option>').join('') +
    '</select></div>' +
    '<div class="field"><label>团队</label><select id="uTeam">' +
    DB.snap.teams.map(t => '<option value="' + t.id + '">' + esc(t.name) + '</option>').join('') + '</select></div>' +
    '<div class="field full"><label>初始密码</label><input id="uPwd" placeholder="留空则使用 123456"></div>' +
    '</div>';
  openModal('新增用户', body,
    '<button class="btn" data-close="modal">取消</button>' +
    '<button class="btn pri" data-act="userSave">保存</button>');
}

/* ---------------- 事件 ---------------- */
document.addEventListener('click', async e => {
  const fill = e.target.closest('[data-fill]');
  if (fill) {
    $('#username').value = fill.dataset.fill;
    $('#password').value = '123456';
    $('#username').focus();
    return;
  }

  const closeEl = e.target.closest('[data-close]');
  if (closeEl) {
    if (closeEl.dataset.close === 'drawer') closeDrawer();
    else closeModal();
    return;
  }

  const go = e.target.closest('[data-go]');
  if (go) {
    go_(go.dataset.go);
    return;
  }

  const view = e.target.closest('[data-view]');
  if (view) {
    DB.custView = view.dataset.view;
    render();
    return;
  }

  const cust = e.target.closest('[data-cust]');
  if (cust) {
    openCustomer(cust.dataset.cust);
    return;
  }

  const proj = e.target.closest('[data-proj]');
  if (proj) {
    openProject(proj.dataset.proj);
    return;
  }

  const perm = e.target.closest('[data-perm]');
  if (perm) {
    const [role, key] = perm.dataset.perm.split('|');
    const on = perm.classList.contains('on');
    const ok = await API.act('perm.toggle', { role, key, value: !on });
    if (ok) toast('权限已更新');
    return;
  }

  const act = e.target.closest('[data-act]');
  if (!act) return;
  const a = act.dataset.act;
  const id = act.dataset.id;
  const uid = act.dataset.uid;
  const fore = act.dataset.fore;

  if (a === 'logout') {
    await API.logout();
    DB.snap = null;
    $('#view').innerHTML = '';
    $('#shell').hidden = true;
    $('#login').hidden = false;
    $('#password').value = '';
    return;
  }
  if (a === 'custNew') return custForm(null);
  if (a === 'custEdit') return custForm(DB.snap.customers.find(x => x.id === Number(id)));
  if (a === 'custFollow') return custFollowForm(id);
  if (a === 'projNew') return projForm(null);
  if (a === 'projEdit') return projForm(DB.snap.projects.find(x => x.id === Number(id)));
  if (a === 'projLog') return projLogForm(id);
  if (a === 'projCat') return projCatForm(id);
  if (a === 'foreNew') return foreForm();
  if (a === 'userNew') return userForm();
  if (a === 'toggleBoard') { DB.board = !DB.board; render(); return; }

  if (a === 'custSave') {
    const payload = {
      id: id || 0,
      name: $('#cName').value,
      shortName: $('#cShort').value,
      ctype: $('#cType').value,
      level: $('#cLevel').value,
      region: $('#cRegion').value,
      province: $('#cProvince').value,
      city: $('#cCity').value,
      industry: $('#cIndustry').value,
      source: $('#cSource').value,
      channel: $('#cChannel').value,
      decisionMaker: $('#cDecision').value,
      contact: $('#cContact').value,
      contactTitle: $('#cTitle').value,
      phone: $('#cPhone').value,
      email: $('#cEmail').value,
      address: $('#cAddr').value,
      annualAmount: $('#cAnnual').value,
      coStatus: $('#cCo').value,
      nextFollow: $('#cNext').value,
      tags: $('#cTags').value,
      remark: $('#cRemark').value
    };
    if (await API.act('customer.save', payload)) {
      closeModal();
      toast('已保存');
    }
    return;
  }
  if (a === 'custFollowSave') {
    if (await API.act('customer.follow', {
      id, type: $('#flType').value, text: $('#flText').value, nextAt: $('#flNext').value
    })) { closeModal(); toast('跟进已记录'); }
    return;
  }
  if (a === 'custPool') {
    if (await API.act('customer.toPool', { id })) { closeDrawer(); toast('已转入公海'); }
    return;
  }
  if (a === 'custClaim') {
    if (await API.act('customer.claim', { id })) { closeDrawer(); toast('已领取'); }
    return;
  }
  if (a === 'custDel') {
    if (!confirm('确认删除该客户？其名下项目与跟进记录会一并删除，且不可恢复。')) return;
    if (await API.act('customer.delete', { id })) { closeDrawer(); toast('已删除'); }
    return;
  }
  if (a === 'projSave') {
    const payload = {
      id: id || 0,
      name: $('#prName').value,
      customerId: Number($('#prCust').value),
      stage: $('#prStage').value,
      bidAmount: $('#prBid').value,
      dealAmount: $('#prDeal').value,
      bidAt: $('#prBidAt').value,
      contacts: $('#prContacts').value,
      competitor: $('#prComp').value
    };
    if (await API.act('project.save', payload)) { closeModal(); toast('已保存'); }
    return;
  }
  if (a === 'projLogSave') {
    if (await API.act('project.log', { id, text: $('#lgText').value })) { closeModal(); toast('沟通已记录'); }
    return;
  }
  if (a === 'projCatSave') {
    if (await API.act('project.cat', { id, cat: $('#catSel').value })) { closeModal(); toast('类别已调整'); }
    return;
  }
  if (a === 'projApprove') {
    if (await API.act('project.approve', { id, approved: act.dataset.val === '1' })) {
      closeDrawer();
      toast('报备状态已更新');
    }
    return;
  }
  if (a === 'foreSave') {
    if (await API.act('foresee.save', {
      name: $('#foName').value, customerId: Number($('#foCust').value),
      estAmount: $('#foAmount').value, estMonth: $('#foMonth').value,
      confidence: $('#foConf').value, remark: $('#foRemark').value
    })) { closeModal(); toast('已保存'); }
    return;
  }
  if (a === 'convert') {
    if (!confirm('确认将该可预见项目转为正式项目？')) return;
    if (await API.act('foresee.convert', { id: fore })) toast('已转为项目');
    return;
  }
  if (a === 'resetPerm') {
    if (!confirm('确认将该角色权限恢复为默认配置？')) return;
    if (await API.act('perm.reset', { role: act.dataset.role })) toast('已重置');
    return;
  }
  if (a === 'userSave') {
    if (await API.act('user.save', {
      name: $('#uName').value, username: $('#uUsername').value,
      role: $('#uRole').value, team: Number($('#uTeam').value), password: $('#uPwd').value
    })) { closeModal(); toast('已保存'); }
    return;
  }
  if (a === 'toggleUser') {
    if (await API.act('user.toggle', { id: uid })) toast('状态已更新');
    return;
  }
});

/* 筛选输入 */
document.addEventListener('input', e => {
  if (e.target.id === 'fKw') {
    CUST_FILTER.kw = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const el = $('#fKw');
    if (el) { el.focus(); el.setSelectionRange(pos, pos); }
  }
  if (e.target.id === 'pKw') {
    PROJ_FILTER.kw = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const el = $('#pKw');
    if (el) { el.focus(); el.setSelectionRange(pos, pos); }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'fLevel') { CUST_FILTER.level = e.target.value; render(); }
  if (e.target.id === 'fRegion') { CUST_FILTER.region = e.target.value; render(); }
  if (e.target.id === 'fStatus') { CUST_FILTER.status = e.target.value; render(); }
  if (e.target.id === 'pCat') { PROJ_FILTER.cat = e.target.value; render(); }
});

$('#drawerMask').addEventListener('click', closeDrawer);
$('#modalMask').addEventListener('click', closeModal);

/* ---------------- 登录 / 启动 ---------------- */
function go_(route) {
  DB.route = route;
  if (location.hash !== '#/' + route) location.hash = '#/' + route;
  render();
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#loginBtn');
  const err = $('#loginErr');
  err.textContent = '';
  btn.disabled = true;
  btn.textContent = '登录中…';
  const r = await API.login($('#username').value.trim(), $('#password').value);
  btn.disabled = false;
  btn.textContent = '登 录';
  if (!r.data.ok) {
    err.textContent = r.data.error || '登录失败';
    return;
  }
  await App.reload();
});

window.addEventListener('hashchange', () => {
  const r = (location.hash || '').replace('#/', '');
  if (PAGES[r] && r !== DB.route) {
    DB.route = r;
    render();
  }
});

const App = {
  async reload() {
    const r = await API.bootstrap();
    if (!r.data.ok) {
      $('#shell').hidden = true;
      $('#login').hidden = false;
      return;
    }
    DB.snap = r.data;
    DB.meta = r.data.meta;
    $('#login').hidden = true;
    $('#shell').hidden = false;
    const r2 = (location.hash || '').replace('#/', '');
    if (PAGES[r2]) DB.route = r2;
    render();
  }
};

(async function boot() {
  const r = await API.session();
  if (r.data && r.data.loggedIn) {
    await App.reload();
  } else {
    $('#login').hidden = false;
    $('#shell').hidden = true;
  }
})();
