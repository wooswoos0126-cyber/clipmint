/* Clipmint — YouTube Thumbnail Preview & Contrast Checker (client-side only). */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var MAX_BYTES = 2 * 1024 * 1024; // YouTube's thumbnail upload limit is 2 MB
  var ALLOWED = ['image/png', 'image/jpeg', 'image/webp'];

  var state = { img: null, file: null, url: null, w: 0, h: 0 };

  var dropzone = $('#dropzone');
  var fileInput = $('#fileInput');
  var sampleBtn = $('#sampleBtn');
  var resetBtn = $('#resetBtn');
  var titleInput = $('#titleInput');
  var titleCount = $('#titleCount');
  var channelInput = $('#channelInput');
  var previewStack = $('#previewStack');
  var truncList = $('#truncList');
  var reportEmpty = $('#reportEmpty');
  var reportBody = $('#reportBody');
  var imgStats = $('#imgStats');
  var checkList = $('#checkList');

  var PV_PLACEHOLDER = 'Your video title appears here';

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function formatBytes(b) {
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a || 1;
  }

  function aspectLabel(w, h) {
    if (!w || !h) return '';
    var g = gcd(w, h);
    var rw = Math.round(w / g), rh = Math.round(h / g);
    if (rw > 50 || rh > 50) {
      rw = Math.round(w / h * 16 / 16 * 100) / 100;
      return (w / h).toFixed(2) + ':1';
    }
    return rw + ':' + rh;
  }

  function isAllowedFile(file) {
    if (!file) return false;
    if (ALLOWED.indexOf(file.type) !== -1) return true;
    return /\.(png|jpe?g|webp)$/i.test(file.name || '');
  }

  /* ------------------------------------------------------------------ */
  /* Image pipeline                                                      */
  /* ------------------------------------------------------------------ */

  function loadFile(file) {
    if (!isAllowedFile(file)) {
      setDropMessage('Unsupported file', 'Use a PNG, JPG or WebP image.');
      return;
    }
    if (state.url) {
      try { URL.revokeObjectURL(state.url); } catch (e) {}
      state.url = null;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      state.img = img;
      state.file = file;
      state.url = url;
      state.w = img.naturalWidth;
      state.h = img.naturalHeight;
      renderAll();
    };
    img.onerror = function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      setDropMessage('Could not read that image', 'Try a different PNG, JPG or WebP file.');
    };
    img.src = url;
  }

  function clearImage() {
    if (state.url) {
      try { URL.revokeObjectURL(state.url); } catch (e) {}
    }
    state.img = null;
    state.file = null;
    state.url = null;
    state.w = 0;
    state.h = 0;
    if (fileInput) fileInput.value = '';
    renderAll();
  }

  function setDropMessage(title, sub) {
    var t = $('.dropzone-title', dropzone);
    var s = $('.dropzone-sub', dropzone);
    if (t) t.textContent = title;
    if (s) s.textContent = sub;
  }

  function resetDropMessage() {
    if (state.file) {
      setDropMessage(state.file.name, 'Click or drop a new image to replace it');
    } else {
      setDropMessage('Drop PNG, JPG or WebP here', 'or click to choose a file · up to a few MB · 1280×720 recommended');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Sample image (generated locally on a canvas)                        */
  /* ------------------------------------------------------------------ */

  function loadSample() {
    var c = document.createElement('canvas');
    c.width = 1280;
    c.height = 720;
    var ctx = c.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 1280, 720);
    grad.addColorStop(0, '#0c1b3a');
    grad.addColorStop(0.55, '#153e75');
    grad.addColorStop(1, '#0e7490');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);

    // soft accent shape
    ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.beginPath();
    ctx.arc(1040, 190, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(72, 92, 8, 470);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 158px Arial, Helvetica, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('BIG HOOK', 108, 150);

    ctx.fillStyle = '#facc15';
    ctx.font = '900 92px Arial, Helvetica, sans-serif';
    ctx.fillText('HERE', 108, 330);

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 40px Arial, Helvetica, sans-serif';
    ctx.fillText('Sample thumbnail · 1280 × 720', 110, 470);

    c.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], 'clipmint-sample-thumbnail.png', { type: 'image/png' });
      loadFile(file);
    }, 'image/png');
  }

  /* ------------------------------------------------------------------ */
  /* Previews                                                            */
  /* ------------------------------------------------------------------ */

  function currentTitle() {
    return (titleInput.value || '').replace(/\s+/g, ' ').trim();
  }

  function currentChannel() {
    var v = (channelInput.value || '').trim();
    return v || 'Your Channel';
  }

  function renderPreviews() {
    var title = currentTitle() || PV_PLACEHOLDER;
    $$('[data-pvtitle]').forEach(function (el) {
      el.textContent = title;
    });

    var ch = currentChannel();
    $$('[data-pvchannel]').forEach(function (el) { el.textContent = ch; });
    var initial = ch.charAt(0).toUpperCase() || 'Y';
    $$('[data-avatar]').forEach(function (el) { el.textContent = initial; });

    $$('[data-thumb]').forEach(function (box) {
      var img = box.querySelector('img');
      var empty = box.querySelector('.pv-thumb-empty');
      if (state.img) {
        if (!img) {
          img = document.createElement('img');
          img.alt = '';
          box.insertBefore(img, box.firstChild);
        }
        img.src = state.url;
        if (empty) empty.style.display = 'none';
      } else {
        if (img) img.remove();
        if (empty) empty.style.display = '';
      }
    });
  }

  function renderTruncation() {
    if (!truncList) return;
    var title = currentTitle();
    var configs = [
      { key: 'desktop', label: 'Home feed · Desktop', lines: 2 },
      { key: 'mobile', label: 'Home feed · Mobile', lines: 2 },
      { key: 'search', label: 'Search results', lines: 2 }
    ];
    truncList.innerHTML = '';

    if (!title) {
      var li0 = document.createElement('li');
      li0.innerHTML = '<span class="trunc-what">Title preview</span><span class="trunc-meta">Type a title to check where it gets cut off.</span>';
      truncList.appendChild(li0);
      return;
    }

    configs.forEach(function (cfg) {
      var el = $('[data-pv="' + cfg.key + '"] .pv-title');
      if (!el) return;
      var res = window.Clipmint.visibleChars(el, cfg.lines);
      var li = document.createElement('li');
      var badge = res.clipped
        ? '<span class="badge badge-warn">Clipped</span>'
        : '<span class="badge badge-good">Fits</span>';
      var meta = res.clipped
        ? res.visible + ' of ' + res.total + ' chars shown'
        : 'all ' + res.total + ' chars shown';
      li.innerHTML =
        '<span class="trunc-what">' + cfg.label + '</span>' +
        '<span class="trunc-meta">' + meta + '</span>' +
        badge;
      truncList.appendChild(li);
    });
  }

  function renderTitleCount() {
    var raw = titleInput.value || '';
    var len = Array.from(raw).length;
    titleCount.textContent = len + ' / 100 characters';
  }

  /* ------------------------------------------------------------------ */
  /* Canvas analysis                                                     */
  /* ------------------------------------------------------------------ */

  function srgbToLinear(v) {
    var c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function analyzeImage(img) {
    var S = 64;
    var c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, S, S);
    var data = ctx.getImageData(0, 0, S, S).data;

    var n = S * S;
    var sum = 0, sumSq = 0, linSum = 0;
    var dark = 0, bright = 0;

    for (var i = 0; i < data.length; i += 4) {
      var r = data[i], g = data[i + 1], b = data[i + 2];
      var L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sum += L;
      sumSq += L * L;
      linSum += 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
      if (L < 64) dark++;
      if (L > 192) bright++;
    }

    var mean = sum / n;
    var std = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
    var relLum = linSum / n;
    var crWhite = 1.05 / (relLum + 0.05);
    var crBlack = (relLum + 0.05) / 0.05;

    return {
      mean: mean,
      std: std,
      darkPct: Math.round(dark / n * 100),
      brightPct: Math.round(bright / n * 100),
      relLum: relLum,
      crWhite: crWhite,
      crBlack: crBlack
    };
  }

  /* ------------------------------------------------------------------ */
  /* Report                                                              */
  /* ------------------------------------------------------------------ */

  function badge(status, label) {
    var cls = status === 'pass' ? 'badge-good' : status === 'warn' ? 'badge-warn' : 'badge-bad';
    var text = label || (status === 'pass' ? 'Pass' : status === 'warn' ? 'Check' : 'Fix');
    return '<span class="badge ' + cls + '">' + text + '</span>';
  }

  function buildChecks() {
    var w = state.w, h = state.h;
    var f = state.file;
    var a = analyzeImage(state.img);
    var items = [];

    // Resolution
    if (w >= 1280 && h >= 720) {
      items.push({ status: 'pass', name: 'Resolution', detail: w + '×' + h + ' — meets or beats the recommended 1280×720.', badge: 'Pass' });
    } else if (w >= 640 && h >= 360) {
      items.push({ status: 'warn', name: 'Resolution', detail: w + '×' + h + ' is below the recommended 1280×720 (above YouTube\'s 640×360 minimum).', badge: 'Below 1280×720' });
    } else {
      items.push({ status: 'fail', name: 'Resolution', detail: w + '×' + h + ' is under YouTube\'s 640×360 minimum for custom thumbnails.', badge: 'Too small' });
    }

    // Aspect ratio
    var ratio = w / h;
    var target = 16 / 9;
    if (Math.abs(ratio - target) <= 0.015) {
      items.push({ status: 'pass', name: 'Aspect ratio', detail: '16:9 — fills the player and feed card with no cropping.', badge: '16:9' });
    } else {
      items.push({ status: 'warn', name: 'Aspect ratio', detail: aspectLabel(w, h) + ' — YouTube\'s player and feed cards are 16:9, so this will be cropped or letterboxed.', badge: aspectLabel(w, h) });
    }

    // File size
    var size = f ? f.size : 0;
    if (size <= MAX_BYTES) {
      items.push({ status: 'pass', name: 'File size', detail: formatBytes(size) + ' — under YouTube\'s 2 MB thumbnail limit.', badge: 'Pass' });
    } else {
      items.push({ status: 'fail', name: 'File size', detail: formatBytes(size) + ' — over YouTube\'s 2 MB limit. Compress or export at a lower quality.', badge: 'Over 2 MB' });
    }

    // Format
    if (f && f.type === 'image/webp' || (f && /\.webp$/i.test(f.name || ''))) {
      items.push({ status: 'warn', name: 'Format', detail: 'WebP preview — export as PNG or JPG before uploading to YouTube Studio.', badge: 'WebP' });
    } else {
      var fmt = f && f.type === 'image/png' ? 'PNG' : 'JPG';
      items.push({ status: 'pass', name: 'Format', detail: fmt + ' — accepted by YouTube.', badge: fmt });
    }

    // Brightness
    var meanR = Math.round(a.mean);
    if (a.mean < 66) {
      items.push({ status: 'pass', name: 'Brightness', detail: 'Dark image (mean luminance ' + meanR + '/255) — white or bright text will pop.', badge: 'Dark' });
    } else if (a.mean <= 170) {
      items.push({ status: 'warn', name: 'Brightness', detail: 'Mid-tone image (mean luminance ' + meanR + '/255) — add a dark gradient or solid box behind text so it stays legible.', badge: 'Mid-tone' });
    } else {
      items.push({ status: 'pass', name: 'Brightness', detail: 'Bright image (mean luminance ' + meanR + '/255) — dark text or a shaded overlay reads best.', badge: 'Bright' });
    }

    // Tonal contrast
    var stdR = Math.round(a.std);
    if (a.std < 32) {
      items.push({ status: 'warn', name: 'Tonal contrast', detail: 'Flat (σ ' + stdR + ') — tones sit close together, so the thumbnail may look washed out at small feed sizes.', badge: 'Low' });
    } else if (a.std <= 85) {
      items.push({ status: 'pass', name: 'Tonal contrast', detail: 'Balanced tonal range (σ ' + stdR + ') — there is room for a subject to stand out.', badge: 'Balanced' });
    } else {
      items.push({ status: 'pass', name: 'Tonal contrast', detail: 'Bold tonal range (σ ' + stdR + ') — punchy at small sizes; make sure text does not fight busy details.', badge: 'Strong' });
    }

    // Text contrast
    var whiteWins = a.crWhite >= a.crBlack;
    var bestCr = whiteWins ? a.crWhite : a.crBlack;
    var bestColor = whiteWins ? 'White' : 'Black';
    if (bestCr >= 4.5) {
      items.push({ status: 'pass', name: 'Text contrast', detail: bestColor + ' text measures ' + bestCr.toFixed(1) + ':1 against the average tone — clears WCAG AA (4.5:1).', badge: bestCr.toFixed(1) + ':1' });
    } else if (bestCr >= 3) {
      items.push({ status: 'warn', name: 'Text contrast', detail: bestColor + ' text is ' + bestCr.toFixed(1) + ':1 — fine only for very large bold text; add an outline, shadow or text background.', badge: bestCr.toFixed(1) + ':1' });
    } else {
      items.push({ status: 'fail', name: 'Text contrast', detail: 'Mid-tone image: white reads ' + a.crWhite.toFixed(1) + ':1 and black reads ' + a.crBlack.toFixed(1) + ':1 — neither clears 3:1. Add a solid text background or gradient overlay.', badge: bestCr.toFixed(1) + ':1' });
    }

    return { items: items, analysis: a };
  }

  function renderReport() {
    if (!state.img) {
      reportEmpty.hidden = false;
      reportBody.hidden = true;
      return;
    }
    reportEmpty.hidden = true;
    reportBody.hidden = false;

    var res = buildChecks();
    var a = res.analysis;
    var whiteWins = a.crWhite >= a.crBlack;

    imgStats.innerHTML =
      stat('Resolution', state.w + ' × ' + state.h, aspectLabel(state.w, state.h)) +
      stat('File size', formatBytes(state.file.size), 'limit 2 MB') +
      stat('Brightness', Math.round(a.mean) + ' / 255', a.mean < 66 ? 'Dark' : a.mean <= 170 ? 'Mid-tone' : 'Bright') +
      stat('Tonal contrast', 'σ ' + Math.round(a.std), a.std < 32 ? 'Low' : a.std <= 85 ? 'Balanced' : 'Strong') +
      stat('Text contrast', (whiteWins ? a.crWhite : a.crBlack).toFixed(1) + ' : 1', (whiteWins ? 'White' : 'Black') + ' text');

    var html = '';
    res.items.forEach(function (it) {
      html +=
        '<li class="check-item">' +
        '<div class="check-main">' +
        '<div class="check-name">' + it.name + '</div>' +
        '<div class="check-detail">' + it.detail + '</div>' +
        '</div>' +
        badge(it.status, it.badge) +
        '</li>';
    });
    checkList.innerHTML = html;
  }

  function stat(label, value, sub) {
    return (
      '<div class="stat">' +
      '<div class="stat-label">' + label + '</div>' +
      '<div class="stat-value">' + value + '</div>' +
      '<div class="stat-sub">' + sub + '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Render all                                                          */
  /* ------------------------------------------------------------------ */

  function renderAll() {
    // dropzone state
    if (state.file) {
      dropzone.classList.add('has-file');
      resetBtn.disabled = false;
    } else {
      dropzone.classList.remove('has-file');
      resetBtn.disabled = true;
    }
    resetDropMessage();

    renderTitleCount();
    renderPreviews();
    // let layout settle before measuring line counts
    renderTruncation();
    renderReport();
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  dropzone.addEventListener('click', function () {
    fileInput.click();
  });
  dropzone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    if (f) loadFile(f);
  });

  ['dragenter', 'dragover'].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('is-drag');
    });
  });
  ['dragleave', 'dragend'].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault();
      dropzone.classList.remove('is-drag');
    });
  });
  dropzone.addEventListener('drop', function (e) {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove('is-drag');
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  // Paste an image straight from the clipboard (Ctrl/Cmd + V)
  document.addEventListener('paste', function (e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        var f = items[i].getAsFile();
        if (f) {
          e.preventDefault();
          loadFile(f);
        }
        break;
      }
    }
  });

  sampleBtn.addEventListener('click', loadSample);
  resetBtn.addEventListener('click', clearImage);

  titleInput.addEventListener('input', function () {
    renderTitleCount();
    renderPreviews();
    renderTruncation();
  });
  channelInput.addEventListener('input', function () {
    renderPreviews();
  });

  $$('input[name="feedTheme"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (radio.checked) {
        previewStack.classList.toggle('feed--dark', radio.value === 'dark');
      }
    });
  });

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  renderAll();

  // expose a tiny hook for automated checks / debugging
  window.ClipmintThumbnail = {
    loadSample: loadSample,
    clear: clearImage,
    getState: function () { return { w: state.w, h: state.h, file: state.file && state.file.name, size: state.file && state.file.size }; },
    analyze: function () { return state.img ? analyzeImage(state.img) : null; }
  };
})();
