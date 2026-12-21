/* ============================================================
   启程 CRM · 页面渲染
   ============================================================ */
(function () {
  'use strict';

  var esc = UI.esc, I = UI.icon;

  function head(eyebrow, title, desc, right) {
    return '<div class="page-head"><div><div class="eyebrow">' + eyebrow + '</div>' +
      '<h1 class="page-title">' + title + '</h1>' +
      (desc ? '<div class="page-desc">' + desc + '</div>' : '') +
      '</div><div class="row" style="gap:8px">' + (right || '') + '</div></div>';
  }

  function info(k, v, wide) {
    return '<div class="info-item' + (wide ? ' wide' : '') + '"><div class="k">' + k + '</div><div class="v">' +
      (v === '' || v === null || v === undefined ? '<span class="muted">—</span>' : v) + '</div></div>';
  }
  function section(title, body) {
    return '<div class="section"><div class="section-h">' + title + '</div>' + body + '</div>';
  }
  function tabBar(items, active, actKey) {
    return '<div class="tabs">' + items.map(function (t) {
      return '<button class="tab' + (active === t.k ? ' on' : '') + '" data-' + actKey + '="' + t.k + '">' +
        esc(t.n) + (t.c !== undefined ? '<span class="cnt">' + t.c + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function pager(total, page, size, actName) {
    var pages = Math.max(1, Math.ceil(total / size));
    var p = Math.min(page, pages);
    var btns = '';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && Math.abs(i - p) > 2 && i !== 1 && i !== pages) {
        if (i === 2 || i === pages - 1) btns += '<span class="muted" style="padding:0 2px">…</span>';
        continue;
      }
      btns += '<button class="' + (i === p ? 'on' : '') + '" data-' + actName + '="' + i + '">' + i + '</button>';
    }
    return '<div class="pager"><span>共 ' + total + ' 条 · 每页 ' + size + ' 条</span>' +
      '<div class="p-btns">' +
      '<button data-' + actName + '="' + (p - 1) + '" ' + (p <= 1 ? 'disabled' : '') + '>上一页</button>' +
      btns +
      '<button data-' + actName + '="' + (p + 1) + '" ' + (p >= pages ? 'disabled' : '') + '>下一页</button>' +
      '</div></div>';
  }

  var Pages = {};

  /* ============================================================
     工作台
     ============================================================ */
  Pages.dashboard = function () {
    var me = App.me();
    var cs = App.customers();
    var ps = App.projects();
    var fs = App.foresees();

    var following = cs.filter(function (c) { return c.status === '跟进中'; });
    var pool = cs.filter(function (c) { return c.status === '公海'; });
    var pendingCust = cs.filter(function (c) { return c.approval === '待审批'; });
    var pendingProj = ps.filter(function (p) { return p.approval === '待审批'; });

    var live = ps.filter(function (p) { return ['A', 'B', 'C', 'D', 'E'].indexOf(p.cat) >= 0 && p.cat !== 'B' ? true : p.cat === 'B'; });
    var inPlay = ps.filter(function (p) { return ['C', 'D', 'E'].indexOf(p.cat) >= 0; });
    var won = ps.filter(function (p) { return p.cat === 'A' || p.cat === 'B'; });
    var lost = ps.filter(function (p) { return p.cat === 'F'; });
    var inPlayAmt = inPlay.reduce(function (s, p) { return s + p.amount; }, 0);
    var wonAmt = won.reduce(function (s, p) { return s + p.amount; }, 0);
    var nowM = UI.todayISO().slice(0, 7);
    var monthWon = won.filter(function (p) {
      return (p.logs[0] && p.logs[0].at || '').slice(0, 7) === nowM;
    });

    var idleOver = cs.filter(function (c) { return c.status !== '已流失' && DB.idleDays(c) > 15; });
    var commOver = ps.filter(function (p) { return DB.commOver(p) > 0; });

    var kpis = '<div class="kpis">' +
      kpi('客户总数', UI.num(cs.length), '位', '本月新增 ' + cs.filter(function (c) { return (c.createdAt || '').slice(0, 7) === nowM; }).length + ' 位', '#/customers', 'users') +
      kpi('在跟项目金额', UI.num(inPlayAmt), '万', inPlay.length + ' 个在跟 · 赢单 ' + UI.num(wonAmt) + ' 万', '#/projects', 'briefcase') +
      kpi('跟进超期', UI.num(idleOver.length), '户', '超 15 天未跟进' + (commOver.length ? ' · 项目沟通超期 ' + commOver.length : ''), '#/customers?tab=mine&idle=15', 'clock', true) +
      kpi('待我审批', UI.num(pendingCust.length + pendingProj.length), '条', '客户 ' + pendingCust.length + ' · 项目 ' + pendingProj.length, '#/customers?tab=pending', 'check') +
      '</div>';

    /* 漏斗 */
    var fRows = [
      { n: '客户总量', c: cs.length, a: cs.reduce(function (s, c) { return s + (c.amount26 || 0); }, 0), go: '#/customers' },
      { n: '有跟进', c: cs.filter(function (c) { return !!c.lastFollow; }).length, a: 0, go: '#/customers' },
      { n: '可预见项目', c: fs.filter(function (p) { return p.status === '跟进中'; }).length, a: fs.reduce(function (s, p) { return s + p.amount; }, 0), go: '#/foreseeables' },
      { n: '在跟项目', c: inPlay.length, a: inPlayAmt, go: '#/projects' },
      { n: '成交结单', c: won.length, a: wonAmt, go: '#/projects?cat=B' }
    ];
    var fmax = Math.max.apply(null, fRows.map(function (r) { return r.c; }).concat([1]));
    var funnel = '<div class="funnel">' + fRows.map(function (r, i) {
      var rate = i === 0 ? '—' : Math.round(r.c / (fRows[i - 1].c || 1) * 100) + '%';
      return '<div class="funnel-row" data-go="' + r.go + '">' +
        '<span class="funnel-name">' + r.n + '</span>' +
        '<span class="funnel-bar-wrap"><i class="funnel-bar' + (i === fRows.length - 1 ? ' warm' : '') + '" style="display:block;width:' + Math.max(5, Math.round(r.c / fmax * 100)) + '%;animation-delay:' + (i * .05) + 's"></i></span>' +
        '<span class="funnel-val">' + r.c + ' <span>' + UI.num(r.a) + ' 万</span></span>' +
        '<span class="funnel-rate">' + rate + '</span></div>';
    }).join('') + '</div>';

    /* 待跟进（客户 + 项目沟通） */
    var todos = [];
    cs.forEach(function (c) {
      if (c.nextFollow && c.status !== '已流失') {
        var d = DB.days(c.nextFollow);
        todos.push({ kind: 'c', obj: c, days: d, label: UI.dueLabel(c.nextFollow) });
      }
    });
    todos.sort(function (a, b) { return a.days - b.days; });
    var dueSoon = todos.filter(function (t) { return t.days <= 7; });
    var todoHtml = (dueSoon.length ? dueSoon : todos).slice(0, 5).map(function (t) {
      var c = t.obj;
      return '<div class="todo" data-cust="' + c.id + '">' +
        '<span class="todo-mark ' + (t.days < 0 ? 'over' : t.days === 0 ? 'today' : '') + '"></span>' +
        '<div class="todo-body"><div class="todo-title"><b>' + esc(c.short || c.name) + '</b>' +
        '<span class="mono" style="font-size:10.5px;color:' + (t.days < 0 ? 'var(--danger)' : 'var(--muted)') + '">' + t.label + '</span></div>' +
        '<div class="todo-sub"><span>' + esc(c.role) + '</span><span>' + esc(c.status) + '</span>' +
        '<span>未跟进 ' + DB.idleDays(c) + ' 天</span><span>' + esc(DB.user(c.owner).name) + '</span></div></div></div>';
    }).join('') || '<div class="empty">暂无待跟进客户</div>';

    var commHtml = commOver.sort(function (a, b) { return DB.commOver(b) - DB.commOver(a); }).slice(0, 4).map(function (p) {
      var over = DB.commOver(p);
      return '<div class="todo" data-proj="' + p.id + '">' +
        '<span class="todo-mark over"></span>' +
        '<div class="todo-body"><div class="todo-title"><b>' + esc(p.name) + '</b>' +
        '<span class="mono" style="font-size:10.5px;color:var(--danger)">超 ' + over + ' 天</span></div>' +
        '<div class="todo-sub">' + UI.catBadge(p.cat) + '<span>' + UI.num(p.amount) + ' 万</span><span>' + esc(DB.user(p.owner).name) + '</span></div>' +
        '</div></div>';
    }).join('') || '<div class="empty">项目沟通节奏正常</div>';

    /* 类别分布 */
    var catRows = DB.CATS.map(function (c) {
      var list = ps.filter(function (p) { return p.cat === c.k; });
      return { c: c, n: list.length, amt: list.reduce(function (s, p) { return s + p.amount; }, 0) };
    });
    var catMax = Math.max.apply(null, catRows.map(function (r) { return r.amt; }).concat([1]));
    var catHtml = catRows.map(function (r) {
      return '<div class="bar-row" data-go="#/projects?cat=' + r.c.k + '" style="cursor:pointer">' +
        '<span class="name">' + r.c.k + ' · ' + r.c.n + '<span class="muted"> (' + r.n + ')</span></span>' +
        '<span class="bar-track"><i class="bar-fill' + (r.c.k === 'A' || r.c.k === 'B' ? ' hot' : r.c.k === 'F' ? ' cool' : '') + '" style="width:' + Math.max(2, Math.round(r.amt / catMax * 100)) + '%"></i></span>' +
        '<span class="amt">' + UI.num(r.amt) + ' 万</span></div>';
    }).join('');

    /* 趋势：近 6 月新增客户 */
    var labels = [], vals = [];
    for (var m = 5; m >= 0; m--) {
      var d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - m);
      var key = d0.toISOString().slice(0, 7);
      labels.push((d0.getMonth() + 1) + '月');
      vals.push(cs.filter(function (c) { return (c.createdAt || '').slice(0, 7) === key; }).length);
    }

    /* 排行 */
    var rank = {};
    won.forEach(function (p) { rank[p.owner] = (rank[p.owner] || 0) + p.amount; });
    var ranks = Object.keys(rank).map(function (k) { return { id: k, v: rank[k] }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var rankMax = Math.max.apply(null, ranks.map(function (r) { return r.v; }).concat([1]));

    return {
      html: head('DASHBOARD · ' + (App.scopeName()), '工作台', '你好，' + esc(me.name) + '。今天有 ' + todos.filter(function (t) { return t.days <= 0; }).length +
        ' 个客户到期跟进，' + commOver.length + ' 个项目沟通需要补位。',
        '<button class="btn" data-act="refresh">刷新</button>' +
        (App.can('cust.create') ? '<button class="btn primary" data-act="customerForm">新增客户</button>' : '')) +
        kpis +
        '<div class="grid-2" style="margin-bottom:12px">' +
          '<div class="card"><div class="card-head"><h3>销售转化漏斗</h3><span class="ch-sub">点击任一层可跳转</span></div><div class="card-body">' + funnel + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>待跟进提醒</h3><span class="ch-sub">客户 ' + Math.min(5, todos.length) + ' · 项目 ' + Math.min(4, commOver.length) + '</span></div>' +
            '<div class="card-body" style="padding-top:4px"><div class="todo-list">' + todoHtml + '</div>' +
            '<div class="section-h" style="margin-top:10px">项目沟通超期</div><div class="todo-list">' + commHtml + '</div></div></div>' +
        '</div>' +
        '<div class="grid-3">' +
          '<div class="card"><div class="card-head"><h3>项目类别分布</h3><span class="ch-sub">A–F</span></div><div class="card-body">' + catHtml + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>新增客户趋势</h3><span class="ch-sub">近 6 个月</span></div><div class="card-body">' +
            UI.lineChart(labels, [{ name: '新增客户', color: '#1f4ed8', values: vals }], { height: 176 }) + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>成交排行</h3><span class="ch-sub">按项目金额</span></div><div class="card-body">' +
            (ranks.length ? ranks.map(function (r, i) {
              var u = DB.user(r.id);
              return '<div class="bar-row"><span class="name">' + (i + 1) + '. ' + esc(u.name) + '</span>' +
                '<span class="bar-track"><i class="bar-fill' + (i === 0 ? ' hot' : '') + '" style="width:' + Math.round(r.v / rankMax * 100) + '%"></i></span>' +
                '<span class="amt">' + UI.num(r.v) + ' 万</span></div>';
            }).join('') : '<div class="empty">暂无成交数据</div>') + '</div></div>' +
        '</div>'
    };
  };

  function kpi(k, v, unit, sub, go, ic, danger) {
    return '<div class="kpi" data-go="' + go + '"><div class="k"><span>' + k + '</span>' +
      '<span style="color:var(--faint)">' + I(ic) + '</span></div>' +
      '<div class="v">' + v + '<small>' + unit + '</small></div>' +
      '<div class="s">' + (danger ? '<em>' + sub + '</em>' : sub) + '</div></div>';
  }

  /* ============================================================
     客户管理
     ============================================================ */
  Pages.customers = function () {
    var st = App.state.ui.customer;
    var all = App.customers();
    var me = App.me();

    var tabs = [
      { k: 'mine', n: '我负责的', c: all.filter(function (c) { return c.owner === me.id; }).length },
      { k: 'all', n: '全部', c: all.length }
    ];
    if (me.role !== 'sales') tabs.push({ k: 'pending', n: '待审批', c: all.filter(function (c) { return c.approval === '待审批'; }).length });
    tabs.push({ k: 'pool', n: '客户公海', c: all.filter(function (c) { return c.status === '公海'; }).length });

    var list = all.slice();
    if (st.tab === 'mine') list = list.filter(function (c) { return c.owner === me.id || (c.collaborators || []).indexOf(me.id) >= 0; });
    if (st.tab === 'pending') list = list.filter(function (c) { return c.approval === '待审批'; });
    if (st.tab === 'pool') list = list.filter(function (c) { return c.status === '公海'; });
    if (st.tab !== 'pool') list = list.filter(function (c) { return c.status !== '公海'; });

    var kw = (st.kw || '').trim().toLowerCase();
    if (kw) list = list.filter(function (c) {
      var hay = [c.name, c.short, c.role, c.tier, c.industry, c.competitor, c.remark, c.followingProject,
        c.contacts.map(function (x) { return x.n + x.t; }).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(kw) >= 0;
    });
    if (st.role && st.role !== 'all') list = list.filter(function (c) { return c.role === st.role; });
    if (st.scale && st.scale !== 'all') list = list.filter(function (c) { return c.scale === st.scale; });
    if (st.owner && st.owner !== 'all') list = list.filter(function (c) { return c.owner === st.owner; });
    if (st.idle && st.idle !== 'all') list = list.filter(function (c) { return DB.idleDays(c) >= +st.idle; });

    var total = list.length;
    var size = 10;
    var page = Math.min(st.page || 1, Math.max(1, Math.ceil(total / size)));
    var pageList = list.slice((page - 1) * size, page * size);

    /* 筛选条 */
    var filter =
      '<div class="filterbar">' +
        '<div class="search-input">' + I('search', 13) +
          '<input data-filter="kw" value="' + esc(st.kw || '') + '" placeholder="客户 / 联系人 / 竞品 / 项目" /></div>' +
        sel('role', DB.ROLES_LIST, st.role, '客户类型', '全部类型') +
        sel('scale', DB.SCALES, st.scale, '公司规模', '全部规模') +
        sel('owner', App.owners().map(function (u) { return u.name; }), st.owner, '负责人', '全部负责人', App.owners()) +
        sel('idle', ['7', '15', '30', '60'], st.idle, '未跟进', '全部天数', null, ' 天以上') +
        '<button class="btn sm" data-act="resetFilter">重置</button>' +
      '</div>';

    /* 工具栏 */
    var toolbar =
      '<div class="toolbar">' +
        '<div class="grow"></div>' +
        '<div class="seg">' +
          '<button class="' + (st.view !== 'reg' ? 'on' : '') + '" data-view="tbl">管理视图</button>' +
          '<button class="' + (st.view === 'reg' ? 'on' : '') + '" data-view="reg">登记表 31 列</button>' +
        '</div>' +
        (App.can('cust.export') ? '<button class="btn sm" data-act="exportCustomers">导出</button>' : '') +
        (App.can('cust.create') ? '<button class="btn primary sm" data-act="customerForm">' + I('plus', 13) + '新增客户</button>' : '') +
      '</div>';

    var table;
    if (st.view === 'reg') {
      table = regTable(pageList, (page - 1) * size);
    } else {
      table = mgrTable(pageList);
    }

    return {
      html: head('CUSTOMER · ' + App.scopeName(), '客户管理',
        '重点客户登记表 31 列全量在线；未跟进天数、审批状态与公海状态自动计算。',
        '') +
        tabBar(tabs, st.tab, 'tab') +
        filter + toolbar +
        '<div class="tbl-wrap">' + table + '</div>' +
        pager(total, page, size, 'page'),
      mount: function () {
        var input = document.querySelector('[data-filter="kw"]');
        if (input) {
          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { App.state.ui.customer.kw = input.value; App.state.ui.customer.page = 1; App.render(); }
          });
        }
      }
    };
  };

  function sel(key, opts, cur, label, allText, objs, suffix) {
    var o = opts.map(function (v) {
      var val = objs ? objs.filter(function (x) { return x.name === v; })[0].id : v;
      var txt = objs ? v : v + (suffix || '');
      return '<option value="' + esc(val) + '"' + (String(cur) === String(val) ? ' selected' : '') + '>' + esc(txt) + '</option>';
    }).join('');
    return '<label class="f-item">' + esc(label) +
      '<select data-filter="' + key + '"><option value="all">' + esc(allText) + '</option>' + o + '</select></label>';
  }

  function mgrTable(list) {
    if (!list.length) return '<div class="empty">没有符合条件的客户，试试重置筛选</div>';
    return '<table class="tbl"><thead><tr>' +
      '<th style="min-width:190px">客户名称</th><th>类型</th><th>公司规模</th><th>客户用量</th>' +
      '<th>在跟商机</th><th>25 / 26 成交</th><th>有效拜访</th><th>未跟进</th><th>状态</th><th>审批</th><th>负责人</th>' +
      '</tr></thead><tbody>' + list.map(function (c) {
        var idle = DB.idleDays(c);
        return '<tr data-row="' + c.id + '">' +
          '<td><div class="cust-name"><b>' + esc(c.short) + '</b><span>' + esc(c.industry) + ' · ' + esc(c.role) + '</span></div></td>' +
          '<td>' + UI.badge(c.role, 'line') + ' ' + UI.badge(c.tier, c.tier === 'A' ? 'g' : c.tier === 'B' ? 'b' : 'gray') + '</td>' +
          '<td>' + esc(c.scale) + '</td>' +
          '<td>' + esc(c.usage) + '</td>' +
          '<td class="num-cell">' + c.oppCount + '</td>' +
          '<td class="num-cell">' + UI.num(c.amount25) + ' / <b>' + UI.num(c.amount26) + '</b></td>' +
          '<td class="num-cell">' + c.visits + '</td>' +
          '<td class="num-cell' + (idle > 15 ? ' over-days' : '') + '">' + idle + ' 天</td>' +
          '<td>' + UI.statusBadge(c.status) + '</td>' +
          '<td>' + UI.apprBadge(c.approval) + '</td>' +
          '<td>' + esc(DB.user(c.owner).name) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table>';
  }

  var REG_HEADS = ['序号', '客户名称', '客户用量', '公司规模', '竞品', '关系网', '是否来过总部', '联系人（多个）', '血浓程度',
    '联系方式', '职位', '类型', '项目决定权', '年龄', '性格', '喜好', '关系', '是否产出方案', '是否有标底',
    '在跟商机数量（个）', '水果', '客情', '有效拜访次数', '是否转介绍', '在跟进项目', '历史成交项目及品牌',
    '合作系统', '25年成交金额', '26年成交金额', '准确地址', '不合作原因'];

  function regTable(list, base) {
    if (!list.length) return '<div class="empty">没有符合条件的客户</div>';
    return '<table class="tbl-reg"><thead><tr>' + REG_HEADS.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      list.map(function (c, i) {
        var p = DB.mainContact(c) || { n: '', p: '', t: '' };
        var cs = (c.contacts || []).map(function (x) { return x.n + '（' + x.t + '）'; }).join('、');
        var cells = [
          base + i + 1, c.short, c.usage, c.scale, c.competitor, c.network, c.cameToHQ,
          cs, '血浓 ' + c.blood, p.p, p.t, c.role, c.decision, p.a, c.personality, c.hobby, c.relation,
          c.planOut, c.budget, c.oppCount, c.gift, c.care, c.visits, c.referral, c.followingProject,
          c.history, c.systems, c.amount25, c.amount26, c.address, c.lostReason
        ];
        return '<tr data-row="' + c.id + '">' + cells.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ============================================================
     项目 + 可预见项目
     ============================================================ */
  Pages.projects = function (kind) {
    var st = kind === 'foreseeables' ? App.state.ui.foresight : App.state.ui.project;
    var isF = kind === 'foreseeables';
    var rows = isF ? App.foresees() : App.projects();
    var me = App.me();

    if (!isF && st.cat && st.cat !== 'all') rows = rows.filter(function (p) { return p.cat === st.cat; });
    if (!isF && st.type && st.type !== 'all') rows = rows.filter(function (p) { return p.type === st.type; });
    if (!isF && st.owner && st.owner !== 'all') rows = rows.filter(function (p) { return p.owner === st.owner; });
    if (!isF && st.approval && st.approval !== 'all') rows = rows.filter(function (p) { return p.approval === st.approval; });
    if (isF && st.conf && st.conf !== 'all') rows = rows.filter(function (p) { return p.confidence === st.conf; });
    if (isF && st.status && st.status !== 'all') rows = rows.filter(function (p) { return p.status === st.status; });

    var kw = (st.kw || '').trim().toLowerCase();
    if (kw) rows = rows.filter(function (p) {
      var cu = DB.customer(p.customerId);
      return ((p.name || '') + ' ' + (cu ? cu.short + cu.name : '') + ' ' + (p.type || '')).toLowerCase().indexOf(kw) >= 0;
    });

    var totAmt = rows.reduce(function (s, p) { return s + p.amount; }, 0);

    var toolbar =
      '<div class="filterbar">' +
        '<div class="search-input">' + I('search', 13) +
          '<input data-filter="kw" value="' + esc(st.kw || '') + '" placeholder="项目名称 / 客户 / 类型" /></div>' +
        (isF ? sel('conf', ['高', '中', '低'], st.conf, '置信度', '全部置信度') +
          sel('status', ['跟进中', '已转项目', '已放弃'], st.status, '状态', '全部状态')
          : sel('type', DB.PTYPES, st.type, '项目类型', '全部类型') +
            sel('owner', App.owners().map(function (u) { return u.name; }), st.owner, '负责人', '全部负责人', App.owners()) +
            sel('approval', DB.APPROVAL, st.approval, '审批', '全部审批')) +
        '<span class="muted" style="margin-left:auto;font-size:11.5px">合计 ' + UI.num(totAmt) + ' 万 · ' + rows.length + ' 个</span>' +
      '</div>';

    var body;
    if (isF) {
      body = foreList(rows);
    } else if (st.view === 'board') {
      body = board(rows);
    } else {
      body = projList(rows);
    }

    var catChips = isF ? '' : '<div class="toolbar" style="margin-bottom:8px">' +
      '<div class="seg">' +
        '<button class="' + (!st.cat || st.cat === 'all' ? 'on' : '') + '" data-cat="all">全部</button>' +
        DB.CATS.map(function (c) {
          return '<button class="' + (st.cat === c.k ? 'on' : '') + '" data-cat="' + c.k + '">' + c.k + ' ' + c.n + '</button>';
        }).join('') +
      '</div><div class="grow"></div>' +
      '<div class="seg"><button class="' + (st.view !== 'board' ? 'on' : '') + '" data-viewmode="list">列表</button>' +
      '<button class="' + (st.view === 'board' ? 'on' : '') + '" data-viewmode="board">看板</button></div>' +
      '</div>';

    return {
      html: head(isF ? 'FORESEE · 可预见项目' : 'PROJECT · 项目报备台账', isF ? '可预见项目' : '项目报备台账',
        isF ? '尚未立项的预期项目，确认后可一键转为正式项目。' : 'A–F 类别驱动沟通节奏；报备、投标/采购、沟通记录与客户信息一表贯通。',
        (App.can('proj.create') ? '<button class="btn primary" data-act="' + (isF ? 'foreseeForm' : 'projForm') + '">' + I('plus', 13) + (isF ? '新增可预见' : '新增项目') + '</button>' : '')) +
        (isF ? '' : App.pageTabs('projects')) +
        catChips + toolbar + body,
      mount: function () {
        var input = document.querySelector('[data-filter="kw"]');
        if (input) input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { st.kw = input.value; App.render(); }
        });
      }
    };
  };

  function projList(rows) {
    if (!rows.length) return '<div class="tbl-wrap"><div class="empty">没有符合条件的项目</div></div>';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th style="min-width:220px">项目名称</th><th>客户</th><th>类别</th><th>类型</th>' +
      '<th class="num-cell">金额（万）</th><th>投标/采购</th><th>最近沟通</th><th>审批</th><th>负责人</th>' +
      '</tr></thead><tbody>' + rows.map(function (p) {
        var cu = DB.customer(p.customerId) || { short: '—' };
        var over = DB.commOver(p);
        var freq = DB.cat(p.cat).freq;
        return '<tr data-proj="' + p.id + '">' +
          '<td><div class="cust-name"><b>' + esc(p.name) + '</b><span>' + esc(p.address) + '</span></div></td>' +
          '<td>' + esc(cu.short) + '</td>' +
          '<td>' + UI.catBadge(p.cat) + '</td>' +
          '<td>' + esc(p.type) + '</td>' +
          '<td class="num-cell"><b>' + UI.num(p.amount) + '</b></td>' +
          '<td>' + UI.fmtDate(p.bidAt) + '</td>' +
          '<td>' + (over > 0 ? '<span class="badge r">超 ' + over + ' 天</span>' :
            '<span class="muted" style="font-size:11.5px">' + (freq ? '要求 ' + freq + ' 天/次' : '不考核') + '</span>') + '</td>' +
          '<td>' + UI.apprBadge(p.approval) + '</td>' +
          '<td>' + esc(DB.user(p.owner).name) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  function board(rows) {
    return '<div class="board">' + DB.CATS.map(function (c) {
      var list = rows.filter(function (p) { return p.cat === c.k; });
      var amt = list.reduce(function (s, p) { return s + p.amount; }, 0);
      return '<div class="kcol"><div class="kcol-head"><span class="cat ' + c.k + '">' + c.k + ' · ' + c.n + '</span>' +
        '<span class="kn">' + list.length + ' 个 / ' + UI.num(amt) + ' 万</span></div>' +
        (list.length ? list.map(function (p) {
          var cu = DB.customer(p.customerId) || { short: '—' };
          return '<div class="kcard" data-proj="' + p.id + '">' +
            '<b>' + esc(p.name) + '</b>' +
            '<div class="kc-meta"><span>' + esc(cu.short) + '</span><span>' + esc(p.type) + '</span></div>' +
            '<div class="kc-amt">' + UI.num(p.amount) + ' 万</div></div>';
        }).join('') : '<div class="empty" style="padding:14px 0;font-size:11px">暂无</div>') +
        '</div>';
    }).join('') + '</div>';
  }

  function foreList(rows) {
    if (!rows.length) return '<div class="tbl-wrap"><div class="empty">暂无可预见项目</div></div>';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th style="min-width:220px">项目名称</th><th>客户</th><th>类型</th><th>类别</th>' +
      '<th class="num-cell">预计金额（万）</th><th>预计投标</th><th>置信度</th><th>状态</th><th>负责人</th>' +
      '</tr></thead><tbody>' + rows.map(function (p) {
        var cu = DB.customer(p.customerId) || { short: '—' };
        var tone = p.confidence === '高' ? 'g' : p.confidence === '中' ? 'y' : 'gray';
        return '<tr data-fore="' + p.id + '">' +
          '<td><div class="cust-name"><b>' + esc(p.name) + '</b><span>' + esc(p.next) + '</span></div></td>' +
          '<td>' + esc(cu.short) + '</td>' +
          '<td>' + esc(p.type) + '</td>' +
          '<td>' + UI.catBadge(p.cat) + '</td>' +
          '<td class="num-cell"><b>' + UI.num(p.amount) + '</b></td>' +
          '<td>' + UI.fmtDate(p.expectBid) + '</td>' +
          '<td>' + UI.badge(p.confidence, tone) + '</td>' +
          '<td>' + UI.badge(p.status, p.status === '已转项目' ? 'g' : p.status === '已放弃' ? 'r' : 'b') + '</td>' +
          '<td>' + esc(DB.user(p.owner).name) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ============================================================
     设置
     ============================================================ */
  Pages.settingsRoles = function () {
    var d = DB.data;
    var keys = ['cust.create', 'cust.edit', 'cust.del', 'cust.transfer', 'cust.export', 'cust.approve', 'cust.pool',
      'proj.create', 'proj.edit', 'proj.del', 'proj.approve', 'proj.cat'];
    var names = {
      'cust.create': '新增客户', 'cust.edit': '编辑客户', 'cust.del': '删除客户', 'cust.transfer': '转移客户',
      'cust.export': '导出客户', 'cust.approve': '审批客户', 'cust.pool': '公海/认领',
      'proj.create': '新增项目', 'proj.edit': '编辑项目', 'proj.del': '删除项目',
      'proj.approve': '审批项目', 'proj.cat': '更新项目类别'
    };
    var rows = keys.map(function (k) {
      return '<tr><td>' + names[k] + '</td>' + ['admin', 'manager', 'sales'].map(function (r) {
        var on = d.perms[r][k] ? ' on' : '';
        var lock = (r === 'admin') ? ' disabled' : '';
        return '<td><button class="perm-check' + on + '" data-perm="' + r + '|' + k + '"' + lock + '></button></td>';
      }).join('') + '</tr>';
    }).join('');

    return {
      html: head('SETTINGS · 权限与角色', '角色与权限',
        '三级角色：设置权限（全部）/ 管理权限（本团队）/ 销售权限（本人）。开关即时生效。',
        '<button class="btn" data-act="resetDemo">恢复示例数据</button>') +
        '<div class="card" style="margin-bottom:12px"><div class="card-head"><h3>功能权限矩阵</h3><span class="ch-sub">设置权限固定全开</span></div>' +
        '<table class="perm-tbl"><thead><tr><th>功能</th><th>设置权限</th><th>管理权限</th><th>销售权限</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="grid-3">' + ['admin', 'manager', 'sales'].map(function (r) {
          var m = DB.ROLES[r];
          return '<div class="card"><div class="card-body"><div class="eyebrow">' + m.n + '</div>' +
            '<h3 style="font-size:14px;margin:4px 0 6px">数据范围：' + (m.scope === 'all' ? '全部数据' : m.scope === 'team' ? '本团队' : '本人') + '</h3>' +
            '<div class="muted" style="font-size:12px">' + m.desc + '</div></div></div>';
        }).join('') + '</div>'
    };
  };

  Pages.settingsUsers = function () {
    var d = DB.data;
    return {
      html: head('SETTINGS · 组织与账号', '账号与团队', '账号的角色决定菜单、按钮与可看数据范围。') +
        '<div class="tbl-wrap" style="margin-bottom:12px"><table class="tbl"><thead><tr>' +
        '<th>姓名</th><th>登录账号</th><th>角色</th><th>团队</th><th>职位</th><th>数据范围</th><th>名下客户</th></tr></thead><tbody>' +
        d.users.map(function (u) {
          var m = DB.ROLES[u.role];
          var cnt = d.customers.filter(function (c) { return c.owner === u.id; }).length;
          return '<tr><td><b>' + esc(u.name) + '</b></td><td class="mono">' + esc(u.account) + '</td>' +
            '<td>' + UI.badge(m.n, u.role === 'admin' ? 'b' : u.role === 'manager' ? 'g' : 'gray') + '</td>' +
            '<td>' + esc(DB.team(u.team).name) + '</td><td>' + esc(u.title) + '</td>' +
            '<td>' + (m.scope === 'all' ? '全部' : m.scope === 'team' ? '本团队' : '本人') + '</td>' +
            '<td class="num-cell">' + cnt + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="grid-3">' + d.teams.map(function (t) {
          var mem = d.users.filter(function (u) { return u.team === t.id; });
          return '<div class="card"><div class="card-body"><div class="eyebrow">TEAM</div>' +
            '<h3 style="font-size:14px;margin:4px 0 8px">' + esc(t.name) + '</h3>' +
            '<div class="muted" style="font-size:12px">组长 ' + esc(DB.user(t.leader).name) + ' · ' + mem.length + ' 人</div>' +
            '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + mem.map(function (u) {
              return UI.badge(u.name, 'line');
            }).join('') + '</div></div></div>';
        }).join('') + '</div>'
    };
  };

  window.Pages = Pages;
})();
