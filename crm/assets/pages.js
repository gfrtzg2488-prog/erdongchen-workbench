/* 启程 CRM · 页面渲染 */
(function (global) {
  'use strict';

  var esc = UI.esc, num = UI.num, money = UI.money;

  function sel(name, opts, val, allLabel) {
    var h = '<select data-filter="' + name + '"><option value="">' + esc(allLabel || '全部') + '</option>';
    opts.forEach(function (o) {
      var v = (o && o.value !== undefined) ? o.value : o;
      var t = (o && o.text !== undefined) ? o.text : o;
      h += '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(t) + '</option>';
    });
    return h + '</select>';
  }

  function pager(total, page, size, ns) {
    var pages = Math.max(1, Math.ceil(total / size));
    if (page > pages) page = pages;
    var from = total === 0 ? 0 : (page - 1) * size + 1;
    var to = Math.min(total, page * size);
    var h = '<div class="pager"><span class="pg-info">共 ' + total + ' 条 · 当前显示 ' + from + '-' + to + '</span>';
    h += '<button class="pg-btn" data-page="' + (page - 1) + '" data-ns="' + ns + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && i > 2 && i < pages - 1 && Math.abs(i - page) > 1) {
        if (i === 3 || i === pages - 2) h += '<span class="muted" style="padding:0 2px">…</span>';
        continue;
      }
      h += '<button class="pg-btn' + (i === page ? ' active' : '') + '" data-page="' + i + '" data-ns="' + ns + '">' + i + '</button>';
    }
    h += '<button class="pg-btn" data-page="' + (page + 1) + '" data-ns="' + ns + '"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
    return h + '</div>';
  }

  function slice(list, page, size) {
    return list.slice((page - 1) * size, page * size);
  }

  /* ══════════════ 驾驶舱 ══════════════ */
  function dashboard() {
    var agg = DB.agg();
    var customers = DB.data.customers.filter(function (c) { return DB.inScope(c.owner); });
    var projects = DB.data.projects.filter(function (p) { return DB.inScope(p.owner); });

    /* 漏斗 */
    var lead = customers.length;
    var filed = customers.filter(function (c) { return c.approval === '已通过'; }).length;
    var reported = customers.filter(function (c) {
      return c.approval === '已通过' && DB.projectsOf(c.id).length > 0;
    }).length;
    var won = customers.filter(function (c) {
      return DB.projectsOf(c.id).some(function (p) { return p.cat === 'A' || p.cat === 'B'; });
    }).length;
    var closed = customers.filter(function (c) {
      return DB.projectsOf(c.id).some(function (p) { return p.cat === 'A'; });
    }).length;
    var funnel = [
      { n: '客户线索', v: lead },
      { n: '已建档', v: filed },
      { n: '已报备', v: reported },
      { n: '已成交', v: won },
      { n: '已结单', v: closed }
    ];

    /* 待跟进 */
    var todo = customers.filter(function (c) {
      if (c.status === '公海') return false;
      var i = DB.idleDays(c);
      var due = c.nextFollow ? DB.days(c.nextFollow) : null;
      return (i !== null && i >= 15) || (due !== null && due >= 0);
    }).sort(function (a, b) {
      return (DB.idleDays(b) || 0) - (DB.idleDays(a) || 0);
    }).slice(0, 6);

    /* 项目沟通预警 */
    var over = projects.filter(function (p) {
      var o = DB.commOver(p);
      return o !== null && o > 0;
    }).sort(function (a, b) { return DB.commOver(b) - DB.commOver(a); }).slice(0, 6);

    /* 趋势 */
    var labels = [], vals = [];
    var now = new Date();
    for (var k = 5; k >= 0; k--) {
      var d = new Date(now.getFullYear(), now.getMonth() - k, 1);
      var key = d.getFullYear() + '-' + (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1);
      labels.push((d.getMonth() + 1) + '月');
      vals.push(customers.filter(function (c) { return String(c.createdAt).slice(0, 7) === key; }).length);
    }

    /* 类别分布 */
    var catRows = DB.CAT_KEYS.map(function (key) {
      return { name: key + ' ' + DB.catName(key), value: projects.filter(function (p) { return p.cat === key; }).length };
    }).filter(function (r) { return r.value > 0; });

    /* 成交排行 */
    var byOwner = {};
    customers.forEach(function (c) {
      byOwner[c.owner] = (byOwner[c.owner] || 0) + (+c.dealAmount || 0);
    });
    var rank = Object.keys(byOwner).map(function (uid) {
      return { name: DB.userName(uid), value: byOwner[uid] };
    }).sort(function (a, b) { return b.value - a.value; }).slice(0, 5);

    var html = '';
    html += '<div class="page-head"><h2>工作台</h2>' +
      '<span class="ph-sub">' + esc(UI.todayISO()) + ' · ' + esc(DB.me() ? DB.me().name : '') +
      ' · ' + esc(DB.myRole() ? DB.ROLES[DB.myRole()].name : '') + '</span>' +
      '<div class="ph-act">' +
      (DB.can('cust.edit') ? '<button class="btn" data-act="newCustomer">+ 新增客户</button>' : '') +
      (DB.can('proj.edit') ? '<button class="btn btn-primary" data-act="newProject">+ 新增项目报备</button>' : '') +
      '</div></div>';

    html += '<div class="kpi-row">' +
      kpi('客户总数', agg.customers, '其中待审批 ' + agg.pending + ' 家', '') +
      kpi('在管项目', agg.projects, '可预见项目 ' + agg.foresee + ' 个', 'k-ok') +
      kpi('沟通超期', agg.commOver, '按 A-F 类别考核', agg.commOver > 0 ? 'k-bad' : 'k-ok') +
      kpi('超 15 天未跟进', agg.idle, '需尽快安排触达', agg.idle > 0 ? 'k-warn' : 'k-ok') +
      '</div>';

    /* 漏斗 + 趋势 */
    html += '<div class="grid-2">';
    html += '<div class="card"><div class="card-head"><h3>客户转化漏斗</h3>' +
      '<span class="ch-sub">线索 → 建档 → 报备 → 成交 → 结单</span></div><div class="card-body">' +
      '<div class="funnel">' + funnel.map(function (f) {
        return '<div class="fn-row"><span class="fn-name">' + esc(f.n) + '</span>' +
          '<span class="fn-bar"><span style="width:' + Math.max(4, Math.round((f.v / (lead || 1)) * 100)) + '%"></span></span>' +
          '<span class="fn-val">' + f.v + ' 家</span></div>';
      }).join('') + '</div></div></div>';

    html += '<div class="card"><div class="card-head"><h3>新增客户趋势</h3>' +
      '<span class="ch-sub">近 6 个月</span></div><div class="card-body">' +
      UI.lineChart(vals, labels, { height: 168 }) + '</div></div>';
    html += '</div>';

    /* 待办双栏 */
    html += '<div class="grid-2 mt12">';
    html += '<div class="card"><div class="card-head"><h3>待跟进客户</h3>' +
      '<span class="ch-sub">超 15 天未跟进 或 已到下次跟进日</span>' +
      '<span class="ch-act"><button class="btn btn-sm" data-go="customers">全部客户</button></span></div>';
    if (!todo.length) {
      html += '<div class="card-body">' + UI.empty('暂无待跟进客户，跟进节奏良好') + '</div>';
    } else {
      html += '<div class="tbl-wrap" style="border:0;border-radius:0;box-shadow:none"><table class="tbl"><thead><tr>' +
        '<th>客户名称</th><th>分层</th><th>负责人</th><th>最近跟进</th><th>未跟进</th><th>下次跟进</th>' +
        '</tr></thead><tbody>' + todo.map(function (c) {
          return '<tr data-cust="' + esc(c.id) + '"><td><span class="cell-main">' + esc(c.name) + '</span>' +
            '<div class="cell-sub">' + esc(c.industry) + ' · ' + esc(c.city) + '</div></td>' +
            '<td>' + UI.badge(c.tier, c.tier === '战略客户' ? 'brand' : 'line') + '</td>' +
            '<td>' + esc(DB.userName(c.owner)) + '</td>' +
            '<td>' + esc(UI.shortDate(c.lastFollow)) + '</td>' +
            '<td>' + UI.idleBadge(DB.idleDays(c)) + '</td>' +
            '<td>' + UI.dueLabel(c.nextFollow) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += '</div>';

    html += '<div class="card"><div class="card-head"><h3>项目沟通预警</h3>' +
      '<span class="ch-sub">超出类别沟通频次</span>' +
      '<span class="ch-act"><button class="btn btn-sm" data-go="projects">项目台账</button></span></div>';
    if (!over.length) {
      html += '<div class="card-body">' + UI.empty('所有项目沟通均在频次内') + '</div>';
    } else {
      html += '<div class="card-body" style="padding:8px 10px"><table class="tbl" style="width:100%"><tbody>' +
        over.map(function (p) {
          var c = DB.customer(p.customerId);
          return '<tr data-proj="' + esc(p.id) + '"><td style="border:0;padding:7px 6px">' +
            '<span class="cell-main">' + esc(p.name) + '</span>' +
            '<div class="cell-sub">' + esc(c ? c.name : '—') + ' · ' + esc(DB.userName(p.owner)) + '</div></td>' +
            '<td style="border:0;padding:7px 6px;text-align:right">' + UI.catBadge(p.cat) +
            '<div class="cell-sub" style="margin-top:2px">' + UI.commBadge(p) + '</div></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += '</div></div>';

    /* 三栏 */
    html += '<div class="grid-3 mt12">';
    html += '<div class="card"><div class="card-head"><h3>项目类别分布</h3></div><div class="card-body">' +
      (catRows.length ? UI.rankList(catRows, { fmt: function (v) { return v + ' 个'; } }) : UI.empty('暂无项目')) +
      '</div></div>';
    html += '<div class="card"><div class="card-head"><h3>客户分层分布</h3></div><div class="card-body">' +
      UI.rankList(DB.TIERS.map(function (t) {
        return { name: t, value: customers.filter(function (c) { return c.tier === t; }).length };
      }).filter(function (r) { return r.value > 0; }), { fmt: function (v) { return v + ' 家'; } }) +
      '</div></div>';
    html += '<div class="card"><div class="card-head"><h3>历史成交排行</h3><span class="ch-sub">按负责人</span></div>' +
      '<div class="card-body">' + (rank.length ? UI.rankList(rank, { fmt: money }) : UI.empty('暂无成交数据')) + '</div></div>';
    html += '</div>';

    return html;
  }

  function kpi(label, val, foot, cls) {
    return '<div class="kpi ' + (cls || '') + '"><div class="k-label">' + esc(label) + '</div>' +
      '<div class="k-val">' + num(val) + '</div>' +
      '<div class="k-foot">' + esc(foot) + '</div></div>';
  }

  /* ══════════════ 客户管理 ══════════════ */
  var CUST_SIZE = 10;

  function customers() {
    var st = App.state.ui.customer;
    var all = DB.data.customers.filter(function (c) { return DB.inScope(c.owner); });

    var mine = all.filter(function (c) {
      var me = DB.me();
      return me && (c.owner === me.id || (c.collaborators || []).indexOf(me.id) >= 0);
    });
    var pending = all.filter(function (c) { return c.approval === '待审批'; });
    var pool = DB.data.customers.filter(function (c) { return c.status === '公海'; });

    var base = st.tab === 'mine' ? mine : st.tab === 'pending' ? pending : st.tab === 'pool' ? pool : all;

    var list = base.filter(function (c) {
      if (st.kw) {
        var k = st.kw.toLowerCase();
        var hay = (c.name + ' ' + c.code + ' ' + c.contact + ' ' + c.city + ' ' + c.products).toLowerCase();
        if (hay.indexOf(k) < 0) return false;
      }
      if (st.role && c.role !== st.role) return false;
      if (st.scale && c.scale !== st.scale) return false;
      if (st.owner && c.owner !== st.owner) return false;
      if (st.idle) {
        var d = DB.idleDays(c);
        if (d === null) return false;
        if (st.idle === '15' && d < 15) return false;
        if (st.idle === '30' && d < 30) return false;
        if (st.idle === '60' && d < 60) return false;
      }
      return true;
    });

    var owners = DB.data.users.map(function (u) { return { value: u.id, text: u.name + '（' + ROLESHORT(u.role) + '）' }; });

    var html = '';
    html += '<div class="page-head"><h2>客户管理</h2>' +
      '<span class="ph-sub">重点客户登记表 · 31 个字段 · 三档权限隔离</span>' +
      '<div class="ph-act">' +
      (DB.can('cust.export') ? '<button class="btn" data-act="exportCustomers">导出登记表</button>' : '') +
      (DB.can('cust.edit') ? '<button class="btn btn-primary" data-act="newCustomer">+ 新增客户</button>' : '') +
      '</div></div>';

    /* tabs */
    html += '<div class="listbar"><div class="tabs">' +
      tab('mine', '我负责的', mine.length, st.tab) +
      tab('all', '全部客户', all.length, st.tab) +
      tab('pending', '待审批', pending.length, st.tab) +
      tab('pool', '公海', pool.length, st.tab) +
      '</div>' +
      '<div class="seg">' +
      '<button data-view="tbl" class="' + (st.view !== 'reg' ? 'active' : '') + '">管理视图</button>' +
      '<button data-view="reg" class="' + (st.view === 'reg' ? 'active' : '') + '">登记表 31 列</button>' +
      '</div></div>';

    /* 筛选 */
    html += '<div class="filterbar">' +
      '<input type="search" data-filter="kw" value="' + esc(st.kw) + '" placeholder="客户名称 / 编号 / 联系人">' +
      '<span class="fb-label">渠道角色</span>' + sel('role', DB.ROLE_LIST, st.role) +
      '<span class="fb-label">客户规模</span>' + sel('scale', DB.SCALES, st.scale) +
      '<span class="fb-label">负责人</span>' + sel('owner', owners, st.owner) +
      '<span class="fb-label">未跟进</span>' + sel('idle', [
        { value: '15', text: '超 15 天' }, { value: '30', text: '超 30 天' }, { value: '60', text: '超 60 天' }
      ], st.idle, '不限') +
      '<span class="fb-count">筛出 ' + list.length + ' 条</span>' +
      '<button class="fb-reset" data-act="resetCustomerFilter">重置</button>' +
      '</div>';

    if (st.view === 'reg') {
      html += regTable(list);
    } else {
      html += mgrTable(list, st);
    }

    return html;
  }

  function ROLESHORT(r) { return DB.ROLES[r] ? DB.ROLES[r].short : r; }

  function tab(key, label, count, cur) {
    return '<button class="tab' + (cur === key ? ' active' : '') + '" data-tab="' + key + '">' +
      esc(label) + '<span class="t-num">' + count + '</span></button>';
  }

  function mgrTable(list, st) {
    var page = st.page || 1;
    var size = CUST_SIZE;
    var rows = slice(list, page, size);
    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th>客户名称</th><th>渠道角色</th><th>分层</th><th>规模</th><th>负责人</th>' +
      '<th>状态</th><th>审批</th><th>最近跟进</th><th>未跟进</th><th>下次跟进</th>' +
      '<th class="num">预计年额</th><th>操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td colspan="12">' + UI.empty('没有符合条件的客户') + '</td></tr>';
    } else {
      rows.forEach(function (c) {
        h += '<tr data-cust="' + esc(c.id) + '">' +
          '<td><span class="cell-main">' + esc(c.name) + '</span>' +
          '<div class="cell-sub">' + esc(c.code) + ' · ' + esc(c.city) + '</div></td>' +
          '<td>' + esc(c.role) + '</td>' +
          '<td>' + UI.badge(c.tier, c.tier === '战略客户' ? 'brand' : c.tier === '重点客户' ? 'ok' : 'line') + '</td>' +
          '<td>' + esc(c.scale) + '</td>' +
          '<td>' + esc(DB.userName(c.owner)) + '</td>' +
          '<td>' + UI.statusBadge(c.status) + '</td>' +
          '<td>' + UI.apprBadge(c.approval) + '</td>' +
          '<td>' + esc(UI.shortDate(c.lastFollow)) + '</td>' +
          '<td>' + UI.idleBadge(DB.idleDays(c)) + '</td>' +
          '<td>' + UI.dueLabel(c.nextFollow) + '</td>' +
          '<td class="num">' + (c.amount ? num(c.amount) : '—') + '</td>' +
          '<td>' + (DB.can('cust.edit') ? '<button class="btn btn-sm" data-act="editCustomer" data-id="' + esc(c.id) + '">编辑</button>' : '<span class="muted">—</span>') + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table>' + pager(list.length, page, size, 'cust') + '</div>';
    return h;
  }

  function regTable(list) {
    var heads = DB.REG_HEADS;
    var h = '<div class="tbl-wrap"><table class="tbl tbl-reg"><thead><tr>';
    heads.forEach(function (t) { h += '<th>' + esc(t) + '</th>'; });
    h += '</tr></thead><tbody>';
    if (!list.length) {
      h += '<tr><td colspan="' + heads.length + '">' + UI.empty('没有符合条件的客户') + '</td></tr>';
    } else {
      list.forEach(function (c, i) {
        var coll = (c.collaborators || []).map(function (id) { return DB.userName(id); }).join('、');
        var idle = DB.idleDays(c);
        var cells = [
          i + 1, c.name, c.code, c.role, c.industry, c.scale, c.tier,
          c.province, c.city, c.address, c.nature, c.products,
          c.contact, c.title, c.phone, c.decision, c.blood, c.intent,
          num(c.amount), num(c.dealAmount), c.source,
          DB.userName(c.owner), DB.teamName(c.team), coll || '—',
          c.status, c.approval, UI.fmtDate(c.lastFollow), UI.fmtDate(c.nextFollow),
          idle === null ? '—' : idle, UI.fmtDate(c.createdAt), c.remark || '—'
        ];
        h += '<tr data-cust="' + esc(c.id) + '">' + cells.map(function (v) {
          return '<td>' + esc(v) + '</td>';
        }).join('') + '</tr>';
      });
    }
    return h + '</tbody></table></div>';
  }

  /* ══════════════ 项目管理 ══════════════ */
  var PROJ_SIZE = 10;

  function projects() {
    var st = App.state.ui.project;
    var all = DB.data.projects.filter(function (p) { return DB.inScope(p.owner); });

    var list = all.filter(function (p) {
      if (st.cat && p.cat !== st.cat) return false;
      if (st.type && p.type !== st.type) return false;
      if (st.owner && p.owner !== st.owner) return false;
      if (st.approval && p.approval !== st.approval) return false;
      if (st.kw) {
        var c = DB.customer(p.customerId);
        var hay = (p.name + ' ' + p.type + ' ' + (c ? c.name : '')).toLowerCase();
        if (hay.indexOf(st.kw.toLowerCase()) < 0) return false;
      }
      return true;
    });

    var owners = DB.data.users.map(function (u) { return { value: u.id, text: u.name }; });

    var html = '';
    html += '<div class="page-head"><h2>项目台账</h2>' +
      '<span class="ph-sub">A 结单 / B 成交 / C 重点 / D 潜在 / E 一般 / F 输单 · 类别驱动沟通频次</span>' +
      '<div class="ph-act">' +
      (DB.can('proj.edit') ? '<button class="btn btn-primary" data-act="newProject">+ 新增项目报备</button>' : '') +
      '</div></div>';

    html += '<div class="listbar">' +
      '<div class="tabs">' + DB.CAT_KEYS.map(function (k) {
        var n = all.filter(function (p) { return p.cat === k; }).length;
        return tab2(k, k + ' ' + DB.catName(k), n, st.cat);
      }).join('') + '</div>' +
      '<div class="seg">' +
      '<button data-view="tbl" class="' + (st.view !== 'board' ? 'active' : '') + '">台账</button>' +
      '<button data-view="board" class="' + (st.view === 'board' ? 'active' : '') + '">A-F 看板</button>' +
      '</div></div>';

    html += '<div class="filterbar">' +
      '<input type="search" data-filter="kw" value="' + esc(st.kw) + '" placeholder="项目名称 / 客户名称">' +
      '<span class="fb-label">业务类型</span>' + sel('type', DB.PTYPES, st.type) +
      '<span class="fb-label">负责人</span>' + sel('owner', owners, st.owner) +
      '<span class="fb-label">审批状态</span>' + sel('approval', DB.APPROVAL, st.approval) +
      '<span class="fb-count">筛出 ' + list.length + ' 条 · 合计 ' + money(list.reduce(function (s, p) { return s + (+p.amount || 0); }, 0)) + '</span>' +
      '<button class="fb-reset" data-act="resetProjectFilter">重置</button>' +
      '</div>';

    if (st.view === 'board') {
      html += board(list);
    } else {
      html += projList(list, st);
    }
    return html;
  }

  function tab2(key, label, count, cur) {
    return '<button class="tab' + (cur === key ? ' active' : '') + '" data-cat="' + key + '">' +
      esc(label) + '<span class="t-num">' + count + '</span></button>';
  }

  function projList(list, st) {
    var page = st.page || 1;
    var rows = slice(list, page, PROJ_SIZE);
    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th>项目名称</th><th>类别</th><th>客户</th><th>业务类型</th><th>负责人</th>' +
      '<th class="num">金额</th><th>报备日</th><th>投标日</th><th>末次沟通</th>' +
      '<th>沟通时效</th><th>审批</th><th>操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td colspan="12">' + UI.empty('没有符合条件的项目') + '</td></tr>';
    } else {
      rows.forEach(function (p) {
        var c = DB.customer(p.customerId);
        h += '<tr data-proj="' + esc(p.id) + '">' +
          '<td><span class="cell-main">' + esc(p.name) + '</span>' +
          '<div class="cell-sub">' + esc(p.province) + ' · ' + esc(p.city) + '</div></td>' +
          '<td>' + UI.catBadge(p.cat) + '</td>' +
          '<td>' + esc(c ? c.name : '—') + '</td>' +
          '<td>' + esc(p.type) + '</td>' +
          '<td>' + esc(DB.userName(p.owner)) + '</td>' +
          '<td class="num">' + num(p.amount) + '</td>' +
          '<td>' + esc(UI.fmtDate(p.reportAt)) + '</td>' +
          '<td>' + esc(UI.fmtDate(p.bidAt)) + '</td>' +
          '<td>' + esc(UI.fmtDate(p.lastContact)) + '</td>' +
          '<td>' + UI.commBadge(p) + '</td>' +
          '<td>' + UI.apprBadge(p.approval) + '</td>' +
          '<td><button class="btn btn-sm" data-act="openProject" data-id="' + esc(p.id) + '">详情</button></td>' +
          '</tr>';
      });
    }
    h += '</tbody></table>' + pager(list.length, page, PROJ_SIZE, 'proj') + '</div>';
    return h;
  }

  function board(list) {
    var h = '<div class="board">';
    DB.CAT_KEYS.forEach(function (k) {
      var meta = DB.cat(k);
      var items = list.filter(function (p) { return p.cat === k; });
      var sum = items.reduce(function (s, p) { return s + (+p.amount || 0); }, 0);
      h += '<div class="kcol"><div class="kcol-head">' + UI.catBadge(k) +
        '<span class="kh-num">' + items.length + ' · ' + money(sum) + '</span></div>' +
        '<div class="kcol-body">';
      if (!items.length) {
        h += '<div class="kcol-empty">暂无项目</div>';
      } else {
        items.forEach(function (p) {
          var c = DB.customer(p.customerId);
          h += '<div class="kcard" data-proj="' + esc(p.id) + '">' +
            '<div class="kc-name">' + esc(p.name) + '</div>' +
            '<div class="kc-cust">' + esc(c ? c.name : '—') + '</div>' +
            '<div class="kc-foot">' + esc(DB.userName(p.owner)) +
            '<span class="kc-amt">' + num(p.amount) + ' 万</span></div>' +
            '<div class="kc-foot" style="margin-top:4px">' + UI.commBadge(p) +
            (meta && meta.freq ? '<span style="margin-left:auto">' + meta.freq + '天</span>' : '') +
            '</div></div>';
        });
      }
      h += '</div></div>';
    });
    return h + '</div>';
  }

  /* ══════════════ 可预见项目 ══════════════ */
  function foreseeables() {
    var st = App.state.ui.foresight;
    var all = DB.data.foresees.filter(function (f) { return DB.inScope(f.owner); });
    var list = all.filter(function (f) {
      if (st.stage && f.stage !== st.stage) return false;
      if (st.conf && f.confidence !== st.conf) return false;
      if (st.kw) {
        var c = DB.customer(f.customerId);
        var hay = (f.name + ' ' + (c ? c.name : '')).toLowerCase();
        if (hay.indexOf(st.kw.toLowerCase()) < 0) return false;
      }
      return true;
    });

    var html = '';
    html += '<div class="page-head"><h2>可预见项目</h2>' +
      '<span class="ph-sub">尚未正式报备的储备机会，可一键转为项目台账</span>' +
      '<div class="ph-act">' +
      (DB.can('proj.edit') ? '<button class="btn btn-primary" data-act="newForesee">+ 新增可预见项目</button>' : '') +
      '</div></div>';

    html += '<div class="filterbar">' +
      '<input type="search" data-filter="kw" value="' + esc(st.kw) + '" placeholder="项目名称 / 客户名称">' +
      '<span class="fb-label">阶段</span>' + sel('stage', DB.STAGES, st.stage) +
      '<span class="fb-label">置信度</span>' + sel('conf', DB.FCONF, st.conf) +
      '<span class="fb-count">共 ' + list.length + ' 个 · 预计 ' + money(list.reduce(function (s, f) { return s + (+f.amount || 0); }, 0)) + '</span>' +
      '<button class="fb-reset" data-act="resetForeseeFilter">重置</button>' +
      '</div>';

    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th>项目名称</th><th>客户</th><th>业务类型</th><th class="num">预计金额</th>' +
      '<th>阶段</th><th>置信度</th><th>预计招标</th><th>负责人</th><th>状态</th><th>操作</th>' +
      '</tr></thead><tbody>';
    if (!list.length) {
      h += '<tr><td colspan="10">' + UI.empty('暂无可预见项目') + '</td></tr>';
    } else {
      list.forEach(function (f) {
        var c = DB.customer(f.customerId);
        var confTone = f.confidence === '高' ? 'ok' : f.confidence === '中' ? 'warn' : 'muted';
        h += '<tr data-fore="' + esc(f.id) + '">' +
          '<td><span class="cell-main">' + esc(f.name) + '</span>' +
          '<div class="cell-sub">' + esc(f.note || '') + '</div></td>' +
          '<td>' + esc(c ? c.name : '—') + '</td>' +
          '<td>' + esc(f.type) + '</td>' +
          '<td class="num">' + num(f.amount) + '</td>' +
          '<td>' + UI.badge(f.stage, f.stage === '立项' ? 'brand' : 'line') + '</td>' +
          '<td>' + UI.badge(f.confidence, confTone) + '</td>' +
          '<td>' + esc(UI.fmtDate(f.expectAt)) + '</td>' +
          '<td>' + esc(DB.userName(f.owner)) + '</td>' +
          '<td>' + UI.badge(f.status, f.status === '已转化' ? 'ok' : f.status === '已关闭' ? 'muted' : 'brand') + '</td>' +
          '<td>' + (f.status === '跟进中' && DB.can('proj.edit')
            ? '<button class="btn btn-sm" data-act="convertForesee" data-id="' + esc(f.id) + '">转为项目</button>'
            : '<button class="btn btn-sm" data-act="openForesee" data-id="' + esc(f.id) + '">详情</button>') + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table></div>';
    return html + h;
  }

  /* ══════════════ 设置：角色权限 ══════════════ */
  function settingsRoles() {
    var roles = ['admin', 'manager', 'sales'];
    var html = '';
    html += '<div class="page-head"><h2>角色权限</h2>' +
      '<span class="ph-sub">12 项权限 · 三档角色 · 修改后立即生效</span></div>';

    html += '<div class="note"><span class="n-ico">ⓘ</span><span>权限分为数据范围与功能权限两层：数据范围决定能看谁的数据（全部 / 本团队 / 本人），功能权限决定能操作哪些按钮。</span></div>';

    html += '<div class="role-cards mb12">' + roles.map(function (r) {
      var m = DB.ROLES[r];
      var on = DB.PERMS.filter(function (p) { return DB.data.perms[r][p.key]; }).length;
      return '<div class="role-card"><div class="rc-top">' + UI.avatar(m.short, m.color) +
        '<span class="rc-name">' + esc(m.name) + '</span></div>' +
        '<div class="rc-desc">' + esc(m.desc) + '</div>' +
        '<div class="rc-scope">数据范围：<b>' + (m.scope === 'all' ? '全部数据' : m.scope === 'team' ? '本团队数据' : '仅本人数据') +
        '</b> · 已开启 ' + on + '/' + DB.PERMS.length + ' 项</div></div>';
    }).join('') + '</div>';

    /* 矩阵 */
    var groups = [];
    DB.PERMS.forEach(function (p) {
      var g = groups[groups.length - 1];
      if (!g || g.name !== p.group) { g = { name: p.group, items: [] }; groups.push(g); }
      g.items.push(p);
    });

    html += '<div class="card"><div class="card-head"><h3>权限矩阵</h3>' +
      '<span class="ch-sub">勾选即授权，自动保存</span></div><div class="card-body" style="padding:0">' +
      '<table class="perm-table"><thead><tr><th style="width:180px">权限项</th>' +
      roles.map(function (r) { return '<th style="text-align:center;width:120px">' + esc(DB.ROLES[r].name) + '</th>'; }).join('') +
      '</tr></thead><tbody>';
    groups.forEach(function (g) {
      html += '<tr><td colspan="4" style="background:#fafbfd;font-size:11.5px;color:#8d97a9;font-weight:600">' + esc(g.name) + '</td></tr>';
      g.items.forEach(function (p) {
        html += '<tr><td>' + esc(p.name) + '<span class="muted small"> · ' + esc(p.key) + '</span></td>' +
          roles.map(function (r) {
            return '<td class="c"><input type="checkbox" class="perm-check" data-perm="' + r + '|' + p.key + '"' +
              (DB.data.perms[r][p.key] ? ' checked' : '') + '></td>';
          }).join('') + '</tr>';
      });
    });
    html += '</tbody></table></div></div>';

    html += '<div class="row mt12">' +
      '<button class="btn btn-danger" data-act="resetPerms">恢复默认权限</button>' +
      '<span class="muted small">恢复后按角色默认模板重置全部勾选项</span></div>';

    return html;
  }

  /* ══════════════ 设置：账号 ══════════════ */
  function settingsUsers() {
    var html = '';
    html += '<div class="page-head"><h2>账号管理</h2>' +
      '<span class="ph-sub">共 ' + DB.data.users.length + ' 个账号 · 3 个团队</span></div>';

    html += '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th>姓名</th><th>岗位</th><th>所属团队</th><th>角色</th><th>数据范围</th><th>负责客户</th><th>负责项目</th>' +
      '</tr></thead><tbody>';
    DB.data.users.forEach(function (u) {
      var cs = DB.data.customers.filter(function (c) { return c.owner === u.id; }).length;
      var ps = DB.data.projects.filter(function (p) { return p.owner === u.id; }).length;
      var m = DB.ROLES[u.role];
      html += '<tr><td><div class="row">' + UI.avatar(u.name, m.color) +
        '<span class="cell-main">' + esc(u.name) + '</span></div></td>' +
        '<td>' + esc(u.post) + '</td>' +
        '<td>' + esc(DB.teamName(u.team)) + '</td>' +
        '<td>' + UI.badge(m.name, u.role === 'admin' ? 'brand' : u.role === 'manager' ? 'ok' : 'line') + '</td>' +
        '<td>' + (m.scope === 'all' ? '全部数据' : m.scope === 'team' ? '本团队' : '仅本人') + '</td>' +
        '<td class="num">' + cs + '</td><td class="num">' + ps + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }

  global.Pages = {
    dashboard: dashboard,
    customers: customers,
    projects: projects,
    foreseeables: foreseeables,
    settingsRoles: settingsRoles,
    settingsUsers: settingsUsers
  };
})(window);
