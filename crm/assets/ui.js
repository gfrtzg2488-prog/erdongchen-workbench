/* ============================================================
   启程 CRM · 基础 UI 工具
   ============================================================ */
(function () {
  'use strict';

  var S = {
    dashboard: '<rect x="2.5" y="2.5" width="6" height="6" rx="1.4"/><rect x="11.5" y="2.5" width="6" height="6" rx="1.4"/><rect x="2.5" y="11.5" width="6" height="6" rx="1.4"/><rect x="11.5" y="11.5" width="6" height="6" rx="1.4"/>',
    users: '<circle cx="9" cy="7" r="3"/><path d="M3 18c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a2.6 2.6 0 0 1 0 5"/>',
    briefcase: '<rect x="2.5" y="6.5" width="15" height="10.5" rx="2"/><path d="M7.5 6.5V5a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v1.5"/><path d="M2.5 11.5h15"/>',
    target: '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3.2"/><circle cx="10" cy="10" r=".8" fill="currentColor" stroke="none"/>',
    settings: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.6v2M10 15.4v2M2.6 10h2M15.4 10h2M4.8 4.8l1.4 1.4M13.8 13.8l1.4 1.4M15.2 4.8l-1.4 1.4M6.2 13.8l-1.4 1.4"/>',
    search: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l3.5 3.5"/>',
    plus: '<path d="M10 4v12M4 10h12"/>',
    clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4.2l2.8 1.7"/>',
    arrow: '<path d="M4 10h11M11 6l4 4-4 4"/>',
    check: '<path d="M4 10.5l4 4 8-9"/>',
    close: '<path d="M5 5l10 10M15 5L5 15"/>',
    phone: '<path d="M6 3.5h2l1.2 3-1.6 1.2a9 9 0 0 0 4.7 4.7L13.5 11l3 1.2v2a1.8 1.8 0 0 1-2 1.8A12 12 0 0 1 4.2 5.5 1.8 1.8 0 0 1 6 3.5Z"/>',
    list: '<path d="M6 5.5h11M6 10h11M6 14.5h11"/><circle cx="3" cy="5.5" r=".9" fill="currentColor" stroke="none"/><circle cx="3" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="3" cy="14.5" r=".9" fill="currentColor" stroke="none"/>',
    board: '<rect x="2.5" y="3.5" width="4.4" height="13" rx="1.2"/><rect x="7.8" y="3.5" width="4.4" height="9" rx="1.2"/><rect x="13.1" y="3.5" width="4.4" height="11" rx="1.2"/>',
    grid: '<rect x="2.5" y="2.5" width="15" height="15" rx="2"/><path d="M2.5 7.5h15M2.5 12.5h15M7.5 2.5v15M12.5 2.5v15"/>'
  };

  function icon(name, size) {
    var p = S[name] || S.list;
    return '<svg class="ico" width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 20 20" fill="none" ' +
      'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function num(n) {
    if (n === null || n === undefined || n === '') return '0';
    return Number(n).toLocaleString('zh-CN');
  }
  function money(n) { return num(n); }
  function todayISO() {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    return d.toISOString().slice(0, 10);
  }
  function fmtDate(d) {
    if (!d) return '—';
    var p = String(d).split('-');
    return p.length === 3 ? p[0] + '-' + p[1] + '-' + p[2] : d;
  }
  function shortDate(d) {
    if (!d) return '—';
    var p = String(d).split('-');
    return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : d;
  }
  function dueLabel(d) {
    if (!d) return '未设下次跟进';
    var t = new Date(d + 'T00:00:00');
    var n = new Date(); n.setHours(0, 0, 0, 0);
    var diff = Math.round((t - n) / 86400000);
    if (diff < 0) return '逾期 ' + Math.abs(diff) + ' 天';
    if (diff === 0) return '今天到期';
    if (diff === 1) return '明天';
    if (diff <= 7) return diff + ' 天后';
    return fmtDate(d);
  }
  function badge(text, tone) {
    return '<span class="badge ' + (tone || '') + '">' + esc(text) + '</span>';
  }
  function catBadge(k) {
    var c = DB.cat(k);
    return '<span class="cat ' + c.k + '">' + c.k + ' · ' + c.n + '</span>';
  }
  function statusBadge(s) {
    var tone = s === '已成交' ? 'g' : s === '跟进中' ? 'b' : s === '公海' ? 'y' : s === '已流失' ? 'r' : 'gray';
    return badge(s, tone);
  }
  function apprBadge(s) {
    var tone = s === '已通过' ? 'g' : s === '待审批' ? 'y' : 'r';
    return badge(s, tone);
  }
  function reset() {
    var el = document.getElementById('toast');
    if (el) el.innerHTML = '';
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var wrap = document.getElementById('toast');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2600);
  }

  /* ---------- modal ---------- */
  function modal(opts) {
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3>' +
        '<button class="dr-close" data-close="1">×</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.foot === false ? '' : '<div class="modal-foot">' +
        '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn primary" data-save="1">' + esc(opts.okText || '保存') + '</button></div>') +
      '</div>';
    m.hidden = false;
    m.onclick = function (e) {
      if (e.target === m || e.target.getAttribute('data-close')) closeModal();
    };
    if (opts.onMount) opts.onMount(m);
  }
  function closeModal() {
    var m = document.getElementById('modal');
    m.hidden = true;
    m.innerHTML = '';
  }
  function modalBody() { return document.querySelector('#modal .modal-body'); }

  /* ---------- drawer ---------- */
  function drawer(html) {
    var d = document.getElementById('drawer');
    var mask = document.getElementById('drawerMask');
    d.innerHTML = html;
    d.hidden = false;
    mask.hidden = false;
    mask.onclick = closeDrawer;
  }
  function closeDrawer() {
    var d = document.getElementById('drawer');
    var mask = document.getElementById('drawerMask');
    if (d) { d.hidden = true; d.innerHTML = ''; }
    if (mask) mask.hidden = true;
  }

  /* ---------- 折线图（SVG） ---------- */
  function lineChart(labels, series, opts) {
    opts = opts || {};
    var W = 100, H = opts.height || 200;
    var padL = 38, padR = 10, padT = 12, padB = 22;
    var iw = 640 - padL - padR, ih = H - padT - padB;
    var all = [];
    series.forEach(function (s) { all = all.concat(s.values); });
    var max = Math.max.apply(null, all.concat([1]));
    var step = iw / Math.max(1, labels.length - 1);
    var y = function (v) { return padT + ih - (v / max) * ih; };
    var x = function (i) { return padL + i * step; };

    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var gv = max * g / 4, gy = y(gv);
      grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (padL + iw) + '" y2="' + gy + '" stroke="#eef1f5" stroke-width="1"/>' +
        '<text x="' + (padL - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end" font-size="9" fill="#a3abb4">' + Math.round(gv) + '</text>';
    }
    var lines = series.map(function (s, si) {
      var pts = s.values.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
      var area = '<polygon points="' + padL + ',' + (padT + ih) + ' ' + pts + ' ' + (padL + iw) + ',' + (padT + ih) + '" fill="' + s.color + '" opacity=".07"/>';
      var dots = s.values.map(function (v, i) {
        return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3" fill="#fff" stroke="' + s.color + '" stroke-width="1.8"/>';
      }).join('');
      return area + '<polyline points="' + pts + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ' +
        'style="stroke-dasharray:1200;stroke-dashoffset:1200;animation:dash 1s ' + (si * .12) + 's forwards"/>' + dots;
    }).join('');
    var xs = labels.map(function (l, i) {
      return '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="9.5" fill="#8d959f">' + esc(l) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 640 ' + H + '" width="100%" height="' + H + '" preserveAspectRatio="none" style="overflow:visible">' +
      '<style>@keyframes dash{to{stroke-dashoffset:0}}</style>' + grid + lines + xs + '</svg>';
  }

  window.UI = {
    icon: icon, esc: esc, num: num, money: money, todayISO: todayISO, fmtDate: fmtDate,
    shortDate: shortDate, dueLabel: dueLabel, badge: badge, catBadge: catBadge,
    statusBadge: statusBadge, apprBadge: apprBadge, toast: toast,
    modal: modal, closeModal: closeModal, modalBody: modalBody,
    drawer: drawer, closeDrawer: closeDrawer, lineChart: lineChart
  };
})();
