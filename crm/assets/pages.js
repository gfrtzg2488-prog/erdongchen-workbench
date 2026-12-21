/* ============================================================
   启程 CRM · 页面渲染（驾驶舱 / 客户 / 项目 / 可预见项目 / 权限）
   ============================================================ */
(function () {
  'use strict';

  var I = UI.icon;
  var esc = UI.esc;

  function pageHead(eyebrow, title, desc, right) {
    return '<div class="page-head"><div>' +
      '<div class="eyebrow">' + eyebrow + '</div>' +
      '<h1 class="page-title">' + title + '</h1>' +
      (desc ? '<div class="page-desc">' + desc + '</div>' : '') +
      '</div><div class="row" style="gap:8px">' + (right || '') + '</div></div>';
  }

  function info(k, v) {
    return '<div class="info-item"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
  }
  function statCell(k, v, sub) {
    return '<div class="stat-cell"><div class="k">' + k + '</div><div class="v">' + v + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';
  }
  function pageTabs(active) {
    var tabs = [
      { k: 'projects', n: '项目', route: '#/projects', perm: 'menu.project' },
      { k: 'foreseeables', n: '可预见项目', route: '#/foreseeables', perm: 'menu.foresight' }
    ];
    return '<div class="tabs">' + tabs.filter(function (t) { return App.can(t.perm); }).map(function (t) {
      return '<button class="tab ' + (active === t.k ? 'on' : '') + '" data-go="' + t.route + '">' + t.n + '</button>';
    }).join('') + '</div>';
  }
  function canAny() {
    for (var i = 0; i < arguments.length; i++) if (App.can(arguments[i])) return true;
    return false;
  }

  var Pages = {};

  /* ============================================================
     首页驾驶舱
     ============================================================ */
  Pages.dashboard = function () {
    var me = App.me();
    var customers = App.customers();
    var projects = App.projects();
    var fores = App.foreseeables();
    var live = projects.filter(function (p) { return ['C', 'D', 'E'].indexOf(p.category) > -1; });
    var won = projects.filter(function (p) { return ['A', 'B'].indexOf(p.category) > -1; });
    var nowMonth = UI.todayISO().slice(0, 7);
    var monthNew = customers.filter(function (c) { return (c.createdAt || '').slice(0, 7) === nowMonth; });
    var following = customers.filter(function (c) { return c.status === '跟进中'; });
    var todos = App.todoList();
    var overdue = todos.filter(function (t) { return t.diff < 0; });
    var commOver = projects.filter(function (p) { return DB.comm(p).level === 'over'; })
      .sort(function (a, b) { return DB.comm(b).days - DB.comm(a).days; });
    var liveAmount = live.reduce(function (s, p) { return s + p.amount; }, 0);
    var weighted = live.reduce(function (s, p) { return s + p.amount * p.probability / 100; }, 0);
    var monthWon = won.filter(function (p) { return (p.dealAt || '').slice(0, 7) === nowMonth; });
    var monthWonAmount = monthWon.reduce(function (s, p) { return s + p.amount; }, 0);
    var wonTotal = won.reduce(function (s, p) { return s + p.amount; }, 0);

    /* ---- KPI ---- */
    var kpis =
      '<div class="kpis">' +
        kpi('客户总数', UI.num(customers.length), '位', '本月新增 ' + monthNew.length + ' 位', '#/customers', 'users', 'd1') +
        kpi('沟通超期项目', UI.num(commOver.length), '个', (commOver.length ? '需按类别频次立即跟进' : '全部在节奏内'), '#/projects', 'clock', 'd2') +
        kpi('在跟项目金额', UI.num(liveAmount), '万', '加权预测 ' + UI.num(Math.round(weighted)) + ' 万 · ' + live.length + ' 个项目', '#/projects', 'briefcase', 'd3') +
        kpi('本月成交', UI.num(monthWonAmount), '万', '累计成交 + 结单 ' + UI.num(wonTotal) + ' 万', '#/projects', 'money', 'd4') +
      '</div>';

    /* ---- 漏斗 ---- */
    var hitFollow = customers.filter(function (c) { return !!c.lastFollow; }).length;
    var foreLive = fores.filter(function (p) { return p.status === '跟进中'; });
    var funnelRows = [
      { n: '客户总量', c: customers.length, a: customers.reduce(function (s, c) { return s + (c.amount || 0); }, 0), go: '#/customers' },
      { n: '有效跟进', c: hitFollow, a: customers.filter(function (c) { return c.lastFollow; }).reduce(function (s, c) { return s + (c.amount || 0); }, 0), go: '#/customers' },
      { n: '可预见项目', c: foreLive.length, a: foreLive.reduce(function (s, p) { return s + p.amount; }, 0), go: '#/foreseeables' },
      { n: '在跟项目', c: live.length, a: liveAmount, go: '#/projects' },
      { n: '成交 / 结单', c: won.length, a: wonTotal, go: '#/projects' }
    ];
    var fmax = Math.max.apply(null, funnelRows.map(function (r) { return r.c; })) || 1;
    var funnel = '<div class="funnel">' + funnelRows.map(function (r, i) {
      var rate = i === 0 ? 100 : Math.round(r.c / (funnelRows[i - 1].c || 1) * 100);
      return '<div class="funnel-row" data-go="' + r.go + '">' +
        '<div class="funnel-name">' + r.n + '</div>' +
        '<div class="funnel-bar-wrap"><div class="funnel-bar" style="width:' + Math.max(6, Math.round(r.c / fmax * 100)) + '%;animation-delay:' + (i * .06) + 's"></div></div>' +
        '<div class="funnel-val">' + r.c + ' <span>' + UI.num(r.a) + ' 万</span></div>' +
        '<div class="funnel-rate">' + (i === 0 ? '—' : rate + '%') + '</div>' +
      '</div>';
    }).join('') + '</div>';

    /* ---- 待办 ---- */
    var custTodoHtml = todos.slice(0, 4).map(function (t) {
      var cls = t.diff < 0 ? 'over' : (t.diff === 0 ? 'today' : '');
      return '<div class="todo-item" data-cust="' + t.c.id + '">' +
        '<span class="todo-mark ' + cls + '"></span>' +
        '<div class="todo-body"><div class="todo-title"><b>' + esc(t.c.short || t.c.name) + '</b>' +
          '<span class="mono" style="font-size:10.5px;color:' + (t.diff < 0 ? 'var(--danger)' : 'var(--muted)') + '">' + UI.dueLabel(t.c.nextFollow) + '</span></div>' +
        '<div class="todo-sub"><span>' + esc(t.c.industry) + '</span><span>' + esc(t.c.status) + '</span><span>负责人 ' + esc(DB.user(t.c.owner).name) + '</span></div></div>' +
      '</div>';
    }).join('');
    var commTodoHtml = commOver.slice(0, 3).map(function (p) {
      var cs = DB.comm(p);
      return '<div class="todo-item" data-proj="' + p.id + '">' +
        '<span class="todo-mark over"></span>' +
        '<div class="todo-body"><div class="todo-title"><b>' + esc(p.name) + '</b>' +
          '<span class="mono" style="font-size:10.5px;color:var(--danger)">' + cs.days + ' 天未沟通</span></div>' +
        '<div class="todo-sub"><span>' + esc(DB.cat(p.category).n) + '</span><span>要求 ' + cs.need + ' 天 1 次</span><span>' + esc(DB.user(p.owner).name) + '</span></div></div></div>';
    }).join('');
    var todoHtml = (custTodoHtml || commTodoHtml)
      ? custTodoHtml + (commTodoHtml ? '<div class="todo-sep">项目沟通超期</div>' + commTodoHtml : '')
      : '<div class="muted" style="font-size:12px;padding:16px 0">近 7 天没有待跟进客户</div>';

    /* ---- 趋势（近 6 个月成交金额） ---- */
    var months = [], labels = [], values = [];
    for (var m = 5; m >= 0; m--) {
      var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m);
      var key = d.toISOString().slice(0, 7);
      months.push(key); labels.push((d.getMonth() + 1) + '月');
      values.push(won.filter(function (p) { return (p.dealAt || '').slice(0, 7) === key; })
        .reduce(function (s, p) { return s + p.amount; }, 0));
    }
    var chart = UI.lineChart(labels, [{ name: '成交金额', color: '#c1440e', values: values }], { height: 208 });
    var thisMonthVal = values[values.length - 1], lastMonthVal = values[values.length - 2] || 0;
    var delta = lastMonthVal ? Math.round((thisMonthVal - lastMonthVal) / lastMonthVal * 100) : (thisMonthVal ? 100 : 0);

    /* ---- 项目类别分布 ---- */
    var catMap = {};
    projects.forEach(function (p) { catMap[p.category] = (catMap[p.category] || 0) + p.amount; });
    var catRows = DB.CAT_KEYS.filter(function (k) { return catMap[k]; })
      .map(function (k) { return { k: k, v: catMap[k] }; });
    var catMax = Math.max.apply(null, catRows.map(function (r) { return r.v; }).concat([1]));
    var catHtml = catRows.length ? catRows.map(function (r) {
      return '<div class="bar-row" data-go="#/projects" style="cursor:pointer">' +
        '<span class="name">' + esc(DB.cat(r.k).n) + '</span>' +
        '<span class="bar-track"><i class="bar-fill' + (r.k === 'A' || r.k === 'B' ? ' cool' : r.k === 'C' ? ' hot' : '') + '" style="width:' + Math.round(r.v / catMax * 100) + '%"></i></span>' +
        '<span class="amt">' + UI.num(r.v) + ' 万</span></div>';
    }).join('') : '<div class="muted" style="font-size:12px">暂无项目</div>';

    /* ---- 排行 ---- */
    var rankMap = {};
    won.forEach(function (p) {
      rankMap[p.owner] = (rankMap[p.owner] || 0) + p.amount;
    });
    var ranks = Object.keys(rankMap).map(function (k) { return { id: k, v: rankMap[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var rankMax = Math.max.apply(null, ranks.map(function (r) { return r.v; }).concat([1]));
    var rankHtml = ranks.length ? ranks.map(function (r, i) {
      var u = DB.user(r.id);
      return '<div class="bar-row">' +
        '<span class="name" style="width:96px">' + (i === 0 ? '① ' : i === 1 ? '② ' : i === 2 ? '③ ' : '') + esc(u.name) +
          (r.id === me.id ? ' <span class="badge accent" style="font-size:9px">我</span>' : '') + '</span>' +
        '<span class="bar-track"><i class="bar-fill' + (i === 0 ? ' hot' : '') + '" style="width:' + Math.round(r.v / rankMax * 100) + '%"></i></span>' +
        '<span class="amt">' + UI.num(r.v) + ' 万</span></div>';
    }).join('') : '<div class="muted" style="font-size:12px">暂无签约数据</div>';

    /* ---- 高置信可预见项目 ---- */
    var hotFores = fores.filter(function (p) { return p.status === '跟进中' && p.confidence === '高'; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 4);
    var hotHtml = hotFores.length ? hotFores.map(function (p) {
      return '<div class="todo-item" data-fore="' + p.id + '">' +
        '<span class="todo-mark today"></span>' +
        '<div class="todo-body"><div class="todo-title"><b>' + esc(p.name) + '</b><span class="num" style="font-size:11px">' + UI.num(p.amount) + ' 万</span></div>' +
        '<div class="todo-sub"><span>' + esc(DB.customer(p.customerId) ? DB.customer(p.customerId).short : '—') + '</span><span>预计 ' + esc(p.expectStart || '未定') + '</span><span>' + esc(DB.user(p.owner).name) + '</span></div></div></div>';
    }).join('') : '<div class="muted" style="font-size:12px">暂无高置信可预见项目</div>';

    /* ---- 客户来源 ---- */
    var srcMap = {};
    customers.forEach(function (c) { srcMap[c.source] = (srcMap[c.source] || 0) + 1; });
    var srcs = Object.keys(srcMap).map(function (k) { return { k: k, v: srcMap[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var srcMax = Math.max.apply(null, srcs.map(function (s) { return s.v; }).concat([1]));
    var srcHtml = srcs.map(function (s) {
      return '<div class="bar-row"><span class="name" style="width:88px">' + esc(s.k) + '</span>' +
        '<span class="bar-track"><i class="bar-fill" style="width:' + Math.round(s.v / srcMax * 100) + '%"></i></span>' +
        '<span class="amt">' + s.v + ' 位</span></div>';
    }).join('');

    var html = pageHead(
      'OVERVIEW · ' + esc(App.scopeLabel()),
      '销售驾驶舱',
      '你好，' + esc(me.name) + '。今天有 ' + todos.length + ' 位客户需要跟进，' + commOver.length + ' 个项目沟通超期，' + live.length + ' 个项目在推进中。',
      '<button class="btn" data-act="refresh">' + I('refresh') + '刷新</button>' +
      (canAny('customer.create') ? '<button class="btn primary" data-act="new-customer">' + I('plus') + '新建客户</button>' : '')
    ) + kpis +
      '<div class="dash-grid">' +
        '<div class="card rise"><div class="card-hd"><h3>' + I('trend') + '销售转化漏斗</h3><span class="sub">' + App.scopeLabel() + '</span></div>' +
          '<div class="card-bd">' + funnel +
          '<div class="muted mt-10" style="font-size:11px">转化率以上一层为基数；点击任一环节可跳转对应列表。</div></div></div>' +
        '<div class="card rise d1"><div class="card-hd"><h3>' + I('clock') + '待跟进提醒</h3><span class="sub">客户 ' + todos.length + ' · 项目 ' + commOver.length + '</span></div>' +
          '<div class="card-bd" style="padding:6px 20px 10px">' + todoHtml + '</div></div>' +
      '</div>' +
      '<div class="dash-grid">' +
        '<div class="card rise d2"><div class="card-hd"><h3>' + I('money') + '近 6 个月成交金额</h3>' +
          '<span class="sub">本月 ' + UI.num(thisMonthVal) + ' 万 · 环比 ' + (delta >= 0 ? '+' : '') + delta + '%</span></div>' +
          '<div class="card-bd">' + chart + '</div></div>' +
        '<div class="card rise d2"><div class="card-hd"><h3>' + I('briefcase') + '项目类别分布</h3><span class="sub">' + UI.num(wonTotal + liveAmount) + ' 万</span></div>' +
          '<div class="card-bd">' + catHtml + '</div></div>' +
      '</div>' +
      '<div class="dash-3 mt-16">' +
        '<div class="card rise d3"><div class="card-hd"><h3>' + I('users') + '成交排行</h3><span class="sub">' + App.scopeLabel() + '</span></div>' +
          '<div class="card-bd">' + rankHtml + '</div></div>' +
        '<div class="card rise d3"><div class="card-hd"><h3>' + I('spark') + '高置信可预见项目</h3><span class="sub">' + hotFores.length + ' 个</span></div>' +
          '<div class="card-bd" style="padding:6px 20px 10px">' + hotHtml + '</div></div>' +
        '<div class="card rise d3"><div class="card-hd"><h3>' + I('building') + '客户来源分布</h3><span class="sub">' + customers.length + ' 位</span></div>' +
          '<div class="card-bd">' + srcHtml + '</div></div>' +
      '</div>';

    return {
      html: html,
      mount: function (view) {
        view.querySelectorAll('[data-go]').forEach(function (n) {
          n.addEventListener('click', function () { App.go(n.getAttribute('data-go')); });
        });
        view.querySelectorAll('[data-cust]').forEach(function (n) {
          n.addEventListener('click', function () { App.openCustomer(n.getAttribute('data-cust')); });
        });
        view.querySelectorAll('[data-fore]').forEach(function (n) {
          n.addEventListener('click', function () { App.openForesight(n.getAttribute('data-fore')); });
        });
        view.querySelectorAll('[data-proj]').forEach(function (n) {
          n.addEventListener('click', function () { App.openProject(n.getAttribute('data-proj')); });
        });
        var rf = view.querySelector('[data-act="refresh"]');
        if (rf) rf.addEventListener('click', function () { App.render(); UI.toast('数据已刷新', 'ok'); });
        var nc = view.querySelector('[data-act="new-customer"]');
        if (nc) nc.addEventListener('click', function () { App.customerForm(); });
      }
    };
  };

  function kpi(label, val, unit, foot, go, icon, delay) {
    return '<div class="kpi rise ' + (delay || '') + '" data-go="' + go + '">' +
      '<div class="kpi-label"><span>' + label + '</span>' + I(icon, 'ico') + '</div>' +
      '<div class="kpi-val">' + val + '<small>' + unit + '</small></div>' +
      '<div class="kpi-foot">' + foot + '</div></div>';
  }

  /* ============================================================
     客户管理（重点客户登记表）
     ============================================================ */
  function cut(s, n) {
    var v = String(s == null || s === '' ? '—' : s);
    return v.length > n
      ? '<span title="' + esc(v) + '">' + esc(v.slice(0, n)) + '…</span>'
      : esc(v);
  }
  function yesNo(v) {
    return v === '是' ? '<span class="badge teal">是</span>' : '<span class="badge ghost">否</span>';
  }
  function contactNames(c) {
    return (c.contacts || []).map(function (p) { return p.name + '（' + p.decision + '）'; }).join('、') || '—';
  }

  /* 登记表 31 列（顺序与《重点客户登记表》一致） */
  function regHeads() {
    return ['序号', '客户名称', '客户用量', '公司规模', '竞品', '关系网', '是否来过总部', '联系人（多个）',
      '血浓程度', '联系方式', '职位', '类型', '项目决定权', '年龄', '性格', '喜好', '关系',
      '是否产出方案', '是否有标底', '在跟商机数量（个）', '水果', '客情', '有效拜访次数', '是否转介绍',
      '在跟进项目', '历史成交项目及品牌', '合作系统', '25年成交金额', '26年成交金额', '准确地址', '不合作原因'];
  }
  function regCells(c, i) {
    var p = DB.primary(c);
    return [
      String(i + 1),
      '<div class="cell-main">' + esc(c.short || c.name) + '</div><div class="cell-sub">' + esc(c.name) + '</div>',
      cut(c.usage, 16),
      esc(c.scale),
      cut(c.competitor, 14),
      cut(c.network, 30),
      yesNo(c.visitedHQ),
      cut(contactNames(c), 26),
      DB.bloodText(p.blood),
      '<span class="mono">' + esc(p.phone || '—') + '</span>',
      esc(p.title || '—'),
      '<span class="badge ghost">' + esc(c.role || '—') + '</span> ' + UI.levelBadge(c.level),
      esc(p.decision || '—'),
      esc(p.age || '—'),
      cut(p.personality, 10),
      cut(p.hobby, 10),
      cut(p.relation, 18),
      yesNo(c.planOut),
      yesNo(c.budget),
      '<span class="num">' + (c.oppCount || 0) + '</span>',
      cut(c.gift, 16),
      cut(c.care, 24),
      '<span class="num">' + (c.visits || 0) + '</span>',
      yesNo(c.referral),
      cut(c.followingProject, 18),
      cut(c.history, 22),
      cut(c.systems, 12),
      (c.amount25 ? '<span class="num">' + UI.num(c.amount25) + '</span>' : '—'),
      (c.amount26 ? '<span class="num">' + UI.num(c.amount26) + '</span>' : '—'),
      cut(c.address, 24),
      cut(c.lostReason, 20)
    ];
  }

  Pages.customers = function () {
    var st = App.state.ui.customer;
    var all = App.customers();
    var kw = (st.kw || '').trim().toLowerCase();
    var reg = st.view === 'reg';

    var list = all.filter(function (c) {
      var hay = [c.name, c.short, c.industry, c.region, c.address, c.competitor, c.followingProject, c.systems, c.role,
        (c.contacts || []).map(function (p) { return p.name + ' ' + p.title + ' ' + p.phone; }).join(' ')]
        .join(' ').toLowerCase();
      if (kw && hay.indexOf(kw) < 0) return false;
      if (st.level !== 'all' && c.level !== st.level) return false;
      if (st.role !== 'all' && c.role !== st.role) return false;
      if (st.status !== 'all' && c.status !== st.status) return false;
      if (st.scale !== 'all' && c.scale !== st.scale) return false;
      if (st.owner !== 'all' && c.owner !== st.owner) return false;
      return true;
    }).sort(function (a, b) { return (b.lastFollow || '') < (a.lastFollow || '') ? -1 : 1; });

    var SIZE = reg ? 10 : 8;
    var pages = Math.max(1, Math.ceil(list.length / SIZE));
    if (st.page > pages) st.page = pages;
    var slice = list.slice((st.page - 1) * SIZE, st.page * SIZE);

    var ownerOpts = '<option value="all">全部负责人</option>' + App.teamUsers().map(function (u) {
      return '<option value="' + u.id + '"' + (st.owner === u.id ? ' selected' : '') + '>' + esc(u.name) + '</option>';
    }).join('');

    var statusOpts = ['all', '潜在', '跟进中', '已成交', '已流失'].map(function (s) {
      return '<option value="' + s + '"' + (st.status === s ? ' selected' : '') + '>' + (s === 'all' ? '全部状态' : s) + '</option>';
    }).join('');

    var scaleOpts = ['all'].concat(DB.SCALES).map(function (s) {
      return '<option value="' + s + '"' + (st.scale === s ? ' selected' : '') + '>' + (s === 'all' ? '全部规模' : s) + '</option>';
    }).join('');

    var roleOpts = ['all'].concat(DB.CLIENT_ROLES).map(function (r) {
      return '<option value="' + r + '"' + (st.role === r ? ' selected' : '') + '>' + (r === 'all' ? '全部客户类型' : r) + '</option>';
    }).join('');

    var acts = function (c) {
      return '<div class="tbl-actions">' +
        '<button class="btn ghost sm" data-view="' + c.id + '">详情</button>' +
        (App.can('customer.edit') ? '<button class="btn ghost sm" data-edit="' + c.id + '">编辑</button>' : '') +
        (App.can('customer.transfer') ? '<button class="btn ghost sm" data-move="' + c.id + '">转移</button>' : '') +
        (App.can('customer.delete') ? '<button class="btn ghost sm" style="color:var(--danger)" data-del="' + c.id + '">删除</button>' : '') +
        '</div>';
    };

    var table;
    if (reg) {
      var heads = regHeads();
      var regRows = slice.map(function (c, i) {
        return '<tr data-row="' + c.id + '">' + regCells(c, i).map(function (v, j) {
          return '<td class="' + (j === 0 ? 'num' : '') + '">' + v + '</td>';
        }).join('') + '</tr>';
      }).join('');
      table = list.length ? '<table class="tbl tbl-reg"><thead><tr>' +
        heads.map(function (h, i) { return '<th' + (i === 1 ? ' class="sticky-col"' : '') + '>' + h + '</th>'; }).join('') +
        '</tr></thead><tbody>' + regRows + '</tbody></table>'
        : '<div class="tbl-empty">没有符合条件的客户，试试调整筛选条件</div>';
    } else {
      var rows = slice.map(function (c) {
        return '<tr data-row="' + c.id + '">' +
          '<td><div class="cell-main">' + esc(c.short || c.name) +
            '<span class="muted mono" style="font-size:10px">' + c.id.toUpperCase() + '</span></div>' +
            '<div class="cell-sub">' + esc(c.name) + '</div></td>' +
          '<td>' + UI.levelBadge(c.level) + '</td>' +
      '<td><span class="badge ghost">' + esc(c.role || '—') + '</span></td>' +
          '<td>' + esc(String(c.scale).split('（')[0]) + '<div class="cell-sub">' + esc(String(c.scale).split('（')[1] ? String(c.scale).split('（')[1].replace('）', '') : c.industry) + '</div></td>' +
          '<td>' + cut(c.usage, 14) + '</td>' +
          '<td><span class="num">' + (c.oppCount || 0) + '</span><div class="cell-sub">' + esc(c.status) + '</div></td>' +
          '<td class="num">' + (c.amount25 ? UI.num(c.amount25) : '—') + '</td>' +
          '<td class="num">' + (c.amount26 ? UI.num(c.amount26) : '—') + '</td>' +
          '<td><span class="num">' + (c.visits || 0) + '</span><div class="cell-sub">' + DB.bloodText(DB.primary(c).blood) + '</div></td>' +
          '<td>' + esc(DB.user(c.owner).name) + '<div class="cell-sub">' + esc(DB.team(c.team).name) + '</div></td>' +
          '<td>' + acts(c) + '</td></tr>';
      }).join('');
      table = list.length ? '<table class="tbl"><thead><tr>' +
        '<th>客户名称</th><th>类型</th><th>客户分层</th><th>公司规模</th><th>客户用量</th><th>在跟商机</th>' +
        '<th>25 年成交</th><th>26 年成交</th><th>有效拜访</th><th>负责人</th><th style="text-align:right">操作</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="tbl-empty">没有符合条件的客户，试试调整筛选条件</div>';
    }

    var pager = '<div class="pager"><span>共 <b class="num">' + list.length + '</b> 位客户 · 第 ' + st.page + ' / ' + pages + ' 页' +
      (App.scope() === 'self' ? ' · 仅本人数据' : App.scope() === 'team' ? ' · 本团队数据' : ' · 全部数据') + '</span>' +
      '<div class="pager-btns">' +
        '<button class="pg" data-page="' + (st.page - 1) + '"' + (st.page <= 1 ? ' disabled' : '') + '>‹</button>' +
        Array.from({ length: pages }).map(function (_, i) {
          return '<button class="pg ' + (i + 1 === st.page ? 'on' : '') + '" data-page="' + (i + 1) + '">' + (i + 1) + '</button>';
        }).join('') +
        '<button class="pg" data-page="' + (st.page + 1) + '"' + (st.page >= pages ? ' disabled' : '') + '>›</button>' +
      '</div></div>';

    var html = pageHead('CUSTOMER · 重点客户登记表', '客户管理',
      '按《重点客户登记表》31 列落地：客户档案、决策链、客情、竞争与经营结果统一登记。' +
      (App.scope() === 'self' ? '你当前只能看到自己负责的客户。' : ''),
      (App.can('customer.export') ? '<button class="btn" data-act="export">' + I('download') + '导出登记表</button>' : '') +
      (App.can('customer.create') ? '<button class="btn primary" data-act="new">' + I('plus') + '新建客户</button>' : '')
    ) +
      '<div class="toolbar">' +
        '<div class="search">' + I('search') + '<input id="custSearch" class="input" placeholder="搜索客户 / 联系人 / 竞品 / 项目" value="' + esc(st.kw) + '" /></div>' +
        '<div class="chips">' +
          ['all', 'A', 'B', 'C'].map(function (l) {
            return '<button class="chip ' + (st.level === l ? 'on' : '') + '" data-level="' + l + '">' + (l === 'all' ? '全部分层' : l + ' 类') + '</button>';
          }).join('') +
        '</div>' +
        '<select class="select" style="width:132px" id="custRole">' + roleOpts + '</select>' +
        '<select class="select" style="width:150px" id="custScale">' + scaleOpts + '</select>' +
        '<select class="select" style="width:120px" id="custStatus">' + statusOpts + '</select>' +
        (App.scope() !== 'self' ? '<select class="select" style="width:120px" id="custOwner">' + ownerOpts + '</select>' : '') +
        '<div class="chips" style="margin-left:auto">' +
          '<button class="chip ' + (!reg ? 'on' : '') + '" data-view-mode="list">管理视图</button>' +
          '<button class="chip ' + (reg ? 'on' : '') + '" data-view-mode="reg">登记表视图 · 31 列</button>' +
        '</div>' +
      '</div>' +
      '<div class="table-wrap' + (reg ? ' wide' : '') + '">' + table + '</div>' + pager;

    return {
      html: html,
      mount: function (view) {
        var input = view.querySelector('#custSearch');
        input.addEventListener('input', function () {
          App.state.ui.customer.kw = this.value;
          App.state.ui.customer.page = 1;
          App.render();
          var n = document.getElementById('custSearch');
          n.focus();
          n.setSelectionRange(n.value.length, n.value.length);
        });
        view.querySelectorAll('[data-level]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.customer.level = n.getAttribute('data-level');
            App.state.ui.customer.page = 1;
            App.render();
          });
        });
        view.querySelectorAll('[data-view-mode]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.customer.view = n.getAttribute('data-view-mode');
            App.state.ui.customer.page = 1;
            App.render();
          });
        });
        ['custScale:scale', 'custStatus:status', 'custOwner:owner', 'custRole:role'].forEach(function (pair) {
          var kv = pair.split(':');
          var el = view.querySelector('#' + kv[0]);
          if (el) el.addEventListener('change', function () {
            App.state.ui.customer[kv[1]] = this.value;
            App.state.ui.customer.page = 1;
            App.render();
          });
        });
        view.querySelectorAll('[data-page]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.customer.page = Number(n.getAttribute('data-page'));
            App.render();
          });
        });
        view.querySelectorAll('[data-row]').forEach(function (n) {
          n.addEventListener('click', function (e) {
            if (e.target.closest('button')) return;
            App.openCustomer(n.getAttribute('data-row'));
          });
        });
        view.querySelectorAll('[data-view]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.openCustomer(n.getAttribute('data-view')); });
        });
        view.querySelectorAll('[data-edit]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.customerForm(n.getAttribute('data-edit')); });
        });
        view.querySelectorAll('[data-move]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.transferCustomer(n.getAttribute('data-move')); });
        });
        view.querySelectorAll('[data-del]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.deleteCustomer(n.getAttribute('data-del')); });
        });
        var nw = view.querySelector('[data-act="new"]');
        if (nw) nw.addEventListener('click', function () { App.customerForm(); });
        var ex = view.querySelector('[data-act="export"]');
        if (ex) ex.addEventListener('click', function () { App.exportCustomers(); });
      }
    };
  };


  /* ============================================================
     项目管理 · 项目（项目报备综合管理表口径）
     ============================================================ */
  Pages.projects = function () {
    var st = App.state.ui.project;
    var all = App.projects();
    var kw = (st.kw || '').trim().toLowerCase();

    var list = all.filter(function (p) {
      var c = DB.customer(p.customerId);
      var hay = [p.name, p.code, p.type, p.address, c ? c.name : '', c ? c.short : ''].join(' ').toLowerCase();
      if (kw && hay.indexOf(kw) < 0) return false;
      if (st.cat !== 'all' && p.category !== st.cat) return false;
      if (st.type !== 'all' && p.type !== st.type) return false;
      return true;
    });

    var live = all.filter(function (p) { return ['C', 'D', 'E'].indexOf(p.category) > -1; });
    var won = all.filter(function (p) { return ['A', 'B'].indexOf(p.category) > -1; });
    var month = UI.todayISO().slice(0, 7);
    var monthWon = won.filter(function (p) { return (p.dealAt || '').slice(0, 7) === month; });
    var over = all.filter(function (p) { return DB.comm(p).level === 'over'; });

    var stat = '<div class="stat-strip">' +
      statCell('在跟项目', live.length, '个 / ' + UI.num(live.reduce(function (s, p) { return s + p.amount; }, 0)) + ' 万') +
      statCell('成交 + 结单', won.length, '个 / ' + UI.num(won.reduce(function (s, p) { return s + p.amount; }, 0)) + ' 万') +
      statCell('本月成交', monthWon.length, '个 / ' + UI.num(monthWon.reduce(function (s, p) { return s + p.amount; }, 0)) + ' 万') +
      statCell('沟通超期', over.length, over.length ? '需立即跟进' : '全部达标') +
      '</div>';

    var catChips = '<div class="chips">' +
      ['all'].concat(DB.CAT_KEYS).map(function (k) {
        var n = k === 'all' ? '全部类别' : DB.cat(k).n;
        return '<button class="chip ' + (st.cat === k ? 'on' : '') + '" data-cat="' + k + '">' + esc(n) + '</button>';
      }).join('') + '</div>';

    var typeOpts = ['all'].concat(DB.PROJECT_TYPES).map(function (t) {
      return '<option value="' + t + '"' + (st.type === t ? ' selected' : '') + '>' + (t === 'all' ? '全部项目类型' : t) + '</option>';
    }).join('');

    var body;
    if (st.view === 'board') {
      body = '<div class="kanban">' + DB.CAT_KEYS.map(function (k) {
        var meta = DB.cat(k);
        var items = list.filter(function (p) { return p.category === k; });
        return '<div class="kcol"><div class="kcol-hd"><b><i class="dot" style="color:' + catColor(k) + '"></i>' + esc(meta.n) + '</b>' +
          '<span class="n">' + items.length + ' · ' + UI.num(items.reduce(function (s, p) { return s + p.amount; }, 0)) + '万</span></div>' +
          '<div class="kcol-bd">' + (items.length ? items.map(function (p) {
            var c = DB.customer(p.customerId);
            var cs = DB.comm(p);
            return '<div class="kcard" data-proj="' + p.id + '">' +
              '<div class="t">' + esc(p.name) + '</div>' +
              '<div class="c">' + esc(c ? (c.short || c.name) : '—') + ' · ' + esc(DB.user(p.owner).name) + '</div>' +
              '<div class="f"><span>' + UI.num(p.amount) + ' 万</span>' +
                (cs.level === 'over' ? '<span class="badge danger" style="font-size:9.5px">沟通超期</span>' :
                 cs.level === 'none' ? '' : '<span class="muted">' + cs.days + ' 天前</span>') + '</div>' +
              '<div class="cell-sub" style="margin-top:6px">' + esc(p.type) + ' · 投标 ' + UI.fmtDate(p.bidAt) + '</div>' +
            '</div>';
          }).join('') : '<div class="muted" style="font-size:11px;padding:10px">暂无项目</div>') + '</div></div>';
      }).join('') + '</div>';
    } else {
      var rows = list.map(function (p) {
        var c = DB.customer(p.customerId);
        var acts = '<div class="tbl-actions">' +
          '<button class="btn ghost sm" data-view="' + p.id + '">详情</button>' +
          (App.can('project.edit') ? '<button class="btn ghost sm" data-edit="' + p.id + '">编辑</button>' : '') +
          (App.can('project.delete') ? '<button class="btn ghost sm" style="color:var(--danger)" data-del="' + p.id + '">删除</button>' : '') +
          '</div>';
        return '<tr data-proj-row="' + p.id + '">' +
          '<td><div class="cell-main">' + esc(p.name) + '</div><div class="cell-sub mono">' + p.code + '</div></td>' +
          '<td>' + esc(c ? (c.short || c.name) : '—') + '<div class="cell-sub">' + esc(c ? c.role : '') + '</div></td>' +
          '<td>' + UI.catBadge(p.category) + '</td>' +
          '<td>' + esc(p.type) + '</td>' +
          '<td class="num">' + UI.money(p.amount) + '</td>' +
          '<td class="mono" style="font-size:11.5px">' + UI.fmtDate(p.bidAt) + '</td>' +
          '<td>' + UI.commBadge(p) + '</td>' +
          '<td>' + esc(DB.user(p.owner).name) + '</td>' +
          '<td>' + acts + '</td></tr>';
      }).join('');
      body = list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr>' +
        '<th>项目名称</th><th>客户 / 类型</th><th>项目类别</th><th>项目类型</th><th>项目金额</th><th>投标/采购</th><th>沟通</th><th>负责人</th><th style="text-align:right">操作</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' :
        '<div class="table-wrap"><div class="tbl-empty">暂无符合条件的项目</div></div>';
    }

    var html = pageHead('PROJECT · 项目报备台账', '项目管理',
      '按报备表管理：类别决定沟通频次（A/B 每周、C 两周、D/E 三周、F 不再跟进），金额与投标时间以人工确认为准。',
      (App.can('project.create') ? '<button class="btn primary" data-act="new">' + I('plus') + '新建项目</button>' : '')
    ) + pageTabs('projects') + stat +
      '<div class="toolbar">' +
        '<div class="search">' + I('search') + '<input id="projSearch" class="input" placeholder="搜索项目 / 客户 / 编号 / 地址" value="' + esc(st.kw) + '" /></div>' +
        catChips +
        '<select class="select" style="width:140px" id="projType">' + typeOpts + '</select>' +
        '<div class="row" style="margin-left:auto;gap:4px">' +
          '<button class="btn sm ' + (st.view === 'list' ? 'primary' : '') + '" data-viewmode="list">' + I('list') + '列表</button>' +
          '<button class="btn sm ' + (st.view === 'board' ? 'primary' : '') + '" data-viewmode="board">' + I('kanban') + '看板</button>' +
        '</div>' +
      '</div>' + body;

    return {
      html: html,
      mount: function (view) {
        view.querySelectorAll('[data-go]').forEach(function (n) {
          n.addEventListener('click', function () { App.go(n.getAttribute('data-go')); });
        });
        var input = view.querySelector('#projSearch');
        input.addEventListener('input', function () {
          App.state.ui.project.kw = this.value;
          App.render();
          var n = document.getElementById('projSearch');
          n.focus(); n.setSelectionRange(n.value.length, n.value.length);
        });
        view.querySelectorAll('[data-cat]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.project.cat = n.getAttribute('data-cat');
            App.render();
          });
        });
        var ts = view.querySelector('#projType');
        ts.addEventListener('change', function () {
          App.state.ui.project.type = this.value;
          App.render();
        });
        view.querySelectorAll('[data-viewmode]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.project.view = n.getAttribute('data-viewmode');
            App.render();
          });
        });
        view.querySelectorAll('[data-proj]').forEach(function (n) {
          n.addEventListener('click', function () { App.openProject(n.getAttribute('data-proj')); });
        });
        view.querySelectorAll('[data-proj-row]').forEach(function (n) {
          n.addEventListener('click', function (e) {
            if (e.target.closest('button')) return;
            App.openProject(n.getAttribute('data-proj-row'));
          });
        });
        view.querySelectorAll('[data-view]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.openProject(n.getAttribute('data-view')); });
        });
        view.querySelectorAll('[data-edit]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.projectForm(n.getAttribute('data-edit')); });
        });
        view.querySelectorAll('[data-del]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.deleteProject(n.getAttribute('data-del')); });
        });
        var nw = view.querySelector('[data-act="new"]');
        if (nw) nw.addEventListener('click', function () { App.projectForm(); });
      }
    };
  };

  function catColor(k) {
    return { A: '#1f6b63', B: '#1f6b63', C: '#c1440e', D: '#a1730a', E: '#9b968a', F: '#8f3b3b' }[k] || '#9b968a';
  }


  /* ============================================================
     项目管理 · 可预见项目
     ============================================================ */
  Pages.foreseeables = function () {
    var st = App.state.ui.foresight;
    var all = App.foreseeables();
    var kw = (st.kw || '').trim().toLowerCase();

    var list = all.filter(function (p) {
      var c = DB.customer(p.customerId);
      var hay = [p.name, p.code, c ? c.name : '', c ? c.short : ''].join(' ').toLowerCase();
      if (kw && hay.indexOf(kw) < 0) return false;
      if (st.conf !== 'all' && p.confidence !== st.conf) return false;
      if (st.status !== 'all' && p.status !== st.status) return false;
      return true;
    }).sort(function (a, b) { return b.amount - a.amount; });

    var live = all.filter(function (p) { return p.status === '跟进中'; });
    var month = UI.todayISO().slice(0, 7);
    var high = live.filter(function (p) { return p.confidence === '高'; });

    var stat = '<div class="stat-strip">' +
      statCell('跟进中可预见项目', live.length, '个') +
      statCell('预计总金额', UI.num(live.reduce(function (s, p) { return s + p.amount; }, 0)), '万') +
      statCell('高置信金额', UI.num(high.reduce(function (s, p) { return s + p.amount; }, 0)), '万') +
      statCell('本月预计启动', live.filter(function (p) { return (p.expectStart || '').slice(0, 7) === month; }).length, '个') +
      '</div>';

    var rows = list.map(function (p) {
      var c = DB.customer(p.customerId);
      var acts = '<div class="tbl-actions">' +
        '<button class="btn ghost sm" data-view="' + p.id + '">详情</button>' +
        (App.can('foresight.edit') ? '<button class="btn ghost sm" data-edit="' + p.id + '">编辑</button>' : '') +
        (App.can('foresight.convert') && p.status === '跟进中' ? '<button class="btn ghost sm accent-text" data-convert="' + p.id + '">转项目</button>' : '') +
        '</div>';
      return '<tr data-fore-row="' + p.id + '">' +
        '<td><div class="cell-main">' + esc(p.name) + '</div><div class="cell-sub mono">' + p.code + '</div></td>' +
        '<td>' + esc(c ? (c.short || c.name) : '—') + '</td>' +
        '<td>' + esc(p.type || '—') + '</td>' +
        '<td class="num">' + UI.money(p.amount) + '</td>' +
        '<td>' + UI.confBadge(p.confidence) + '</td>' +
        '<td class="mono" style="font-size:11.5px">' + (p.expectStart || '未定') + '</td>' +
        '<td>' + esc(DB.user(p.owner).name) + '</td>' +
        '<td><span class="badge ' + (p.status === '已转项目' ? 'teal' : p.status === '已放弃' ? 'danger' : 'accent') + '">' + esc(p.status) + '</span></td>' +
        '<td style="max-width:200px"><div class="cell-sub" style="margin:0">' + esc(p.nextAction || '—') + '</div></td>' +
        '<td>' + acts + '</td></tr>';
    }).join('');

    var body = list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>可预见项目</th><th>关联客户</th><th>项目类型</th><th>预计金额</th><th>置信度</th><th>预计启动</th><th>负责人</th><th>状态</th><th>下一步动作</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' :
      '<div class="table-wrap"><div class="tbl-empty">暂无可预见项目</div></div>';

    var html = pageHead('FORESEEABLE · 商机池', '可预见项目',
      '可预见项目 = 尚未立项、但已有明确需求的预期收入，用于提前锁定资源；转入正式项目后才计入项目台账。',
      (App.can('foresight.create') ? '<button class="btn primary" data-act="new">' + I('plus') + '新建可预见项目</button>' : '')
    ) + pageTabs('foreseeables') + stat +
      '<div class="toolbar">' +
        '<div class="search">' + I('search') + '<input id="foreSearch" class="input" placeholder="搜索项目 / 客户 / 编号" value="' + esc(st.kw) + '" /></div>' +
        '<div class="chips">' + ['all'].concat(DB.CONFIDENCE).map(function (c) {
          return '<button class="chip ' + (st.conf === c ? 'on' : '') + '" data-conf="' + c + '">' + (c === 'all' ? '全部置信度' : c + ' 置信') + '</button>';
        }).join('') + '</div>' +
        '<select class="select" style="width:130px" id="foreStatus">' +
          ['all', '跟进中', '已转项目', '已放弃'].map(function (s) {
            return '<option value="' + s + '"' + (st.status === s ? ' selected' : '') + '>' + (s === 'all' ? '全部状态' : s) + '</option>';
          }).join('') + '</select>' +
        '<span class="muted" style="margin-left:auto;font-size:11px">共 ' + all.length + ' 项 · 筛出 ' + list.length + ' 项</span>' +
      '</div>' + body;

    return {
      html: html,
      mount: function (view) {
        view.querySelectorAll('[data-go]').forEach(function (n) {
          n.addEventListener('click', function () { App.go(n.getAttribute('data-go')); });
        });
        var input = view.querySelector('#foreSearch');
        input.addEventListener('input', function () {
          App.state.ui.foresight.kw = this.value;
          App.render();
          var n = document.getElementById('foreSearch');
          n.focus(); n.setSelectionRange(n.value.length, n.value.length);
        });
        view.querySelectorAll('[data-conf]').forEach(function (n) {
          n.addEventListener('click', function () {
            App.state.ui.foresight.conf = n.getAttribute('data-conf');
            App.render();
          });
        });
        view.querySelector('#foreStatus').addEventListener('change', function () {
          App.state.ui.foresight.status = this.value;
          App.render();
        });
        view.querySelectorAll('[data-fore-row]').forEach(function (n) {
          n.addEventListener('click', function (e) {
            if (e.target.closest('button')) return;
            App.openForesight(n.getAttribute('data-fore-row'));
          });
        });
        view.querySelectorAll('[data-view]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.openForesight(n.getAttribute('data-view')); });
        });
        view.querySelectorAll('[data-edit]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.foresightForm(n.getAttribute('data-edit')); });
        });
        view.querySelectorAll('[data-convert]').forEach(function (n) {
          n.addEventListener('click', function (e) { e.stopPropagation(); App.convertForesight(n.getAttribute('data-convert')); });
        });
        var nw = view.querySelector('[data-act="new"]');
        if (nw) nw.addEventListener('click', function () { App.foresightForm(); });
      }
    };
  };

  /* ============================================================
     系统设置 · 权限与角色
     ============================================================ */
  Pages.settingsRoles = function () {
    var matrix = DB.data.roleMatrix;
    var counts = {};
    DB.ROLES.forEach(function (r) {
      var p = matrix[r.id].perms;
      counts[r.id] = Object.keys(p).filter(function (k) { return p[k]; }).length;
    });

    var boxes = DB.ROLES.map(function (r) {
      var m = matrix[r.id];
      return '<div class="role-box"><div class="rh"><span class="rt">' + r.name + '</span>' +
        '<span class="badge mono">' + r.alias + '</span></div>' +
        '<div class="rd">' + esc(r.desc) + '</div>' +
        '<div class="field mt-10"><label>数据范围</label>' +
          (r.id === 'admin' ? '<div class="badge teal">全部数据（固定）</div>' :
          '<select class="select" data-scope="' + r.id + '">' +
            ['all', 'team', 'self'].map(function (s) {
              return '<option value="' + s + '"' + (m.scope === s ? ' selected' : '') + '>' +
                { all: '全部数据', team: '本团队数据', self: '仅本人数据' }[s] + '</option>';
            }).join('') + '</select>') +
        '</div>' +
        '<div class="rf"><span>已开启 ' + counts[r.id] + ' 项权限</span>' +
          '<button class="btn ghost sm" data-preview="' + r.id + '">以该身份预览 →</button></div>' +
      '</div>';
    }).join('');

    var menuRows = DB.MENUS.map(function (m) {
      return '<tr><td style="padding-left:26px">' + m.n + '</td>' + DB.ROLES.map(function (r) {
        var on = !!matrix[r.id].perms[m.k];
        return '<td><label class="switch"><input type="checkbox" data-role="' + r.id + '" data-key="' + m.k + '"' +
          (on ? ' checked' : '') + (r.id === 'admin' ? ' disabled' : '') + ' /><i></i></label></td>';
      }).join('') + '</tr>';
    }).join('');

    var actionRows = DB.ACTIONS.map(function (g) {
      return '<tr class="grp"><td colspan="4">' + g.g + '</td></tr>' + g.items.map(function (it) {
        return '<tr><td style="padding-left:26px">' + it.n + '</td>' + DB.ROLES.map(function (r) {
          var on = !!matrix[r.id].perms[it.k];
          return '<td><label class="switch"><input type="checkbox" data-role="' + r.id + '" data-key="' + it.k + '"' +
            (on ? ' checked' : '') + (r.id === 'admin' ? ' disabled' : '') + ' /><i></i></label></td>';
        }).join('') + '</tr>';
      }).join('');
    }).join('');

    var html = pageHead('SETTINGS · 权限模型', '权限与角色',
      '三层同时生效：菜单决定「能看到什么」，按钮决定「能做什么」，数据范围决定「能看到谁的数据」。',
      '<button class="btn" data-act="reset">' + I('refresh') + '恢复默认</button>'
    ) +
      '<div class="role-sum">' + boxes + '</div>' +
      '<div class="card"><div class="card-hd"><h3>' + I('shield') + '角色权限矩阵</h3>' +
        '<span class="sub">设置权限为超级角色，不可取消，防止越权锁死</span></div>' +
        '<div class="card-bd" style="padding:0">' +
          '<table class="matrix"><thead><tr><th style="width:46%">权限项</th>' +
            DB.ROLES.map(function (r) { return '<th>' + r.name + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
            '<tr class="grp"><td colspan="4">菜单可见性</td></tr>' + menuRows +
            actionRows +
            '<tr class="grp"><td colspan="4">数据可见范围</td></tr>' +
            '<tr><td style="padding-left:26px">可见数据范围</td>' + DB.ROLES.map(function (r) {
              return '<td><span class="badge mono">' + { all: '全部', team: '本团队', self: '仅本人' }[matrix[r.id].scope] + '</span></td>';
            }).join('') + '</tr>' +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="grid cols-3 mt-16">' +
        '<div class="card card-pad"><div class="eyebrow">LAYER 01</div><div class="mt-6" style="font-family:var(--font-serif);font-size:15px">菜单层</div>' +
          '<div class="muted mt-6" style="font-size:11.5px;line-height:1.75">销售看不到「系统设置」入口，管理看不到权限配置页，越权访问会被路由拦截并回到驾驶舱。</div></div>' +
        '<div class="card card-pad"><div class="eyebrow">LAYER 02</div><div class="mt-6" style="font-family:var(--font-serif);font-size:15px">操作层</div>' +
          '<div class="muted mt-6" style="font-size:11.5px;line-height:1.75">新建、编辑、转移、删除、导出等按钮按角色显隐；隐藏的同时后端接口也需校验，原型仅演示前端表现。</div></div>' +
        '<div class="card card-pad"><div class="eyebrow">LAYER 03</div><div class="mt-6" style="font-family:var(--font-serif);font-size:15px">数据层</div>' +
          '<div class="muted mt-6" style="font-size:11.5px;line-height:1.75">全部 / 本团队 / 仅本人三级数据范围，驾驶舱统计、列表、详情、待办全部按范围过滤，无法通过链接越权查看。</div></div>' +
      '</div>';

    return {
      html: html,
      mount: function (view) {
        view.querySelectorAll('input[data-role]').forEach(function (n) {
          n.addEventListener('change', function () {
            App.togglePerm(n.getAttribute('data-role'), n.getAttribute('data-key'), n.checked);
          });
        });
        view.querySelectorAll('[data-scope]').forEach(function (n) {
          n.addEventListener('change', function () {
            App.setScope(n.getAttribute('data-scope'), this.value);
          });
        });
        view.querySelectorAll('[data-preview]').forEach(function (n) {
          n.addEventListener('click', function () {
            var roleId = n.getAttribute('data-preview');
            var u = DB.data.users.filter(function (x) { return x.role === roleId; })[0];
            if (!u) { UI.toast('该角色下暂无账号', 'err'); return; }
            App.login(u.id);
          });
        });
        var rs = view.querySelector('[data-act="reset"]');
        if (rs) rs.addEventListener('click', function () {
          UI.confirm({
            title: '恢复默认权限',
            desc: '将三个角色的菜单、按钮与数据范围恢复为初始配置，账号当前角色不变。',
            okText: '恢复默认',
            onOk: function () {
              DB.data.roleMatrix = JSON.parse(JSON.stringify(DB.DEFAULT_MATRIX));
              DB.save();
              App.render();
              UI.toast('权限已恢复默认', 'ok');
            }
          });
        });
      }
    };
  };

  /* ============================================================
     系统设置 · 账号与团队
     ============================================================ */
  Pages.settingsUsers = function () {
    var users = DB.data.users;
    var canEdit = App.can('user.edit');

    var rows = users.map(function (u) {
      var m = DB.data.roleMatrix[u.role];
      var custN = DB.data.customers.filter(function (c) { return c.owner === u.id; }).length;
      var projN = DB.data.projects.filter(function (p) { return p.owner === u.id && ['C', 'D', 'E'].indexOf(p.category) > -1; }).length;
      return '<tr>' +
        '<td><div class="cell-main">' + esc(u.name) + (u.id === App.me().id ? ' <span class="badge accent" style="font-size:9px">我</span>' : '') + '</div>' +
          '<div class="cell-sub mono">' + esc(u.account) + '</div></td>' +
        '<td>' + esc(u.title) + '</td>' +
        '<td>' + (canEdit && u.id !== App.me().id
          ? '<select class="select" style="width:130px" data-userrole="' + u.id + '">' +
              DB.ROLES.map(function (r) { return '<option value="' + r.id + '"' + (u.role === r.id ? ' selected' : '') + '>' + r.name + '</option>'; }).join('') + '</select>'
          : '<span class="badge">' + DB.ROLES.filter(function (r) { return r.id === u.role; })[0].name + '</span>') + '</td>' +
        '<td>' + esc(DB.team(u.team).name) + '</td>' +
        '<td><span class="badge mono">' + { all: '全部数据', team: '本团队', self: '仅本人' }[m.scope] + '</span></td>' +
        '<td class="num">' + custN + '</td>' +
        '<td class="num">' + projN + '</td>' +
        '</tr>';
    }).join('');

    var html = pageHead('SETTINGS · 组织', '账号与团队',
      '账号角色决定权限层级，团队归属决定「本团队」数据范围的边界。',
      '') +
      '<div class="stat-strip">' +
        statCell('账号数', users.length, '人') +
        statCell('团队数', DB.data.teams.length, '个') +
        statCell('客户总量', DB.data.customers.length, '位') +
        statCell('项目总量', DB.data.projects.length, '个') +
      '</div>' +
      '<div class="card"><div class="card-hd"><h3>' + I('users') + '账号列表</h3><span class="sub">角色可调整，调整后重新登录即生效</span></div>' +
        '<div class="table-wrap" style="border:0;border-radius:0">' +
        '<table class="tbl"><thead><tr><th>姓名 / 账号</th><th>岗位</th><th>角色</th><th>团队</th><th>数据范围</th><th>负责客户</th><th>在跟项目</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>' +
      (!canEdit ? '<div class="notice lock mt-16">' + I('lock') + '<span>当前身份没有「调整账号角色」权限，角色列仅可查看。</span></div>' : '') +
      '<div class="grid cols-2 mt-16">' +
        '<div class="card card-pad"><div class="eyebrow">TEAM</div><div class="mt-6" style="font-family:var(--font-serif);font-size:15px">团队归属 = 数据边界</div>' +
          '<div class="muted mt-6" style="font-size:11.5px;line-height:1.8">' + DB.data.teams.map(function (t) {
            var n = users.filter(function (u) { return u.team === t.id; }).length;
            return '· ' + esc(t.name) + '：' + n + ' 人，组长 ' + esc(DB.user(t.leader).name);
          }).join('<br/>') + '</div></div>' +
        '<div class="card card-pad"><div class="eyebrow">RULE</div><div class="mt-6" style="font-family:var(--font-serif);font-size:15px">不建议的做法</div>' +
          '<div class="muted mt-6" style="font-size:11.5px;line-height:1.8">· 给销售开放「删除客户 / 导出」，客户资产容易流失<br/>· 让管理权限进入权限配置，等于可以给自己提权<br/>· 数据范围配置与组织架构脱节，团队调整后权限失效</div></div>' +
      '</div>';

    return {
      html: html,
      mount: function (view) {
        view.querySelectorAll('[data-userrole]').forEach(function (n) {
          n.addEventListener('change', function () {
            App.setUserRole(n.getAttribute('data-userrole'), this.value);
          });
        });
      }
    };
  };

  window.Pages = Pages;
})();
