/* ============================================================
   启程 CRM · 通用 UI 工具（图标 / 弹层 / 图表 / 格式化）
   ============================================================ */
(function () {
  'use strict';

  var ICONS = {
    dashboard: '<path d="M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 13H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.7 7.5l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.6V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c1 .3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    transfer: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    kanban: '<rect x="3" y="3" width="6" height="18"/><rect x="11" y="3" width="6" height="12"/><rect x="19" y="3" width="2" height="8"/>',
    warn: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M9 6h.01M15 6h.01M9 10h.01M15 10h.01M9 14h.01M15 14h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M17 7h4v4"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    spark: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function icon(name, cls) {
    var p = ICONS[name] || '';
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  /* ---------- 格式化 ---------- */
  function num(v, digits) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
  }
  function money(v, digits) {
    if (v == null || v === '' || isNaN(v)) return '—';
    var d = digits == null ? 0 : digits;
    return num(v, d) + ' 万';
  }
  function moneyY(v) {
    if (v == null || isNaN(v)) return '—';
    return '¥ ' + num(v, 0) + ' 万';
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmtDate(s) {
    if (!s) return '—';
    return String(s).slice(0, 10).replace(/-/g, '.');
  }
  function fmtShort(s) {
    if (!s) return '—';
    var p = String(s).slice(0, 10).split('-');
    return p[1] + '/' + p[2];
  }
  function diffDays(s) {
    if (!s) return null;
    var a = new Date(s + 'T00:00:00'), b = new Date(); b.setHours(0, 0, 0, 0);
    return Math.round((a - b) / 86400000);
  }
  function dueLabel(s) {
    var d = diffDays(s);
    if (d == null) return '未安排';
    if (d < 0) return '逾期 ' + Math.abs(d) + ' 天';
    if (d === 0) return '今天';
    if (d === 1) return '明天';
    if (d <= 7) return d + ' 天后';
    return fmtDate(s);
  }

  /* ---------- 徽标 ---------- */
  function levelBadge(l) {
    return '<span class="badge ' + (l === 'A' ? 'solid' : l === 'B' ? '' : 'ghost') + '">' + esc(l) + ' 类</span>';
  }
  function statusBadge(s) {
    var map = { '潜在': 'amber', '跟进中': 'accent', '已成交': 'teal', '已流失': 'danger' };
    return '<span class="badge ' + (map[s] || '') + '"><i class="dot"></i>' + esc(s) + '</span>';
  }
  function confBadge(c) {
    var map = { '高': 'teal', '中': 'amber', '低': 'danger' };
    return '<span class="badge ' + map[c] + '">' + esc(c) + ' 置信</span>';
  }
  function catBadge(k) {
    var m = DB.cat(k);
    return '<span class="badge ' + (m.tone || 'ghost') + '">' + esc(m.n) + '</span>';
  }
  function commBadge(p) {
    var s = DB.comm(p);
    if (s.level === 'none') return '<span class="muted" style="font-size:11px">—</span>';
    var cls = s.level === 'over' ? 'danger' : s.level === 'due' ? 'amber' : 'ghost';
    return '<span class="badge ' + cls + '">' + s.days + ' 天前</span>' +
      '<div class="cell-sub">' + (s.level === 'over' ? '超期 · 需 ' + s.need + ' 天 1 次' : '需 ' + s.need + ' 天 1 次') + '</div>';
  }

  /* ---------- Toast ---------- */
  function toast(msg, type) {
    var wrap = document.getElementById('toast');
    var el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = (type === 'err' ? icon('warn') : icon('check')) + '<span>' + esc(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s, transform .25s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 2200);
  }

  /* ---------- 弹窗 ---------- */
  var modalEl = null;
  function closeModal() {
    var wrap = document.getElementById('modal');
    wrap.hidden = true;
    wrap.innerHTML = '';
    modalEl = null;
  }
  function modal(opt) {
    var wrap = document.getElementById('modal');
    wrap.hidden = false;
    wrap.innerHTML =
      '<div class="modal-mask" data-close="1"></div>' +
      '<div class="modal" style="width:' + (opt.width || 640) + 'px">' +
        '<div class="modal-hd"><h3>' + esc(opt.title || '') + '</h3>' + (opt.sub ? '<p>' + esc(opt.sub) + '</p>' : '') + '</div>' +
        '<div class="modal-bd">' + (opt.body || '') + '</div>' +
        (opt.footer === false ? '' : '<div class="modal-ft">' + (opt.footer || '') + '</div>') +
      '</div>';
    wrap.querySelectorAll('[data-close]').forEach(function (n) {
      n.addEventListener('click', function () { if (opt.onCancel) opt.onCancel(); closeModal(); });
    });
    modalEl = wrap.querySelector('.modal');
    if (opt.onMount) opt.onMount(modalEl);
    return { el: modalEl, close: closeModal };
  }
  function confirmBox(opt) {
    modal({
      title: opt.title || '确认操作',
      sub: opt.sub || '',
      width: 440,
      body: '<p style="font-size:12.5px;color:var(--ink-3);line-height:1.8">' + (opt.desc || '') + '</p>',
      footer: '<button class="btn" data-no>取消</button><button class="btn ' + (opt.danger ? 'danger' : 'primary') + '" data-yes>' + esc(opt.okText || '确认') + '</button>',
      onMount: function (el) {
        el.querySelector('[data-no]').addEventListener('click', closeModal);
        el.querySelector('[data-yes]').addEventListener('click', function () {
          closeModal();
          if (opt.onOk) opt.onOk();
        });
      }
    });
  }

  /* ---------- 抽屉 ---------- */
  function closeDrawer() {
    var wrap = document.getElementById('drawer');
    wrap.hidden = true;
    wrap.innerHTML = '';
    document.body.style.overflow = '';
  }
  function drawer(opt) {
    var wrap = document.getElementById('drawer');
    wrap.hidden = false;
    wrap.innerHTML =
      '<div class="drawer-mask" data-close="1"></div>' +
      '<aside class="drawer" style="width:' + (opt.width || 580) + 'px">' +
        '<div class="drawer-hd"><div style="min-width:0">' + (opt.eyebrow ? '<div class="eyebrow">' + opt.eyebrow + '</div>' : '') +
          '<h2>' + (opt.title || '') + '</h2>' + (opt.sub ? '<div class="muted" style="font-size:11.5px;margin-top:4px">' + opt.sub + '</div>' : '') +
        '</div><button class="drawer-close" data-close="1">' + icon('x') + '</button></div>' +
        '<div class="drawer-bd">' + (opt.body || '') + '</div>' +
        (opt.footer ? '<div class="drawer-ft">' + opt.footer + '</div>' : '') +
      '</aside>';
    wrap.querySelectorAll('[data-close]').forEach(function (n) {
      n.addEventListener('click', closeDrawer);
    });
    if (opt.onMount) opt.onMount(wrap);
  }

  /* ---------- 折线/面积图 ---------- */
  function lineChart(labels, series, opt) {
    opt = opt || {};
    var W = 640, H = opt.height || 190, PL = 42, PR = 14, PT = 16, PB = 26;
    var iw = W - PL - PR, ih = H - PT - PB;
    var all = [];
    series.forEach(function (s) { all = all.concat(s.values); });
    var max = Math.max.apply(null, all.concat([1]));
    max = Math.ceil(max / 4) * 4 || 4;
    var stepX = series[0].values.length > 1 ? iw / (series[0].values.length - 1) : iw;
    function X(i) { return PL + stepX * i; }
    function Y(v) { return PT + ih - (v / max) * ih; }

    var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="趋势图">';
    svg += '<defs>';
    series.forEach(function (s, si) {
      svg += '<linearGradient id="lg' + si + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + s.color + '" stop-opacity=".18"/>' +
        '<stop offset="100%" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient>';
    });
    svg += '</defs>';
    for (var g = 0; g <= 4; g++) {
      var y = PT + (ih / 4) * g;
      svg += '<line x1="' + PL + '" y1="' + y + '" x2="' + (W - PR) + '" y2="' + y + '" stroke="#e2ddd1" stroke-width="1" stroke-dasharray="' + (g === 4 ? '0' : '3 4') + '"/>';
      svg += '<text x="' + (PL - 8) + '" y="' + (y + 3.5) + '" text-anchor="end" font-size="9" fill="#9b968a" font-family="ui-monospace,monospace">' + Math.round(max - (max / 4) * g) + '</text>';
    }
    labels.forEach(function (l, i) {
      svg += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="9.5" fill="#9b968a" font-family="ui-monospace,monospace">' + esc(l) + '</text>';
    });
    series.forEach(function (s, si) {
      var line = '', area = '';
      s.values.forEach(function (v, i) {
        line += (i ? ' L ' : 'M ') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1);
      });
      area = line + ' L ' + X(s.values.length - 1) + ' ' + (PT + ih) + ' L ' + X(0) + ' ' + (PT + ih) + ' Z';
      svg += '<path d="' + area + '" fill="url(#lg' + si + ')" opacity="0"/>';
      svg += '<path class="draw-line" d="' + line + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" style="stroke-dasharray:1400;stroke-dashoffset:1400;animation:dash 1.1s ' + (si * .12) + 's ease forwards"/>';
      s.values.forEach(function (v, i) {
        svg += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="2.4" fill="#fbfaf7" stroke="' + s.color + '" stroke-width="1.6"><title>' + esc(labels[i]) + ' · ' + num(v) + '</title></circle>';
      });
    });
    svg += '</svg>';
    return '<div class="chart-wrap">' + svg + '</div>' +
      '<style>@keyframes dash{to{stroke-dashoffset:0}}</style>';
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = document.getElementById('modal');
    if (m && !m.hidden) { closeModal(); return; }
    var d = document.getElementById('drawer');
    if (d && !d.hidden) closeDrawer();
  });

  window.UI = {
    esc: esc, icon: icon, num: num, money: money, moneyY: moneyY,
    fmtDate: fmtDate, fmtShort: fmtShort, diffDays: diffDays, dueLabel: dueLabel, todayISO: todayISO,
    levelBadge: levelBadge, statusBadge: statusBadge, confBadge: confBadge,
    catBadge: catBadge, commBadge: commBadge,
    toast: toast, modal: modal, closeModal: closeModal, confirm: confirmBox,
    drawer: drawer, closeDrawer: closeDrawer, lineChart: lineChart
  };
})();
