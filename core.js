/*!
 * Splinter Cell Archive — core.js
 * Settings (saved in localStorage), RU/EN switching, night-vision mode,
 * visual-effects and motion toggles, header/menus, dialogs, page transitions,
 * scroll reveal, section scrollspy, spoilers, tabs, toasts.
 * No dependencies; works from file:// and from any static server.
 */
(function () {
  'use strict';

  var d = document.documentElement;
  var KEY = 'sca.settings';
  var listeners = {};

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function emit(evt, data) { (listeners[evt] || []).forEach(function (fn) { try { fn(data); } catch (e) { if (window.console) console.error(e); } }); }

  /* ---------------- Settings ---------------- */
  var settings = (function () {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* storage may be unavailable */ } }

  function lang() { return d.getAttribute('data-lang') === 'en' ? 'en' : 'ru'; }
  function t(key) {
    var dict = window.SC_I18N || {};
    var e = dict[key];
    if (!e) return key;
    return e[lang()] || e.ru || key;
  }
  function motionOK() { return !d.classList.contains('reduce-motion'); }
  function fxOK() { return !d.classList.contains('fx-off') && motionOK(); }

  var SCA = window.SCA = {
    $: $, $$: $$, on: on, emit: emit, t: t, lang: lang,
    settings: settings, save: save, motionOK: motionOK, fxOK: fxOK,
    root: d.getAttribute('data-root') || ''
  };

  /* ---------------- Language ---------------- */
  var ATTRS = [['alt', 'alt'], ['aria', 'aria-label'], ['ph', 'placeholder'], ['tip', 'title'], ['text', 'data-text']];
  function applyLang(l) {
    d.setAttribute('data-lang', l);
    d.setAttribute('lang', l);
    var title = d.getAttribute('data-title-' + l);
    if (title) document.title = title;
    ATTRS.forEach(function (pair) {
      $$('[data-' + pair[0] + '-' + l + ']').forEach(function (el) {
        el.setAttribute(pair[1], el.getAttribute('data-' + pair[0] + '-' + l));
      });
    });
    $$('[data-set-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === l ? 'true' : 'false');
    });
    emit('lang', l);
  }
  function setLang(l, announce) {
    if (l !== 'ru' && l !== 'en') return;
    settings.lang = l; save();
    applyLang(l);
    if (announce) toast(t('langChanged'));
  }
  SCA.setLang = setLang;

  /* ---------------- Toggles ---------------- */
  function setNvg(onOff, announce) {
    d.classList.toggle('nvg', onOff);
    settings.nvg = onOff; save(); sync();
    if (announce) toast(t(onOff ? 'nvgOn' : 'nvgOff'));
  }
  function setFx(onOff) { d.classList.toggle('fx-off', !onOff); settings.fx = onOff; save(); sync(); emit('fx', onOff); }
  function setMotion(onOff) { d.classList.toggle('reduce-motion', !onOff); settings.motion = onOff; save(); sync(); emit('motion', onOff); }
  function setSpoilers(onOff) { d.classList.toggle('spoilers-open', onOff); settings.spoilers = onOff; save(); sync(); }
  function setIntro(mode) { settings.intro = mode; save(); sync(); }
  SCA.setNvg = setNvg;

  function state(name) {
    switch (name) {
      case 'nvg': return d.classList.contains('nvg');
      case 'fx': return !d.classList.contains('fx-off');
      case 'motion': return !d.classList.contains('reduce-motion');
      case 'spoilers': return d.classList.contains('spoilers-open');
    }
    return false;
  }
  function sync() {
    $$('[data-toggle="nvg"]').forEach(function (b) { b.setAttribute('aria-pressed', state('nvg') ? 'true' : 'false'); });
    $$('[data-setting]').forEach(function (b) { b.setAttribute('aria-checked', state(b.getAttribute('data-setting')) ? 'true' : 'false'); });
    var intro = settings.intro || 'session';
    $$('[data-set-intro]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-intro') === intro ? 'true' : 'false'); });
  }

  /* ---------------- Toasts ---------------- */
  var toastBox;
  function toast(msg) {
    if (!toastBox) {
      toastBox = document.createElement('div');
      toastBox.className = 'toasts';
      toastBox.setAttribute('role', 'status');
      toastBox.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastBox);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastBox.appendChild(el);
    setTimeout(function () { el.classList.add('is-out'); }, 2300);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2700);
  }
  SCA.toast = toast;

  /* ---------------- Dialogs ---------------- */
  var openDialog = null, lastFocus = null;
  function focusables(ctx) {
    return $$('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', ctx)
      .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }
  function dialogOpen(id) {
    var dlg = document.getElementById(id + '-dialog');
    if (!dlg) return;
    if (openDialog && openDialog !== dlg) dialogClose();
    closeMenu();
    lastFocus = document.activeElement;
    dlg.hidden = false;
    // force reflow so the transition runs
    void dlg.offsetWidth;
    dlg.classList.add('is-open');
    dlg.setAttribute('aria-hidden', 'false');
    d.classList.add('dialog-open');
    openDialog = dlg;
    emit('dialog:open', id);
    setTimeout(function () {
      var auto = dlg.querySelector('[data-autofocus]') || focusables(dlg)[0];
      if (auto) auto.focus();
    }, 40);
  }
  function dialogClose() {
    if (!openDialog) return;
    var dlg = openDialog;
    dlg.classList.remove('is-open');
    dlg.setAttribute('aria-hidden', 'true');
    d.classList.remove('dialog-open');
    openDialog = null;
    setTimeout(function () { if (!dlg.classList.contains('is-open')) dlg.hidden = true; }, 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    emit('dialog:close', dlg.id);
  }
  SCA.dialog = { open: dialogOpen, close: dialogClose, current: function () { return openDialog; } };

  function trapTab(e, ctx) {
    var f = focusables(ctx);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------------- Header & menus ---------------- */
  var header = $('.site-header');
  function onScroll() {
    var y = window.pageYOffset || d.scrollTop;
    if (header) header.classList.toggle('is-solid', y > 24 || d.hasAttribute('data-solid-header'));
    var tt = $('.to-top');
    if (tt) tt.classList.toggle('is-visible', y > 900);
    updateProgress();
  }

  var navItems = $$('.nav__item.has-menu');
  var closeTimer = null;
  function closeAllMenus(except) {
    navItems.forEach(function (it) {
      if (it === except) return;
      it.classList.remove('is-open');
      var b = it.querySelector('.nav__toggle');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  function openMenu(it) {
    clearTimeout(closeTimer);
    closeAllMenus(it);
    it.classList.add('is-open');
    var b = it.querySelector('.nav__toggle');
    if (b) b.setAttribute('aria-expanded', 'true');
  }
  navItems.forEach(function (it) {
    var btn = it.querySelector('.nav__toggle');
    var hoverable = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    if (hoverable) {
      it.addEventListener('mouseenter', function () { openMenu(it); });
      it.addEventListener('mouseleave', function () { closeTimer = setTimeout(function () { closeAllMenus(); }, 180); });
    }
    if (btn) btn.addEventListener('click', function () {
      if (it.classList.contains('is-open')) closeAllMenus(); else openMenu(it);
    });
    it.addEventListener('focusout', function (e) {
      if (!it.contains(e.relatedTarget)) { it.classList.remove('is-open'); if (btn) btn.setAttribute('aria-expanded', 'false'); }
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav__item.has-menu')) closeAllMenus();
  });

  function closeMenu() {
    if (!d.classList.contains('menu-open')) return;
    d.classList.remove('menu-open');
    $$('[data-toggle="menu"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    var mm = $('#mobile-menu');
    if (mm) { mm.setAttribute('aria-hidden', 'true'); setTimeout(function () { if (!d.classList.contains('menu-open')) mm.hidden = true; }, 300); }
  }
  function toggleMenu() {
    var mm = $('#mobile-menu');
    if (!mm) return;
    if (d.classList.contains('menu-open')) { closeMenu(); return; }
    mm.hidden = false;
    void mm.offsetWidth;
    d.classList.add('menu-open');
    mm.setAttribute('aria-hidden', 'false');
    $$('[data-toggle="menu"]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  $$('.mm-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var sub = document.getElementById(b.getAttribute('aria-controls'));
      var open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (sub) sub.hidden = open;
    });
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 1040) closeMenu(); });

  /* ---------------- Global click delegation ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-set-lang],[data-toggle],[data-setting],[data-set-intro],[data-open],[data-close],[data-action]') : null;
    if (!el) return;
    if (el.hasAttribute('data-set-lang')) { setLang(el.getAttribute('data-set-lang'), true); return; }
    if (el.hasAttribute('data-toggle')) {
      var what = el.getAttribute('data-toggle');
      if (what === 'nvg') setNvg(!state('nvg'), true);
      else if (what === 'menu') toggleMenu();
      return;
    }
    if (el.hasAttribute('data-setting')) {
      var name = el.getAttribute('data-setting');
      var val = !state(name);
      if (name === 'nvg') setNvg(val, false);
      else if (name === 'fx') setFx(val);
      else if (name === 'motion') setMotion(val);
      else if (name === 'spoilers') setSpoilers(val);
      return;
    }
    if (el.hasAttribute('data-set-intro')) { setIntro(el.getAttribute('data-set-intro')); return; }
    if (el.hasAttribute('data-open')) { e.preventDefault(); dialogOpen(el.getAttribute('data-open')); return; }
    if (el.hasAttribute('data-close')) { e.preventDefault(); dialogClose(); return; }
    if (el.hasAttribute('data-action')) {
      var act = el.getAttribute('data-action');
      if (act === 'reset-settings') {
        Object.keys(settings).forEach(function (k) { delete settings[k]; });
        save();
        try { sessionStorage.removeItem('sca.intro'); } catch (err) {}
        d.classList.remove('nvg', 'fx-off', 'spoilers-open');
        var reduced = false;
        try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
        d.classList.toggle('reduce-motion', reduced);
        sync();
        toast(t('settingsReset'));
      } else if (act === 'top') {
        window.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
      }
    }
  });

  // Dialog backdrop click
  $$('.dialog').forEach(function (dlg) {
    dlg.addEventListener('mousedown', function (e) { if (e.target === dlg) dialogClose(); });
  });

  /* ---------------- Keyboard ---------------- */
  function typing(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (openDialog) { dialogClose(); return; }
      if (d.classList.contains('menu-open')) { closeMenu(); return; }
      closeAllMenus();
      return;
    }
    if (e.key === 'Tab') {
      if (openDialog) trapTab(e, openDialog);
      else if (d.classList.contains('menu-open')) trapTab(e, document.body);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') { setNvg(!state('nvg'), true); }
  });

  /* ---------------- Page transitions ---------------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download') || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.protocol !== location.protocol || url.host !== location.host) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (!motionOK()) return;
    e.preventDefault();
    d.classList.add('is-leaving');
    setTimeout(function () { location.href = a.href; }, 240);
  });
  window.addEventListener('pageshow', function () { d.classList.remove('is-leaving'); });

  /* ---------------- Reveal on scroll ---------------- */
  function initReveal() {
    var els = $$('.reveal, .reveal-line');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Scrollspy & progress ---------------- */
  var spyLinks = [], spyTargets = [], progressBar = null;
  function initSpy() {
    spyLinks = $$('.tocbar__list a[href^="#"], .article__toc a[href^="#"]');
    progressBar = $('.tocbar__progress');
    var seen = {};
    spyLinks.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (seen[id]) return;
      var el = document.getElementById(id);
      if (el) { spyTargets.push(el); seen[id] = true; }
    });
    if (!spyTargets.length || !('IntersectionObserver' in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var active = null;
      for (var i = 0; i < spyTargets.length; i++) { if (visible[spyTargets[i].id]) { active = spyTargets[i].id; break; } }
      if (!active) return;
      spyLinks.forEach(function (a) {
        var is = a.getAttribute('href') === '#' + active;
        a.classList.toggle('is-active', is);
        if (is && a.closest('.tocbar__list')) {
          var list = a.closest('.tocbar__list');
          var left = a.offsetLeft - list.clientWidth / 2 + a.clientWidth / 2;
          if (Math.abs(list.scrollLeft - left) > 40) list.scrollTo({ left: left, behavior: motionOK() ? 'smooth' : 'auto' });
        }
      });
    }, { rootMargin: '-' + (parseInt(getComputedStyle(d).getPropertyValue('--header-h'), 10) + 60 || 120) + 'px 0px -55% 0px', threshold: 0 });
    spyTargets.forEach(function (el) { io.observe(el); });
  }
  function updateProgress() {
    if (!progressBar) return;
    var main = $('main');
    if (!main) return;
    var rect = main.getBoundingClientRect();
    var total = rect.height - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }

  /* ---------------- Spoilers ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.spoiler__btn') : null;
    if (!b) return;
    var sp = b.closest('.spoiler');
    if (sp) { sp.classList.add('is-open'); var c = sp.querySelector('.spoiler__content'); if (c) { c.setAttribute('tabindex', '-1'); c.focus(); } }
  });

  /* ---------------- Tabs ---------------- */
  function initTabs() {
    $$('[data-tabs]').forEach(function (box) {
      var btns = $$('.tabs__btn', box);
      function select(btn, focus) {
        btns.forEach(function (b) {
          var sel = b === btn;
          b.setAttribute('aria-selected', sel ? 'true' : 'false');
          b.setAttribute('tabindex', sel ? '0' : '-1');
          var p = document.getElementById(b.getAttribute('aria-controls'));
          if (p) p.hidden = !sel;
        });
        if (focus) btn.focus();
      }
      btns.forEach(function (b, i) {
        b.addEventListener('click', function () { select(b); });
        b.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight') n = btns[(i + 1) % btns.length];
          else if (e.key === 'ArrowLeft') n = btns[(i - 1 + btns.length) % btns.length];
          else if (e.key === 'Home') n = btns[0];
          else if (e.key === 'End') n = btns[btns.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
    });
  }

  /* ---------------- Glitch ---------------- */
  function glitchOnce(el) {
    if (!fxOK()) return;
    el.classList.remove('is-glitching');
    void el.offsetWidth;
    el.classList.add('is-glitching');
    setTimeout(function () { el.classList.remove('is-glitching'); }, 600);
  }
  SCA.glitch = glitchOnce;
  function initGlitch() {
    var els = $$('.glitch');
    if (!els.length) return;
    setTimeout(function () { els.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) glitchOnce(el); }); }, 900);
    setInterval(function () {
      if (document.hidden || !fxOK()) return;
      var vis = els.filter(function (el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; });
      if (vis.length && Math.random() < 0.55) glitchOnce(vis[Math.floor(Math.random() * vis.length)]);
    }, 9000);
    els.forEach(function (el) { el.addEventListener('mouseenter', function () { glitchOnce(el); }); });
  }

  /* ---------------- External links safety ---------------- */
  function initLinks() {
    $$('a[target="_blank"]').forEach(function (a) {
      var rel = (a.getAttribute('rel') || '').split(/\s+/);
      if (rel.indexOf('noopener') < 0) rel.push('noopener');
      a.setAttribute('rel', rel.join(' ').trim());
    });
  }

  /* ---------------- Init ---------------- */
  function init() {
    applyLang(lang());
    sync();
    initReveal();
    initSpy();
    initTabs();
    initGlitch();
    initLinks();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    $$('#mobile-menu a').forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
    emit('ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
