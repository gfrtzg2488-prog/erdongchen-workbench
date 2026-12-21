/* ============================================================
   启程 CRM · 应用内核（会话 / 权限 / 路由 / 全局动作）
   ============================================================ */
(function () {
  'use strict';

  var SESSION_KEY = 'qicheng.crm.session';
  var I = UI.icon;

  var App = {
    state: {
      session: null,          // { userId }
      route: { name: 'dashboard', query: {} },
      ui: {
        customer: { kw: '', level: 'all', role: 'all', status: 'all', scale: 'all', owner: 'all', view: 'list', page: 1 },
        project: { kw: '', cat: 'all', type: 'all', view: 'list', page: 1 },
        foresight: { kw: '', conf: 'all', status: 'all', page: 1 },
        toastSeen: false
      }
    },

    /* ---------------- 会话与权限 ---------------- */
    init: function () {
      DB.init();
      var saved = null;
      try { saved = localStorage.getItem(SESSION_KEY); } catch (e) { saved = null; }
      if (saved && DB.user(saved).id === saved) this.state.session = { userId: saved };
      else if (saved) this.state.session = { userId: saved };

      window.addEventListener('hashchange', this.onHash.bind(this));
      this.parseHash();
      this.render();
    },

    me: function () {
      return this.state.session ? DB.user(this.state.session.userId) : null;
    },
    roleDef: function () {
      var me = this.me();
      return me ? DB.ROLES.filter(function (r) { return r.id === me.role; })[0] : null;
    },
    matrix: function () {
      var me = this.me();
      return me ? DB.data.roleMatrix[me.role] : null;
    },
    can: function (key) {
      var m = this.matrix();
      if (!m) return false;
      if (m.perms[key]) return true;
      return false;
    },
    scope: function () {
      var m = this.matrix();
      return m ? m.scope : 'self';
    },
    scopeLabel: function () {
      return { all: '全部数据', team: '本团队数据', self: '仅本人数据' }[this.scope()] || '仅本人数据';
    },
    inScope: function (ownerId) {
      var me = this.me();
      if (!me) return false;
      var s = this.scope();
      if (s === 'all') return true;
      if (s === 'team') return DB.user(ownerId).team === me.team;
      return ownerId === me.id;
    },
    teamUsers: function () {
      var me = this.me();
      var s = this.scope();
      return DB.data.users.filter(function (u) {
        if (s === 'all') return true;
        if (s === 'team') return u.team === me.team;
        return u.id === me.id;
      });
    },

    /* ---------------- 数据视图（已按数据范围过滤） ---------------- */
    customers: function () {
      var self = this;
      return DB.data.customers.filter(function (c) { return self.inScope(c.owner); });
    },
    projects: function () {
      var self = this;
      return DB.data.projects.filter(function (p) { return self.inScope(p.owner); });
    },
    foreseeables: function () {
      var self = this;
      return DB.data.foreseeables.filter(function (p) { return self.inScope(p.owner); });
    },

    /* ---------------- 路由 ---------------- */
    parseHash: function () {
      var h = (location.hash || '').replace(/^#\/?/, '');
      var seg = h.split('?');
      var paths = (seg[0] || 'dashboard').split('/');
      var query = {};
      if (seg[1]) {
        seg[1].split('&').forEach(function (kv) {
          var p = kv.split('=');
          if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
        });
      }
      var name = paths[0] || 'dashboard';
      if (name === 'settings') name = 'settings-' + (paths[1] || 'roles');
      this.state.route = { name: name, query: query };
    },
    onHash: function () {
      this.parseHash();
      this.applyQuery();
      this.render();
      document.getElementById('view').scrollTop = 0;
    },
    go: function (hash) {
      if (location.hash === hash) { this.parseHash(); this.render(); return; }
      location.hash = hash;
    },
    applyQuery: function () {
      var q = this.state.route.query, n = this.state.route.name;
      if (n === 'customers') {
        if (q.status) this.state.ui.customer.status = q.status;
        if (q.level) this.state.ui.customer.level = q.level;
        if (q.kw != null) this.state.ui.customer.kw = q.kw;
        this.state.ui.customer.page = 1;
      }
      if (n === 'projects') {
        if (q.cat) this.state.ui.project.cat = q.cat;
        if (q.kw != null) this.state.ui.project.kw = q.kw;
        this.state.ui.project.page = 1;
      }
      if (n === 'foreseeables' && q.kw != null) {
        this.state.ui.foresight.kw = q.kw;
        this.state.ui.foresight.page = 1;
      }
    },

    /* ---------------- 渲染外壳 ---------------- */
    render: function () {
      var me = this.me();
      var loginEl = document.getElementById('login');
      var shellEl = document.getElementById('shell');
      if (!me) {
        loginEl.hidden = false;
        shellEl.hidden = true;
        this.renderLogin(loginEl);
        return;
      }
      loginEl.hidden = true;
      shellEl.hidden = false;

      this.guard();
      this.renderRail();
      this.renderTopbar();

      var view = document.getElementById('view');
      var route = this.state.route.name;
      var page;
      switch (route) {
        case 'customers': page = Pages.customers(); break;
        case 'projects': page = Pages.projects(); break;
        case 'foreseeables': page = Pages.foreseeables(); break;
        case 'settings-roles': page = Pages.settingsRoles(); break;
        case 'settings-users': page = Pages.settingsUsers(); break;
        default: page = Pages.dashboard();
      }
      view.innerHTML = page.html;
      if (page.mount) page.mount(view);
    },
    refresh: function () {
      this.render();
    },
    guard: function () {
      var map = {
        dashboard: 'menu.dashboard',
        customers: 'menu.customer',
        projects: 'menu.project',
        foreseeables: 'menu.foresight',
        'settings-roles': 'setting.role.edit',
        'settings-users': 'user.view'
      };
      var route = this.state.route.name;
      var need = map[route];
      var blocked = false;
      if (route.indexOf('settings') === 0 && !this.can('menu.setting')) blocked = true;
      if (need && !this.can(need)) blocked = true;
      if (!blocked) return true;
      this.state.route = { name: 'dashboard', query: {} };
      if (location.hash !== '#/dashboard') location.hash = '#/dashboard';
      UI.toast('当前身份无该模块访问权限，已回到驾驶舱', 'err');
      return false;
    },

    renderRail: function () {
      var self = this;
      var me = this.me();
      var custN = this.customers().length;
      var projN = this.projects().filter(function (p) { return ['C', 'D', 'E'].indexOf(p.category) > -1; }).length;
      var foreN = this.foreseeables().filter(function (p) { return p.status === '跟进中'; }).length;
      var r = this.state.route.name;
      var canProj = this.can('menu.project');
      var canFore = this.can('menu.foresight');

      function item(name, label, iconName, count, active, hash) {
        return '<div class="nav-item ' + (active ? 'active' : '') + '" data-go="' + hash + '">' +
          I(iconName, 'ico') + '<span>' + label + '</span>' +
          (count != null ? '<span class="count">' + count + '</span>' : '') + '</div>';
      }

      var html = '<div class="brand"><div class="brand-mark"><div class="brand-glyph">启</div>' +
        '<div><div class="brand-name">启程 CRM</div><div class="brand-sub">Customer &amp; Project OS</div></div></div></div>';

      html += '<nav class="nav">';
      html += '<div class="nav-group"><div class="nav-label">工作台</div>';
      if (this.can('menu.dashboard')) html += item('dashboard', '首页驾驶舱', 'dashboard', null, r === 'dashboard', '#/dashboard');
      html += '</div>';

      html += '<div class="nav-group"><div class="nav-label">业务</div>';
      if (this.can('menu.customer')) html += item('customers', '客户管理', 'users', custN, r === 'customers', '#/customers');
      if (canProj || canFore) {
        html += '<div class="nav-item" style="pointer-events:none;color:#7c818a;font-family:var(--font-mono);font-size:9.5px;letter-spacing:.14em;padding-top:12px;padding-bottom:4px;text-transform:uppercase">项目管理</div>';
        html += '<div class="nav-sub">';
        if (canProj) html += item('projects', '项目', 'briefcase', projN, r === 'projects', '#/projects');
        if (canFore) html += item('foreseeables', '可预见项目', 'spark', foreN, r === 'foreseeables', '#/foreseeables');
        html += '</div>';
      }
      html += '</div>';

      if (this.can('menu.setting')) {
        html += '<div class="nav-group"><div class="nav-label">系统设置</div>';
        if (this.can('setting.role.edit')) html += item('settings-roles', '权限与角色', 'shield', null, r === 'settings-roles', '#/settings/roles');
        if (this.can('user.view')) html += item('settings-users', '账号与团队', 'settings', null, r === 'settings-users', '#/settings/users');
        html += '</div>';
      }
      html += '</nav>';

      var role = this.roleDef();
      html += '<div class="rail-foot">' +
        '<div class="scope-chip">' + I('lock') + '<b>' + role.name + '</b>· ' + this.scopeLabel() + '</div>' +
        '<div class="rail-note">' + esc(role.alias) + '｜' + esc(me.name) + '<br/>菜单、按钮、数据三层同时受权限控制</div>' +
        '</div>';

      var rail = document.getElementById('rail');
      rail.innerHTML = html;
      rail.querySelectorAll('[data-go]').forEach(function (n) {
        n.addEventListener('click', function () { self.go(n.getAttribute('data-go')); });
      });
    },

    renderTopbar: function () {
      var self = this;
      var me = this.me();
      var role = this.roleDef();
      var titles = {
        dashboard: '首页驾驶舱', customers: '客户管理', projects: '项目管理',
        foreseeables: '可预见项目', 'settings-roles': '权限与角色', 'settings-users': '账号与团队'
      };
      var title = titles[this.state.route.name] || '首页驾驶舱';

      var html = '<div class="crumb"><span>启程 CRM</span><span class="sep">/</span><b>' + title + '</b></div>';
      html += '<div class="top-search">' + I('search', '') +
        '<input id="globalSearch" placeholder="搜索客户 / 项目名称" value="" />' +
        '<span class="kbd">↵</span></div>';
      html += '<button class="icon-btn" id="bellBtn" title="待办提醒">' + I('bell') + '<i class="dot-badge"></i></button>';
      html += '<div class="who" id="whoBtn">' +
        '<div class="avatar">' + esc(me.name.slice(0, 1)) + '</div>' +
        '<div class="who-meta"><div class="who-name">' + esc(me.name) + '</div><div class="who-role">' + role.name + '</div></div>' +
        '<span style="color:var(--muted-2);display:flex">' + I('down', 'ico') + '</span>' +
        '</div>';

      var bar = document.getElementById('topbar');
      bar.innerHTML = html;

      bar.querySelector('#globalSearch').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var v = this.value.trim();
          if (!v) return;
          if (self.can('menu.customer')) {
            self.state.ui.customer = { kw: v, level: 'all', role: 'all', status: 'all', scale: 'all', owner: 'all', view: 'list', page: 1 };
            self.go('#/customers?kw=' + encodeURIComponent(v));
          }
        }
      });
      bar.querySelector('#bellBtn').addEventListener('click', function () {
        var overdue = self.todoList().filter(function (x) { return x.diff < 0; }).length;
        UI.toast(overdue ? '有 ' + overdue + ' 位客户跟进已逾期' : '暂无逾期跟进', overdue ? 'err' : 'ok');
      });
      bar.querySelector('#whoBtn').addEventListener('click', function (e) {
        e.stopPropagation();
        self.openWhoMenu(this);
      });
    },

    openWhoMenu: function (anchor) {
      var self = this;
      var me = this.me();
      var role = this.roleDef();
      var old = document.querySelector('.menu-pop');
      if (old) { old.remove(); return; }

      var demo = ['u1', 'u2', 'u3', 'u5'].map(function (id) {
        var u = DB.user(id);
        var rd = DB.ROLES.filter(function (r) { return r.id === u.role; })[0];
        return '<div class="menu-item" data-switch="' + u.id + '">' +
          '<b style="font-size:12px;width:32px">' + esc(u.name) + '</b>' +
          '<span class="muted" style="font-size:11px">' + rd.name + '</span>' +
          (u.id === me.id ? '<span class="badge accent" style="margin-left:auto">当前</span>' : '') +
          '</div>';
      }).join('');

      var pop = document.createElement('div');
      pop.className = 'menu-pop';
      pop.innerHTML =
        '<div class="menu-head"><b>' + esc(me.name) + '</b><span>' + role.name + ' · ' + this.scopeLabel() + ' · ' + esc(DB.team(me.team).name) + '</span></div>' +
        '<div class="menu-title">切换演示身份</div>' + demo +
        '<div class="menu-sep"></div>' +
        '<div class="menu-item" data-act="reset">' + I('refresh') + '重置演示数据</div>' +
        '<div class="menu-sep"></div>' +
        '<div class="menu-item danger" data-act="logout">' + I('logout') + '退出登录</div>';
      document.getElementById('topbar').appendChild(pop);

      pop.querySelectorAll('[data-switch]').forEach(function (n) {
        n.addEventListener('click', function () {
          self.login(n.getAttribute('data-switch'));
          pop.remove();
        });
      });
      pop.querySelector('[data-act="reset"]').addEventListener('click', function () {
        UI.confirm({
          title: '重置演示数据',
          desc: '将清空本地产生的所有修改，恢复到内置示例数据，操作不可撤销。',
          okText: '确认重置', danger: true,
          onOk: function () { DB.reset(); self.state.ui.customer.page = 1; self.render(); UI.toast('演示数据已重置', 'ok'); }
        });
        pop.remove();
      });
      pop.querySelector('[data-act="logout"]').addEventListener('click', function () {
        self.logout(); pop.remove();
      });
      setTimeout(function () {
        document.addEventListener('click', function close() {
          pop.remove();
          document.removeEventListener('click', close);
        });
      }, 0);
    },

    /* ---------------- 登录 ---------------- */
    renderLogin: function (el) {
      var self = this;
      var demoUsers = [
        { id: 'u1', tag: 'a', label: '设置权限', hint: '全部数据 · 账号与权限配置 · 可删除' },
        { id: 'u2', tag: 'b', label: '管理权限', hint: '本团队数据 · 转移客户 · 不可进设置' },
        { id: 'u3', tag: 'c', label: '销售权限', hint: '仅本人数据 · 写跟进、建项目' }
      ];
      var cards = demoUsers.map(function (d) {
        var u = DB.user(d.id);
        return '<button class="role-card" data-login="' + d.id + '">' +
          '<span class="rc-ico ' + d.tag + '">' + u.name.slice(0, 1) + '</span>' +
          '<span style="min-width:0"><span class="rc-t">' + u.name + ' <span class="badge mono">' + d.label + '</span></span>' +
          '<span class="rc-d">' + DB.team(u.team).name + ' · ' + d.hint + '</span></span>' +
          '<span class="rc-go">→</span></button>';
      }).join('');

      el.innerHTML =
        '<div class="login-left">' +
          '<div class="login-logo"><div class="brand-glyph">启</div><div><div class="n">启程 CRM</div><div class="s">CUSTOMER &amp; PROJECT OS</div></div></div>' +
          '<div class="login-hero">' +
            '<div class="eyebrow">销售 · 客户 · 项目 一体化</div>' +
            '<h1>把客户跟到底，<br/>把项目<em>管到签约</em>。</h1>' +
            '<p>客户资产、商机线索、正式项目三条主线打通：从线索跟进到可预见项目，再到立项签约，驾驶舱一屏看清团队与个人进度。</p>' +
            '<div class="login-meta">' +
              '<div class="m"><div class="k">20</div><div class="l">示例客户</div></div>' +
              '<div class="m"><div class="k">12</div><div class="l">示例项目</div></div>' +
              '<div class="m"><div class="k">3</div><div class="l">权限层级</div></div>' +
              '<div class="m"><div class="k">3</div><div class="l">数据范围</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="login-right"><div class="login-panel">' +
          '<h2>选择演示身份进入</h2>' +
          '<div class="lead">不同身份对应不同权限与数据范围，进入后可在右上角随时切换。</div>' +
          '<div class="role-pick">' + cards + '</div>' +
          '<div class="login-foot">原型演示环境 · 数据均为虚构示例，手机号已脱敏。<br/>后续接入项目管理表字段与真实登录时，此页替换为账号密码登录。</div>' +
        '</div></div>';

      el.querySelectorAll('[data-login]').forEach(function (n) {
        n.addEventListener('click', function () { self.login(n.getAttribute('data-login')); });
      });
    },

    login: function (userId) {
      this.state.session = { userId: userId };
      try { localStorage.setItem(SESSION_KEY, userId); } catch (e) { /* ignore */ }
      var me = DB.user(userId);
      UI.toast('已进入：' + me.name + '（' + DB.ROLES.filter(function (r) { return r.id === me.role; })[0].name + '）', 'ok');
      this.go('#/dashboard');
      this.render();
    },
    logout: function () {
      this.state.session = null;
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
      this.render();
    },

    /* ---------------- 驾驶舱取数 ---------------- */
    todoList: function () {
      var self = this;
      return this.customers()
        .filter(function (c) { return c.nextFollow && c.status !== '已流失'; })
        .map(function (c) {
          return { c: c, diff: UI.diffDays(c.nextFollow) };
        })
        .filter(function (x) { return x.diff <= 7; })
        .sort(function (a, b) { return a.diff - b.diff; });
    },
    signedProjects: function () {
      return this.projects().filter(function (p) { return ['A', 'B'].indexOf(p.category) > -1; });
    },

    /* ---------------- 客户动作 ---------------- */
    openCustomer: function (id) {
      var self = this;
      var c = DB.customer(id);
      if (!c) return;
      if (!this.inScope(c.owner)) { UI.toast('该客户不在你的数据范围内', 'err'); return; }

      var projects = this.projects().filter(function (p) { return p.customerId === id; });
      var fores = this.foreseeables().filter(function (p) { return p.customerId === id; });
      var follows = DB.data.follows.filter(function (f) { return f.customerId === id; })
        .sort(function (a, b) { return a.at < b.at ? 1 : -1; });

      var timeline = follows.length ? follows.map(function (f) {
        return '<div class="tl-item ' + (UI.diffDays(f.nextAt) != null && UI.diffDays(f.nextAt) <= 3 ? 'hot' : '') + '">' +
          '<div class="tl-hd"><b>' + esc(f.type) + '跟进</b><time>' + UI.fmtDate(f.at) + '</time>' +
          '<span class="badge ghost">' + esc(DB.user(f.by).name) + '</span></div>' +
          '<div class="tl-body">' + esc(f.content) + '</div>' +
          (f.next ? '<div class="tl-plan">下一步：' + esc(f.next) + (f.nextAt ? '（' + UI.dueLabel(f.nextAt) + '）' : '') + '</div>' : '') +
          '</div>';
      }).join('') : '<div class="muted" style="font-size:12px">暂无跟进记录</div>';

      var projHtml = projects.length ? projects.map(function (p) {
        return '<div class="todo-item" data-proj="' + p.id + '">' +
          '<span class="todo-mark ' + (['A', 'B'].indexOf(p.category) > -1 ? 'today' : '') + '"></span>' +
          '<div class="todo-body"><div class="todo-title"><b>' + esc(p.name) + '</b>' + UI.catBadge(p.category) + '</div>' +
          '<div class="todo-sub"><span class="mono">' + p.code + '</span><span>' + UI.money(p.amount) + '</span><span>投标 ' + UI.fmtDate(p.bidAt) + '</span></div></div></div>';
      }).join('') : '<div class="muted" style="font-size:12px">暂无关联项目</div>';

      var foreHtml = fores.length ? fores.map(function (p) {
        return '<div class="todo-item" data-fore="' + p.id + '">' +
          '<span class="todo-mark"></span><div class="todo-body"><div class="todo-title"><b>' + esc(p.name) + '</b>' + UI.confBadge(p.confidence) + '</div>' +
          '<div class="todo-sub"><span class="mono">' + p.code + '</span><span>' + UI.money(p.amount) + '</span><span>' + esc(p.status) + '</span></div></div></div>';
      }).join('') : '<div class="muted" style="font-size:12px">暂无可预见项目</div>';

      var footer = '<button class="btn" data-act="close">关闭</button>' +
        (this.can('follow.create') ? '<button class="btn" data-act="follow">' + I('plus') + '添加跟进</button>' : '') +
        (this.can('customer.edit') ? '<button class="btn primary" data-act="edit">' + I('edit') + '编辑客户</button>' : '');

      var groups = DB.CUSTOMER_GROUPS.map(function (g, gi) {
        var items = g.fields.filter(function (f) { return f.t !== 'contacts'; }).map(function (f) {
          return '<div class="info-item"' + (f.wide ? ' style="grid-column:1/-1"' : '') + '>' +
            '<div class="k">' + esc(f.n) + (f.hint ? ' · ' + esc(f.hint) : '') + '</div>' +
            '<div class="v">' + custValue(c, f) + '</div></div>';
        }).join('');
        var extra = g.key === 'relation' ? contactsTable(c) : '';
        return '<div class="card' + (gi ? ' mt-16' : '') + '">' +
          '<div class="card-hd"><h3>' + esc(g.g) + '</h3><span class="sub">' + g.fields.length + ' 项</span></div>' +
          '<div class="card-bd"><div class="info-grid">' + items + '</div>' + extra + '</div></div>';
      }).join('');

      UI.drawer({
        eyebrow: '客户档案 · 重点客户登记表',
        title: esc(c.name),
        sub: esc(c.industry) + ' · ' + esc(c.region) + ' · 负责人 ' + esc(DB.user(c.owner).name),
        width: 760,
        body:
          '<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:16px">' + UI.levelBadge(c.level) + UI.statusBadge(c.status) +
            (c.tags || []).map(function (t) { return '<span class="badge ghost">' + esc(t) + '</span>'; }).join('') + '</div>' +
          groups +
          '<div class="card mt-16"><div class="card-hd"><h3>关联项目</h3><span class="sub">' + projects.length + ' 个</span></div><div class="card-bd" style="padding:8px 20px">' + projHtml + '</div></div>' +
          '<div class="card mt-16"><div class="card-hd"><h3>可预见项目</h3><span class="sub">' + fores.length + ' 个</span></div><div class="card-bd" style="padding:8px 20px">' + foreHtml + '</div></div>' +
          '<div class="card mt-16"><div class="card-hd"><h3>跟进记录</h3><span class="sub">' + follows.length + ' 条</span></div><div class="card-bd"><div class="timeline">' + timeline + '</div></div></div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>登记表为内部台账：成交金额、货期、对客承诺以人工确认为准，导出或外发前需复核脱敏。</span></div>',
        footer: footer,
        onMount: function (wrap) {
          wrap.querySelectorAll('[data-act="close"]').forEach(function (n) { n.addEventListener('click', UI.closeDrawer); });
          var fb = wrap.querySelector('[data-act="follow"]');
          if (fb) fb.addEventListener('click', function () { self.followForm(id); });
          var eb = wrap.querySelector('[data-act="edit"]');
          if (eb) eb.addEventListener('click', function () { self.customerForm(id); });
          wrap.querySelectorAll('[data-proj]').forEach(function (n) {
            n.addEventListener('click', function () { UI.closeDrawer(); self.openProject(n.getAttribute('data-proj')); });
          });
          wrap.querySelectorAll('[data-fore]').forEach(function (n) {
            n.addEventListener('click', function () { UI.closeDrawer(); self.openForesight(n.getAttribute('data-fore')); });
          });
        }
      });
    },

    customerForm: function (id) {
      var self = this;
      var c = id ? DB.customer(id) : null;
      var owners = this.teamUsers().filter(function (u) { return u.role !== 'admin'; });
      if (!owners.length) owners = [this.me()];

      var sections = DB.CUSTOMER_GROUPS.map(function (g) {
        var inner = g.fields.map(function (f) {
          if (f.t === 'contacts') return contactsEditor(c);
          var val = c ? c[f.k] : (f.k === 'level' ? 'C' : f.k === 'industry' ? '其他' : '');
          return '<div' + (f.wide ? ' style="grid-column:1/-1"' : '') + '>' +
            field(f.n + (f.req ? ' *' : ''), formControl(f, val, owners, self.me().id)) + '</div>';
        }).join('');
        return '<div class="form-section"><div class="fs-hd"><b>' + esc(g.g) + '</b>' +
          '<span class="muted" style="font-size:11px">' + g.fields.length + ' 项</span></div>' +
          '<div class="grid cols-2">' + inner + '</div></div>';
      }).join('');

      UI.modal({
        title: c ? '编辑客户档案' : '新建客户档案',
        sub: c ? '客户编号 ' + c.id.toUpperCase() + ' · 修改后立即生效' : '按《重点客户登记表》录入，负责人决定数据归属',
        width: 780,
        body: sections +
          '<div class="notice mt-16">' + I('shield') + '<span>数据归属由「负责人」决定：销售仅见本人客户，管理者可见本团队，设置权限可见全部。联系方式建议脱敏录入。</span></div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>保存</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          var add = el.querySelector('[data-add-contact]');
          if (add) add.addEventListener('click', function () {
            el.querySelector('[data-contacts]').insertAdjacentHTML('beforeend', contactRow({}));
            bindContactRemove(el);
          });
          bindContactRemove(el);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var v = {};
            el.querySelectorAll('[data-f]').forEach(function (n) { v[n.getAttribute('data-f')] = n.value.trim(); });
            if (!v.name) { UI.toast('请填写客户名称', 'err'); return; }
            var contacts = [];
            el.querySelectorAll('[data-contact]').forEach(function (row) {
              var o = {};
              row.querySelectorAll('[data-cf]').forEach(function (n) { o[n.getAttribute('data-cf')] = n.value.trim(); });
              if (o.name || o.phone) contacts.push(o);
            });
            var nm = function (k) { return Number(v[k]) || 0; };
            var owner = v.owner || self.me().id;
            var primary = contacts[0] || {};
            var payload = {
              name: v.name, short: v.short || v.name.slice(0, 4), level: v.level || 'C',
              scale: v.scale || DB.SCALES[1], usage: v.usage || '待确认',
              industry: v.industry || '未分类', region: v.region || '—', address: v.address || '—',
              source: v.source || '官网线索', status: v.status || '潜在',
              owner: owner, team: DB.user(owner).team,
              competitor: v.competitor || '暂无明确竞品', network: v.network || '尚未梳理完整决策链',
              visitedHQ: v.visitedHQ || '否', referral: v.referral || '否',
              care: v.care || '暂无系统化客情动作', gift: v.gift || '暂无', visits: nm('visits'),
              planOut: v.planOut || '否', budget: v.budget || '否', oppCount: nm('oppCount'),
              followingProject: v.followingProject || '—', history: v.history || '无历史成交',
              systems: v.systems || '—', amount25: nm('amount25'), amount26: nm('amount26'),
              lostReason: v.lostReason || '—', remark: v.remark,
              nextFollow: v.nextFollow || null,
              contacts: contacts,
              contact: primary.name || '', title: primary.title || '', phone: primary.phone || ''
            };
            if (c) {
              Object.assign(c, payload);
            } else {
              payload.id = DB.uid('c');
              payload.createdAt = UI.todayISO();
              payload.lastFollow = null;
              payload.tags = ['新建'];
              payload.amount = payload.amount25 + payload.amount26;
              DB.data.customers.unshift(payload);
            }
            DB.save();
            UI.closeModal();
            UI.toast(c ? '客户档案已更新' : '客户档案已创建', 'ok');
            self.render();
            if (c) self.openCustomer(c.id);
          });
        }
      });
    },

    followForm: function (customerId) {
      var self = this;
      var c = DB.customer(customerId);
      UI.modal({
        title: '添加跟进记录',
        sub: c ? c.name : '',
        width: 560,
        body:
          '<div class="grid cols-2">' +
            field('跟进方式', '<select class="select" name="type"><option>电话</option><option>拜访</option><option>微信</option><option>邮件</option><option>会议</option></select>') +
            field('跟进日期', '<input class="input" type="date" name="at" value="' + UI.todayISO() + '" />') +
            '<div style="grid-column:1/-1">' + field('跟进内容 *', '<textarea class="textarea" name="content" placeholder="沟通要点、客户反馈、关键结论"></textarea>') + '</div>' +
            '<div style="grid-column:1/-1">' + field('下一步计划', '<input class="input" name="next" placeholder="如：提交报价方案" />') + '</div>' +
            field('下次跟进日期', '<input class="input" type="date" name="nextAt" />') +
          '</div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>保存跟进</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var f = {};
            el.querySelectorAll('[name]').forEach(function (n) { f[n.name] = n.value.trim(); });
            if (!f.content) { UI.toast('请填写跟进内容', 'err'); return; }
            DB.data.follows.unshift({
              id: DB.uid('f'), customerId: customerId, type: f.type || '电话',
              by: self.me().id, at: f.at || UI.todayISO(), content: f.content,
              next: f.next || null, nextAt: f.nextAt || null
            });
            if (c) {
              c.lastFollow = f.at || UI.todayISO();
              if (f.nextAt) c.nextFollow = f.nextAt;
            }
            DB.save();
            UI.closeModal();
            UI.toast('跟进记录已保存', 'ok');
            self.render();
            self.openCustomer(customerId);
          });
        }
      });
    },

    transferCustomer: function (id) {
      var self = this;
      var c = DB.customer(id);
      var opts = this.teamUsers().filter(function (u) { return u.id !== c.owner && u.role !== 'admin'; })
        .map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + ' · ' + esc(DB.team(u.team).name) + '</option>'; }).join('');
      UI.modal({
        title: '转移客户负责人',
        sub: '客户及其跟进记录将一并转移，操作后原负责人不再可见',
        width: 460,
        body: '<div class="field"><label>接收人</label><select class="select" name="owner">' + opts + '</select></div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>转移权限仅「设置权限 / 管理权限」拥有，且在各自数据范围内生效。</span></div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>确认转移</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var v = el.querySelector('[name="owner"]').value;
            if (!v) { UI.toast('暂无可选接收人', 'err'); return; }
            c.owner = v;
            c.team = DB.user(v).team;
            DB.save();
            UI.closeModal();
            UI.closeDrawer();
            self.render();
            UI.toast('已转移给 ' + DB.user(v).name, 'ok');
          });
        }
      });
    },

    deleteCustomer: function (id) {
      var self = this;
      var c = DB.customer(id);
      UI.confirm({
        title: '删除客户',
        desc: '将删除「' + c.name + '」及其跟进记录。关联项目会保留，但客户信息不可恢复。',
        okText: '确认删除', danger: true,
        onOk: function () {
          DB.data.customers = DB.data.customers.filter(function (x) { return x.id !== id; });
          DB.data.follows = DB.data.follows.filter(function (f) { return f.customerId !== id; });
          DB.save();
          UI.closeDrawer();
          self.render();
          UI.toast('客户已删除', 'ok');
        }
      });
    },

    exportCustomers: function () {
      var heads = ['序号', '客户名称', '客户用量', '公司规模', '竞品', '关系网', '是否来过总部', '联系人（多个）',
        '血浓程度', '联系方式', '职位', '类型', '项目决定权', '年龄', '性格', '喜好', '关系',
        '是否产出方案', '是否有标底', '在跟商机数量（个）', '水果', '客情', '有效拜访次数', '是否转介绍',
        '在跟进项目', '历史成交项目及品牌', '合作系统', '25年成交金额', '26年成交金额', '准确地址', '不合作原因', '负责人', '客户分层'];
      var rows = [heads];
      this.customers().forEach(function (c, i) {
        var p = DB.primary(c);
        rows.push([
          i + 1, c.name, c.usage, c.scale, c.competitor, c.network, c.visitedHQ,
          (c.contacts || []).map(function (x) { return x.name + '（' + x.decision + '）'; }).join('、'),
          DB.bloodText(p.blood), p.phone, p.title, c.role, p.decision, p.age, p.personality, p.hobby, p.relation,
          c.planOut, c.budget, c.oppCount, c.gift, c.care, c.visits, c.referral,
          c.followingProject, c.history, c.systems, c.amount25, c.amount26, c.address, c.lostReason,
          DB.user(c.owner).name, c.level
        ]);
      });
      var csv = '\ufeff' + rows.map(function (r) {
        return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = '重点客户登记表_' + UI.todayISO() + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
      UI.toast('已导出 ' + (rows.length - 1) + ' 条客户 · 31 列脱敏数据', 'ok');
    },

    /* ---------------- 项目动作 ---------------- */
    openProject: function (id) {
      var self = this;
      var p = DB.project(id);
      if (!p) return;
      if (!this.inScope(p.owner)) { UI.toast('该项目不在你的数据范围内', 'err'); return; }
      var c = DB.customer(p.customerId);
      var cat = DB.cat(p.category);
      var cs = DB.comm(p);
      var primary = c ? DB.primary(c) : null;
      var fromFore = p.from ? DB.foresight(p.from) : null;

      var logs = (p.logs || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var logHtml = logs.length ? logs.map(function (l) {
        return '<div class="tl-item"><div class="tl-hd"><b>沟通记录</b><time>' + UI.fmtDate(l.at) + '</time>' +
          '<span class="badge ghost">' + esc(DB.user(l.by).name) + '</span></div>' +
          '<div class="tl-body">' + esc(l.content) + '</div></div>';
      }).join('') : '<div class="muted" style="font-size:12px">暂无沟通记录</div>';

      var custHtml = c ? '<div class="info-grid">' +
          info('公司名称', esc(c.name) + ' <span class="badge ghost">' + esc(c.role || '—') + '</span>') +
          info('类型', esc(c.role || '—')) +
          info('姓名', esc(primary.name || '—')) +
          info('职位', esc(primary.title || '—')) +
          info('电话', '<span class="mono">' + esc(primary.phone || '—') + '</span>') +
          info('地址', esc(c.address || '—')) +
        '</div>' : '<div class="muted" style="font-size:12px">客户已删除</div>';

      var commCls = cs.level === 'over' ? 'danger' : cs.level === 'due' ? 'amber' : 'ghost';
      var commText = cs.level === 'none' ? '该类别无需跟进提醒'
        : (cs.days == null ? '尚未记录沟通' : cs.days + ' 天前沟通 · 类别要求 ' + cs.need + ' 天 1 次');

      var footer = '<button class="btn" data-close>关闭</button>' +
        (this.can('follow.create') ? '<button class="btn" data-log>' + I('plus') + '记录沟通</button>' : '') +
        (this.can('project.stage') ? '<button class="btn accent" data-cat>更新类别</button>' : '') +
        (this.can('project.edit') ? '<button class="btn primary" data-edit>编辑项目</button>' : '');

      UI.drawer({
        eyebrow: '项目档案 · 项目报备表',
        title: esc(p.name),
        sub: '<span class="mono">' + p.code + '</span> · ' + esc(cat.n) + ' · ' + esc(p.type),
        width: 680,
        body:
          '<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:16px">' + UI.catBadge(p.category) +
            '<span class="badge ' + commCls + '">' + commText + '</span>' +
            (p.from ? '<span class="badge ghost">由可预见项目转入</span>' : '') + '</div>' +
          '<div class="card"><div class="card-hd"><h3>项目报备</h3><span class="sub">有效期规则待定，暂只记录日期</span></div>' +
            '<div class="card-bd"><div class="info-grid">' +
              info('报备成功时间', UI.fmtDate(p.reportAt)) +
              info('报备续报时间', p.renewAt ? UI.fmtDate(p.renewAt) : '未续报') +
              info('关联可预见项目', fromFore ? '<span class="mono">' + fromFore.code + '</span>' : '—') +
              info('负责人', esc(DB.user(p.owner).name) + '（' + esc(DB.team(p.team).name) + '）') +
            '</div></div></div>' +
          '<div class="card mt-16"><div class="card-hd"><h3>项目信息</h3><span class="sub">' + esc(cat.desc) + '</span></div>' +
            '<div class="card-bd"><div class="info-grid">' +
              info('项目类别', UI.catBadge(p.category)) +
              info('项目类型', esc(p.type)) +
              info('项目金额', UI.money(p.amount)) +
              info('赢单概率', p.probability + '%') +
              info('投标 / 采购时间', UI.fmtDate(p.bidAt)) +
              info('成交日期', p.dealAt ? UI.fmtDate(p.dealAt) : '未成交') +
              info('项目地址', esc(p.address || '—')) +
              info('最近沟通', p.lastContact ? UI.fmtDate(p.lastContact) : '未记录') +
            '</div>' +
            (p.remark ? '<div class="mt-16" style="font-size:12px;color:var(--ink-3);line-height:1.75;border-top:1px dashed var(--line);padding-top:12px">' + esc(p.remark) + '</div>' : '') +
            '</div></div>' +
          '<div class="card mt-16"><div class="card-hd"><h3>客户信息</h3><span class="sub">来自客户档案主联系人</span></div>' +
            '<div class="card-bd">' + custHtml + '</div></div>' +
          '<div class="card mt-16"><div class="card-hd"><h3>沟通记录</h3><span class="sub">' + logs.length + ' 条</span></div>' +
            '<div class="card-bd"><div class="timeline">' + logHtml + '</div></div></div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>类别决定沟通频次（A/B 每周、C 两周、D/E 三周、F 不再跟进）；金额、投标时间与对客承诺以人工确认为准。</span></div>',
        footer: footer,
        onMount: function (wrap) {
          wrap.querySelectorAll('[data-close]').forEach(function (n) { n.addEventListener('click', UI.closeDrawer); });
          var eb = wrap.querySelector('[data-edit]');
          if (eb) eb.addEventListener('click', function () { self.projectForm(id); });
          var sb = wrap.querySelector('[data-cat]');
          if (sb) sb.addEventListener('click', function () { self.updateCategory(id); });
          var lb = wrap.querySelector('[data-log]');
          if (lb) lb.addEventListener('click', function () { self.projectLogForm(id); });
        }
      });
    },

    updateCategory: function (id) {
      var self = this;
      var p = DB.project(id);
      var opts = DB.CATEGORIES.map(function (c) {
        return '<option value="' + c.k + '"' + (p.category === c.k ? ' selected' : '') + '>' + esc(c.n) + ' · ' + esc(c.desc) + '</option>';
      }).join('');
      UI.modal({
        title: '更新项目类别',
        sub: p.name + ' · 当前 ' + DB.cat(p.category).n,
        width: 540,
        body: '<div class="field"><label>项目类别</label><select class="select" name="category">' + opts + '</select></div>' +
          '<div class="grid cols-2 mt-16">' +
            field('赢单概率(%)', '<input class="input" type="number" name="prob" min="0" max="100" value="' + p.probability + '" />') +
            field('最近沟通日期', '<input class="input" type="date" name="lastContact" value="' + (p.lastContact || UI.todayISO()) + '" />') +
          '</div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>改为 A / B 会自动补记成交日期；改为 F 视为输单，不再计入在跟项目。类别只影响跟进节奏与统计，不替代合同审批。</span></div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>确认更新</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            p.category = el.querySelector('[name="category"]').value;
            p.probability = Number(el.querySelector('[name="prob"]').value) || 0;
            p.lastContact = el.querySelector('[name="lastContact"]').value || p.lastContact;
            if (['A', 'B'].indexOf(p.category) > -1) {
              p.probability = 100;
              if (!p.dealAt) p.dealAt = UI.todayISO();
            }
            if (p.category === 'F') p.probability = 0;
            DB.save();
            UI.closeModal();
            UI.closeDrawer();
            self.render();
            UI.toast('项目类别已更新为「' + DB.cat(p.category).n + '」', 'ok');
            self.openProject(id);
          });
        }
      });
    },

    projectLogForm: function (id) {
      var self = this;
      var p = DB.project(id);
      UI.modal({
        title: '记录项目沟通',
        sub: p.name + ' · ' + DB.cat(p.category).n,
        width: 520,
        body: '<div class="grid cols-2">' +
            field('沟通日期', '<input class="input" type="date" name="at" value="' + UI.todayISO() + '" />') +
            field('沟通方式', '<select class="select" name="type"><option>电话</option><option>拜访</option><option>微信</option><option>邮件</option><option>会议</option></select>') +
            '<div style="grid-column:1/-1">' + field('沟通内容 *', '<textarea class="textarea" name="content" placeholder="客户反馈、决策进展、下一步动作"></textarea>') + '</div>' +
          '</div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>保存记录</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var at = el.querySelector('[name="at"]').value || UI.todayISO();
            var type = el.querySelector('[name="type"]').value;
            var content = el.querySelector('[name="content"]').value.trim();
            if (!content) { UI.toast('请填写沟通内容', 'err'); return; }
            p.logs = p.logs || [];
            p.logs.unshift({ at: at, by: self.me().id, content: '【' + type + '】' + content });
            p.lastContact = at;
            DB.save();
            UI.closeModal();
            UI.closeDrawer();
            self.render();
            UI.toast('沟通记录已保存', 'ok');
            self.openProject(id);
          });
        }
      });
    },

    projectForm: function (id) {
      var self = this;
      var p = id ? DB.project(id) : null;
      var custs = this.customers();
      var owners = this.teamUsers().filter(function (u) { return u.role !== 'admin'; });
      if (!owners.length) owners = [this.me()];

      var custOpts = custs.map(function (c) {
        return '<option value="' + c.id + '"' + (p && p.customerId === c.id ? ' selected' : '') + '>' + esc(c.short || c.name) + '</option>';
      }).join('');
      var ownerOpts = owners.map(function (u) {
        return '<option value="' + u.id + '"' + (p ? p.owner === u.id : u.id === self.me().id) + '>' + esc(u.name) + '</option>';
      }).join('');
      var catOpts = DB.CATEGORIES.map(function (c) {
        return '<option value="' + c.k + '"' + (p ? p.category === c.k : c.k === 'D') + '>' + esc(c.n) + '</option>';
      }).join('');
      var typeOpts = DB.PROJECT_TYPES.map(function (t) {
        return '<option value="' + t + '"' + (p && p.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('');

      UI.modal({
        title: p ? '编辑项目' : '新建项目',
        sub: p ? p.code + ' · 修改后立即生效' : '按项目报备表录入：项目信息 + 客户信息',
        width: 740,
        body:
          '<div class="grid cols-2">' +
            field('项目名称 *', '<input class="input" name="name" value="' + esc(p ? p.name : '') + '" />') +
            field('关联客户 *', '<select class="select" name="customerId">' + custOpts + '</select>') +
            field('项目类别', '<select class="select" name="category">' + catOpts + '</select>') +
            field('项目类型', '<select class="select" name="type">' + typeOpts + '</select>') +
            field('项目金额（万）', '<input class="input" type="number" name="amount" min="0" value="' + (p ? p.amount : 0) + '" />') +
            field('赢单概率(%)', '<input class="input" type="number" name="probability" min="0" max="100" value="' + (p ? p.probability : 30) + '" />') +
            field('项目地址', '<input class="input" name="address" value="' + esc(p ? p.address : '') + '" placeholder="城市 + 区，门牌可留待补充" />') +
            field('投标 / 采购时间', '<input class="input" type="date" name="bidAt" value="' + (p && p.bidAt ? p.bidAt : '') + '" />') +
            field('报备成功时间', '<input class="input" type="date" name="reportAt" value="' + (p && p.reportAt ? p.reportAt : UI.todayISO()) + '" />') +
            field('报备续报时间', '<input class="input" type="date" name="renewAt" value="' + (p && p.renewAt ? p.renewAt : '') + '" />') +
            field('成交日期（A/B）', '<input class="input" type="date" name="dealAt" value="' + (p && p.dealAt ? p.dealAt : '') + '" />') +
            field('最近沟通', '<input class="input" type="date" name="lastContact" value="' + (p && p.lastContact ? p.lastContact : UI.todayISO()) + '" />') +
            field('负责人', '<select class="select" name="owner">' + ownerOpts + '</select>') +
            '<div style="grid-column:1/-1">' + field('跟进记录 / 备注', '<textarea class="textarea" name="remark">' + esc(p ? p.remark : '') + '</textarea>') + '</div>' +
          '</div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>报备有效期规则暂未启用，只记录成功与续报日期；类别决定沟通频次提醒。</span></div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>保存</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var f = {};
            el.querySelectorAll('[name]').forEach(function (n) { f[n.name] = n.value.trim(); });
            if (!f.name) { UI.toast('请填写项目名称', 'err'); return; }
            if (!f.customerId) { UI.toast('请选择关联客户', 'err'); return; }
            var owner = f.owner || self.me().id;
            var category = f.category || 'D';
            var prob = Number(f.probability) || 0;
            if (category === 'A' || category === 'B') prob = 100;
            if (category === 'F') prob = 0;
            var payload = {
              name: f.name, customerId: f.customerId, category: category, type: f.type || '会议',
              amount: Number(f.amount) || 0, probability: prob, address: f.address || '—',
              bidAt: f.bidAt || null, reportAt: f.reportAt || null, renewAt: f.renewAt || null,
              dealAt: f.dealAt || (['A', 'B'].indexOf(category) > -1 ? UI.todayISO() : null),
              lastContact: f.lastContact || null,
              owner: owner, team: DB.user(owner).team, remark: f.remark
            };
            if (p) {
              Object.assign(p, payload);
            } else {
              payload.id = DB.uid('j');
              payload.code = 'PJ-' + (2600 + DB.data.projects.length + 1);
              payload.from = null;
              payload.logs = [];
              DB.data.projects.unshift(payload);
            }
            DB.save();
            UI.closeModal();
            self.render();
            UI.toast(p ? '项目已更新' : '项目已创建', 'ok');
            if (p) self.openProject(p.id);
          });
        }
      });
    },

    deleteProject: function (id) {
      var self = this;
      var p = DB.project(id);
      UI.confirm({
        title: '删除项目', desc: '确认删除「' + p.name + '」？删除后驾驶舱统计与客户关联项目同步移除。',
        okText: '确认删除', danger: true,
        onOk: function () {
          DB.data.projects = DB.data.projects.filter(function (x) { return x.id !== id; });
          DB.save();
          UI.closeDrawer();
          self.render();
          UI.toast('项目已删除', 'ok');
        }
      });
    },

    /* ---------------- 可预见项目动作 ---------------- */
    openForesight: function (id) {
      var self = this;
      var p = DB.foresight(id);
      if (!p) return;
      if (!this.inScope(p.owner)) { UI.toast('该项目不在你的数据范围内', 'err'); return; }
      var c = DB.customer(p.customerId);
      var linked = DB.data.projects.filter(function (j) { return j.from === id; });

      var footer = '<button class="btn" data-close>关闭</button>' +
        (this.can('foresight.edit') ? '<button class="btn" data-edit>编辑</button>' : '') +
        (this.can('foresight.convert') && p.status === '跟进中' ? '<button class="btn accent" data-convert>转为正式项目</button>' : '');

      UI.drawer({
        eyebrow: '可预见项目 · FORESEEABLE',
        title: esc(p.name),
        sub: '<span class="mono">' + p.code + '</span> · 预计启动 ' + esc(p.expectStart || '未定'),
        width: 580,
        body:
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:16px">' + UI.confBadge(p.confidence) +
            '<span class="badge ' + (p.status === '已转项目' ? 'teal' : p.status === '已放弃' ? 'danger' : 'accent') + '">' + esc(p.status) + '</span>' +
            '<span class="badge ghost">' + esc(p.source) + '</span></div>' +
          '<div class="card"><div class="card-bd"><div class="info-grid">' +
            info('关联客户', c ? esc(c.name) : '客户已删除') +
            info('项目类型', esc(p.type || '—')) +
            info('预计金额', UI.money(p.amount)) +
            info('置信度', p.confidence) +
            info('预计启动', p.expectStart || '未定') +
            info('负责人', DB.user(p.owner).name + '（' + DB.team(p.team).name + '）') +
            info('创建时间', UI.fmtDate(p.createdAt)) +
            info('下一步动作', p.nextAction || '—') +
            info('已转项目', linked.length ? linked.map(function (j) { return j.code; }).join('、') : '—') +
          '</div>' +
          (p.remark ? '<div class="mt-16" style="font-size:12px;color:var(--ink-3);line-height:1.75;border-top:1px dashed var(--line);padding-top:12px">' + esc(p.remark) + '</div>' : '') +
          '</div></div>' +
          '<div class="notice mt-16">' + I('warn') + '<span>可预见项目 = 尚未立项但已有明确需求的预期收入，用于提前锁定产能与资源；转入正式项目后才计入项目台账与签约预测。</span></div>',
        footer: footer,
        onMount: function (w) {
          w.querySelectorAll('[data-close]').forEach(function (n) { n.addEventListener('click', UI.closeDrawer); });
          var eb = w.querySelector('[data-edit]');
          if (eb) eb.addEventListener('click', function () { self.foresightForm(id); });
          var cb = w.querySelector('[data-convert]');
          if (cb) cb.addEventListener('click', function () { self.convertForesight(id); });
        }
      });
    },

    foresightForm: function (id) {
      var self = this;
      var p = id ? DB.foresight(id) : null;
      var custs = this.customers();
      var owners = this.teamUsers().filter(function (u) { return u.role !== 'admin'; });
      if (!owners.length) owners = [this.me()];
      var custOpts = custs.map(function (c) {
        return '<option value="' + c.id + '"' + (p && p.customerId === c.id ? ' selected' : '') + '>' + esc(c.short || c.name) + '</option>';
      }).join('');
      var ownerOpts = owners.map(function (u) {
        return '<option value="' + u.id + '"' + (p ? p.owner === u.id : u.id === self.me().id) + '>' + esc(u.name) + '</option>';
      }).join('');
      var confOpts = DB.CONFIDENCE.map(function (c) { return '<option' + (p && p.confidence === c ? ' selected' : '') + '>' + c + '</option>'; }).join('');
      var typeOpts = DB.PROJECT_TYPES.map(function (t) {
        return '<option value="' + t + '"' + (p && p.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('');
      var srcOpts = DB.SOURCES.map(function (s) { return '<option' + (p && p.source === s ? ' selected' : '') + '>' + s + '</option>'; }).join('');
      var statusOpts = ['跟进中', '已转项目', '已放弃'].map(function (s) { return '<option' + (p && p.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('');

      UI.modal({
        title: p ? '编辑可预见项目' : '新建可预见项目',
        sub: '用于登记尚未立项、但已可预见的项目需求与预期收入',
        width: 700,
        body:
          '<div class="grid cols-2">' +
            field('项目名称 *', '<input class="input" name="name" value="' + esc(p ? p.name : '') + '" />') +
            field('关联客户 *', '<select class="select" name="customerId">' + custOpts + '</select>') +
            field('项目类型', '<select class="select" name="type">' + typeOpts + '</select>') +
            field('预计金额（万）', '<input class="input" type="number" name="amount" min="0" value="' + (p ? p.amount : 0) + '" />') +
            field('置信度', '<select class="select" name="confidence">' + confOpts + '</select>') +
            field('预计启动日期', '<input class="input" type="date" name="expectStart" value="' + (p ? p.expectStart : '') + '" />') +
            field('负责人', '<select class="select" name="owner">' + ownerOpts + '</select>') +
            field('来源', '<select class="select" name="source">' + srcOpts + '</select>') +
            field('状态', '<select class="select" name="status">' + statusOpts + '</select>') +
            '<div style="grid-column:1/-1">' + field('下一步动作', '<input class="input" name="nextAction" value="' + esc(p ? (p.nextAction || '') : '') + '" placeholder="如：12 月底前完成需求确认" />') + '</div>' +
            '<div style="grid-column:1/-1">' + field('备注', '<textarea class="textarea" name="remark">' + esc(p ? p.remark : '') + '</textarea>') + '</div>' +
          '</div>',
        footer: '<button class="btn" data-cancel>取消</button><button class="btn primary" data-save>保存</button>',
        onMount: function (el) {
          el.querySelector('[data-cancel]').addEventListener('click', UI.closeModal);
          el.querySelector('[data-save]').addEventListener('click', function () {
            var f = {};
            el.querySelectorAll('[name]').forEach(function (n) { f[n.name] = n.value.trim(); });
            if (!f.name) { UI.toast('请填写项目名称', 'err'); return; }
            if (!f.customerId) { UI.toast('请选择关联客户', 'err'); return; }
            var owner = f.owner || self.me().id;
            var payload = {
              name: f.name, customerId: f.customerId, type: f.type || '会议', amount: Number(f.amount) || 0,
              confidence: f.confidence, expectStart: f.expectStart || '', owner: owner,
              team: DB.user(owner).team, source: f.source, status: f.status || '跟进中',
              nextAction: f.nextAction, remark: f.remark
            };
            if (p) {
              Object.assign(p, payload);
            } else {
              payload.id = DB.uid('p');
              payload.code = 'FP-' + (2600 + DB.data.foreseeables.length + 1);
              payload.createdAt = UI.todayISO();
              DB.data.foreseeables.unshift(payload);
            }
            DB.save();
            UI.closeModal();
            self.render();
            UI.toast(p ? '可预见项目已更新' : '可预见项目已创建', 'ok');
          });
        }
      });
    },

    convertForesight: function (id) {
      var self = this;
      var p = DB.foresight(id);
      UI.confirm({
        title: '转为正式项目',
        desc: '将「' + p.name + '」转为正式项目，金额 ' + UI.money(p.amount) + '，负责人 ' + DB.user(p.owner).name + '。转换后可继续维护项目阶段与签约预测。',
        okText: '确认转换',
        onOk: function () {
          var pid = DB.uid('j');
          DB.data.projects.unshift({
            id: pid, code: 'PJ-' + (2600 + DB.data.projects.length + 1), name: p.name,
            customerId: p.customerId, category: 'D', type: p.type || '会议', amount: p.amount,
            probability: 30, address: (DB.customer(p.customerId) || {}).address || '—',
            bidAt: p.expectStart || null, reportAt: UI.todayISO(), renewAt: null, dealAt: null,
            lastContact: UI.todayISO(), owner: p.owner, team: p.team, from: p.id,
            logs: [{ at: UI.todayISO(), by: p.owner, content: '由可预见项目 ' + p.code + ' 转入。' }],
            remark: '由可预见项目 ' + p.code + ' 转入。'
          });
          p.status = '已转项目';
          DB.save();
          UI.closeDrawer();
          self.render();
          UI.toast('已转为正式项目', 'ok');
          self.go('#/projects');
        }
      });
    },

    /* ---------------- 权限设置动作 ---------------- */
    togglePerm: function (roleId, key, val) {
      DB.data.roleMatrix[roleId].perms[key] = val;
      DB.save();
      this.render();
      UI.toast('权限已更新：' + DB.ROLES.filter(function (r) { return r.id === roleId; })[0].name, 'ok');
    },
    setScope: function (roleId, scope) {
      DB.data.roleMatrix[roleId].scope = scope;
      DB.save();
      this.renderRail();
      this.render();
      UI.toast('数据范围已调整为「' + { all: '全部', team: '本团队', self: '仅本人' }[scope] + '」', 'ok');
    },
    setUserRole: function (userId, role) {
      var u = DB.user(userId);
      u.role = role;
      DB.save();
      this.render();
      UI.toast(u.name + ' 的角色已改为 ' + DB.ROLES.filter(function (r) { return r.id === role; })[0].name, 'ok');
    }
  };

  /* 小工具：信息项 */
  function info(k, v) {
    return '<div class="info-item"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
  }
  function field(label, control) {
    return '<div class="field"><label>' + label + '</label>' + control + '</div>';
  }
  var esc = UI.esc;

  /* ---------- 登记表字段：详情只读渲染 ---------- */
  function custValue(c, f) {
    var v = c[f.k];
    if (f.k === 'owner') return esc(DB.user(c.owner).name) + '（' + esc(DB.team(c.team).name) + '）';
    if (f.k === 'status') return UI.statusBadge(c.status);
    if (f.k === 'level') return UI.levelBadge(c.level);
    if (f.k === 'nextFollow') return c.nextFollow ? UI.fmtDate(c.nextFollow) + ' · ' + UI.dueLabel(c.nextFollow) : '未安排';
    if (f.k === 'visitedHQ' || f.k === 'referral' || f.k === 'planOut' || f.k === 'budget') {
      return v === '是' ? '<span class="badge teal">是</span>' : '<span class="badge ghost">否</span>';
    }
    if (f.t === 'number') return v == null || v === '' ? '—' : UI.num(v);
    if (f.t === 'date') return UI.fmtDate(v);
    if (v == null || v === '') return '—';
    if (f.t === 'textarea') return '<span style="white-space:pre-wrap">' + esc(v) + '</span>';
    return esc(v);
  }

  function contactsTable(c) {
    var list = c.contacts || [];
    if (!list.length) return '<div class="muted mt-16" style="font-size:12px">暂无联系人</div>';
    return '<div class="mini-tbl-wrap mt-16"><table class="mini-tbl"><thead><tr>' +
      '<th>姓名</th><th>职位</th><th>项目决定权</th><th>血浓程度</th><th>联系方式</th><th>年龄</th><th>性格</th><th>喜好</th><th>关系</th>' +
      '</tr></thead><tbody>' + list.map(function (p) {
        return '<tr><td><b>' + esc(p.name || '—') + '</b></td><td>' + esc(p.title || '—') + '</td>' +
          '<td>' + esc(p.decision || '—') + '</td><td class="mono">' + DB.bloodText(p.blood) + '</td>' +
          '<td class="mono">' + esc(p.phone || '—') + '</td><td class="num">' + esc(p.age || '—') + '</td>' +
          '<td>' + esc(p.personality || '—') + '</td><td>' + esc(p.hobby || '—') + '</td><td>' + esc(p.relation || '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---------- 登记表字段：表单控件 ---------- */
  function formControl(f, val, owners, meId) {
    var v = val == null ? '' : String(val);
    var name = 'data-f="' + f.k + '"';
    if (f.t === 'owner') {
      return '<select class="select" ' + name + '>' + owners.map(function (u) {
        return '<option value="' + u.id + '"' + (v ? v === u.id : u.id === meId ? ' selected' : '') + '>' +
          esc(u.name) + ' · ' + esc(DB.team(u.team).name) + '</option>';
      }).join('') + '</select>';
    }
    if (f.t === 'select') {
      var opts = f.opts.slice();
      if (v && opts.indexOf(v) < 0) opts.push(v);
      return '<select class="select" ' + name + '>' + opts.map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('') + '</select>';
    }
    if (f.t === 'textarea') {
      return '<textarea class="textarea" ' + name + ' placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
    }
    if (f.t === 'number') return '<input class="input" type="number" min="0" ' + name + ' value="' + esc(v) + '" />';
    if (f.t === 'date') return '<input class="input" type="date" ' + name + ' value="' + esc(v) + '" />';
    return '<input class="input" ' + name + ' value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '" />';
  }

  function contactControl(f, val) {
    var v = val == null ? '' : String(val);
    if (f.k === 'blood') {
      if (!v) v = '3';
      return '<select class="select" data-cf="blood">' + DB.BLOOD.map(function (b, i) {
        var n = String(i + 1);
        return '<option value="' + n + '"' + (v === n ? ' selected' : '') + '>' + n + ' · ' + b + '</option>';
      }).join('') + '</select>';
    }
    if (f.t === 'select') {
      var opts = f.opts.slice();
      if (v && opts.indexOf(v) < 0) opts.push(v);
      return '<select class="select" data-cf="' + f.k + '">' + opts.map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('') + '</select>';
    }
    if (f.t === 'number') return '<input class="input" type="number" min="0" data-cf="' + f.k + '" value="' + esc(v) + '" />';
    return '<input class="input" data-cf="' + f.k + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '" />';
  }

  function contactRow(p) {
    p = p || {};
    return '<div class="contact-row" data-contact>' +
      '<div class="cr-hd"><b>联系人</b><button class="btn ghost sm" data-rm-contact>移除</button></div>' +
      '<div class="grid cols-2">' + DB.CONTACT_FIELDS.map(function (f) {
        return '<div>' + field(f.label || f.n, contactControl(f, p[f.k])) + '</div>';
      }).join('') + '</div></div>';
  }

  function contactsEditor(c) {
    var list = c && c.contacts && c.contacts.length ? c.contacts : [{}];
    return '<div style="grid-column:1/-1">' +
      '<div class="contact-head"><span class="lbl">联系人（多个）</span>' +
      '<button class="btn ghost sm" data-add-contact>' + UI.icon('plus') + '添加联系人</button></div>' +
      '<div data-contacts>' + list.map(contactRow).join('') + '</div></div>';
  }

  function bindContactRemove(root) {
    root.querySelectorAll('[data-rm-contact]').forEach(function (n) {
      if (n.getAttribute('data-bound')) return;
      n.setAttribute('data-bound', '1');
      n.addEventListener('click', function () {
        var row = n.closest('[data-contact]');
        if (row) row.remove();
      });
    });
  }

  App.info = info;
  App.field = field;
  window.App = App;

  document.addEventListener('DOMContentLoaded', function () { App.init(); });
  if (document.readyState !== 'loading') App.init();
})();
