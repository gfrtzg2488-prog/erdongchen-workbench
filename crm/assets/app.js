/* 启程 CRM · 应用层（登录 / 路由 / 交互 / 表单） */
(function (global) {
  'use strict';

  var esc = UI.esc;

  var NAV = [
    { group: '工作台', items: [
      { key: 'dashboard', name: '工作台', ico: '◎' }
    ] },
    { group: '业务管理', items: [
      { key: 'customers', name: '客户管理', ico: '▤', perm: 'cust.view' },
      { key: 'projects', name: '项目台账', ico: '▦', perm: 'proj.view' },
      { key: 'foreseeables', name: '可预见项目', ico: '◈', perm: 'proj.view' }
    ] },
    { group: '系统设置', items: [
      { key: 'settingsRoles', name: '角色权限', ico: '⚙', perm: 'set.role' },
      { key: 'settingsUsers', name: '账号管理', ico: '☰', perm: 'set.user' }
    ] }
  ];

  var TITLES_MAP = {
    dashboard: '工作台',
    customers: '客户管理',
    projects: '项目台账',
    foreseeables: '可预见项目',
    settingsRoles: '系统设置 / 角色权限',
    settingsUsers: '系统设置 / 账号管理'
  };

  var App = {
    state: {
      route: 'dashboard',
      ui: {
        customer: { tab: 'mine', kw: '', role: '', scale: '', owner: '', idle: '', view: 'tbl', page: 1 },
        project: { cat: '', kw: '', type: '', owner: '', approval: '', view: 'tbl', page: 1 },
        foresight: { stage: '', conf: '', kw: '' }
      }
    },
    _lastHash: null,
    _focusFilter: null,
    form: null,
    _confirmCb: null
  };
  global.App = App;

  /* ── 登录 ──────────────────────────────── */
  function buildLoginList() {
    var box = document.getElementById('loginList');
    if (!box) return;
    box.innerHTML = DB.data.users.map(function (u) {
      var role = DB.ROLES[u.role];
      var isAdmin = u.role === 'admin';
      return '<button class="role-btn" data-login="' + esc(u.id) + '">' +
        '<span class="rb-ava" style="background:' + role.color + '">' + esc(u.name.slice(0, 1)) + '</span>' +
        '<span class="rb-main"><span class="rb-name">' + esc(u.name) + '</span>' +
        '<span class="rb-desc">' + esc(role.name) + ' · ' + esc(u.post) + '</span></span>' +
        '<span class="rb-tag">' + esc(role.short) + '</span>' +
        '</button>';
    }).join('');
  }

  App.login = function (uid) {
    var u = DB.user(uid);
    if (!u) return;
    DB.writeSession(u.id, u.role);
    App.state.ui.customer.tab = u.role === 'sales' ? 'mine' : 'all';
    App.state.ui.customer.page = 1;
    document.getElementById('login').hidden = true;
    document.getElementById('shell').hidden = false;
    var hash = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!hash || !TITLES_MAP[hash]) {
      App.go('dashboard');
    } else {
      App.render();
    }
    UI.toast('已进入：' + u.name + '（' + DB.ROLES[u.role].name + '）', 'ok');
  };

  App.logout = function () {
    DB.clearSession();
    UI.closeDrawer();
    UI.closeModal();
    document.getElementById('shell').hidden = true;
    document.getElementById('login').hidden = false;
    buildLoginList();
    try { location.hash = ''; } catch (e) {}
  };

  function renderUser() {
    var u = DB.me();
    if (!u) return;
    var role = DB.ROLES[u.role];
    var su = document.getElementById('sideUser');
    if (su) {
      su.innerHTML = UI.avatar(u.name, role.color) +
        '<div class="su-main"><div class="su-name">' + esc(u.name) + '</div>' +
        '<div class="su-role">' + esc(role.name) + ' · ' + esc(DB.teamName(u.team)) + '</div></div>' +
        '<button class="su-out" data-act="logout">退出</button>';
    }
    var tu = document.getElementById('topUser');
    if (tu) {
      tu.innerHTML = UI.avatar(u.name, role.color) +
        '<div><div class="tu-name">' + esc(u.name) + '</div>' +
        '<div class="tu-role">' + esc(DB.teamName(u.team)) + '</div></div>';
    }
  }

  /* ── 路由 ──────────────────────────────── */
  App.parse = function () {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var qi = h.indexOf('?');
    var qs = qi >= 0 ? h.slice(qi + 1) : '';
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'dashboard', qs: qs };
  };

  function navPerm(name) {
    var need = null;
    NAV.forEach(function (g) {
      g.items.forEach(function (it) { if (it.key === name) need = it.perm || null; });
    });
    return need;
  }

  App.go = function (name) {
    var h = '#/' + name;
    if (location.hash === h) { App.render(); return; }
    location.hash = h;
  };

  function syncQuery() {
    var h = location.hash || '';
    if (h === App._lastHash) return;
    App._lastHash = h;
    var p = App.parse();
    if (!p.qs) return;
    var o = {};
    p.qs.split('&').forEach(function (kv) {
      if (!kv) return;
      var a = kv.split('=');
      try { o[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); } catch (e) {}
    });
    if (p.name === 'customers') {
      var st = App.state.ui.customer;
      if (o.tab) st.tab = o.tab;
      if (o.idle !== undefined && o.idle !== '') st.idle = o.idle;
      if (o.role) st.role = o.role;
      st.page = 1;
    }
  }

  function renderNav(active) {
    var el = document.getElementById('nav');
    if (!el) return;
    var h = '';
    NAV.forEach(function (g) {
      var items = g.items.filter(function (it) { return !it.perm || DB.can(it.perm); });
      if (!items.length) return;
      h += '<div class="nav-group">' + esc(g.group) + '</div>';
      items.forEach(function (it) {
        h += '<div class="nav-item' + (it.key === active ? ' active' : '') + '" data-go="' + esc(it.key) + '">' +
          '<span class="ni-ico">' + it.ico + '</span>' + esc(it.name) + '</div>';
      });
    });
    el.innerHTML = h;
  }

  App.render = function () {
    if (!DB.session) {
      document.getElementById('login').hidden = false;
      document.getElementById('shell').hidden = true;
      buildLoginList();
      return;
    }
    document.getElementById('login').hidden = true;
    document.getElementById('shell').hidden = false;

    var p = App.parse();
    var name = p.name;
    if (!TITLES_MAP[name]) name = 'dashboard';
    var need = navPerm(name);
    if (need && !DB.can(need)) {
      UI.toast('当前角色没有该模块权限', 'bad');
      name = 'dashboard';
      try { location.hash = '#/dashboard'; } catch (e) {}
    }

    syncQuery();

    if (UI.isDrawerOpen()) UI.closeDrawer();
    if (UI.isModalOpen()) UI.closeModal();

    App.state.route = name;
    renderNav(name);
    renderUser();

    var crumb = document.getElementById('crumb');
    if (crumb) {
      var parts = TITLES_MAP[name].split(' / ');
      crumb.innerHTML = parts.length > 1
        ? esc(parts[0]) + ' / <b>' + esc(parts[1]) + '</b>'
        : '<b>' + esc(parts[0]) + '</b>';
    }

    var view = document.getElementById('view');
    try {
      view.innerHTML = Pages[name] ? Pages[name]() : errBox(new Error('未找到页面：' + name));
    } catch (err) {
      if (global.console) console.error(err);
      view.innerHTML = errBox(err);
    }

    if (App._focusFilter) {
      var f = view.querySelector('[data-filter="' + App._focusFilter + '"]');
      App._focusFilter = null;
      if (f && f.focus) {
        f.focus();
        try { var v = f.value; f.setSelectionRange(v.length, v.length); } catch (e) {}
      }
    }
    var sb = document.querySelector('.sidebar');
    if (sb) sb.classList.remove('open');
  };

  function errBox(err) {
    return '<div class="card"><div class="card-body">' +
      '<h3 style="font-size:14px;color:#d63031;margin-bottom:6px">页面渲染出错</h3>' +
      '<pre class="small" style="white-space:pre-wrap;color:#59647a;margin:0 0 10px">' +
      esc(err && (err.stack || err.message) || String(err)) + '</pre>' +
      '<button class="btn" data-go="dashboard">返回工作台</button></div></div>';
  }

  /* ── 表单构件 ──────────────────────────── */
  function F(label, inner, opts) {
    opts = opts || {};
    var cls = 'field' + (opts.wide ? ' wide' : '') + (opts.c2 ? ' c2w' : '');
    return '<div class="' + cls + '"><label>' + esc(label) +
      (opts.req ? '<span class="req">*</span>' : '') + '</label>' + inner +
      (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') + '</div>';
  }
  function I(name, val, type, ph) {
    return '<input type="' + (type || 'text') + '" data-f="' + name + '" value="' + esc(val === undefined || val === null ? '' : val) +
      '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>';
  }
  function S(name, opts, val) {
    var h = '<select data-f="' + name + '">';
    opts.forEach(function (o) {
      var v = (o && o.value !== undefined) ? o.value : o;
      var t = (o && o.text !== undefined) ? o.text : o;
      h += '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(t) + '</option>';
    });
    return h + '</select>';
  }
  function T(name, val, ph) {
    return '<textarea data-f="' + name + '" placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea>';
  }
  function sectionForm(title, inner) {
    return '<div class="form-sec"><h4>' + esc(title) + '</h4><div class="grid-f">' + inner + '</div></div>';
  }
  function info(label, val, cls) {
    return '<div class="info"><div class="i-label">' + esc(label) + '</div>' +
      '<div class="i-val' + (cls ? ' ' + cls : '') + '">' + (val === '' || val === null || val === undefined ? '—' : val) + '</div></div>';
  }

  function readForm() {
    var o = {};
    var nodes = document.querySelectorAll('#modal [data-f]');
    for (var i = 0; i < nodes.length; i++) o[nodes[i].getAttribute('data-f')] = nodes[i].value;
    return o;
  }

  function userOpts() {
    var me = DB.me();
    if (DB.scope() !== 'self') return DB.data.users.map(function (u) { return { value: u.id, text: u.name }; });
    return me ? [{ value: me.id, text: me.name }] : DB.data.users.map(function (u) { return { value: u.id, text: u.name }; });
  }

  /* ── 客户表单 ──────────────────────────── */
  function customerForm(id) {
    var c = id ? DB.customer(id) : null;
    var d = c || {
      name: '', code: '', role: DB.ROLE_LIST[0], industry: DB.INDUSTRIES[0], scale: '中型',
      tier: '普通客户', province: '', city: '', address: '', nature: DB.NATURES[0],
      products: '', contact: '', title: DB.TITLES[0], phone: '', decision: '决策人', blood: '中',
      intent: '中', amount: '', dealAmount: '', source: DB.SOURCES[0], owner: '', team: 't1',
      collaborators: [], status: '跟进中', approval: '待审批',
      lastFollow: '', nextFollow: '', remark: '',
      contacts: [{ name: '', title: DB.TITLES[0], phone: '', decision: '决策人', blood: '中' }]
    };
    var me = DB.me();
    var ownerDefault = c ? d.owner : (me ? me.id : 'u3');

    var html = '';
    html += sectionForm('客户基本信息',
      F('客户名称', I('name', d.name, 'text', '请输入客户全称'), { req: true, c2: true }) +
      F('客户编号', I('code', d.code, 'text', '保存后自动生成')) +
      F('渠道角色', S('role', DB.ROLE_LIST, d.role)) +
      F('所属行业', S('industry', DB.INDUSTRIES, d.industry)) +
      F('客户规模', S('scale', DB.SCALES, d.scale)) +
      F('客户分层', S('tier', DB.TIERS, d.tier))
    );

    html += sectionForm('地区与单位信息',
      F('所在省份', I('province', d.province, 'text', '如 江苏省')) +
      F('所在城市', I('city', d.city, 'text', '如 南京市')) +
      F('单位性质', S('nature', DB.NATURES, d.nature)) +
      F('详细地址', I('address', d.address), { wide: true }) +
      F('主营产品', I('products', d.products, 'text', '客户主营 / 采购品类'), { c2: true })
    );

    html += sectionForm('联系与决策链',
      F('关键联系人', I('contact', d.contact)) +
      F('联系人职务', S('title', DB.TITLES, d.title)) +
      F('联系电话', I('phone', d.phone, 'text', '请填写脱敏号码')) +
      F('决策角色', S('decision', DB.DECISION, d.decision)) +
      F('关系紧密度', S('blood', DB.BLOOD, d.blood)) +
      F('合作意向', S('intent', DB.INTENTS, d.intent))
    );

    html += '<div class="form-sec"><h4>联系人列表</h4><div id="contactList">' +
      (d.contacts || []).map(contactRow).join('') + '</div>' +
      '<button type="button" class="add-row mt8" data-act="addContact">+ 添加联系人</button></div>';

    html += sectionForm('合作与金额',
      F('预计年采购额(万)', I('amount', d.amount, 'number')) +
      F('历史成交额(万)', I('dealAmount', d.dealAmount, 'number')) +
      F('客户来源', S('source', DB.SOURCES, d.source))
    );

    html += sectionForm('归属与状态',
      F('负责人', S('owner', userOpts(), ownerDefault), { req: true }) +
      F('所属团队', S('team', DB.data.teams.map(function (t) { return { value: t.id, text: t.name }; }), d.team)) +
      F('客户状态', S('status', DB.STATUS, d.status)) +
      F('审批状态', DB.can('cust.approve') ? S('approval', DB.APPROVAL, d.approval) : '<input value="' + esc(d.approval) + '" disabled>', { hint: '审批由管理权限操作' }) +
      F('最近跟进', I('lastFollow', d.lastFollow, 'date')) +
      F('下次跟进', I('nextFollow', d.nextFollow, 'date'))
    );

    html += sectionForm('备注', F('备注说明', T('remark', d.remark, '补充说明、决策链情况、风险点等'), { wide: true }));

    App.form = { kind: 'customer', id: id || null };
    UI.modal(html, {
      title: id ? '编辑客户 · ' + d.name : '新增客户',
      save: 'customer',
      saveText: '保存客户',
      foot: '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn btn-primary" data-save="customer">保存客户</button>'
    });
  }

  function contactRow(ct) {
    ct = ct || { name: '', title: DB.TITLES[0], phone: '', decision: '决策人', blood: '中' };
    return '<div class="contact-row" data-crow>' +
      '<input data-cf="name" placeholder="姓名" value="' + esc(ct.name) + '">' +
      '<input data-cf="title" placeholder="职务" value="' + esc(ct.title) + '">' +
      '<input data-cf="phone" placeholder="电话（脱敏）" value="' + esc(ct.phone) + '">' +
      S2('decision', DB.DECISION, ct.decision) +
      S2('blood', DB.BLOOD, ct.blood) +
      '<button type="button" class="del-x" data-act="delContact" title="删除">×</button>' +
      '</div>';
  }
  function S2(name, opts, val) {
    return '<select data-cf="' + name + '">' + opts.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('') + '</select>';
  }

  function readContacts() {
    var rows = document.querySelectorAll('#contactList [data-crow]');
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var o = {};
      var fs = rows[i].querySelectorAll('[data-cf]');
      for (var j = 0; j < fs.length; j++) o[fs[j].getAttribute('data-cf')] = fs[j].value.trim();
      if (o.name) out.push(o);
    }
    return out;
  }

  function saveCustomer() {
    var f = readForm();
    if (!f.name) { UI.toast('请填写客户名称', 'bad'); return; }
    var contacts = readContacts();
    var id = App.form ? App.form.id : null;
    var owner = f.owner || (DB.me() ? DB.me().id : 'u3');
    var ownerUser = DB.user(owner);
    var payload = {
      name: f.name, role: f.role, industry: f.industry, scale: f.scale, tier: f.tier,
      province: f.province, city: f.city, address: f.address, nature: f.nature, products: f.products,
      contact: f.contact || (contacts[0] ? contacts[0].name : ''),
      title: f.title, phone: f.phone, decision: f.decision, blood: f.blood, intent: f.intent,
      amount: +f.amount || 0, dealAmount: +f.dealAmount || 0, source: f.source,
      owner: owner, team: ownerUser ? ownerUser.team : f.team,
      status: f.status, approval: DB.can('cust.approve') ? f.approval : (id && DB.customer(id) ? DB.customer(id).approval : '待审批'),
      lastFollow: f.lastFollow || '', nextFollow: f.nextFollow || '', remark: f.remark,
      contacts: contacts.length ? contacts : (DB.mainContact({ contacts: [] }) ? [] : [])
    };

    if (id) {
      var c = DB.customer(id);
      if (c) {
        Object.keys(payload).forEach(function (k) { c[k] = payload[k]; });
      }
      DB.save();
      UI.closeModal();
      UI.toast('客户资料已更新', 'ok');
      App.render();
      App.openCustomer(id);
    } else {
      payload.id = DB.nextId('c');
      payload.code = f.code || ('K' + String(1000 + DB.data.customers.length + 1));
      payload.createdAt = DB.today();
      payload.collaborators = [];
      DB.data.customers.unshift(payload);
      DB.save();
      UI.closeModal();
      UI.toast('客户已创建，等待审批', 'ok');
      App.render();
    }
  }

  /* ── 客户详情抽屉 ──────────────────────── */
  App.openCustomer = function (id) {
    var c = DB.customer(id);
    if (!c) return;
    var ct = DB.mainContact(c);
    var projs = DB.projectsOf(c.id);
    var fores = DB.foreseeOf(c.id);
    var follows = DB.followsOf(c.id);
    var idle = DB.idleDays(c);

    var head = '<div class="drawer-head"><div>' +
      '<div class="dh-title">' + esc(c.name) + '</div>' +
      '<div class="dh-sub">' + UI.badge(c.code, 'line') + UI.statusBadge(c.status) +
      UI.apprBadge(c.approval) + UI.badge(c.tier, 'brand') + UI.badge(c.role, 'line') + '</div></div>' +
      '<button class="dh-close" data-close-drawer="1" aria-label="关闭">×</button></div>';

    var body = '<div class="drawer-body">';

    body += '<div class="sec"><div class="sec-head"><h4>客户档案（登记表字段）</h4></div><div class="sec-body">' +
      '<div class="info-grid">' +
      info('客户编号', esc(c.code)) + info('客户名称', esc(c.name), 'strong') + info('渠道角色', esc(c.role)) +
      info('所属行业', esc(c.industry)) + info('客户规模', esc(c.scale)) + info('客户分层', esc(c.tier)) +
      info('所在省份', esc(c.province)) + info('所在城市', esc(c.city)) + info('单位性质', esc(c.nature)) +
      info('详细地址', esc(c.address)) + info('主营产品', esc(c.products)) + info('客户来源', esc(c.source)) +
      info('预计年采购额', esc(UI.money(c.amount)), 'mono') + info('历史成交额', esc(UI.money(c.dealAmount)), 'mono') +
      info('合作意向', esc(c.intent)) +
      info('负责人', esc(DB.userName(c.owner))) + info('所属团队', esc(DB.teamName(c.team))) +
      info('协同人', esc((c.collaborators || []).map(function (u) { return DB.userName(u); }).join('、') || '—')) +
      info('最近跟进', esc(UI.fmtDate(c.lastFollow))) + info('下次跟进', UI.dueLabel(c.nextFollow)) +
      info('未跟进天数', idle === null ? '—' : idle + ' 天') +
      info('建档日期', esc(UI.fmtDate(c.createdAt))) + info('客户状态', esc(c.status)) + info('审批状态', esc(c.approval)) +
      '</div>' +
      (c.remark ? '<div class="mt12 small muted">备注：' + esc(c.remark) + '</div>' : '') +
      '</div></div>';

    body += '<div class="sec"><div class="sec-head"><h4>决策链 / 联系人</h4>' +
      '<span class="sh-act"><button class="btn btn-sm" data-act="editCustomer" data-id="' + esc(c.id) + '">编辑</button></span></div>' +
      '<div class="sec-body"><div class="info-grid">' +
      (c.contacts && c.contacts.length ? c.contacts.map(function (p) {
        return info(p.name + ' · ' + (p.decision || '—'), esc(p.title || '—') + '<div class="small muted">' + esc(p.phone || '') + ' · 关系' + esc(p.blood || '—') + '</div>');
      }).join('') : info('联系人', esc(ct ? ct.name : '—') + ' / ' + esc(ct ? ct.phone : ''))) +
      '</div></div></div>';

    body += '<div class="sec"><div class="sec-head"><h4>关联项目</h4>' +
      '<span class="sh-act">' + (DB.can('proj.edit') ? '<button class="btn btn-sm" data-act="newProject" data-cust="' + esc(c.id) + '">+ 项目报备</button>' : '') + '</span></div>' +
      '<div class="sec-body">';
    if (!projs.length && !fores.length) {
      body += '<div class="tl-empty">暂无关联项目</div>';
    } else {
      projs.forEach(function (p) {
        body += '<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px dashed #eef1f6">' +
          '<div><div style="font-weight:600;font-size:13px">' + esc(p.name) + '</div>' +
          '<div class="small muted">' + esc(p.type) + ' · ' + esc(UI.money(p.amount)) + ' · ' + esc(DB.userName(p.owner)) + '</div></div>' +
          '<div class="row">' + UI.catBadge(p.cat) + UI.commBadge(p) +
          '<button class="btn btn-sm" data-act="openProject" data-id="' + esc(p.id) + '">详情</button></div></div>';
      });
      fores.forEach(function (f) {
        body += '<div class="row" style="justify-content:space-between;padding:7px 0">' +
          '<div><div style="font-weight:600;font-size:13px">' + esc(f.name) + '</div>' +
          '<div class="small muted">可预见 · ' + esc(f.stage) + ' · ' + esc(UI.fmtDate(f.expectAt)) + '</div></div>' +
          '<button class="btn btn-sm" data-act="openForesee" data-id="' + esc(f.id) + '">详情</button></div>';
      });
    }
    body += '</div></div>';

    body += '<div class="sec"><div class="sec-head"><h4>跟进记录</h4>' +
      '<span class="sh-act"><button class="btn btn-sm btn-primary" data-act="addFollow" data-id="' + esc(c.id) + '">+ 记跟进</button></span></div>' +
      '<div class="sec-body"><div class="timeline">';
    if (!follows.length) {
      body += '<div class="tl-empty">暂无跟进记录</div>';
    } else {
      follows.forEach(function (f) {
        body += '<div class="tl-item"><div class="tl-head">' +
          '<span class="tl-who">' + esc(DB.userName(f.by)) + '</span>' +
          UI.badge(f.way, 'line') +
          '<span class="tl-time">' + esc(UI.fmtDate(f.at)) + '</span></div>' +
          '<div class="tl-text">' + esc(f.content) + '</div>' +
          (f.nextAt ? '<div class="small muted">下次跟进：' + esc(UI.fmtDate(f.nextAt)) + '</div>' : '') +
          '</div>';
      });
    }
    body += '</div></div></div>';
    body += '</div>';

    var foot = '<div class="drawer-foot">' +
      '<button class="btn btn-primary" data-act="addFollow" data-id="' + esc(c.id) + '">记录跟进</button>' +
      (DB.can('cust.approve') && c.approval === '待审批'
        ? '<button class="btn" data-act="approveCustomer" data-id="' + esc(c.id) + '" data-to="已通过">审批通过</button>' +
          '<button class="btn btn-danger" data-act="approveCustomer" data-id="' + esc(c.id) + '" data-to="已驳回">审批驳回</button>'
        : '') +
      '<div class="df-right">' +
      (c.status === '公海'
        ? (DB.can('cust.pool') ? '<button class="btn" data-act="claimCustomer" data-id="' + esc(c.id) + '">领取到我的客户</button>' : '')
        : (DB.can('cust.edit') ? '<button class="btn" data-act="transferCustomer" data-id="' + esc(c.id) + '">转移负责人</button>' : '')) +
      (DB.can('cust.del') ? '<button class="btn btn-danger" data-act="delCustomer" data-id="' + esc(c.id) + '">删除</button>' : '') +
      '</div></div>';

    UI.drawer(head + body + foot);
  };

  /* ── 跟进 ──────────────────────────────── */
  function followForm(cid) {
    var c = DB.customer(cid);
    if (!c) return;
    var html = '<div class="grid-f c2">' +
      F('客户', '<input value="' + esc(c.name) + '" disabled>') +
      F('跟进方式', S('way', DB.WAYS, '电话')) +
      F('跟进日期', I('at', DB.today(), 'date')) +
      F('下次跟进', I('nextAt', DB.addDays(7), 'date')) +
      F('跟进内容', T('content', '', '沟通要点、客户反馈、下一步动作'), { wide: true, req: true }) +
      '</div>';
    App.form = { kind: 'follow', id: cid };
    UI.modal(html, {
      title: '记录跟进 · ' + c.name, size: 'sm', save: 'follow', saveText: '保存跟进',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="follow">保存跟进</button>'
    });
  }

  function saveFollow() {
    var f = readForm();
    if (!f.content) { UI.toast('请填写跟进内容', 'bad'); return; }
    var cid = App.form.id;
    var c = DB.customer(cid);
    var me = DB.me();
    DB.data.follows.unshift({
      id: DB.nextId('fl'), customerId: cid, at: f.at || DB.today(),
      by: me ? me.id : 'u3', way: f.way, content: f.content, nextAt: f.nextAt || ''
    });
    if (c) {
      c.lastFollow = f.at || DB.today();
      if (f.nextAt) c.nextFollow = f.nextAt;
    }
    DB.save();
    UI.closeModal();
    UI.toast('跟进记录已保存', 'ok');
    App.render();
    App.openCustomer(cid);
  }

  /* ── 转移 / 公海 / 审批 / 删除 ─────────── */
  function transferForm(cid) {
    var c = DB.customer(cid);
    if (!c) return;
    var html = '<div class="grid-f c2">' +
      F('客户', '<input value="' + esc(c.name) + '" disabled>') +
      F('当前负责人', '<input value="' + esc(DB.userName(c.owner)) + '" disabled>') +
      F('转移给', S('owner', userOpts(), c.owner), { req: true }) +
      F('转移说明', T('reason', '', '说明转移原因，便于交接'), { wide: true }) +
      '</div>';
    App.form = { kind: 'transfer', id: cid };
    UI.modal(html, {
      title: '转移客户负责人', size: 'sm', save: 'transfer',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="transfer">确认转移</button>'
    });
  }

  function saveTransfer() {
    var f = readForm();
    var c = DB.customer(App.form.id);
    if (!c) return;
    var u = DB.user(f.owner);
    if (!u) { UI.toast('请选择负责人', 'bad'); return; }
    c.owner = u.id;
    c.team = u.team;
    if (f.reason) {
      DB.data.follows.unshift({
        id: DB.nextId('fl'), customerId: c.id, at: DB.today(),
        by: DB.me() ? DB.me().id : 'u1', way: '其他',
        content: '客户转移：' + DB.userName(c.owner) + '。' + f.reason, nextAt: ''
      });
    }
    DB.save();
    UI.closeModal();
    UI.toast('已转移给 ' + u.name, 'ok');
    App.render();
  }

  function approveCustomer(cid, to) {
    var c = DB.customer(cid);
    if (!c) return;
    c.approval = to;
    DB.save();
    UI.toast('客户审批已' + (to === '已通过' ? '通过' : '驳回'), to === '已通过' ? 'ok' : 'bad');
    App.render();
    App.openCustomer(cid);
  }

  function toPool(cid) {
    var c = DB.customer(cid);
    if (!c) return;
    c.status = '公海';
    c.owner = '';
    DB.save();
    UI.closeModal();
    UI.toast('已退回公海', 'ok');
    App.render();
  }

  function claimCustomer(cid) {
    var c = DB.customer(cid);
    var me = DB.me();
    if (!c || !me) return;
    c.owner = me.id;
    c.team = me.team;
    c.status = '跟进中';
    if (!c.approval || c.approval === '已驳回') c.approval = '待审批';
    DB.save();
    UI.toast('已领取，客户已归属到你名下', 'ok');
    App.render();
    App.openCustomer(cid);
  }

  function delCustomer(cid) {
    var c = DB.customer(cid);
    if (!c) return;
    confirmBox('删除客户', '确认删除客户「' + c.name + '」？关联的跟进记录会一并移除，操作不可撤销。', function () {
      DB.data.customers = DB.data.customers.filter(function (x) { return x.id !== cid; });
      DB.data.follows = DB.data.follows.filter(function (x) { return x.customerId !== cid; });
      DB.save();
      UI.closeDrawer();
      UI.toast('客户已删除', 'ok');
      App.render();
    });
  }

  /* ── 项目 ──────────────────────────────── */
  function projForm(id, custId) {
    var p = id ? DB.project(id) : null;
    var cs = DB.data.customers.filter(function (c) { return DB.inScope(c.owner) && c.status !== '公海'; });
    var d = p || {
      name: '', customerId: custId || (cs[0] ? cs[0].id : ''), cat: 'C', type: DB.PTYPES[0],
      amount: '', province: '', city: '', address: '', bidAt: '', reportAt: DB.today(),
      renewAt: '', approval: '待审批', owner: DB.me() ? DB.me().id : 'u3'
    };
    var html = '<div class="grid-f">' +
      F('项目名称', I('name', d.name, 'text', '如 ××项目机电安装'), { req: true, c2: true }) +
      F('所属客户', S('customerId', cs.map(function (c) { return { value: c.id, text: c.name }; }), d.customerId), { req: true }) +
      F('项目类别', S('cat', DB.CAT_KEYS.map(function (k) { return { value: k, text: k + ' ' + DB.catName(k) }; }), d.cat), { hint: '类别决定沟通频次' }) +
      F('业务类型', S('type', DB.PTYPES, d.type)) +
      F('项目金额(万)', I('amount', d.amount, 'number')) +
      F('报备日期', I('reportAt', d.reportAt, 'date')) +
      F('预计投标日', I('bidAt', d.bidAt, 'date')) +
      F('报备有效期至', I('renewAt', d.renewAt, 'date')) +
      F('所在省份', I('province', d.province)) +
      F('所在城市', I('city', d.city)) +
      F('项目地址', I('address', d.address), { c2: true }) +
      F('负责人', S('owner', userOpts(), d.owner)) +
      F('审批状态', DB.can('proj.approve') ? S('approval', DB.APPROVAL, d.approval) : '<input value="' + esc(d.approval) + '" disabled>') +
      '</div>';
    App.form = { kind: 'project', id: id || null };
    UI.modal(html, {
      title: id ? '编辑项目 · ' + d.name : '新增项目报备',
      save: 'project', saveText: '保存报备',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="project">保存报备</button>'
    });
  }

  function saveProject() {
    var f = readForm();
    if (!f.name) { UI.toast('请填写项目名称', 'bad'); return; }
    if (!f.customerId) { UI.toast('请选择所属客户', 'bad'); return; }
    var id = App.form ? App.form.id : null;
    var ownerUser = DB.user(f.owner);
    var payload = {
      name: f.name, customerId: f.customerId, cat: f.cat, type: f.type,
      amount: +f.amount || 0, province: f.province, city: f.city, address: f.address,
      bidAt: f.bidAt, reportAt: f.reportAt, renewAt: f.renewAt,
      approval: DB.can('proj.approve') ? f.approval : (id && DB.project(id) ? DB.project(id).approval : '待审批'),
      owner: f.owner, team: ownerUser ? ownerUser.team : 't1'
    };
    if (id) {
      var p = DB.project(id);
      if (p) {
        Object.keys(payload).forEach(function (k) { p[k] = payload[k]; });
      }
      DB.save();
      UI.closeModal();
      UI.toast('项目已更新', 'ok');
      App.render();
      App.openProject(id);
    } else {
      payload.id = DB.nextId('p');
      payload.lastContact = DB.today();
      payload.createdAt = DB.today();
      payload.logs = [{ at: DB.today(), by: payload.owner, cat: payload.cat, text: '项目报备提交，等待审批。' }];
      DB.data.projects.unshift(payload);
      DB.save();
      UI.closeModal();
      UI.toast('项目报备已提交', 'ok');
      App.render();
    }
  }

  App.openProject = function (id) {
    var p = DB.project(id);
    if (!p) return;
    var c = DB.customer(p.customerId);
    var meta = DB.cat(p.cat);
    var logs = (p.logs || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });

    var head = '<div class="drawer-head"><div>' +
      '<div class="dh-title">' + esc(p.name) + '</div>' +
      '<div class="dh-sub">' + UI.catBadge(p.cat) + UI.apprBadge(p.approval) +
      UI.badge(p.type, 'line') + UI.badge(UI.money(p.amount), 'muted') + '</div></div>' +
      '<button class="dh-close" data-close-drawer="1" aria-label="关闭">×</button></div>';

    var body = '<div class="drawer-body">';
    body += '<div class="sec"><div class="sec-head"><h4>项目报备信息</h4></div><div class="sec-body"><div class="info-grid">' +
      info('所属客户', '<a data-cust="' + esc(p.customerId) + '" style="cursor:pointer">' + esc(c ? c.name : '—') + '</a>', 'strong') +
      info('项目类别', esc(p.cat + ' ' + DB.catName(p.cat))) +
      info('业务类型', esc(p.type)) +
      info('项目金额', esc(UI.money(p.amount)), 'mono') +
      info('所在省份', esc(p.province)) + info('所在城市', esc(p.city)) +
      info('项目地址', esc(p.address), 'strong') +
      info('报备日期', esc(UI.fmtDate(p.reportAt))) +
      info('预计投标日', esc(UI.fmtDate(p.bidAt))) +
      info('报备有效期', esc(UI.fmtDate(p.renewAt))) +
      info('负责人', esc(DB.userName(p.owner))) +
      info('所属团队', esc(DB.teamName(p.team))) +
      '</div></div></div>';

    body += '<div class="sec"><div class="sec-head"><h4>沟通时效（按类别考核）</h4>' +
      '<span class="sh-act">' + (DB.can('proj.cat') ? '<button class="btn btn-sm" data-act="catProject" data-id="' + esc(p.id) + '">调整类别</button>' : '') + '</span></div>' +
      '<div class="sec-body"><div class="info-grid">' +
      info('考核频次', meta && meta.freq ? '每 ' + meta.freq + ' 天' : '不考核') +
      info('末次沟通', esc(UI.fmtDate(p.lastContact))) +
      info('应沟通日', esc(UI.fmtDate(DB.commDue(p)))) +
      info('时效状态', UI.commBadge(p)) +
      info('类别说明', esc(meta ? meta.desc : '—')) +
      '</div></div></div>';

    body += '<div class="sec"><div class="sec-head"><h4>沟通记录</h4>' +
      '<span class="sh-act"><button class="btn btn-sm btn-primary" data-act="addLog" data-id="' + esc(p.id) + '">+ 记录沟通</button></span></div>' +
      '<div class="sec-body"><div class="timeline">';
    if (!logs.length) {
      body += '<div class="tl-empty">暂无沟通记录</div>';
    } else {
      logs.forEach(function (l) {
        body += '<div class="tl-item"><div class="tl-head">' +
          '<span class="tl-who">' + esc(DB.userName(l.by)) + '</span>' +
          (l.cat ? UI.catBadge(l.cat) : '') +
          '<span class="tl-time">' + esc(UI.fmtDate(l.at)) + '</span></div>' +
          '<div class="tl-text">' + esc(l.text) + '</div></div>';
      });
    }
    body += '</div></div></div></div>';

    var foot = '<div class="drawer-foot">' +
      '<button class="btn btn-primary" data-act="addLog" data-id="' + esc(p.id) + '">记录沟通</button>' +
      (DB.can('proj.approve') && p.approval === '待审批'
        ? '<button class="btn" data-act="approveProject" data-id="' + esc(p.id) + '" data-to="已通过">审批通过</button>' +
          '<button class="btn btn-danger" data-act="approveProject" data-id="' + esc(p.id) + '" data-to="已驳回">驳回</button>'
        : '') +
      '<div class="df-right">' +
      (DB.can('proj.edit') ? '<button class="btn" data-act="editProject" data-id="' + esc(p.id) + '">编辑</button>' : '') +
      '</div></div>';

    UI.drawer(head + body + foot);
  };

  function logForm(pid) {
    var p = DB.project(pid);
    if (!p) return;
    var html = '<div class="grid-f">' +
      F('项目', '<input value="' + esc(p.name) + '" disabled>', { c2: true }) +
      F('当前类别', S('cat', DB.CAT_KEYS.map(function (k) { return { value: k, text: k + ' ' + DB.catName(k) }; }), p.cat)) +
      F('沟通日期', I('at', DB.today(), 'date')) +
      F('沟通方式', S('way', DB.WAYS, '电话')) +
      F('沟通内容', T('text', '', '客户反馈、项目进度、下一步动作'), { wide: true, req: true }) +
      '</div>';
    App.form = { kind: 'log', id: pid };
    UI.modal(html, {
      title: '记录沟通 · ' + p.name, save: 'log', saveText: '保存记录',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="log">保存记录</button>'
    });
  }

  function saveLog() {
    var f = readForm();
    if (!f.text) { UI.toast('请填写沟通内容', 'bad'); return; }
    var p = DB.project(App.form.id);
    if (!p) return;
    var me = DB.me();
    p.logs = p.logs || [];
    p.logs.push({ at: f.at || DB.today(), by: me ? me.id : 'u3', cat: f.cat, text: f.text });
    p.lastContact = f.at || DB.today();
    if (f.cat && DB.can('proj.cat')) p.cat = f.cat;
    DB.save();
    UI.closeModal();
    UI.toast('沟通记录已保存', 'ok');
    App.render();
    App.openProject(p.id);
  }

  function catForm(pid) {
    var p = DB.project(pid);
    if (!p) return;
    var html = '<div class="grid-f c2">' +
      F('项目', '<input value="' + esc(p.name) + '" disabled>') +
      F('项目类别', S('cat', DB.CAT_KEYS.map(function (k) { return { value: k, text: k + ' ' + DB.catName(k) }; }), p.cat)) +
      F('调整说明', T('reason', '', '说明调整原因'), { wide: true }) +
      '</div>';
    App.form = { kind: 'cat', id: pid };
    UI.modal(html, {
      title: '调整项目类别', size: 'sm', save: 'cat',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="cat">确认调整</button>'
    });
  }

  function saveCat() {
    var f = readForm();
    var p = DB.project(App.form.id);
    if (!p) return;
    var old = p.cat;
    p.cat = f.cat;
    p.logs = p.logs || [];
    p.logs.push({
      at: DB.today(), by: DB.me() ? DB.me().id : 'u1', cat: f.cat,
      text: '项目类别由 ' + old + ' ' + DB.catName(old) + ' 调整为 ' + f.cat + ' ' + DB.catName(f.cat) +
        (f.reason ? '。原因：' + f.reason : '')
    });
    DB.save();
    UI.closeModal();
    UI.toast('类别已调整为 ' + DB.catName(f.cat), 'ok');
    App.render();
    App.openProject(p.id);
  }

  function approveProject(pid, to) {
    var p = DB.project(pid);
    if (!p) return;
    p.approval = to;
    p.logs = p.logs || [];
    p.logs.push({
      at: DB.today(), by: DB.me() ? DB.me().id : 'u1',
      text: '项目报备审批' + (to === '已通过' ? '通过。' : '驳回，需补充材料后重新报备。')
    });
    DB.save();
    UI.toast('项目审批已' + (to === '已通过' ? '通过' : '驳回'), to === '已通过' ? 'ok' : 'bad');
    App.render();
    App.openProject(pid);
  }

  /* ── 可预见项目 ────────────────────────── */
  function foreseeForm(id) {
    var f = id ? DB.foresee(id) : null;
    var cs = DB.data.customers.filter(function (c) { return DB.inScope(c.owner) && c.status !== '公海'; });
    var d = f || {
      name: '', customerId: cs[0] ? cs[0].id : '', type: DB.PTYPES[0], amount: '',
      stage: '线索', expectAt: '', confidence: '中', note: '', owner: DB.me() ? DB.me().id : 'u3'
    };
    var html = '<div class="grid-f">' +
      F('项目名称', I('name', d.name), { req: true, c2: true }) +
      F('所属客户', S('customerId', cs.map(function (c) { return { value: c.id, text: c.name }; }), d.customerId)) +
      F('业务类型', S('type', DB.PTYPES, d.type)) +
      F('预计金额(万)', I('amount', d.amount, 'number')) +
      F('阶段', S('stage', DB.STAGES, d.stage)) +
      F('置信度', S('confidence', DB.FCONF, d.confidence)) +
      F('预计招标时间', I('expectAt', d.expectAt, 'date')) +
      F('负责人', S('owner', userOpts(), d.owner)) +
      F('备注', T('note', d.note, '机会描述、关键节点'), { wide: true }) +
      '</div>';
    App.form = { kind: 'foresee', id: id || null };
    UI.modal(html, {
      title: id ? '编辑可预见项目' : '新增可预见项目', save: 'foresee', saveText: '保存',
      foot: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" data-save="foresee">保存</button>'
    });
  }

  function saveForesee() {
    var f = readForm();
    if (!f.name) { UI.toast('请填写项目名称', 'bad'); return; }
    var id = App.form ? App.form.id : null;
    var ownerUser = DB.user(f.owner);
    var payload = {
      name: f.name, customerId: f.customerId, type: f.type, amount: +f.amount || 0,
      stage: f.stage, expectAt: f.expectAt, confidence: f.confidence, note: f.note,
      owner: f.owner, team: ownerUser ? ownerUser.team : 't1'
    };
    if (id) {
      var x = DB.foresee(id);
      if (x) Object.keys(payload).forEach(function (k) { x[k] = payload[k]; });
      DB.save();
      UI.closeModal();
      UI.toast('已更新', 'ok');
    } else {
      payload.id = DB.nextId('f');
      payload.status = '跟进中';
      payload.createdAt = DB.today();
      DB.data.foresees.unshift(payload);
      DB.save();
      UI.closeModal();
      UI.toast('可预见项目已创建', 'ok');
    }
    App.render();
  }

  App.openForesee = function (id) {
    var f = DB.foresee(id);
    if (!f) return;
    var c = DB.customer(f.customerId);
    var head = '<div class="drawer-head"><div>' +
      '<div class="dh-title">' + esc(f.name) + '</div>' +
      '<div class="dh-sub">' + UI.badge(f.stage, 'brand') + UI.badge('置信度 ' + f.confidence, f.confidence === '高' ? 'ok' : 'line') +
      UI.badge(f.status, f.status === '已转化' ? 'ok' : 'brand') + '</div></div>' +
      '<button class="dh-close" data-close-drawer="1">×</button></div>';
    var body = '<div class="drawer-body"><div class="sec"><div class="sec-head"><h4>机会信息</h4></div><div class="sec-body">' +
      '<div class="info-grid">' +
      info('所属客户', esc(c ? c.name : '—')) +
      info('业务类型', esc(f.type)) +
      info('预计金额', esc(UI.money(f.amount)), 'mono') +
      info('当前阶段', esc(f.stage)) +
      info('置信度', esc(f.confidence)) +
      info('预计招标时间', esc(UI.fmtDate(f.expectAt))) +
      info('负责人', esc(DB.userName(f.owner))) +
      info('所属团队', esc(DB.teamName(f.team))) +
      info('创建日期', esc(UI.fmtDate(f.createdAt))) +
      '</div>' +
      (f.note ? '<div class="mt12 small muted">备注：' + esc(f.note) + '</div>' : '') +
      '</div></div></div>';
    var foot = '<div class="drawer-foot">' +
      (f.status === '跟进中' && DB.can('proj.edit')
        ? '<button class="btn btn-primary" data-act="convertForesee" data-id="' + esc(f.id) + '">转为正式项目</button>' : '') +
      '<div class="df-right">' +
      (DB.can('proj.edit') ? '<button class="btn" data-act="editForesee" data-id="' + esc(f.id) + '">编辑</button>' : '') +
      '</div></div>';
    UI.drawer(head + body + foot);
  };

  function convertForesee(id) {
    var f = DB.foresee(id);
    if (!f) return;
    var p = {
      id: DB.nextId('p'), name: f.name, customerId: f.customerId, cat: 'D', type: f.type,
      amount: f.amount, province: '', city: '', address: '',
      bidAt: '', reportAt: DB.today(), renewAt: '', approval: '待审批',
      owner: f.owner, team: f.team, lastContact: DB.today(), createdAt: DB.today(),
      logs: [{ at: DB.today(), by: f.owner, cat: 'D', text: '由可预见项目「' + f.name + '」转化而来。' }]
    };
    DB.data.projects.unshift(p);
    f.status = '已转化';
    DB.save();
    UI.toast('已转为项目报备：' + p.name, 'ok');
    App.render();
    App.openProject(p.id);
  }

  /* ── 导出 ──────────────────────────────── */
  function exportCustomers() {
    var rows = DB.data.customers.filter(function (c) { return DB.inScope(c.owner); });
    var heads = DB.REG_HEADS;
    var lines = [heads.join(',')];
    rows.forEach(function (c, i) {
      var coll = (c.collaborators || []).map(function (id) { return DB.userName(id); }).join('、');
      var idle = DB.idleDays(c);
      var cells = [
        i + 1, c.name, c.code, c.role, c.industry, c.scale, c.tier,
        c.province, c.city, c.address, c.nature, c.products, c.contact, c.title, c.phone,
        c.decision, c.blood, c.intent, c.amount, c.dealAmount, c.source,
        DB.userName(c.owner), DB.teamName(c.team), coll || '—',
        c.status, c.approval, c.lastFollow, c.nextFollow, idle === null ? '' : idle,
        c.createdAt, c.remark || ''
      ];
      lines.push(cells.map(function (v) {
        var s = v === null || v === undefined ? '' : String(v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(','));
    });
    try {
      var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '重点客户登记表_' + DB.today() + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      UI.toast('已导出 ' + rows.length + ' 条客户（31 列）', 'ok');
    } catch (e) {
      UI.toast('当前环境不支持导出', 'bad');
    }
  }

  /* ── 确认弹层 ──────────────────────────── */
  function confirmBox(title, text, cb) {
    App._confirmCb = cb;
    UI.modal('<div style="font-size:13.5px;color:#59647a;line-height:1.6">' + esc(text) + '</div>', {
      title: title, size: 'sm',
      foot: '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn btn-danger" data-save="confirm">确认</button>'
    });
  }

  function helpModal() {
    UI.modal('<div style="font-size:13px;line-height:1.75;color:#59647a">' +
      '<p><b>1. 三档权限</b><br>设置权限（全部数据 + 权限配置）、管理权限（本团队 + 审批）、销售权限（仅本人数据）。左侧菜单与按钮会随角色变化。</p>' +
      '<p><b>2. 客户管理</b><br>31 列登记表字段全部落地为下拉字典；支持管理视图与登记表视图切换、四类 tab、多维筛选与导出。</p>' +
      '<p><b>3. 项目类别 A-F</b><br>A 结单 / B 成交 / C 重点 → 7 天；D 潜在 → 14 天；E 一般 → 21 天；F 输单不考核。超期会在工作台与项目台账标红。</p>' +
      '<p><b>4. 可预见项目</b><br>储备机会池，确认后一键转为正式项目报备。</p>' +
      '<p><b>5. 数据说明</b><br>演示数据保存在本机浏览器，可随时退出并切换身份验证权限差异。</p>' +
      '</div>', { title: '使用说明', size: 'sm', foot: '<button class="btn btn-primary" data-close="1">知道了</button>' });
  }

  /* ── 事件 ──────────────────────────────── */
  function onAct(act, el) {
    var id = el.getAttribute('data-id');
    switch (act) {
      case 'logout': App.logout(); break;
      case 'toggleNav': {
        var sb = document.querySelector('.sidebar');
        if (sb) sb.classList.toggle('open');
        break;
      }
      case 'help': helpModal(); break;
      case 'newCustomer': customerForm(null); break;
      case 'editCustomer': customerForm(id); break;
      case 'addContact': {
        var list = document.getElementById('contactList');
        if (list) list.insertAdjacentHTML('beforeend', contactRow(null));
        break;
      }
      case 'delContact': {
        var row = el.closest('[data-crow]');
        if (row) row.parentNode.removeChild(row);
        break;
      }
      case 'addFollow': followForm(id); break;
      case 'transferCustomer': transferForm(id); break;
      case 'approveCustomer': approveCustomer(id, el.getAttribute('data-to')); break;
      case 'claimCustomer': claimCustomer(id); break;
      case 'delCustomer': delCustomer(id); break;
      case 'newProject': projForm(null, el.getAttribute('data-cust') || null); break;
      case 'editProject': projForm(id, null); break;
      case 'openProject': App.openProject(id); break;
      case 'addLog': logForm(id); break;
      case 'catProject': catForm(id); break;
      case 'approveProject': approveProject(id, el.getAttribute('data-to')); break;
      case 'newForesee': foreseeForm(null); break;
      case 'editForesee': foreseeForm(id); break;
      case 'openForesee': App.openForesee(id); break;
      case 'convertForesee': convertForesee(id); break;
      case 'exportCustomers': exportCustomers(); break;
      case 'resetCustomerFilter':
        App.state.ui.customer = { tab: App.state.ui.customer.tab, kw: '', role: '', scale: '', owner: '', idle: '', view: App.state.ui.customer.view, page: 1 };
        App.render();
        break;
      case 'resetProjectFilter':
        App.state.ui.project = { cat: '', kw: '', type: '', owner: '', approval: '', view: App.state.ui.project.view, page: 1 };
        App.render();
        break;
      case 'resetForeseeFilter':
        App.state.ui.foresight = { stage: '', conf: '', kw: '' };
        App.render();
        break;
      case 'resetPerms':
        confirmBox('恢复默认权限', '将把三档角色的权限恢复到默认模板，当前所有改动会被覆盖。', function () {
          ['admin', 'manager', 'sales'].forEach(function (r) {
            DB.data.perms[r] = {};
            DB.PERMS.forEach(function (p) { DB.data.perms[r][p.key] = false; });
          });
          DB.PERMS.forEach(function (p) { DB.data.perms.admin[p.key] = true; });
          ['cust.view', 'cust.edit', 'cust.export', 'cust.approve', 'cust.pool', 'proj.view', 'proj.edit', 'proj.cat', 'proj.approve']
            .forEach(function (k) { DB.data.perms.manager[k] = true; });
          ['cust.view', 'cust.edit', 'cust.pool', 'proj.view', 'proj.edit']
            .forEach(function (k) { DB.data.perms.sales[k] = true; });
          DB.save();
          UI.closeModal();
          UI.toast('已恢复默认权限', 'ok');
          App.render();
        });
        break;
      default: break;
    }
  }

  document.addEventListener('click', function (e) {
    var el;

    if ((el = e.target.closest('[data-close]'))) { UI.closeModal(); return; }
    if ((el = e.target.closest('[data-close-drawer]'))) { UI.closeDrawer(); return; }
    if ((el = e.target.closest('[data-login]'))) { App.login(el.getAttribute('data-login')); return; }

    if ((el = e.target.closest('[data-save]'))) {
      var s = el.getAttribute('data-save');
      if (s === 'confirm') {
        var cb = App._confirmCb;
        App._confirmCb = null;
        UI.closeModal();
        if (cb) cb();
      } else if (s === 'customer') saveCustomer();
      else if (s === 'follow') saveFollow();
      else if (s === 'transfer') saveTransfer();
      else if (s === 'project') saveProject();
      else if (s === 'log') saveLog();
      else if (s === 'cat') saveCat();
      else if (s === 'foresee') saveForesee();
      return;
    }

    if ((el = e.target.closest('[data-go]'))) {
      var sb = document.querySelector('.sidebar');
      if (sb) sb.classList.remove('open');
      App.go(el.getAttribute('data-go'));
      return;
    }

    if ((el = e.target.closest('[data-act]'))) { onAct(el.getAttribute('data-act'), el); return; }

    if ((el = e.target.closest('[data-tab]'))) {
      App.state.ui.customer.tab = el.getAttribute('data-tab');
      App.state.ui.customer.page = 1;
      App.render();
      return;
    }

    if ((el = e.target.closest('[data-cat]'))) {
      var cur = App.state.ui.project.cat;
      var val = el.getAttribute('data-cat');
      App.state.ui.project.cat = cur === val ? '' : val;
      App.state.ui.project.page = 1;
      App.render();
      return;
    }

    if ((el = e.target.closest('[data-view]'))) {
      var v = el.getAttribute('data-view');
      if (el.closest('.seg') && App.state.route === 'projects') {
        App.state.ui.project.view = v;
      } else if (el.closest('.seg') && App.state.route === 'customers') {
        App.state.ui.customer.view = v;
      }
      App.render();
      return;
    }

    if ((el = e.target.closest('[data-page]'))) {
      var pg = +el.getAttribute('data-page') || 1;
      var ns = el.getAttribute('data-ns');
      if (ns === 'cust') App.state.ui.customer.page = pg;
      if (ns === 'proj') App.state.ui.project.page = pg;
      App.render();
      return;
    }

    if ((el = e.target.closest('[data-proj]'))) { App.openProject(el.getAttribute('data-proj')); return; }
    if ((el = e.target.closest('[data-fore]'))) { App.openForesee(el.getAttribute('data-fore')); return; }
    if ((el = e.target.closest('[data-cust]'))) {
      if (el.tagName === 'A' || el.getAttribute('data-cust')) { App.openCustomer(el.getAttribute('data-cust')); return; }
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-perm]');
    if (el) {
      var parts = el.getAttribute('data-perm').split('|');
      DB.data.perms[parts[0]][parts[1]] = el.checked;
      DB.save();
      UI.toast('已' + (el.checked ? '开启' : '关闭') + '「' + parts[0] + ' · ' + parts[1] + '」', 'ok');
      return;
    }
    el = e.target.closest('[data-filter]');
    if (el) {
      var name = el.getAttribute('data-filter');
      var val = el.value;
      if (App.state.route === 'customers') {
        App.state.ui.customer[name] = val;
        App.state.ui.customer.page = 1;
      } else if (App.state.route === 'projects') {
        App.state.ui.project[name] = val;
        App.state.ui.project.page = 1;
      } else if (App.state.route === 'foreseeables') {
        App.state.ui.foresight[name] = val;
      }
      App.render();
    }
  });

  var inputTimer = null;
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-filter')) return;
    if (el.type !== 'search') return;
    if (inputTimer) clearTimeout(inputTimer);
    var name = el.getAttribute('data-filter');
    var val = el.value;
    inputTimer = setTimeout(function () {
      if (App.state.route === 'customers') {
        App.state.ui.customer[name] = val;
        App.state.ui.customer.page = 1;
      } else if (App.state.route === 'projects') {
        App.state.ui.project[name] = val;
        App.state.ui.project.page = 1;
      } else if (App.state.route === 'foreseeables') {
        App.state.ui.foresight[name] = val;
      }
      App._focusFilter = name;
      App.render();
    }, 220);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (UI.isModalOpen()) UI.closeModal();
      else if (UI.isDrawerOpen()) UI.closeDrawer();
    }
    if (e.key === 'Enter') {
      var gs = document.getElementById('globalSearch');
      if (gs && document.activeElement === gs) {
        var q = gs.value.trim();
        if (!q) return;
        if (App.state.route === 'projects' || App.state.route === 'foreseeables') {
          App.state.ui.project.kw = q;
          App.state.ui.project.page = 1;
          App.go('projects');
        } else {
          App.state.ui.customer.kw = q;
          App.state.ui.customer.page = 1;
          App.go('customers');
        }
      }
    }
  });

  document.getElementById('drawerMask').addEventListener('click', function () { UI.closeDrawer(); });
  document.getElementById('modal').addEventListener('click', function (e) {
    if (e.target && e.target.id === 'modal') UI.closeModal();
  });

  window.addEventListener('hashchange', function () { App.render(); });

  /* ── 启动 ──────────────────────────────── */
  function boot() {
    DB.init();
    buildLoginList();
    if (DB.session) {
      App.render();
    } else {
      document.getElementById('login').hidden = false;
      document.getElementById('shell').hidden = true;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
