/* 启程 CRM · 前端数据层（服务端快照 + API） */
(function (global) {
  'use strict';

  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }

  var DB = {
    data: null,
    meta: null,

    /* 字典（由服务端下发，保持与后端同源） */
    ROLES: {}, ROLE_LIST: [], TIERS: [], SCALES: [], INDUSTRIES: [], TITLES: [],
    DECISION: [], BLOOD: [], STATUS: [], APPROVAL: [], SOURCES: [], NATURES: [],
    INTENTS: [], STAGES: [], FCONF: [], WAYS: [], CATS: {}, CAT_KEYS: [],
    PTYPES: [], PERMS: [], REG_HEADS: [], YESNO: ['是', '否'],

    apply: function (snap) {
      this.data = {
        customers: snap.customers || [],
        projects: snap.projects || [],
        foresees: snap.foresees || [],
        follows: snap.follows || [],
        users: snap.users || [],
        teams: snap.teams || [],
        perms: snap.perms || {},
        allPerms: snap.allPerms || null,
        user: snap.user || null
      };
      var m = snap.meta || {};
      this.meta = m;
      this.ROLES = m.roles || {};
      this.ROLE_LIST = m.roleList || [];
      this.TIERS = m.tiers || [];
      this.SCALES = m.scales || [];
      this.INDUSTRIES = m.industries || [];
      this.TITLES = m.titles || [];
      this.DECISION = m.decision || [];
      this.BLOOD = m.blood || [];
      this.STATUS = m.status || [];
      this.APPROVAL = m.approval || [];
      this.SOURCES = m.sources || [];
      this.NATURES = m.natures || [];
      this.INTENTS = m.intents || [];
      this.STAGES = m.stages || [];
      this.FCONF = m.fconf || [];
      this.WAYS = m.ways || [];
      this.CATS = m.cats || {};
      this.CAT_KEYS = m.catKeys || [];
      this.PTYPES = m.ptypes || [];
      this.PERMS = m.perms || [];
      this.REG_HEADS = m.regHeads || [];
      return this.data;
    },

    /* 基础查询 */
    me: function () { return this.data && this.data.user; },
    myRole: function () { var u = this.me(); return u ? u.role : null; },
    user: function (id) {
      var l = (this.data && this.data.users) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    userName: function (id) { var u = this.user(id); return u ? u.name : '未分配'; },
    teamName: function (id) {
      var l = (this.data && this.data.teams) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name;
      return '—';
    },
    customer: function (id) {
      var l = (this.data && this.data.customers) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    project: function (id) {
      var l = (this.data && this.data.projects) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    foresee: function (id) {
      var l = (this.data && this.data.foresees) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    cat: function (k) { return this.CATS[k] || null; },
    catName: function (k) { return this.CATS[k] ? this.CATS[k].name : '未分类'; },
    mainContact: function (c) {
      if (!c) return null;
      if (c.contacts && c.contacts.length) return c.contacts[0];
      return { name: c.contact, title: c.title, phone: c.phone, decision: c.decision, blood: c.blood };
    },

    /* 权限与数据范围（服务端已过滤，前端仅用于渲染判断） */
    can: function (key) {
      var m = (this.data && this.data.perms) || {};
      return !!m[key];
    },
    scope: function () {
      var r = this.myRole();
      return r && this.ROLES[r] ? this.ROLES[r].scope : 'self';
    },
    inScope: function (ownerId) {
      var s = this.scope();
      if (s === 'all') return true;
      var me = this.me();
      if (!me) return false;
      if (s === 'self') return ownerId === me.id;
      var o = this.user(ownerId);
      return !!o && o.team === me.team;
    },

    /* 日期 */
    today: function () { return iso(new Date()); },
    addDays: function (n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); },
    days: function (d) {
      if (!d) return null;
      var p = String(d).split('-');
      if (p.length < 3) return null;
      var t = new Date(+p[0], +p[1] - 1, +p[2]).getTime();
      var now = new Date();
      var n = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      return Math.round((n - t) / 86400000);
    },
    idleDays: function (c) {
      if (!c || c.status === '公海') return null;
      return c.lastFollow ? this.days(c.lastFollow) : null;
    },
    commOver: function (p) {
      var meta = this.CATS[p.cat];
      if (!meta || !meta.freq || !p.lastContact) return null;
      var d = this.days(p.lastContact);
      return d === null ? null : d - meta.freq;
    },
    commDue: function (p) {
      var meta = this.CATS[p.cat];
      if (!meta || !meta.freq || !p.lastContact) return null;
      var d = new Date(p.lastContact);
      d.setDate(d.getDate() + meta.freq);
      return iso(d);
    },

    /* 关联集合 */
    followsOf: function (cid) {
      return ((this.data && this.data.follows) || []).filter(function (f) { return f.customerId === cid; })
        .sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    },
    projectsOf: function (cid) {
      return ((this.data && this.data.projects) || []).filter(function (p) { return p.customerId === cid; });
    },
    foreseeOf: function (cid) {
      return ((this.data && this.data.foresees) || []).filter(function (f) { return f.customerId === cid; });
    },

    agg: function () {
      var self = this;
      var cs = (this.data && this.data.customers) || [];
      var ps = (this.data && this.data.projects) || [];
      var fs = (this.data && this.data.foresees) || [];
      var amount = 0, deal = 0, over = 0, idle = 0, pending = 0;
      cs.forEach(function (c) {
        amount += +c.amount || 0;
        deal += +c.dealAmount || 0;
        if (c.approval === '待审批') pending++;
        var i = self.idleDays(c);
        if (i !== null && i >= 15) idle++;
      });
      ps.forEach(function (p) {
        var o = self.commOver(p);
        if (o !== null && o > 0) over++;
      });
      return { customers: cs.length, projects: ps.length, foresee: fs.length, amount: amount, deal: deal, commOver: over, idle: idle, pending: pending };
    }
  };

  /* ── API 客户端 ─────────────────────────── */
  var API = {
    request: function (path, opts) {
      opts = opts || {};
      var init = {
        method: opts.method || 'GET',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }
      };
      if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
      return fetch(path, init).then(function (res) {
        return res.json().catch(function () { return { ok: false, error: '响应解析失败' }; })
          .then(function (data) {
            if (!res.ok || data.ok === false) {
              var err = new Error(data.error || ('请求失败 HTTP ' + res.status));
              err.status = res.status;
              throw err;
            }
            return data;
          });
      });
    },

    login: function (username, password) {
      return this.request('/api/auth/login', { method: 'POST', body: { username: username, password: password } })
        .then(function (snap) { DB.apply(snap); return snap; });
    },

    logout: function () {
      return this.request('/api/auth/logout', { method: 'POST', body: {} }).catch(function () {});
    },

    bootstrap: function () {
      return this.request('/api/bootstrap').then(function (snap) { DB.apply(snap); return snap; });
    },

    session: function () {
      return this.request('/api/session').then(function (snap) {
        if (!snap.loggedIn) return null;
        DB.apply(snap);
        return snap;
      });
    },

    act: function (type, payload) {
      return this.request('/api/action', { method: 'POST', body: { type: type, payload: payload || {} } })
        .then(function (r) {
          return API.bootstrap().then(function () { return r; });
        });
    }
  };

  global.DB = DB;
  global.API = API;
})(window);
