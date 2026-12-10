/*!
 * Splinter Cell Archive — compare.js
 * Interactive comparison of the released games: pick up to four titles,
 * see a radar chart and per-metric bars (subjective, editorial) plus a
 * factual feature matrix. Data: assets/data/games.js (window.SC_GAMES).
 */
(function () {
  'use strict';
  var SCA = window.SCA, DATA = window.SC_GAMES;
  var box = document.querySelector('[data-compare]');
  if (!SCA || !DATA || !box) return;

  var MAX = 4;
  var games = DATA.games, metrics = DATA.metrics, features = DATA.features;
  var picked = (box.getAttribute('data-default') || 'ct,bl').split(',');
  var pickEl = box.querySelector('[data-cmp-pick]');
  var radarEl = box.querySelector('[data-cmp-radar]');
  var barsEl = box.querySelector('[data-cmp-bars]');
  var matrixEl = document.querySelector('[data-cmp-matrix]');
  var NS = 'http://www.w3.org/2000/svg';

  function L(o) { return o ? (o[SCA.lang()] || o.ru) : ''; }
  function byId(id) { for (var i = 0; i < games.length; i++) if (games[i].id === id) return games[i]; return null; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function renderPicker() {
    pickEl.innerHTML = '';
    games.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.style.setProperty('--gc', g.color);
      b.setAttribute('aria-pressed', picked.indexOf(g.id) >= 0 ? 'true' : 'false');
      b.setAttribute('data-id', g.id);
      b.innerHTML = '<span class="chip-dot"></span>' + esc(g.short) + ' <span class="count">' + g.year + '</span>';
      pickEl.appendChild(b);
    });
  }

  function renderRadar() {
    var size = 420, cx = size / 2, cy = size / 2, R = 125, n = metrics.length;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-50 -6 520 432');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', SCA.t('radarLabel'));
    function pt(i, v) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return [cx + Math.cos(a) * R * v / 10, cy + Math.sin(a) * R * v / 10];
    }
    for (var r = 2; r <= 10; r += 2) {
      var ring = document.createElementNS(NS, 'polygon');
      ring.setAttribute('class', 'ring');
      ring.setAttribute('points', metrics.map(function (m, i) { return pt(i, r).join(','); }).join(' '));
      svg.appendChild(ring);
    }
    metrics.forEach(function (m, i) {
      var p = pt(i, 10);
      var ax = document.createElementNS(NS, 'line');
      ax.setAttribute('class', 'axis');
      ax.setAttribute('x1', cx); ax.setAttribute('y1', cy); ax.setAttribute('x2', p[0]); ax.setAttribute('y2', p[1]);
      svg.appendChild(ax);
      var lp = pt(i, 11.9);
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('class', 'lbl');
      tx.setAttribute('x', lp[0]); tx.setAttribute('y', lp[1] + 4);
      tx.setAttribute('text-anchor', Math.abs(lp[0] - cx) < 10 ? 'middle' : (lp[0] > cx ? 'start' : 'end'));
      tx.textContent = L(m.short || m.name);
      var tt = document.createElementNS(NS, 'title'); tt.textContent = L(m.name); tx.appendChild(tt);
      svg.appendChild(tx);
    });
    picked.forEach(function (id) {
      var g = byId(id);
      if (!g) return;
      var poly = document.createElementNS(NS, 'polygon');
      poly.setAttribute('class', 'shape');
      poly.setAttribute('fill', g.color);
      poly.setAttribute('stroke', g.color);
      poly.setAttribute('points', metrics.map(function (m, i) { return pt(i, g.m[m.id]).join(','); }).join(' '));
      svg.appendChild(poly);
      metrics.forEach(function (m, i) {
        var p = pt(i, g.m[m.id]);
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'pt');
        c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', 4);
        c.setAttribute('fill', g.color);
        var title = document.createElementNS(NS, 'title');
        title.textContent = g.short + ' — ' + L(m.name) + ': ' + g.m[m.id] + '/10';
        c.appendChild(title);
        svg.appendChild(c);
      });
    });
    radarEl.innerHTML = '';
    radarEl.appendChild(svg);
  }

  function renderBars() {
    var html = '';
    metrics.forEach(function (m) {
      html += '<div class="mbar"><div class="mbar__head"><h4>' + esc(L(m.name)) + '</h4><span>' + esc(L(m.hint)) + '</span></div>';
      picked.forEach(function (id) {
        var g = byId(id);
        if (!g) return;
        var v = g.m[m.id];
        html += '<div class="mbar__row" style="--gc:' + g.color + '"><span>' + esc(g.short) + '</span>' +
          '<div class="mbar__track" role="meter" aria-valuemin="0" aria-valuemax="10" aria-valuenow="' + v + '" aria-label="' + esc(g.short + ' — ' + L(m.name)) + '"><div class="mbar__fill" style="width:' + (v * 10) + '%"></div></div>' +
          '<span class="mbar__val">' + v + '</span>' +
          '<p class="mbar__note">' + esc(L(g.notes[m.id])) + '</p></div>';
      });
      html += '</div>';
    });
    barsEl.innerHTML = html || '<p class="muted">' + esc(SCA.t('pickGames')) + '</p>';
  }

  function renderMatrix() {
    if (!matrixEl) return;
    var sel = picked.map(byId).filter(Boolean);
    var h = '<thead><tr><th scope="col">' + esc(SCA.t('feature')) + '</th>';
    sel.forEach(function (g) { h += '<th scope="col" style="color:' + g.color + '">' + esc(g.short) + '</th>'; });
    h += '</tr></thead><tbody>';
    features.forEach(function (f) {
      h += '<tr><th scope="row">' + esc(L(f.name)) + '</th>';
      sel.forEach(function (g) {
        var v = g.f[f.id];
        var cls = v === 2 ? 'part' : (v ? 'yes' : 'no');
        var label = v === 2 ? SCA.t('partly') : (v ? SCA.t('yes') : SCA.t('no'));
        var note = g.fn && g.fn[f.id] ? L(g.fn[f.id]) : '';
        h += '<td class="' + cls + '"><span class="visually-hidden">' + esc(label) + '</span>' + (note ? '<small class="muted" style="display:block;font-size:12px">' + esc(note) + '</small>' : '') + '</td>';
      });
      h += '</tr>';
    });
    h += '</tbody>';
    matrixEl.innerHTML = h;
  }

  function renderAll() { renderPicker(); renderRadar(); renderBars(); renderMatrix(); }

  pickEl.addEventListener('click', function (e) {
    var b = e.target.closest('.chip[data-id]');
    if (!b) return;
    var id = b.getAttribute('data-id');
    var i = picked.indexOf(id);
    if (i >= 0) {
      if (picked.length === 1) { SCA.toast(SCA.t('pickOne')); return; }
      picked.splice(i, 1);
    } else {
      if (picked.length >= MAX) { SCA.toast(SCA.t('pickMax')); return; }
      picked.push(id);
    }
    renderAll();
  });
  SCA.on('lang', renderAll);
  renderAll();
})();
