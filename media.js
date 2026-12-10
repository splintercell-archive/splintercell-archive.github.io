/*!
 * Splinter Cell Archive — media.js
 * Click-to-load YouTube trailers. Nothing is requested from YouTube until the
 * visitor presses play. When the site is opened from disk (file://), YouTube
 * refuses embedded playback without an HTTP referrer, so the video opens on
 * youtube.com in a new tab instead. Inside another site's frame (for example a
 * hosted preview whose security policy blocks embedded players) the play
 * buttons become plain links to youtube.com.
 */
(function () {
  'use strict';
  var SCA = window.SCA;
  if (!SCA) return;

  var framed;
  try { framed = window.self !== window.top; } catch (err) { framed = true; }
  if (framed && location.protocol !== 'file:') {
    Array.prototype.forEach.call(document.querySelectorAll('.trailer__btn[data-yt]'), function (btn) {
      var id = btn.getAttribute('data-yt');
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
      var a = document.createElement('a');
      a.className = btn.className;
      a.href = 'https://www.youtube.com/watch?v=' + id;
      a.target = '_blank';
      a.rel = 'noopener';
      ['aria-label', 'data-aria-ru', 'data-aria-en'].forEach(function (k) { if (btn.hasAttribute(k)) a.setAttribute(k, btn.getAttribute(k)); });
      while (btn.firstChild) a.appendChild(btn.firstChild);
      btn.parentNode.replaceChild(a, btn);
    });
    return;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.trailer__btn[data-yt]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-yt');
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
    var watch = 'https://www.youtube.com/watch?v=' + id;
    if (location.protocol === 'file:') {
      e.preventDefault();
      window.open(watch, '_blank', 'noopener');
      SCA.toast(SCA.t('ytExternal'));
      return;
    }
    e.preventDefault();
    var frame = btn.parentNode;
    var title = btn.getAttribute('data-title') || 'YouTube video';
    var ifr = document.createElement('iframe');
    ifr.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    ifr.title = title;
    ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    ifr.setAttribute('allowfullscreen', '');
    ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.replaceChild(ifr, btn);
  });
})();
