/* ============================================================
   启程 CRM · 应用内核（会话 / 权限 / 路由 / 全局动作）
   ============================================================ */
(function () {
  'use strict';

  var SESSION_KEY = 'qicheng.crm.session.v3';
  var esc = UI.esc, I = UI.icon;

  var App = {
    state: {
      session: null,
      route: { name: 'dashboard', query: {} },
      ui: {
        customer: { tab: 'mine', kw: '', role: 'all', scale: 'all', owner: 'all', idle: 'all', view: 'tbl', page: 1 },
        project: { cat: 'all', type: 'all', owner: 'all', approval: 'all', view: 'list', kw: '', page: 1 },
        foresight: { conf: 'all', status: 'all', kw: '' }
      }
    },

    /* ---------- 会话 ---------- */
    me: function () { return DB.user(this.state.session); },
    login: function (id) {
      this.state.session = id;
      try { localStorage.setItem(SESSION_KEY, id); } catch (e) { /* ignore */ }
      this.state.ui.customer.tab = DB.user(id).role === 'sales' ? 'mine' : 'all';
      document.getElementById('login').hidden = true;
      document.getElementById('shell').hidden = false;
      this.go('dashboard');
    },
    logout: function () {
      this.state.session = null;
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
      UI.closeDrawer(); UI.closeModal();
      document.getElementById('shell').hidden = true;
      document.getElementById('login').hidden = false;
      this.renderLogin();
    },

    /* ---------- 权限 ---------- */
    can: function (perm) {
      if (!perm) return true;
      var me = this.me();
      if (!me || !me.role) return false;
      return !!(DB.data.perms[me.role] && DB.data.perms[me.role][perm]);
    },
    scope: function () { return DB.ROLES[this.me().role].scope; },
    scopeName: function () {
      var s = this.scope();
      return s === 'all' ? '全部数据' : s === 'team' ? '本团队' : '本人数据';
    },
    inScope: function (ownerId) {
      var s = this.scope(), me = this.me();
      if (s === 'all') return true;
      if (s === 'self') return ownerId === me.id;
      return DB.user(ownerId).team === me.team || ownerId === me.id;
    },

    /* ---------- 数据视图 ---------- */
    customers: function () {
      var self = this;
      return DB.data.customers.filter(function (c) { return self.inScope(c.owner); });
    },
    projects: function () {
      var self = this;
      return DB.data.projects.filter(function (p) { return self.inScope(p.owner); });
    },
    foresees: function () {
      var self = this;
      return DB.data.foresees.filter(function (p) { return self.inScope(p.owner); });
    },
    owners: function () {
      var s = this.scope(), me = this.me();
      return DB.data.users.filter(function (u) {
        if (s === 'all') return true;
        if (s === 'self') return u.id === me.id;
        return u.team === me.team;
      });
    },
    pageTabs: function (active) {
      var tabs = [
        { k: 'projects', n: '项目台账', go: '#/projects' },
        { k: 'foreseeables', n: '可预见项目', go: '#/foreseeables' }
      ];
      return '<div class="tabs">' + tabs.map(function (t) {
        return '<button class="tab' + (active === t.k ? ' on' : '') + '" data-go="' + t.go + '">' + t.n + '</button>';
      }).join('') + '</div>';
    },

    /* ---------- 路由 ---------- */
    go: function (hash) {
      var h = String(hash).replace(/^#\/?/, '');
      if (location.hash === '#/' + h) this.render();
      else location.hash = '/' + h;
    },
    parse: function () {
      var h = (location.hash || '#/dashboard').replace(/^#\/?/, '');
      var p = h.split('?');
      var seg = p[0].split('/').filter(Boolean);
      var q = {};
      (p[1] || '').split('&').filter(Boolean).forEach(function (kv) {
        var a = kv.split('=');
        q[a[0]] = decodeURIComponent(a[1] || '');
      });
      return { name: seg[0] || 'dashboard', sub: seg[1] || '', query: q };
    },
    render: function () {
      var me = this.me();
      if (!me) return;
      var r = this.parse();
      this.state.route = r;

      // 路由权限
      var need = { dashboard: 'menu.dashboard', customers: 'menu.customer', projects: 'menu.project', foreseeables: 'menu.project', settings: 'menu.setting' }[r.name];
      if (need && !this.can(need)) { UI.toast('当前角色无权访问该模块'); this.go('dashboard'); return; }

      // query 同步筛选（仅在 hash 变化时执行，避免覆盖页内交互）
      if (this._lastHash !== location.hash) {
        this._lastHash = location.hash;
        if (r.name === 'customers') {
          if (r.query.tab) this.state.ui.customer.tab = r.query.tab;
          if (r.query.idle) this.state.ui.customer.idle = r.query.idle;
          if (r.query.kw) this.state.ui.customer.kw = r.query.kw;
        }
        if (r.name === 'projects' && r.query.cat) this.state.ui.project.cat = r.query.cat;
      }

      var page;
      if (r.name === 'customers') page = Pages.customers();
      else if (r.name === 'projects') page = Pages.projects('projects');
      else if (r.name === 'foreseeables') page = Pages.projects('foreseeables');
      else if (r.name === 'settings') page = (r.sub === 'users') ? Pages.settingsUsers() : Pages.settingsRoles();
      else page = Pages.dashboard();

      var view = document.getElementById('view');
      if (!document.getElementById('drawer').hidden) UI.closeDrawer();
      view.innerHTML = page.html;
      if (page.mount) page.mount(view);
      this.renderNav();
      this.renderChrome();
      window.scrollTo(0, 0);
    },

    renderNav: function () {
      var me = this.me(), r = this.state.route;
      var groups = [
        { g: '工作台', items: [{ k: 'dashboard', n: '工作台', go: '#/dashboard', ic: 'dashboard', perm: 'menu.dashboard' }] },
        { g: '客户', items: [{ k: 'customers', n: '客户管理', go: '#/customers', ic: 'users', perm: 'menu.customer', badge: DB.data.customers.filter(function (c) { return c.approval === '待审批'; }).length }] },
        { g: '项目', items: [
          { k: 'projects', n: '项目台账', go: '#/projects', ic: 'briefcase', perm: 'menu.project' },
          { k: 'foreseeables', n: '可预见项目', go: '#/foreseeables', ic: 'target', perm: 'menu.project' }
        ] },
        { g: '设置', items: [
          { k: 'settings', n: '角色与权限', go: '#/settings/roles', ic: 'settings', perm: 'menu.setting' },
          { k: 'users', n: '账号与团队', go: '#/settings/users', ic: 'users', perm: 'menu.setting' }
        ] }
      ];
      var html = '';
      groups.forEach(function (grp) {
        var items = grp.items.filter(function (it) { return App.can(it.perm); });
        if (!items.length) return;
        html += '<div class="nav-group">' + grp.g + '</div>';
        items.forEach(function (it) {
          var on = (r.name === it.k) || (it.k === 'users' && r.name === 'settings' && r.sub === 'users') ||
            (it.k === 'settings' && r.name === 'settings' && r.sub !== 'users');
          html += '<button class="nav-item' + (on ? ' on' : '') + '" data-go="' + it.go + '">' +
            '<span class="ni-ico">' + I(it.ic, 15) + '</span><span>' + it.n + '</span>' +
            (it.badge ? '<span class="ni-badge">' + it.badge + '</span>' : '') + '</button>';
        });
      });
      document.getElementById('nav').innerHTML = html;

      var m = DB.ROLES[me.role];
      document.getElementById('sideUser').innerHTML =
        '<span class="avatar" style="width:28px;height:28px;font-size:11px">' + esc(me.name.slice(0, 1)) + '</span>' +
        '<div><div class="su-name">' + esc(me.name) + '</div><div class="su-role">' + m.n + ' · ' + esc(DB.team(me.team).name) + '</div></div>';
      document.getElementById('topUser').textContent = me.name.slice(0, 1);
      document.getElementById('topUser').title = me.name + ' · ' + m.n;
    },

    renderChrome: function () {
      var r = this.state.route;
      var map = {
        dashboard: '工作台', customers: '客户管理', projects: '项目台账',
        foreseeables: '可预见项目', settings: r.sub === 'users' ? '账号与团队' : '角色与权限'
      };
      var sub = { dashboard: '总览', customers: this.scopeName(), projects: this.scopeName(), foreseeables: this.scopeName(), settings: '系统设置' }[r.name] || '';
      document.getElementById('crumb').innerHTML =
        '<b>启程 CRM</b><span class="sep">/</span>' + (map[r.name] || '工作台') +
        (sub ? '<span class="sep">/</span><span>' + sub + '</span>' : '');
      document.title = (map[r.name] || '工作台') + ' · 启程 CRM';
    },

    renderLogin: function () {
      var list = DB.data.users.map(function (u) {
        var m = DB.ROLES[u.role];
        return '<button class="login-item" data-login="' + u.id + '">' +
          '<span class="li-ava">' + esc(u.name.slice(0, 1)) + '</span>' +
          '<span><span class="li-name">' + esc(u.name) + ' · ' + m.n + '</span><br>' +
          '<span class="li-meta">' + esc(u.title) + ' · ' + esc(DB.team(u.team).name) + ' · ' + (m.scope === 'all' ? '全部数据' : m.scope === 'team' ? '本团队' : '本人') + '</span></span></button>';
      }).join('');
      document.getElementById('loginList').innerHTML = list;
    },

    /* ---------- 动作：客户表单 ---------- */
    customerForm: function (id) {
      var c = id ? DB.customer(id) : null;
      var v = c || {
        name: '', short: '', role: '甲方', tier: 'B', scale: DB.SCALES[1], industry: '制造业', usage: '',
        address: '', source: '转介绍', owner: this.me().id, network: '', cameToHQ: '否',
        competitor: '', followingProject: '', oppCount: 0, history: '', systems: '',
        gift: '', care: '', visits: 0, referral: '否', planOut: '否', budget: '否',
        amount25: 0, amount26: 0, lostReason: '', contacts: [], lastFollow: '', nextFollow: '',
        blood: 3, decision: '影响人', age: '', personality: '', hobby: '', relation: ''
      };
      var body =
        grp('基础档案', [
          f('name', '客户名称', v.name, { req: 1, wide: 1 }),
          f('short', '客户简称', v.short),
          fsel('role', '客户类型', DB.ROLES_LIST, v.role),
          fsel('tier', '客户分层', DB.TIERS, v.tier, 'A/B/C 三档'),
          fsel('scale', '公司规模', DB.SCALES, v.scale),
          fsel('industry', '行业', DB.INDUSTRIES, v.industry),
          f('usage', '客户用量', v.usage, { ph: '如：年采购约 120 套' }),
          fsel('source', '客户来源', DB.SOURCES, v.source),
          f('address', '准确地址', v.address),
          fselUser('owner', '负责人', v.owner)
        ]) +
        grp('关系网与决策链', [
          f('network', '关系网', v.network, { wide: 1, ph: '谁—谁—谁 的链路，如 信息中心—采购—副总' }),
          fsel('cameToHQ', '是否来过总部', DB.YESNO, v.cameToHQ),
          '<div class="field wide"><label>联系人（多个，可增删）</label>' + contactsEditor(v.contacts) +
            '<button class="btn sm" data-add-contact="1" type="button">+ 添加联系人</button></div>'
        ]) +
        grp('客情与动作', [
          f('gift', '客情投入（原「水果」列）', v.gift, { wide: 1, ph: '如：中秋礼盒 + 年度茶礼，约 0.6 万' }),
          f('care', '客情维护', v.care, { wide: 1 }),
          f('visits', '有效拜访次数', v.visits, { type: 'number' }),
          fsel('referral', '是否转介绍', DB.YESNO, v.referral),
          fsel('planOut', '是否产出方案', DB.YESNO, v.planOut),
          fsel('budget', '是否有标底（预算/底价）', DB.YESNO, v.budget),
          f('lastFollow', '最近跟进', v.lastFollow, { type: 'date' }),
          f('nextFollow', '下次跟进', v.nextFollow, { type: 'date' })
        ]) +
        grp('产出与竞争', [
          f('competitor', '竞品', v.competitor, { wide: 1 }),
          f('followingProject', '在跟进项目', v.followingProject),
          f('oppCount', '在跟商机数量（个）', v.oppCount, { type: 'number' }),
          f('history', '历史成交项目及品牌', v.history, { wide: 1 }),
          f('systems', '合作系统', v.systems, { wide: 1 })
        ]) +
        grp('经营结果', [
          f('amount25', '25 年成交金额（万）', v.amount25, { type: 'number' }),
          f('amount26', '26 年成交金额（万）', v.amount26, { type: 'number' }),
          f('blood', '血浓程度（主联系人）', v.blood, { type: 'number', hint: '1 陌生 — 5 铁杆' }),
          f('lostReason', '不合作原因', v.lostReason, { wide: 1 })
        ]);

      UI.modal({
        title: c ? '编辑客户 · ' + (c.short || c.name) : '新增客户',
        okText: c ? '保存修改' : '提交（销售角色进入待审批）',
        body: body,
        onMount: function (m) {
          m.querySelector('[data-add-contact]').onclick = function () {
            var box = m.querySelector('.contact-list');
            box.insertAdjacentHTML('beforeend', contactBox({}, box.children.length));
          };
          m.querySelectorAll('[data-cf-del]').forEach(function (b) {
            b.onclick = function () {
              var n = m.querySelectorAll('.contact-box').length;
              if (n <= 1) { UI.toast('至少保留一个联系人'); return; }
              b.closest('.contact-box').remove();
            };
          });
          m.querySelector('[data-save]').onclick = function () { App.saveCustomer(id); };
        }
      });
    },

    saveCustomer: function (id) {
      var root = UI.modalBody();
      function val(k) {
        var el = root.querySelector('[data-f="' + k + '"]');
        return el ? el.value.trim() : '';
      }
      var name = val('name');
      if (!name) { UI.toast('请填写客户名称'); return; }
      var contacts = [].slice.call(root.querySelectorAll('[data-contact]')).map(function (box) {
        function cv(k) { var e = box.querySelector('[data-cf="' + k + '"]'); return e ? e.value.trim() : ''; }
        return { n: cv('n'), p: cv('p'), t: cv('t'), d: cv('d'), a: +cv('a') || '', s: cv('s'), h: cv('h'), r: cv('r'), b: +cv('b') || 3 };
      }).filter(function (x) { return x.n; });

      var c = id ? DB.customer(id) : {
        id: DB.uid('c'), createdAt: UI.todayISO(), status: '跟进中', poolAt: null,
        collaborators: [], approval: this.me().role === 'sales' ? '待审批' : '已通过', remark: ''
      };
      c.name = name;
      c.short = val('short') || name.slice(0, 4);
      ['role', 'tier', 'scale', 'industry', 'usage', 'address', 'source', 'owner', 'network', 'cameToHQ',
        'gift', 'care', 'referral', 'planOut', 'budget', 'competitor', 'followingProject', 'history', 'systems', 'lostReason'].forEach(function (k) {
        c[k] = val(k);
      });
      c.visits = +val('visits') || 0;
      c.oppCount = +val('oppCount') || 0;
      c.amount25 = +val('amount25') || 0;
      c.amount26 = +val('amount26') || 0;
      c.blood = +val('blood') || 3;
      c.lastFollow = val('lastFollow') || c.lastFollow || null;
      c.nextFollow = val('nextFollow') || null;
      c.contacts = contacts;
      if (contacts.length) {
        c.phone = contacts[0].p;
        c.title = contacts[0].t;
        c.decision = contacts[0].d;
        c.age = contacts[0].a;
        c.personality = contacts[0].s;
        c.hobby = contacts[0].h;
        c.relation = contacts[0].r;
      }
      c.team = DB.user(c.owner).team;
      if (!id) DB.data.customers.unshift(c);
      DB.save();
      UI.closeModal();
      UI.toast(id ? '客户已更新' : '客户已创建' + (c.approval === '待审批' ? '，等待审批' : ''));
      this.render();
    },

    /* ---------- 动作：客户详情 ---------- */
    openCustomer: function (id) {
      var c = DB.customer(id);
      if (!c) return;
      var me = this.me();
      var idle = DB.idleDays(c);
      var projs = DB.data.projects.filter(function (p) { return p.customerId === id; });
      var fls = DB.data.follows.filter(function (f) { return f.customerId === id; })
        .sort(function (a, b) { return a.at < b.at ? 1 : -1; });

      var contactRows = (c.contacts || []).map(function (x) {
        return '<tr><td><b>' + esc(x.n) + '</b></td><td>' + esc(x.t) + '</td><td class="mono">' + esc(x.p) + '</td>' +
          '<td>' + esc(x.d) + '</td><td>' + (x.a || '—') + '</td><td>血浓 ' + x.b + '</td>' +
          '<td>' + esc(x.s || '') + (x.h ? ' · ' + esc(x.h) : '') + '</td><td>' + esc(x.r || '') + '</td></tr>';
      }).join('');

      var body =
        section('基础档案', '<div class="info-grid">' +
          info('客户名称', esc(c.name), true) +
          info('客户类型', UI.badge(c.role, 'line')) +
          info('客户分层', UI.badge(c.tier, 'g')) +
          info('公司规模', esc(c.scale)) +
          info('行业', esc(c.industry)) +
          info('客户用量', esc(c.usage)) +
          info('客户来源', esc(c.source)) +
          info('准确地址', esc(c.address), true) +
          '</div>') +
        section('关系网与决策链', '<div class="info-grid">' +
          info('关系网', esc(c.network), true) +
          info('是否来过总部', esc(c.cameToHQ)) +
          info('血浓程度', '血浓 ' + c.blood + ' / 5') +
          info('主联系人职位', esc(c.title)) +
          info('项目决定权', esc(c.decision)) +
          '</div>' +
          '<div style="margin-top:8px" class="tbl-wrap"><table class="mini-tbl"><thead><tr>' +
          '<th>姓名</th><th>职位</th><th>联系方式</th><th>决定权</th><th>年龄</th><th>血浓</th><th>性格 / 喜好</th><th>关系</th>' +
          '</tr></thead><tbody>' + (contactRows || '<tr><td colspan="8" class="muted">未登记联系人</td></tr>') + '</tbody></table></div>') +
        section('客情与动作', '<div class="info-grid">' +
          info('客情投入（水果）', esc(c.gift), true) +
          info('客情维护', esc(c.care), true) +
          info('有效拜访次数', c.visits + ' 次') +
          info('是否转介绍', esc(c.referral)) +
          info('是否产出方案', esc(c.planOut)) +
          info('是否有标底', esc(c.budget)) +
          info('最近跟进', UI.fmtDate(c.lastFollow)) +
          info('未跟进天数', idle + ' 天', false) +
          '</div>') +
        section('产出与竞争', '<div class="info-grid">' +
          info('竞品', esc(c.competitor), true) +
          info('在跟进项目', esc(c.followingProject)) +
          info('在跟商机数量', c.oppCount + ' 个') +
          info('历史成交项目及品牌', esc(c.history), true) +
          info('合作系统', esc(c.systems), true) +
          '</div>') +
        section('经营结果', '<div class="info-grid">' +
          info('25 年成交金额', UI.num(c.amount25) + ' 万') +
          info('26 年成交金额', UI.num(c.amount26) + ' 万') +
          info('客户状态', UI.statusBadge(c.status)) +
          info('审批状态', UI.apprBadge(c.approval)) +
          info('负责人', esc(DB.user(c.owner).name)) +
          info('协作人', (c.collaborators || []).map(function (u) { return DB.user(u).name; }).join('、') || '—') +
          info('不合作原因', esc(c.lostReason), true) +
          '</div>') +
        section('关联项目（' + projs.length + '）', projs.length ? '<div class="tbl-wrap"><table class="mini-tbl"><thead><tr>' +
          '<th>项目</th><th>类别</th><th>金额</th><th>投标/采购</th></tr></thead><tbody>' +
          projs.map(function (p) {
            return '<tr data-proj="' + p.id + '"><td>' + esc(p.name) + '</td><td>' + UI.catBadge(p.cat) + '</td>' +
              '<td class="num-cell">' + UI.num(p.amount) + ' 万</td><td>' + UI.fmtDate(p.bidAt) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty">暂无项目，可在项目台账新增</div>') +
        section('跟进记录（' + fls.length + '）', fls.length ? '<div class="timeline">' + fls.map(function (f) {
          return '<div class="tl-item"><div class="tl-head"><span class="tl-type">' + esc(f.type) + '</span>' +
            '<span>' + UI.fmtDate(f.at) + '</span><span class="muted">' + esc(DB.user(f.by).name) + '</span></div>' +
            '<div class="tl-content">' + esc(f.content) + '</div>' +
            (f.next ? '<div class="tl-next">下一步：' + esc(f.next) + ' · ' + UI.fmtDate(f.nextAt) + '</div>' : '') + '</div>';
        }).join('') + '</div>' : '<div class="empty">还没有跟进记录</div>');

      var acts =
        (this.can('cust.edit') ? '<button class="btn sm" data-act="followForm" data-id="' + c.id + '">写跟进</button>' : '') +
        (this.can('cust.approve') && c.approval === '待审批' ? '<button class="btn sm primary" data-act="approveCustomer" data-id="' + c.id + '">通过审批</button>' : '') +
        (this.can('cust.pool') && c.status === '公海' ? '<button class="btn sm" data-act="claimCustomer" data-id="' + c.id + '">认领</button>' : '') +
        (this.can('cust.pool') && c.status !== '公海' ? '<button class="btn sm" data-act="toPool" data-id="' + c.id + '">划入公海</button>' : '') +
        (this.can('cust.transfer') ? '<button class="btn sm" data-act="transferForm" data-id="' + c.id + '">转移</button>' : '') +
        (this.can('cust.edit') ? '<button class="btn sm" data-act="customerForm" data-id="' + c.id + '">编辑</button>' : '') +
        (this.can('cust.del') ? '<button class="btn sm danger" data-act="delCustomer" data-id="' + c.id + '">删除</button>' : '');

      UI.drawer(
        '<div class="dr-head"><div class="row" style="justify-content:space-between">' +
          '<div><div class="dr-title">' + esc(c.short || c.name) + ' ' + UI.statusBadge(c.status) + UI.apprBadge(c.approval) + '</div>' +
          '<div class="dr-sub"><span>' + esc(c.role) + '</span><span>分层 ' + c.tier + '</span><span>' + esc(c.industry) + '</span>' +
          '<span>未跟进 ' + idle + ' 天</span><span>负责人 ' + esc(DB.user(c.owner).name) + '</span></div></div>' +
          '<button class="dr-close" data-close-drawer="1">×</button></div></div>' +
        '<div class="dr-body">' + body + '</div>' +
        '<div class="dr-foot">' + acts + '</div>'
      );
    },

    /* ---------- 跟进 ---------- */
    followForm: function (id) {
      var c = DB.customer(id);
      UI.modal({
        title: '写跟进 · ' + (c ? c.short : ''),
        okText: '保存跟进',
        body: '<div class="form-grid">' +
          fsel('type', '跟进方式', ['电话', '微信', '拜访', '邮件', '会议'], '电话') +
          f('at', '跟进日期', UI.todayISO(), { type: 'date' }) +
          f('content', '跟进内容', '', { wide: 1, area: 1, req: 1 }) +
          f('next', '下一步动作', '', { wide: 1 }) +
          f('nextAt', '下次跟进日期', '', { type: 'date' }) +
          '</div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () { App.saveFollow(id); };
        }
      });
    },
    saveFollow: function (id) {
      var root = UI.modalBody();
      function v(k) { var e = root.querySelector('[data-f="' + k + '"]'); return e ? e.value.trim() : ''; }
      if (!v('content')) { UI.toast('请填写跟进内容'); return; }
      var f = { id: DB.uid('fl'), customerId: id, type: v('type'), by: this.me().id, at: v('at') || UI.todayISO(), content: v('content'), next: v('next'), nextAt: v('nextAt') || null };
      DB.data.follows.unshift(f);
      var c = DB.customer(id);
      c.lastFollow = f.at;
      c.nextFollow = f.nextAt || c.nextFollow;
      DB.save();
      UI.closeModal();
      UI.closeDrawer();
      UI.toast('跟进已记录');
      this.render();
    },

    approveCustomer: function (id) {
      var c = DB.customer(id);
      c.approval = '已通过';
      DB.save(); UI.closeDrawer(); UI.toast('审批已通过'); this.render();
    },
    approveProject: function (id) {
      var p = DB.project(id);
      p.approval = '已通过';
      DB.save(); UI.closeDrawer(); UI.toast('项目审批已通过'); this.render();
    },

    toPool: function (id) {
      var c = DB.customer(id);
      c.status = '公海';
      c.poolAt = UI.todayISO();
      c.owner = '';
      DB.save(); UI.closeDrawer(); UI.toast('已划入公海'); this.render();
    },
    claimCustomer: function (id) {
      var c = DB.customer(id);
      c.owner = this.me().id;
      c.team = this.me().team;
      c.status = '跟进中';
      c.poolAt = null;
      DB.save(); UI.closeDrawer(); UI.toast('已认领到名下'); this.render();
    },

    transferForm: function (id) {
      var c = DB.customer(id);
      var opts = DB.data.users.map(function (u) {
        return '<option value="' + u.id + '"' + (u.id === c.owner ? ' selected' : '') + '>' + esc(u.name) + ' · ' + esc(DB.team(u.team).name) + '</option>';
      }).join('');
      UI.modal({
        title: '转移客户', okText: '确认转移',
        body: '<div class="field"><label>转移给</label><select data-f="owner">' + opts + '</select></div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:8px">转移后原负责人失去查看权限（管理员除外）。</div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () {
            var v = m.querySelector('[data-f="owner"]').value;
            c.owner = v; c.team = DB.user(v).team;
            DB.save(); UI.closeModal(); UI.closeDrawer(); UI.toast('已转移给 ' + DB.user(v).name); App.render();
          };
        }
      });
    },
    delCustomer: function (id) {
      var c = DB.customer(id);
      UI.modal({
        title: '删除客户', okText: '确认删除',
        body: '<div style="font-size:12.5px;line-height:1.8">将删除客户 <b>' + esc(c.short) + '</b> 及其 ' +
          DB.data.projects.filter(function (p) { return p.customerId === id; }).length + ' 个关联项目的客户关联。<br>' +
          '<span class="muted">演示环境可随时用「恢复示例数据」还原。</span></div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () {
            DB.data.customers = DB.data.customers.filter(function (x) { return x.id !== id; });
            DB.save(); UI.closeModal(); UI.closeDrawer(); UI.toast('客户已删除'); App.render();
          };
        }
      });
    },

    /* ---------- 项目 ---------- */
    projForm: function (id) {
      var p = id ? DB.project(id) : null;
      var cu = p ? p.customerId : '';
      var v = p || {
        name: '', customerId: cu, amount: 0, cat: 'D', type: '会议', address: '', bidAt: '', reportAt: UI.todayISO(),
        renewAt: '', owner: this.me().id, approval: this.me().role === 'sales' ? '待审批' : '已通过'
      };
      var custOpts = DB.data.customers.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === v.customerId ? ' selected' : '') + '>' + esc(c.short) + ' · ' + esc(c.role) + '</option>';
      }).join('');
      var body =
        grp('项目信息', [
          f('name', '项目名称', v.name, { req: 1, wide: 1 }),
          '<div class="field"><label>关联客户 <em>*</em></label><select data-f="customerId">' + custOpts + '</select></div>',
          fsel('cat', '项目类别', DB.CATS.map(function (c) { return c.k + ' · ' + c.n; }), DB.catName(v.cat)),
          fsel('type', '项目类型', DB.PTYPES, v.type),
          f('amount', '项目金额（万）', v.amount, { type: 'number' }),
          f('address', '项目地址', v.address, { wide: 1 }),
          f('bidAt', '投标/采购时间', v.bidAt, { type: 'date' }),
          fselUser('owner', '负责人', v.owner)
        ]) +
        grp('项目报备', [
          f('reportAt', '报备成功时间', v.reportAt, { type: 'date' }),
          f('renewAt', '报备续报时间', v.renewAt, { type: 'date', hint: '有效期规则待定，当前只记录日期' })
        ]) +
        grp('客户信息（取自客户档案）', [
          '<div class="field wide"><label>提示</label><div class="hint">公司名称、联系人、职位、类型、电话、地址自动取自关联客户，改客户档案即可同步。</div></div>'
        ]);
      UI.modal({
        title: p ? '编辑项目 · ' + p.name : '新增项目',
        okText: '保存',
        body: body,
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () { App.saveProject(id); };
          var selCu = m.querySelector('[data-f="customerId"]');
          selCu.onchange = function () {
            var c = DB.customer(selCu.value);
            if (c) m.querySelector('[data-f="address"]').value = c.address || '';
          };
        }
      });
    },
    saveProject: function (id) {
      var root = UI.modalBody();
      function v(k) { var e = root.querySelector('[data-f="' + k + '"]'); return e ? e.value.trim() : ''; }
      if (!v('name')) { UI.toast('请填写项目名称'); return; }
      var p = id ? DB.project(id) : {
        id: DB.uid('p'), logs: [], lastContact: null,
        approval: this.me().role === 'sales' ? '待审批' : '已通过'
      };
      p.name = v('name');
      p.customerId = v('customerId');
      p.amount = +v('amount') || 0;
      p.cat = (v('cat') || 'D · 潜在').slice(0, 1);
      p.type = v('type');
      p.address = v('address') || (DB.customer(p.customerId) || {}).address || '';
      p.bidAt = v('bidAt') || null;
      p.reportAt = v('reportAt') || null;
      p.renewAt = v('renewAt') || null;
      p.owner = v('owner');
      p.approval = id ? p.approval : p.approval;
      if (!id) DB.data.projects.unshift(p);
      DB.save(); UI.closeModal(); UI.toast(id ? '项目已更新' : '项目已创建'); this.render();
    },

    openProject: function (id) {
      var p = DB.project(id);
      if (!p) return;
      var c = DB.customer(p.customerId) || {};
      var pc = DB.mainContact(c) || {};
      var cat = DB.cat(p.cat);
      var over = DB.commOver(p);
      var logs = (p.logs || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });

      var body =
        section('项目报备', '<div class="info-grid">' +
          info('报备成功时间', UI.fmtDate(p.reportAt)) +
          info('报备续报时间', UI.fmtDate(p.renewAt)) +
          info('审批状态', UI.apprBadge(p.approval)) +
          info('负责人', esc(DB.user(p.owner).name)) +
          '</div><div class="muted" style="font-size:11px;margin-top:6px">报备有效期与续报提醒规则待定，当前仅记录日期。</div>') +
        section('项目信息', '<div class="info-grid">' +
          info('项目名称', esc(p.name), true) +
          info('项目类别', UI.catBadge(p.cat)) +
          info('沟通要求', cat.freq ? cat.freq + ' 天至少一次' : '不考核') +
          info('项目类型', esc(p.type)) +
          info('项目金额', UI.num(p.amount) + ' 万') +
          info('项目地址', esc(p.address), true) +
          info('投标/采购时间', UI.fmtDate(p.bidAt)) +
          info('最近沟通', UI.fmtDate(p.lastContact) + (over > 0 ? ' · 超期 ' + over + ' 天' : '')) +
          '</div>') +
        section('客户信息', '<div class="info-grid">' +
          info('公司名称', esc(c.name || '—'), true) +
          info('客户类型', c.role ? UI.badge(c.role, 'line') : '—') +
          info('客户分层', c.tier ? UI.badge(c.tier, 'g') : '—') +
          info('联系人', esc(pc.n || '—')) +
          info('职位', esc(pc.t || '—')) +
          info('电话', esc(pc.p || '—')) +
          info('地址', esc(c.address || '—'), true) +
          '</div>') +
        section('沟通记录（' + logs.length + '）', logs.length ? '<div class="timeline">' + logs.map(function (l) {
          return '<div class="tl-item"><div class="tl-head"><span>' + UI.fmtDate(l.at) + '</span>' +
            '<span class="muted">' + esc(DB.user(l.by).name) + '</span></div>' +
            '<div class="tl-content">' + esc(l.content) + '</div></div>';
        }).join('') + '</div>' : '<div class="empty">还没有沟通记录</div>');

      var acts =
        (this.can('proj.edit') ? '<button class="btn sm" data-act="logForm" data-id="' + p.id + '">记录沟通</button>' : '') +
        (this.can('proj.cat') ? '<button class="btn sm" data-act="catForm" data-id="' + p.id + '">更新类别</button>' : '') +
        (this.can('proj.approve') && p.approval === '待审批' ? '<button class="btn sm primary" data-act="approveProject" data-id="' + p.id + '">通过审批</button>' : '') +
        (this.can('proj.edit') ? '<button class="btn sm" data-act="projForm" data-id="' + p.id + '">编辑</button>' : '') +
        (c.id ? '<button class="btn sm" data-act="openCustomer" data-id="' + c.id + '">查看客户</button>' : '');

      UI.drawer(
        '<div class="dr-head"><div class="row" style="justify-content:space-between">' +
          '<div><div class="dr-title">' + esc(p.name) + ' ' + UI.catBadge(p.cat) + '</div>' +
          '<div class="dr-sub"><span>' + esc(c.short || '—') + '</span><span>' + esc(p.type) + '</span>' +
          '<span>' + UI.num(p.amount) + ' 万</span><span>投标 ' + UI.fmtDate(p.bidAt) + '</span>' +
          (over > 0 ? '<span style="color:var(--danger)">沟通超期 ' + over + ' 天</span>' : '') + '</div></div>' +
          '<button class="dr-close" data-close-drawer="1">×</button></div></div>' +
        '<div class="dr-body">' + body + '</div>' +
        '<div class="dr-foot">' + acts + '</div>'
      );
    },

    logForm: function (id) {
      UI.modal({
        title: '记录沟通', okText: '保存',
        body: '<div class="form-grid">' +
          f('at', '沟通日期', UI.todayISO(), { type: 'date' }) +
          f('content', '沟通内容', '', { wide: 1, area: 1, req: 1 }) +
          '</div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () {
            var root = UI.modalBody();
            var content = root.querySelector('[data-f="content"]').value.trim();
            if (!content) { UI.toast('请填写沟通内容'); return; }
            var p = DB.project(id);
            var at = root.querySelector('[data-f="at"]').value || UI.todayISO();
            p.logs = p.logs || [];
            p.logs.unshift({ at: at, by: App.me().id, content: content });
            p.lastContact = at;
            DB.save(); UI.closeModal(); UI.closeDrawer();
            UI.toast('沟通已记录'); App.render();
          };
        }
      });
    },

    catForm: function (id) {
      var p = DB.project(id);
      UI.modal({
        title: '更新项目类别', okText: '保存',
        body: '<div class="field"><label>项目类别</label><select data-f="cat">' +
          DB.CATS.map(function (c) {
            return '<option value="' + c.k + '"' + (c.k === p.cat ? ' selected' : '') + '>' + c.k + ' · ' + c.n + ' — ' + c.desc + '</option>';
          }).join('') + '</select></div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:8px">类别决定沟通频次：A/B/C 每周一次，D 两周，E 三周，F 不再考核。</div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () {
            p.cat = m.querySelector('[data-f="cat"]').value;
            DB.save(); UI.closeModal(); UI.closeDrawer(); UI.toast('类别已更新'); App.render();
          };
        }
      });
    },

    /* ---------- 可预见项目 ---------- */
    foreseeForm: function (id) {
      var f0 = id ? DB.foresee(id) : null;
      var v = f0 || { name: '', customerId: '', amount: 0, type: '会议', cat: 'D', expectBid: '', confidence: '中', status: '跟进中', owner: this.me().id, next: '', remark: '' };
      var custOpts = DB.data.customers.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === v.customerId ? ' selected' : '') + '>' + esc(c.short) + '</option>';
      }).join('');
      UI.modal({
        title: id ? '编辑可预见项目' : '新增可预见项目',
        okText: '保存',
        body: '<div class="form-grid">' +
          f('name', '项目名称', v.name, { req: 1, wide: 1 }) +
          '<div class="field"><label>关联客户 <em>*</em></label><select data-f="customerId">' + custOpts + '</select></div>' +
          fsel('type', '项目类型', DB.PTYPES, v.type) +
          f('amount', '预计金额（万）', v.amount, { type: 'number' }) +
          fsel('cat', '预判类别', DB.CATS.map(function (c) { return c.k + ' · ' + c.n; }), DB.catName(v.cat)) +
          f('expectBid', '预计投标/采购', v.expectBid, { type: 'date' }) +
          fsel('confidence', '置信度', ['高', '中', '低'], v.confidence) +
          fsel('status', '状态', ['跟进中', '已转项目', '已放弃'], v.status) +
          fselUser('owner', '负责人', v.owner) +
          f('next', '下一步动作', v.next, { wide: 1 }) +
          f('remark', '备注', v.remark, { wide: 1, area: 1 }) +
          '</div>',
        onMount: function (m) {
          m.querySelector('[data-save]').onclick = function () {
            var root = UI.modalBody();
            function g(k) { var e = root.querySelector('[data-f="' + k + '"]'); return e ? e.value.trim() : ''; }
            if (!g('name')) { UI.toast('请填写项目名称'); return; }
            var o = id ? DB.foresee(id) : { id: DB.uid('f') };
            o.name = g('name'); o.customerId = g('customerId'); o.type = g('type');
            o.amount = +g('amount') || 0; o.cat = (g('cat') || 'D').slice(0, 1);
            o.expectBid = g('expectBid') || null; o.confidence = g('confidence'); o.status = g('status');
            o.owner = g('owner'); o.next = g('next'); o.remark = g('remark');
            if (!id) DB.data.foresees.unshift(o);
            DB.save(); UI.closeModal(); UI.toast('可预见项目已保存'); App.render();
          };
        }
      });
    },

    convertForesight: function (id) {
      var f = DB.foresee(id);
      if (!f) return;
      var c = DB.customer(f.customerId);
      var p = {
        id: DB.uid('p'), name: f.name, customerId: f.customerId, amount: f.amount, cat: f.cat,
        type: f.type, address: c ? c.address : '', bidAt: f.expectBid, reportAt: UI.todayISO(),
        renewAt: null, owner: f.owner, approval: this.me().role === 'sales' ? '待审批' : '已通过',
        lastContact: UI.todayISO(), logs: [{ at: UI.todayISO(), by: this.me().id, content: '由可预见项目转入正式项目。' }]
      };
      DB.data.projects.unshift(p);
      f.status = '已转项目';
      DB.save(); UI.closeDrawer(); UI.toast('已转为正式项目'); this.go('projects');
    },

    openForesee: function (id) {
      var f = DB.foresee(id);
      if (!f) return;
      var c = DB.customer(f.customerId) || {};
      var body =
        section('可预见项目', '<div class="info-grid">' +
          info('项目名称', esc(f.name), true) +
          info('关联客户', esc(c.short || '—')) +
          info('项目类型', esc(f.type)) +
          info('预判类别', UI.catBadge(f.cat)) +
          info('预计金额', UI.num(f.amount) + ' 万') +
          info('预计投标/采购', UI.fmtDate(f.expectBid)) +
          info('置信度', UI.badge(f.confidence, f.confidence === '高' ? 'g' : f.confidence === '中' ? 'y' : 'gray')) +
          info('状态', UI.badge(f.status, 'b')) +
          info('负责人', esc(DB.user(f.owner).name)) +
          info('下一步动作', esc(f.next), true) +
          info('备注', esc(f.remark), true) +
          '</div>');
      var acts = (this.can('proj.edit') && f.status === '跟进中' ?
        '<button class="btn sm primary" data-act="convertForesight" data-id="' + f.id + '">转为正式项目</button>' +
        '<button class="btn sm" data-act="foreseeForm" data-id="' + f.id + '">编辑</button>' : '') +
        (c.id ? '<button class="btn sm" data-act="openCustomer" data-id="' + c.id + '">查看客户</button>' : '');
      UI.drawer('<div class="dr-head"><div class="row" style="justify-content:space-between">' +
        '<div><div class="dr-title">' + esc(f.name) + '</div><div class="dr-sub"><span>' +
        esc(c.short || '—') + '</span><span>' + esc(f.type) + '</span><span>' + UI.num(f.amount) + ' 万</span></div></div>' +
        '<button class="dr-close" data-close-drawer="1">×</button></div></div>' +
        '<div class="dr-body">' + body + '</div><div class="dr-foot">' + acts + '</div>');
    },

    /* ---------- 导出 ---------- */
    exportCustomers: function () {
      var heads = ['序号', '客户名称', '客户用量', '公司规模', '竞品', '关系网', '是否来过总部', '联系人（多个）', '血浓程度',
        '联系方式', '职位', '类型', '项目决定权', '年龄', '性格', '喜好', '关系', '是否产出方案', '是否有标底',
        '在跟商机数量（个）', '水果', '客情', '有效拜访次数', '是否转介绍', '在跟进项目', '历史成交项目及品牌',
        '合作系统', '25年成交金额', '26年成交金额', '准确地址', '不合作原因', '客户分层', '负责人', '未跟进天数'];
      var rows = App.customers().map(function (c, i) {
        var p = DB.mainContact(c) || {};
        return [i + 1, c.name, c.usage, c.scale, c.competitor, c.network, c.cameToHQ,
          (c.contacts || []).map(function (x) { return x.n + '（' + x.t + '）'; }).join('、'),
          '血浓 ' + c.blood, p.p, p.t, c.role, c.decision, p.a, c.personality, c.hobby, c.relation,
          c.planOut, c.budget, c.oppCount, c.gift, c.care, c.visits, c.referral, c.followingProject,
          c.history, c.systems, c.amount25, c.amount26, c.address, c.lostReason, c.tier,
          DB.user(c.owner).name, DB.idleDays(c)];
      });
      var csv = '\ufeff' + [heads].concat(rows).map(function (r) {
        return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var a = document.createElement('a');
      a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      a.download = '重点客户登记表_' + UI.todayISO() + '.csv';
      a.click();
      UI.toast('已导出 ' + rows.length + ' 条（已脱敏）');
    }
  };

  /* ---------- 表单片段 ---------- */
  function section(title, body) {
    return '<div class="section"><div class="section-h">' + title + '</div>' + body + '</div>';
  }
  function info(k, v, wide) {
    return '<div class="info-item' + (wide ? ' wide' : '') + '"><div class="k">' + k + '</div><div class="v">' +
      (v === '' || v === null || v === undefined ? '<span class="muted">—</span>' : v) + '</div></div>';
  }
  function f(k, label, value, o) {
    o = o || {};
    return '<div class="field' + (o.wide ? ' wide' : '') + '"><label>' + label + (o.req ? '<em>*</em>' : '') + '</label>' +
      (o.area ? '<textarea data-f="' + k + '" placeholder="' + esc(o.ph || '') + '">' + esc(value) + '</textarea>'
        : '<input data-f="' + k + '" type="' + (o.type || 'text') + '" value="' + esc(value) + '" placeholder="' + esc(o.ph || '') + '" />') +
      (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '</div>';
  }
  function fsel(k, label, opts, cur, hint) {
    var o = opts.map(function (x) {
      return '<option value="' + esc(x) + '"' + (String(cur) === String(x) ? ' selected' : '') + '>' + esc(x) + '</option>';
    }).join('');
    return '<div class="field"><label>' + label + '</label><select data-f="' + k + '">' + o + '</select>' +
      (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  }
  function fselUser(k, label, cur) {
    return '<div class="field"><label>' + label + '</label><select data-f="' + k + '">' +
      App.owners().map(function (u) {
        return '<option value="' + u.id + '"' + (u.id === cur ? ' selected' : '') + '>' + esc(u.name) + ' · ' + esc(DB.team(u.team).name) + '</option>';
      }).join('') + '</select></div>';
  }
  function grp(title, fields) {
    return '<div class="form-section"><div class="fs-h">' + title + '</div><div class="form-grid">' + fields.join('') + '</div></div>';
  }
  function contactsEditor(list) {
    if (!list || !list.length) list = [{}];
    return '<div class="contact-list">' + list.map(function (x, i) { return contactBox(x, i); }).join('') + '</div>';
  }
  function contactBox(x, i) {
    return '<div class="contact-box" data-contact="' + i + '"><div class="cb-head"><span>联系人 ' + (i + 1) + '</span>' +
      '<button class="cb-del" type="button" data-cf-del="1">删除</button></div>' +
      '<div class="form-grid col3">' +
      '<div class="field"><label>姓名</label><input data-cf="n" value="' + esc(x.n || '') + '" /></div>' +
      '<div class="field"><label>职位</label><select data-cf="t">' + DB.TITLES.map(function (t) {
        return '<option' + (t === x.t ? ' selected' : '') + '>' + t + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>联系方式</label><input data-cf="p" value="' + esc(x.p || '') + '" placeholder="138****0000" /></div>' +
      '<div class="field"><label>项目决定权</label><select data-cf="d">' + DB.DECISIONS.map(function (d) {
        return '<option' + (d === x.d ? ' selected' : '') + '>' + d + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>年龄</label><input data-cf="a" type="number" value="' + esc(x.a || '') + '" /></div>' +
      '<div class="field"><label>血浓程度</label><select data-cf="b">' + [1, 2, 3, 4, 5].map(function (b) {
        return '<option value="' + b + '"' + (+x.b === b ? ' selected' : '') + '>' + b + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>性格</label><input data-cf="s" value="' + esc(x.s || '') + '" /></div>' +
      '<div class="field"><label>喜好</label><input data-cf="h" value="' + esc(x.h || '') + '" /></div>' +
      '<div class="field"><label>关系</label><input data-cf="r" value="' + esc(x.r || '') + '" /></div>' +
      '</div></div>';
  }

  /* ---------- 事件委托 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-go],[data-login],[data-act],[data-tab],[data-view],[data-cat],[data-page],[data-viewmode],[data-row],[data-proj],[data-fore],[data-perm],[data-close-drawer]');
      if (!t) return;

      if (t.hasAttribute('data-login')) { App.login(t.getAttribute('data-login')); return; }
      if (t.hasAttribute('data-close-drawer')) { UI.closeDrawer(); return; }
      if (t.hasAttribute('data-go')) {
        var side = document.querySelector('.sidebar');
        if (side) side.classList.remove('open');
        App.go(t.getAttribute('data-go').replace(/^#\//, ''));
        return;
      }

      if (t.hasAttribute('data-tab')) {
        App.state.ui.customer.tab = t.getAttribute('data-tab');
        App.state.ui.customer.page = 1;
        App.render(); return;
      }
      if (t.hasAttribute('data-view')) {
        App.state.ui.customer.view = t.getAttribute('data-view');
        App.render(); return;
      }
      if (t.hasAttribute('data-cat')) {
        App.state.ui.project.cat = t.getAttribute('data-cat');
        App.render(); return;
      }
      if (t.hasAttribute('data-viewmode')) {
        App.state.ui.project.view = t.getAttribute('data-viewmode');
        App.render(); return;
      }
      if (t.hasAttribute('data-page')) {
        var pg = +t.getAttribute('data-page');
        if (pg > 0) { App.state.ui.customer.page = pg; App.render(); }
        return;
      }
      if (t.hasAttribute('data-row')) { App.openCustomer(t.getAttribute('data-row')); return; }
      if (t.hasAttribute('data-proj')) { App.openProject(t.getAttribute('data-proj')); return; }
      if (t.hasAttribute('data-fore')) { App.openForesee(t.getAttribute('data-fore')); return; }
      if (t.hasAttribute('data-perm')) {
        if (!App.can('sys.role')) { UI.toast('只有设置权限可以修改'); return; }
        var a = t.getAttribute('data-perm').split('|');
        if (a[0] === 'admin') return;
        DB.data.perms[a[0]][a[1]] = DB.data.perms[a[0]][a[1]] ? 0 : 1;
        DB.save(); App.render(); return;
      }

      var act = t.getAttribute('data-act');
      var id = t.getAttribute('data-id');
      if (!act) return;
      if (act === 'logout') { App.logout(); return; }
      if (act === 'toggleNav') { document.querySelector('.sidebar').classList.toggle('open'); return; }
      if (act === 'help') { UI.toast('演示原型：客户 31 列 + 项目 A–F + 三级权限'); return; }
      if (act === 'refresh') { UI.toast('数据已刷新'); App.render(); return; }
      if (act === 'resetFilter') {
        App.state.ui.customer = { tab: App.state.ui.customer.tab, kw: '', role: 'all', scale: 'all', owner: 'all', idle: 'all', view: App.state.ui.customer.view, page: 1 };
        App.render(); return;
      }
      if (act === 'resetDemo') {
        UI.modal({
          title: '恢复示例数据', okText: '确认恢复',
          body: '<div style="font-size:12.5px">将清空本次演示中新增/修改的数据，恢复到初始示例状态。</div>',
          onMount: function (m) {
            m.querySelector('[data-save]').onclick = function () {
              DB.reset(); UI.closeModal(); UI.toast('已恢复示例数据'); App.render();
            };
          }
        });
        return;
      }
      if (act === 'customerForm') { App.customerForm(id || null); return; }
      if (act === 'followForm') { App.followForm(id); return; }
      if (act === 'approveCustomer') { App.approveCustomer(id); return; }
      if (act === 'approveProject') { App.approveProject(id); return; }
      if (act === 'toPool') { App.toPool(id); return; }
      if (act === 'claimCustomer') { App.claimCustomer(id); return; }
      if (act === 'transferForm') { App.transferForm(id); return; }
      if (act === 'delCustomer') { App.delCustomer(id); return; }
      if (act === 'exportCustomers') { App.exportCustomers(); return; }
      if (act === 'projForm') { App.projForm(id || null); return; }
      if (act === 'foreseeForm') { App.foreseeForm(id || null); return; }
      if (act === 'logForm') { App.logForm(id); return; }
      if (act === 'catForm') { App.catForm(id); return; }
      if (act === 'convertForesight') { App.convertForesight(id); return; }
      if (act === 'openCustomer') { UI.closeDrawer(); App.openCustomer(id); return; }
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (!el.hasAttribute || !el.hasAttribute('data-filter')) return;
      var k = el.getAttribute('data-filter');
      if (k === 'kw') return;
      App.state.ui.customer[k] = el.value;
      App.state.ui.customer.page = 1;
      App.state.ui.project[k] = el.value;
      App.state.ui.foresight[k] = el.value;
      App.render();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { UI.closeModal(); UI.closeDrawer(); }
    });

    window.addEventListener('hashchange', function () {
      if (App.state.session) App.render();
    });

    var gs = document.getElementById('globalSearch');
    if (gs) gs.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        App.state.ui.customer.kw = gs.value;
        App.state.ui.customer.tab = 'all';
        App.state.ui.customer.page = 1;
        App.go('customers');
      }
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    DB.init();
    bind();
    App.renderLogin();
    var saved = null;
    try { saved = localStorage.getItem(SESSION_KEY); } catch (e) { saved = null; }
    if (saved && DB.user(saved).id) {
      document.getElementById('login').hidden = true;
      document.getElementById('shell').hidden = false;
      App.state.session = saved;
      App.state.ui.customer.tab = DB.user(saved).role === 'sales' ? 'mine' : 'all';
      App.render();
    }
  }

  window.App = App;
  if (document.readyState !== 'loading') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
