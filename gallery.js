/*!
 * Splinter Cell Archive — gallery.js
 * Fullscreen lightbox for [data-gallery] collections: keyboard (←/→/Esc),
 * swipe, captions in the current language with image credits, preloading.
 */
(function () {
  'use strict';
  var SCA = window.SCA;
  if (!SCA) return;
  var groups = document.querySelectorAll('[data-gallery]');
  if (!groups.length) return;

  var box, img, cap, credit, counter, items = [], index = 0, lastFocus = null;
  var ICON = {
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 4l-8 8 8 8"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 4l8 8-8 8"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 5l14 14M19 5L5 19"/></svg>'
  };

  function build() {
    box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', SCA.t('gallery'));
    box.innerHTML =
      '<div class="lightbox__bar"><span class="lightbox__count"></span>' +
      '<button class="dialog__close" type="button" data-lb="close" aria-label="' + SCA.t('close') + '">' + ICON.close + '</button></div>' +
      '<div class="lightbox__stage">' +
      '<button class="lightbox__nav lightbox__prev" type="button" data-lb="prev" aria-label="' + SCA.t('prev') + '">' + ICON.prev + '</button>' +
      '<img class="lightbox__img" alt="">' +
      '<button class="lightbox__nav lightbox__next" type="button" data-lb="next" aria-label="' + SCA.t('next') + '">' + ICON.next + '</button>' +
      '</div>' +
      '<div class="lightbox__cap"><p></p><small></small></div>';
    document.body.appendChild(box);
    img = box.querySelector('.lightbox__img');
    cap = box.querySelector('.lightbox__cap p');
    credit = box.querySelector('.lightbox__cap small');
    counter = box.querySelector('.lightbox__count');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lb]');
      if (b) { var a = b.getAttribute('data-lb'); if (a === 'close') close(); else go(a === 'next' ? 1 : -1); return; }
      if (e.target === box || e.target.classList.contains('lightbox__stage')) close();
    });
    img.addEventListener('load', function () { img.classList.remove('is-loading'); });
    // swipe
    var sx = null, sy = null;
    box.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      sx = sy = null;
    }, { passive: true });
    SCA.on('lang', function () { if (box.classList.contains('is-open')) show(); });
  }

  function show() {
    var a = items[index];
    var l = SCA.lang();
    img.classList.add('is-loading');
    img.src = a.getAttribute('href');
    var c = a.getAttribute('data-cap-' + l) || a.getAttribute('data-cap-ru') || '';
    img.alt = c;
    cap.textContent = c;
    credit.textContent = a.getAttribute('data-credit-' + l) || a.getAttribute('data-credit') || '';
    counter.textContent = (index + 1) + ' / ' + items.length;
    [1, -1].forEach(function (k) {
      var n = items[(index + k + items.length) % items.length];
      if (n) { var pre = new Image(); pre.src = n.getAttribute('href'); }
    });
  }
  function go(dir) { index = (index + dir + items.length) % items.length; show(); }
  function open(group, i) {
    if (!box) build();
    items = Array.prototype.slice.call(group.querySelectorAll('a[data-lightbox]'));
    index = i;
    lastFocus = document.activeElement;
    show();
    box.classList.add('is-open');
    document.documentElement.classList.add('dialog-open');
    var multi = items.length > 1;
    box.querySelector('.lightbox__prev').hidden = !multi;
    box.querySelector('.lightbox__next').hidden = !multi;
    setTimeout(function () { box.querySelector('[data-lb="close"]').focus(); }, 30);
  }
  function close() {
    box.classList.remove('is-open');
    document.documentElement.classList.remove('dialog-open');
    img.removeAttribute('src');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  Array.prototype.forEach.call(groups, function (g) {
    g.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-lightbox]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      var all = Array.prototype.slice.call(g.querySelectorAll('a[data-lightbox]'));
      open(g, all.indexOf(a));
    });
  });

  document.addEventListener('keydown', function (e) {
    if (!box || !box.classList.contains('is-open')) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Tab') {
      var f = Array.prototype.slice.call(box.querySelectorAll('button:not([hidden])'));
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }, true);
})();
