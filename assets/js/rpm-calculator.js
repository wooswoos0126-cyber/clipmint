/* Clipmint — YouTube RPM & Revenue Estimator (client-side only). */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /*
   * Estimated RPM ranges (USD per 1,000 views, creator payout after YouTube's share).
   * Long-form ranges sit near public creator surveys and widely reported niche ranges;
   * Shorts ranges sit near reported Shorts RPM bands (~3–14% of long-form).
   * Treat every number as an estimate — label says "estimated range" on the page.
   */
  var NICHES = {
    finance: { name: 'Finance & Business', long: [8, 20], shorts: [0.05, 0.12] },
    tech: { name: 'Tech & Software', long: [5, 12], shorts: [0.04, 0.09] },
    psychology: { name: 'Psychology & Self-improvement', long: [3, 8], shorts: [0.03, 0.07] },
    fitness: { name: 'Fitness & Health', long: [3, 8], shorts: [0.03, 0.07] },
    gaming: { name: 'Gaming', long: [2, 5], shorts: [0.02, 0.05] },
    entertainment: { name: 'Entertainment & Vlogs', long: [1.5, 5], shorts: [0.01, 0.04] },
    custom: { name: 'Custom RPM', long: [2, 10], shorts: [0.02, 0.08] }
  };

  var MIN_VIEWS = 1000;
  var MAX_VIEWS = 50000000;
  var MIN_LOG = Math.log10(MIN_VIEWS);
  var MAX_LOG = Math.log10(MAX_VIEWS);

  var modeRadios = $$('input[name="mode"]');
  var nicheRadios = $$('input[name="niche"]');
  var viewsInput = $('#viewsInput');
  var viewsSlider = $('#viewsSlider');
  var customRpm = $('#customRpm');
  var customLow = $('#customLow');
  var customHigh = $('#customHigh');
  var rpmRangeLabel = $('#rpmRangeLabel');
  var revDaily = $('#revDaily');
  var revMonthly = $('#revMonthly');
  var revYearly = $('#revYearly');
  var revDailySub = $('#revDailySub');
  var revMonthlySub = $('#revMonthlySub');
  var revYearlySub = $('#revYearlySub');
  var formula = $('#formula');
  var rangeFill = $('#rangeBarFill');
  var rangeLowLabel = $('#rangeBarLow');
  var rangeHighLabel = $('#rangeBarHigh');
  var modeNote = $('#modeNote');
  var viewsWord = $('#viewsWord');

  var state = { views: 100000 };

  function currentMode() {
    for (var i = 0; i < modeRadios.length; i++) if (modeRadios[i].checked) return modeRadios[i].value;
    return 'long';
  }

  function currentNiche() {
    for (var i = 0; i < nicheRadios.length; i++) if (nicheRadios[i].checked) return nicheRadios[i].value;
    return 'tech';
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function sliderToViews(t) {
    return Math.round(Math.pow(10, MIN_LOG + (t / 1000) * (MAX_LOG - MIN_LOG)));
  }

  function viewsToSlider(v) {
    if (v <= 0) return 0;
    var t = 1000 * (Math.log10(v) - MIN_LOG) / (MAX_LOG - MIN_LOG);
    return clamp(Math.round(t), 0, 1000);
  }

  function niceViewCount(v) {
    if (v <= 0) return 0;
    var mag = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / mag;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    var best = steps[0];
    for (var i = 1; i < steps.length; i++) {
      if (Math.abs(steps[i] - n) < Math.abs(best - n)) best = steps[i];
    }
    return Math.round(best * mag);
  }

  function parseViews(str) {
    var digits = String(str || '').replace(/[^\d]/g, '');
    if (!digits) return 0;
    var n = parseInt(digits, 10);
    if (!isFinite(n)) return 0;
    return clamp(n, 0, 1e12);
  }

  function fmtNum(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtMoney(v, d) {
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function decimalsFor(hi) {
    if (hi >= 100) return 0;
    if (hi >= 10) return 1;
    if (hi >= 1) return 2;
    return 3;
  }

  function fmtMoneySmart(v) {
    if (!isFinite(v) || v <= 0) return '$0';
    if (v >= 100) return '$' + Math.round(v).toLocaleString('en-US');
    var d = v >= 10 ? 1 : v >= 1 ? 2 : 3;
    var s = v.toFixed(d);
    if (s.indexOf('.') !== -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    var parts = s.split('.');
    parts[0] = Number(parts[0]).toLocaleString('en-US');
    return '$' + (parts[1] ? parts[0] + '.' + parts[1] : parts[0]);
  }

  function fmtRange(lo, hi) {
    if (lo === 0 && hi === 0) return '$0';
    return fmtMoneySmart(lo) + ' – ' + fmtMoneySmart(hi);
  }

  function fmtRpm(v) {
    return v < 1 ? '$' + v.toFixed(3) : '$' + v.toFixed(2);
  }

  function rpmRange(mode, niche) {
    if (niche === 'custom') {
      var lo = parseFloat(customLow.value);
      var hi = parseFloat(customHigh.value);
      if (!isFinite(lo) || lo < 0) lo = 0;
      if (!isFinite(hi) || hi < 0) hi = 0;
      if (hi < lo) { var t = lo; lo = hi; hi = t; }
      return [lo, hi];
    }
    var arr = NICHES[niche][mode];
    return [arr[0], arr[1]];
  }

  function updateNicheChipLabels(mode) {
    $$('[data-niche-range]').forEach(function (el) {
      var key = el.getAttribute('data-niche-range');
      if (key === 'custom') {
        el.textContent = 'Your own RPM';
        return;
      }
      var arr = NICHES[key][mode];
      el.textContent = fmtRpm(arr[0]) + ' – ' + fmtRpm(arr[1]) + ' RPM';
    });
  }

  function render() {
    var mode = currentMode();
    var niche = currentNiche();
    var views = state.views;

    customRpm.hidden = niche !== 'custom';

    // Sync controls
    if (document.activeElement !== viewsInput) {
      viewsInput.value = fmtNum(views);
    }
    viewsSlider.value = String(viewsToSlider(views));
    if (viewsWord) {
      viewsWord.textContent = (mode === 'long' ? 'long-form views' : 'Shorts views') + ' / month';
    }

    var rpm = rpmRange(mode, niche);
    rpmRangeLabel.textContent = 'Estimated range: ' + fmtRpm(rpm[0]) + ' – ' + fmtRpm(rpm[1]) + ' per 1,000 views';

    var monthlyLow = views / 1000 * rpm[0];
    var monthlyHigh = views / 1000 * rpm[1];
    var dailyLow = monthlyLow * 12 / 365;
    var dailyHigh = monthlyHigh * 12 / 365;
    var yearLow = monthlyLow * 12;
    var yearHigh = monthlyHigh * 12;

    revDaily.textContent = fmtRange(dailyLow, dailyHigh);
    revMonthly.textContent = fmtRange(monthlyLow, monthlyHigh);
    revYearly.textContent = fmtRange(yearLow, yearHigh);

    revDailySub.textContent = 'Midpoint ' + fmtMoneySmart((dailyLow + dailyHigh) / 2);
    revMonthlySub.textContent = 'Midpoint ' + fmtMoneySmart((monthlyLow + monthlyHigh) / 2);
    revYearlySub.textContent = 'Midpoint ' + fmtMoneySmart((yearLow + yearHigh) / 2);

    formula.textContent =
      fmtNum(views) + ' monthly views ÷ 1,000 × ' + fmtRpm(rpm[0]) + '–' + fmtRpm(rpm[1]) + ' RPM = ' +
      fmtRange(monthlyLow, monthlyHigh) + ' per month';

    // Range bar (monthly): axis runs from 0 to 1.25 × high
    var axisMax = monthlyHigh > 0 ? monthlyHigh * 1.25 : 1;
    var leftPct = clamp(monthlyLow / axisMax * 100, 0, 100);
    var widthPct = clamp((monthlyHigh - monthlyLow) / axisMax * 100, 1.5, 100);
    if (leftPct + widthPct > 100) widthPct = 100 - leftPct;
    rangeFill.style.left = leftPct.toFixed(2) + '%';
    rangeFill.style.width = widthPct.toFixed(2) + '%';
    rangeLowLabel.textContent = fmtMoneySmart(monthlyLow);
    rangeHighLabel.textContent = fmtMoneySmart(monthlyHigh);
    rangeLowLabel.style.left = leftPct.toFixed(2) + '%';
    rangeHighLabel.style.left = (leftPct + widthPct).toFixed(2) + '%';
    rangeLowLabel.classList.toggle('is-low', leftPct < 10);
    rangeHighLabel.classList.toggle('is-high', leftPct + widthPct > 88);

    // Mode note
    if (modeNote) {
      modeNote.textContent = mode === 'long'
        ? 'Long-form pays from ads on your videos. RPM already includes YouTube\'s 55% creator share and counts every 1,000 views — including views that showed no ad.'
        : 'Shorts revenue comes from a monthly Creator Pool: you keep 45% of your allocated share, and Shorts RPM is typically only 3–14% of the same niche\'s long-form RPM. Shorts views are counted as engaged views.';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  modeRadios.forEach(function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return;
      var mode = currentMode();
      updateNicheChipLabels(mode);
      // reset custom inputs to the defaults for the selected mode
      if (currentNiche() === 'custom') {
        customLow.value = String(NICHES.custom[mode][0]);
        customHigh.value = String(NICHES.custom[mode][1]);
      }
      render();
    });
  });

  nicheRadios.forEach(function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return;
      var mode = currentMode();
      if (r.value === 'custom') {
        customLow.value = String(NICHES.custom[mode][0]);
        customHigh.value = String(NICHES.custom[mode][1]);
      }
      render();
    });
  });

  viewsSlider.addEventListener('input', function () {
    state.views = niceViewCount(sliderToViews(Number(viewsSlider.value)));
    viewsInput.value = fmtNum(state.views);
    render();
  });

  viewsInput.addEventListener('input', function () {
    state.views = parseViews(viewsInput.value);
    render();
  });
  viewsInput.addEventListener('blur', function () {
    viewsInput.value = fmtNum(state.views);
  });
  viewsInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      viewsInput.blur();
    }
  });

  $$('[data-views]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.views = Number(btn.getAttribute('data-views'));
      viewsInput.value = fmtNum(state.views);
      render();
    });
  });

  [customLow, customHigh].forEach(function (inp) {
    inp.addEventListener('input', render);
  });

  updateNicheChipLabels(currentMode());
  render();

  window.ClipmintRpm = {
    calc: function (views, rpmLo, rpmHi) {
      return {
        monthly: [views / 1000 * rpmLo, views / 1000 * rpmHi],
        daily: [views / 1000 * rpmLo * 12 / 365, views / 1000 * rpmHi * 12 / 365],
        yearly: [views / 1000 * rpmLo * 12, views / 1000 * rpmHi * 12]
      };
    },
    getState: function () { return { views: state.views, mode: currentMode(), niche: currentNiche(), rpm: rpmRange(currentMode(), currentNiche()) }; }
  };
})();
