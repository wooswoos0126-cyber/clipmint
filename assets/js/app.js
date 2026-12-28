/* Clipmint — shared helpers: theme toggle, footer year, text-truncation measuring. */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'clipmint-theme';

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    var btn = document.getElementById('themeToggle');
    if (btn) {
      var dark = theme === 'dark';
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
  }

  var toggle = document.getElementById('themeToggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* storage can be blocked on some file:// setups — theme still switches */
      }
    });
  }
  setTheme(root.getAttribute('data-theme') || 'light');

  // Footer year
  var yearEls = document.querySelectorAll('[data-year]');
  for (var i = 0; i < yearEls.length; i++) {
    yearEls[i].textContent = String(new Date().getFullYear());
  }

  /* ---------------------------------------------------------------------
     Count logical lines of a text element using Range client rects.
     Works with clamped (-webkit-line-clamp) boxes because the layout still
     contains every line, even the ones overflow hides.
     --------------------------------------------------------------------- */
  function countLines(el) {
    var range = document.createRange();
    range.selectNodeContents(el);
    var rects = range.getClientRects();
    var tops = [];
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (r.width <= 0 || r.height <= 0) continue;
      var top = Math.round(r.top);
      var seen = false;
      for (var j = 0; j < tops.length; j++) {
        if (Math.abs(tops[j] - top) <= 2) {
          seen = true;
          break;
        }
      }
      if (!seen) tops.push(top);
    }
    return tops.length;
  }

  /* ---------------------------------------------------------------------
     visibleChars(el, maxLines)
     Returns { total, visible, clipped } for an element whose CSS clamps
     its text to maxLines. Uses an off-screen clone with the same classes
     and exact width, then binary-searches the longest prefix that fits.
     --------------------------------------------------------------------- */
  function visibleChars(el, maxLines) {
    var text = el.textContent || '';
    var total = text.length;
    if (!text) return { total: 0, visible: 0, clipped: false };

    var max = maxLines || 2;
    var rect = el.getBoundingClientRect();
    var width = rect.width || el.clientWidth;
    var fullLines = countLines(el);
    if (fullLines <= max) {
      return { total: total, visible: total, clipped: false };
    }

    var clone = el.cloneNode(false);
    clone.removeAttribute('id');
    clone.style.position = 'absolute';
    clone.style.left = '-9999px';
    clone.style.top = '0';
    clone.style.visibility = 'hidden';
    clone.style.pointerEvents = 'none';
    clone.style.width = width + 'px';
    clone.style.maxWidth = 'none';
    clone.style.height = 'auto';
    clone.style.minHeight = '0';
    clone.style.display = 'block';
    clone.style.webkitLineClamp = 'unset';
    clone.style.overflow = 'visible';
    el.parentNode.appendChild(clone);

    var lo = 0;
    var hi = total;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      clone.textContent = text.slice(0, mid);
      if (countLines(clone) <= max) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    clone.remove();
    return { total: total, visible: lo, clipped: lo < total };
  }

  window.Clipmint = {
    visibleChars: visibleChars,
    countLines: countLines
  };
})();
