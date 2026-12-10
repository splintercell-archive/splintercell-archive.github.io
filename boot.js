/*!
 * Splinter Cell Archive — boot.js
 * Runs synchronously in <head>: applies saved user settings to <html>
 * before the first paint, so there is no flash of the wrong language/theme.
 */
(function () {
  var d = document.documentElement;
  var s = {};
  try { s = JSON.parse(localStorage.getItem('sca.settings') || '{}') || {}; } catch (e) { s = {}; }

  var lang = s.lang;
  if (lang !== 'ru' && lang !== 'en') lang = 'en'; // English unless the visitor chose Russian
  d.setAttribute('data-lang', lang);
  d.setAttribute('lang', lang);

  if (s.nvg === true) d.classList.add('nvg');
  if (s.fx === false) d.classList.add('fx-off');

  var prefersReduced = false;
  try { prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (s.motion === false || (s.motion !== true && prefersReduced)) d.classList.add('reduce-motion');

  if (s.spoilers === true) d.classList.add('spoilers-open');

  var intro = s.intro === 'always' || s.intro === 'off' ? s.intro : 'session';
  var played = false;
  try { played = sessionStorage.getItem('sca.intro') === '1'; } catch (e) {}
  if (intro === 'off' || (intro === 'session' && played)) d.classList.add('no-intro');

  d.classList.add('js');
  var t = d.getAttribute('data-title-' + lang);
  if (t) document.title = t;
})();
