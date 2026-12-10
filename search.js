/*!
 * Splinter Cell Archive — search.js
 * Global site search: header overlay (/, Ctrl+K) and the full search page.
 * The index (assets/data/search-index.js) is loaded lazily via a <script> tag,
 * which works from file:// as well as from a web server.
 */
(function () {
  'use strict';
  var SCA = window.SCA;
  if (!SCA) return;
  var d = document.documentElement;
  var root = SCA.root;
  var loading = false, waiters = [];
  var prepared = null;

  var KIND = {
    game: { ru: 'Игра', en: 'Game' },
    ency: { ru: 'Энциклопедия', en: 'Encyclopedia' },
    news: { ru: 'Новости', en: 'News' },
    remake: { ru: 'Ремейк', en: 'Remake' },
    page: { ru: 'Раздел', en: 'Section' }
  };

  function loadIndex(cb) {
    if (window.SC_SEARCH) { cb(); return; }
    waiters.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = root + 'assets/data/search-index.js';
    s.onload = function () { loading = false; var w = waiters; waiters = []; w.forEach(function (f) { f(); }); };
    s.onerror = function () { loading = false; waiters = []; showError(); };
    document.head.appendChild(s);
  }

  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/ё/g, 'е')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`´]/g, '')
      .replace(/[^a-zа-я0-9]+/g, ' ')
      .trim();
  }
  function prepare() {
    if (prepared) return prepared;
    prepared = (window.SC_SEARCH || []).map(function (e) {
      return {
        e: e,
        tr: norm(e.p[0] + ' ' + e.s[0]), te: norm(e.p[1] + ' ' + e.s[1]),
        st: norm(e.s[0] + ' ' + e.s[1]),
        xr: norm(e.r), xe: norm(e.e), tags: norm(e.k + ' ' + (e.t || ''))
      };
    });
    return prepared;
  }

  function search(q, kindFilter) {
    var terms = norm(q).split(' ').filter(function (w) { return w.length > 0; });
    if (!terms.length) return [];
    var l = SCA.lang();
    var out = [];
    prepare().forEach(function (p) {
      if (kindFilter && kindFilter !== 'all' && p.e.k !== kindFilter) return;
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var w = terms[i];
        var s = 0;
        if (p.st.indexOf(w) >= 0) s += 12;
        if ((l === 'ru' ? p.tr : p.te).indexOf(w) >= 0) s += 8;
        else if ((l === 'ru' ? p.te : p.tr).indexOf(w) >= 0) s += 5;
        if (p.tags.indexOf(w) >= 0) s += 4;
        var own = l === 'ru' ? p.xr : p.xe, other = l === 'ru' ? p.xe : p.xr;
        var pos = own.indexOf(w);
        if (pos >= 0) { s += 3 + Math.min(4, own.split(w).length - 1); }
        else if (other.indexOf(w) >= 0) s += 1;
        if (!s) return; // every term must match somewhere
        score += s;
      }
      if (p.e.s[0] === p.e.p[0]) score += 2; // whole-page entries slightly up
      out.push({ p: p, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function snippet(text, terms) {
    var low = text.toLowerCase().replace(/ё/g, 'е');
    var at = -1;
    for (var i = 0; i < terms.length && at < 0; i++) at = low.indexOf(terms[i]);
    var start = Math.max(0, at - 70);
    var s = (start > 0 ? '…' : '') + text.slice(start, start + 220) + (text.length > start + 220 ? '…' : '');
    s = esc(s);
    terms.forEach(function (w) {
      if (w.length < 2) return;
      var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]') + ')', 'gi');
      s = s.replace(re, '<mark>$1</mark>');
    });
    return s;
  }

  function render(list, results, q, limit) {
    var l = SCA.lang();
    var terms = norm(q).split(' ').filter(Boolean);
    list.innerHTML = '';
    results.slice(0, limit || results.length).forEach(function (r, i) {
      var e = r.p.e;
      var li = document.createElement('li');
      li.className = 'sres' + (i === 0 ? ' is-active' : '');
      li.setAttribute('role', 'option');
      var pageT = l === 'ru' ? e.p[0] : e.p[1];
      var secT = l === 'ru' ? e.s[0] : e.s[1];
      var txt = l === 'ru' ? e.r : e.e;
      var kind = KIND[e.k] ? KIND[e.k][l] : '';
      li.innerHTML = '<a href="' + esc(root + e.u) + '"><span class="sres__title">' + esc(secT) +
        (secT !== pageT ? ' <span class="sres__page">' + esc(pageT) + '</span>' : '') +
        ' <span class="sres__page">· ' + esc(kind) + '</span></span>' +
        '<span class="sres__snip">' + snippet(txt, terms) + '</span></a>';
      list.appendChild(li);
    });
  }

  /* ---------------- Overlay ---------------- */
  var dlg = document.getElementById('search-dialog');
  var input = dlg ? dlg.querySelector('input[type="search"]') : null;
  var list = dlg ? dlg.querySelector('.search-results') : null;
  var hint = dlg ? dlg.querySelector('.search-hint') : null;
  var empty = dlg ? dlg.querySelector('.search-empty') : null;
  var allLink = dlg ? dlg.querySelector('[data-search-all]') : null;
  var current = [];

  function showError() {
    if (empty) { empty.hidden = false; empty.textContent = SCA.t('searchError'); }
  }
  function runOverlay() {
    if (!input) return;
    var q = input.value.trim();
    if (allLink) allLink.setAttribute('href', root + 'search.html?q=' + encodeURIComponent(q));
    if (!q) { list.innerHTML = ''; if (hint) hint.hidden = false; if (empty) empty.hidden = true; return; }
    loadIndex(function () {
      current = search(q);
      if (hint) hint.hidden = true;
      if (!current.length) { list.innerHTML = ''; empty.hidden = false; empty.textContent = SCA.t('searchNothing'); return; }
      empty.hidden = true;
      render(list, current, q, 12);
    });
  }
  function move(dir) {
    var items = list ? list.querySelectorAll('.sres') : [];
    if (!items.length) return;
    var idx = -1;
    for (var i = 0; i < items.length; i++) if (items[i].classList.contains('is-active')) idx = i;
    if (idx >= 0) items[idx].classList.remove('is-active');
    idx = (idx + dir + items.length) % items.length;
    items[idx].classList.add('is-active');
    items[idx].scrollIntoView({ block: 'nearest' });
  }

  if (input) {
    var timer;
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runOverlay, 80); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        var a = list.querySelector('.sres.is-active a') || list.querySelector('.sres a');
        if (a) { e.preventDefault(); a.click(); }
        else if (input.value.trim()) { location.href = root + 'search.html?q=' + encodeURIComponent(input.value.trim()); }
      }
    });
    SCA.on('dialog:open', function (id) { if (id === 'search') { loadIndex(function () {}); setTimeout(function () { input.focus(); input.select(); }, 50); } });
    SCA.on('lang', function () { if (input.value.trim() && window.SC_SEARCH) runOverlay(); });
  }
  if (hint) {
    hint.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]');
      if (!b) return;
      input.value = b.getAttribute('data-q');
      runOverlay();
      input.focus();
    });
  }

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
    if ((e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); SCA.dialog.open('search'); return; }
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); SCA.dialog.open('search'); }
  });

  /* ---------------- Full search page ---------------- */
  var page = document.querySelector('[data-search-page]');
  if (page) {
    var pin = page.querySelector('input[type="search"]');
    var plist = page.querySelector('.search-results');
    var pinfo = page.querySelector('[data-search-info]');
    var kind = 'all';
    function runPage() {
      var q = pin.value.trim();
      try { history.replaceState(null, '', location.pathname + (q ? '?q=' + encodeURIComponent(q) : '')); } catch (e) { /* file:// may refuse */ }
      if (!q) { plist.innerHTML = ''; pinfo.textContent = SCA.t('searchPrompt'); return; }
      loadIndex(function () {
        var res = search(q, kind);
        render(plist, res, q);
        var first = plist.querySelector('.sres.is-active');
        if (first) first.classList.remove('is-active');
        pinfo.textContent = res.length ? SCA.t('searchFound').replace('{n}', res.length) : SCA.t('searchNothing');
      });
    }
    var q0 = '';
    try { q0 = new URLSearchParams(location.search).get('q') || ''; } catch (e) {}
    pin.value = q0;
    var pt;
    pin.addEventListener('input', function () { clearTimeout(pt); pt = setTimeout(runPage, 120); });
    page.addEventListener('click', function (e) {
      var c = e.target.closest('[data-kind]');
      if (c) {
        kind = c.getAttribute('data-kind');
        page.querySelectorAll('[data-kind]').forEach(function (b) { b.setAttribute('aria-pressed', b === c ? 'true' : 'false'); });
        runPage();
      }
      var s = e.target.closest('[data-q]');
      if (s) { pin.value = s.getAttribute('data-q'); runPage(); }
    });
    SCA.on('lang', runPage);
    runPage();
    pin.focus();
  }
})();
