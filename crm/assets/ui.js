/* 启程 CRM · UI 基础件 */
(function (global) {
  'use strict';

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(n) {
    if (n === null || n === undefined || n === '') return '—';
    var v = +n;
    if (isNaN(v)) return esc(n);
    return v.toLocaleString('zh-CN');
  }

  function money(n) {
    if (n === null || n === undefined || n === '') return '—';
    var v = +n;
    if (isNaN(v)) return esc(n);
    if (v >= 10000) return (v / 10000).toFixed(2).replace(/\.00$/, '') + ' 亿';
    return v.toLocaleString('zh-CN') + ' 万';
  }

  function pct(a, b) {
    if (!b) return '0%';
    return Math.round((a / b) * 100) + '%';
  }

  function todayISO() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function fmtDate(s) {
    if (!s) return '—';
    var p = String(s).split('-');
    if (p.length < 3) return esc(s);
    return p[0] + '-' + p[1] + '-' + p[2];
  }

  function shortDate(s) {
    if (!s) return '—';
    var p = String(s).split('-');
    if (p.length < 3) return esc(s);
    return +p[1] + '月' + +p[2] + '日';
  }

  /* 相对日期标签 */
  function dueLabel(s) {
    if (!s) return '<span class="muted">未设置</span>';
    var d = DB.days(s);
    if (d === null) return esc(s);
    if (d === 0) return '<span class="bdg bdg-warn">今天</span>';
    if (d === -1) return '<span class="bdg bdg-warn">明天</span>';
    if (d > 0) return '<span class="bdg bdg-bad">逾期 ' + d + ' 天</span>';
    if (d >= -3) return '<span class="bdg bdg-brand">' + (-d) + ' 天后</span>';
    return '<span class="muted">' + shortDate(s) + '</span>';
  }

  function badge(text, tone) {
    return '<span class="bdg bdg-' + (tone || 'muted') + '">' + esc(text) + '</span>';
  }

  function catBadge(k) {
    var m = DB.cat(k);
    if (!m) return '<span class="muted">未分类</span>';
    return '<span class="cat ' + m.tone + '"><b>' + esc(m.key) + '</b>' + esc(m.name) + '</span>';
  }

  function statusBadge(s) {
    var tone = s === '跟进中' ? 'brand' : s === '已成交' ? 'ok' : s === '公海' ? 'muted' : 'line';
    return '<span class="bdg bdg-' + tone + '">' + esc(s) + '</span>';
  }

  function apprBadge(s) {
    var tone = s === '已通过' ? 'ok' : s === '待审批' ? 'warn' : s === '已驳回' ? 'bad' : 'muted';
    return '<span class="bdg bdg-' + tone + '">' + esc(s) + '</span>';
  }

  function idleBadge(d) {
    if (d === null || d === undefined) return '<span class="muted">—</span>';
    var tone = d >= 30 ? 'bad' : d >= 15 ? 'warn' : 'line';
    return '<span class="bdg bdg-' + tone + '">' + d + ' 天</span>';
  }

  function commBadge(p) {
    var o = DB.commOver(p);
    var meta = DB.cat(p.cat);
    if (!meta || !meta.freq) return '<span class="muted">不考核</span>';
    if (o === null) return '<span class="muted">无记录</span>';
    if (o > 0) return '<span class="bdg bdg-bad">超期 ' + o + ' 天</span>';
    if (o === 0) return '<span class="bdg bdg-warn">今日到期</span>';
    return '<span class="bdg bdg-ok">剩余 ' + (-o) + ' 天</span>';
  }

  /* 提示 */
  var toastTimer = null;
  function toast(msg, tone) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.className = 'toast' + (tone ? ' ' + tone : '');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  /* 弹层 */
  function modal(html, opts) {
    opts = opts || {};
    var el = document.getElementById('modal');
    if (!el) return;
    el.innerHTML = '<div class="modal' + (opts.size === 'sm' ? ' sm' : '') + '">' +
      '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3>' +
      '<button class="mh-close" data-close="1" aria-label="关闭">×</button></div>' +
      '<div class="modal-body">' + html + '</div>' +
      (opts.foot === false ? '' : '<div class="modal-foot">' + (opts.foot || (
        '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn btn-primary" data-save="' + esc(opts.save || '') + '">' + esc(opts.saveText || '保存') + '</button>'
      )) + '</div>') +
      '</div>';
    el.hidden = false;
  }

  function closeModal() {
    var el = document.getElementById('modal');
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
  }

  function isModalOpen() {
    var el = document.getElementById('modal');
    return !!el && !el.hidden;
  }

  /* 抽屉 */
  function drawer(html) {
    var el = document.getElementById('drawer');
    var mask = document.getElementById('drawerMask');
    if (!el) return;
    el.innerHTML = html;
    el.hidden = false;
    if (mask) mask.hidden = false;
  }

  function closeDrawer() {
    var el = document.getElementById('drawer');
    var mask = document.getElementById('drawerMask');
    if (el) { el.hidden = true; el.innerHTML = ''; }
    if (mask) mask.hidden = true;
  }

  function isDrawerOpen() {
    var el = document.getElementById('drawer');
    return !!el && !el.hidden;
  }

  /* 折线图 */
  function lineChart(values, labels, opt) {
    opt = opt || {};
    var w = 560, h = opt.height || 158;
    var padL = 34, padR = 12, padT = 14, padB = 24;
    var iw = w - padL - padR, ih = h - padT - padB;
    var max = Math.max.apply(null, values.concat([1]));
    var step = Math.ceil(max / 4) || 1;
    max = step * 4;
    var n = values.length;
    var x = function (i) { return padL + (n <= 1 ? iw / 2 : (iw * i) / (n - 1)); };
    var y = function (v) { return padT + ih - (ih * v) / max; };

    var grid = '', i;
    for (i = 0; i <= 4; i++) {
      var gy = padT + (ih * i) / 4;
      grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padR) + '" y2="' + gy + '" stroke="#eef1f6" stroke-width="1"/>';
      grid += '<text x="' + (padL - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end" font-size="10" fill="#8d97a9">' + (max - step * i) + '</text>';
    }

    var pts = values.map(function (v, i2) { return x(i2) + ',' + y(v); }).join(' ');
    var area = 'M' + x(0) + ',' + (padT + ih) + ' L' + values.map(function (v, i2) { return x(i2) + ',' + y(v); }).join(' L') +
      ' L' + x(n - 1) + ',' + (padT + ih) + ' Z';

    var dots = values.map(function (v, i2) {
      return '<circle cx="' + x(i2) + '" cy="' + y(v) + '" r="2.6" fill="#fff" stroke="#1f4ed8" stroke-width="1.6"/>';
    }).join('');

    var xlab = (labels || []).map(function (t, i2) {
      return '<text x="' + x(i2) + '" y="' + (h - 7) + '" text-anchor="middle" font-size="10" fill="#8d97a9">' + esc(t) + '</text>';
    }).join('');

    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img">' +
      '<defs><linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#1f4ed8" stop-opacity=".18"/>' +
      '<stop offset="100%" stop-color="#1f4ed8" stop-opacity="0"/></linearGradient></defs>' +
      grid +
      '<path d="' + area + '" fill="url(#lg1)"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#1f4ed8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      dots + xlab + '</svg></div>';
  }

  /* 单值进度条组 */
  function rankList(rows, opt) {
    opt = opt || {};
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    return '<div class="rank">' + rows.map(function (r, i) {
      return '<div class="rank-row">' +
        '<span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="rank-name" title="' + esc(r.name) + '">' + esc(r.name) + '</span>' +
        '<span class="rank-bar"><span style="width:' + Math.max(3, Math.round((r.value / max) * 100)) + '%"></span></span>' +
        '<span class="rank-val">' + esc(opt.fmt ? opt.fmt(r.value) : r.value) + '</span>' +
        '</div>';
    }).join('') + '</div>';
  }

  function empty(text) {
    return '<div class="tbl-empty">' + esc(text) + '</div>';
  }

  function avatar(name, color) {
    var ch = (name || '?').slice(0, 1);
    return '<span class="ava" style="background:' + (color || '#1f4ed8') + '">' + esc(ch) + '</span>';
  }

  global.UI = {
    esc: esc, num: num, money: money, pct: pct,
    todayISO: todayISO, fmtDate: fmtDate, shortDate: shortDate, dueLabel: dueLabel,
    badge: badge, catBadge: catBadge, statusBadge: statusBadge, apprBadge: apprBadge,
    idleBadge: idleBadge, commBadge: commBadge,
    toast: toast,
    modal: modal, closeModal: closeModal, isModalOpen: isModalOpen,
    drawer: drawer, closeDrawer: closeDrawer, isDrawerOpen: isDrawerOpen,
    lineChart: lineChart, rankList: rankList, empty: empty, avatar: avatar
  };
})(window);
