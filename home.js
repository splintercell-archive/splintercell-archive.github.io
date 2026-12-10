/*!
 * Splinter Cell Archive — home.js
 * Intro sequence (three goggles → title), The Game Awards countdown,
 * interactive release timeline (filter, drag, keyboard, detail card).
 */
(function () {
  'use strict';
  var SCA = window.SCA;
  if (!SCA) return;
  var d = document.documentElement;

  /* ---------------- Intro ---------------- */
  var intro = document.getElementById('intro');
  if (intro) {
    if (d.classList.contains('no-intro')) {
      intro.parentNode.removeChild(intro);
    } else {
      var done = false;
      var finish = function (fast) {
        if (done) return;
        done = true;
        try { sessionStorage.setItem('sca.intro', '1'); } catch (e) {}
        intro.classList.add('is-out');
        if (fast) intro.style.animationDuration = '.35s';
        d.classList.remove('intro-lock');
        setTimeout(function () {
          if (intro.parentNode) intro.parentNode.removeChild(intro);
          var h = document.querySelector('.hhero__title');
          if (h && SCA.glitch) SCA.glitch(h);
        }, fast ? 380 : 900);
        document.removeEventListener('keydown', onKey, true);
      };
      var onKey = function (e) {
        if (['Escape', 'Enter', ' ', 'Spacebar'].indexOf(e.key) >= 0) { e.preventDefault(); e.stopPropagation(); finish(true); }
      };
      d.classList.add('intro-lock');
      intro.classList.add('is-run');
      intro.addEventListener('click', function () { finish(true); });
      document.addEventListener('keydown', onKey, true);
      setTimeout(function () { finish(false); }, SCA.motionOK() ? 4300 : 1300);
      var skip = intro.querySelector('.intro__skip');
      if (skip) setTimeout(function () { try { skip.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }
  }

  /* ---------------- Countdown ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-countdown]'), function (box) {
    var start = Date.parse(box.getAttribute('data-countdown'));
    var end = Date.parse(box.getAttribute('data-end') || '') || (start + 4 * 3600 * 1000);
    if (isNaN(start)) return;
    var units = {};
    Array.prototype.forEach.call(box.querySelectorAll('[data-u]'), function (el) { units[el.getAttribute('data-u')] = el; });
    var states = {};
    Array.prototype.forEach.call(box.querySelectorAll('[data-state]'), function (el) { states[el.getAttribute('data-state')] = el; });
    var clock = box.querySelector('.countdown');
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var now = Date.now();
      var st = now < start ? 'before' : (now < end ? 'live' : 'after');
      Object.keys(states).forEach(function (k) { states[k].hidden = k !== st; });
      if (clock) clock.hidden = st !== 'before';
      if (st === 'before') {
        var s = Math.floor((start - now) / 1000);
        var dd = Math.floor(s / 86400); s -= dd * 86400;
        var hh = Math.floor(s / 3600); s -= hh * 3600;
        var mm = Math.floor(s / 60); s -= mm * 60;
        if (units.d) units.d.textContent = pad(dd);
        if (units.h) units.h.textContent = pad(hh);
        if (units.m) units.m.textContent = pad(mm);
        if (units.s) units.s.textContent = pad(s);
      }
      return st;
    }
    // Show the event start in the visitor's local time zone
    var local = box.querySelector('[data-localtime]');
    function fmtLocal() {
      if (!local) return;
      try {
        var l = SCA.lang() === 'ru' ? 'ru-RU' : 'en-US';
        local.textContent = new Date(start).toLocaleString(l, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
      } catch (e) { local.textContent = new Date(start).toString(); }
    }
    fmtLocal();
    SCA.on('lang', fmtLocal);
    tick();
    var iv = setInterval(function () { if (tick() === 'after') clearInterval(iv); }, 1000);
  });

  /* ---------------- Release timeline ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-htl]'), function (tl) {
    var vp = tl.querySelector('.htl__viewport');
    var detail = tl.querySelector('.htl__detail');
    var items = Array.prototype.slice.call(tl.querySelectorAll('.htl__item'));
    if (!vp || !items.length) return;
    var kind = '*';

    function select(it, scroll) {
      items.forEach(function (o) { o.classList.toggle('is-active', o === it); o.setAttribute('aria-pressed', o === it ? 'true' : 'false'); });
      var tpl = document.getElementById('htl-' + it.getAttribute('data-id'));
      if (tpl && detail) {
        detail.innerHTML = '';
        detail.appendChild(document.importNode(tpl.content, true));
      }
      if (scroll) {
        var left = it.offsetLeft - vp.clientWidth / 2 + 80;
        vp.scrollTo({ left: Math.max(0, left), behavior: SCA.motionOK() ? 'smooth' : 'auto' });
      }
    }
    function visible() { return items.filter(function (o) { return !o.classList.contains('is-dim'); }); }

    tl.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip[data-htl-kind]');
      if (chip) {
        kind = chip.getAttribute('data-htl-kind');
        Array.prototype.forEach.call(tl.querySelectorAll('.chip[data-htl-kind]'), function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        items.forEach(function (o) {
          var dim = kind !== '*' && o.getAttribute('data-kind') !== kind;
          o.classList.toggle('is-dim', dim);
          o.tabIndex = dim ? -1 : 0;
        });
        var act = tl.querySelector('.htl__item.is-active');
        if (!act || act.classList.contains('is-dim')) { var v = visible(); if (v.length) select(v[0], true); }
        return;
      }
      var arrow = e.target.closest('[data-htl-scroll]');
      if (arrow) {
        var dir = parseInt(arrow.getAttribute('data-htl-scroll'), 10);
        vp.scrollBy({ left: dir * vp.clientWidth * 0.75, behavior: SCA.motionOK() ? 'smooth' : 'auto' });
        return;
      }
      var it = e.target.closest('.htl__item');
      if (it && !moved) select(it, false);
    });

    tl.addEventListener('keydown', function (e) {
      var it = e.target.closest && e.target.closest('.htl__item');
      if (!it) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var v = visible().sort(function (a, b) { return a.offsetLeft - b.offsetLeft; });
      var i = v.indexOf(it);
      var n = v[i + (e.key === 'ArrowRight' ? 1 : -1)];
      if (n) { n.focus(); select(n, true); }
    });

    // Drag to scroll (mouse / pen). Touch devices use native scrolling.
    var down = false, sx = 0, sl = 0, moved = false;
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = vp.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; vp.classList.add('is-drag'); }
      if (moved) vp.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      vp.classList.remove('is-drag');
      setTimeout(function () { moved = false; }, 0);
    });

    var initial = tl.querySelector('.htl__item[data-initial]') || items[0];
    select(initial, false);
  });
})();
