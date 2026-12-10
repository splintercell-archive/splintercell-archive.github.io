/*!
 * Splinter Cell Archive — filter.js
 * Generic filter / sort / text-filter for card collections.
 * <div data-filter data-target="#grid"> with chips [data-key][data-value],
 * optional <select data-sort>, <input data-text>, [data-count], and a
 * sibling [data-empty] message. Items carry data-<key>="v1 v2" attributes.
 */
(function () {
  'use strict';
  var SCA = window.SCA;
  if (!SCA) return;

  function norm(s) { return (s || '').toLowerCase().replace(/ё/g, 'е'); }

  Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), function (bar) {
    var target = document.querySelector(bar.getAttribute('data-target'));
    if (!target) return;
    var items = Array.prototype.slice.call(target.querySelectorAll('[data-item]'));
    var original = items.slice();
    var sortSel = bar.querySelector('[data-sort]');
    var text = bar.querySelector('[data-text]');
    var count = bar.querySelector('[data-count]');
    var empty = document.querySelector(bar.getAttribute('data-empty') || '#__none');
    var active = {};

    Array.prototype.forEach.call(bar.querySelectorAll('.chip[data-key]'), function (c) {
      if (c.getAttribute('aria-pressed') === 'true') active[c.getAttribute('data-key')] = c.getAttribute('data-value');
    });

    function apply() {
      var q = text ? norm(text.value.trim()) : '';
      var shown = 0;
      items.forEach(function (it) {
        var ok = true;
        Object.keys(active).forEach(function (k) {
          var v = active[k];
          if (!ok || v === '*' || v == null) return;
          var vals = (it.getAttribute('data-' + k) || '').split(/\s+/);
          if (vals.indexOf(v) < 0) ok = false;
        });
        if (ok && q) {
          var hay = norm((it.getAttribute('data-search') || '') + ' ' + it.textContent);
          ok = q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
        }
        it.classList.toggle('is-filtered-out', !ok);
        if (ok) shown++;
      });
      if (count) count.textContent = SCA.t('shown').replace('{n}', shown).replace('{m}', items.length);
      if (empty) empty.hidden = shown !== 0;
    }

    function sort() {
      if (!sortSel) return;
      var key = sortSel.value;
      var list = key === 'default' ? original.slice() : items.slice().sort(function (a, b) {
        if (key === 'title') return (a.getAttribute('data-title') || '').localeCompare(b.getAttribute('data-title') || '');
        var desc = key.charAt(0) === '-';
        var k = desc ? key.slice(1) : key;
        var va = parseFloat(a.getAttribute('data-' + k)) || 0, vb = parseFloat(b.getAttribute('data-' + k)) || 0;
        return desc ? vb - va : va - vb;
      });
      list.forEach(function (it) { target.appendChild(it); });
      items = list;
    }

    bar.addEventListener('click', function (e) {
      var c = e.target.closest('.chip[data-key]');
      if (!c) return;
      var k = c.getAttribute('data-key');
      Array.prototype.forEach.call(bar.querySelectorAll('.chip[data-key="' + k + '"]'), function (o) {
        o.setAttribute('aria-pressed', o === c ? 'true' : 'false');
      });
      active[k] = c.getAttribute('data-value');
      apply();
    });
    function localizeOptions() {
      if (!sortSel) return;
      var l = SCA.lang();
      Array.prototype.forEach.call(sortSel.options, function (o) { var v = o.getAttribute('data-' + l); if (v) o.textContent = v; });
    }
    if (sortSel) sortSel.addEventListener('change', function () { sort(); apply(); });
    SCA.on('lang', localizeOptions);
    localizeOptions();
    if (text) text.addEventListener('input', apply);
    SCA.on('lang', apply);
    sort();
    apply();
  });
})();
