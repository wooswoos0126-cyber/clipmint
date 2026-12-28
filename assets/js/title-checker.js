/* Clipmint — YouTube Title & Hook Checker (local, rule-based heuristic). */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var STOP = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'to', 'of', 'in', 'on', 'for', 'with', 'is', 'are',
    'it', 'this', 'that', 'you', 'your', 'my', 'i', 'at', 'by', 'from', 'as', 'be', 'can',
    'do', 'will', 'not', 'so', 'if', 'vs', 'how', 'why', 'what', 'when'
  ]);

  var HOOK_RE = /\b(how|why|what|secret|secrets|nobody|never|stop|actually|mistake|mistakes|truth|wrong|before|until|instantly|faster|faster|proven|should|you|your|warning|don'?t|avoid|hack|trick|tricks|rule|rules|caught|exposed|tested|tried|nobody|everyone|nobody)\b/i;
  var LIST_RE = /\b(tips?|ways?|steps?|things?|reasons?|mistakes?|secrets?|rules?|habits?|lessons?)\b/i;
  var ACRONYMS = new Set(['GPT', 'SEO', 'API', 'FBI', 'CIA', 'NBA', 'NFL', 'RTX', 'GPU', 'CPU', 'DNA', 'CEO', 'CFO', 'MIT', 'PHD', 'FTC', 'IOS', 'USA', 'UFC', 'MMA', 'PR', 'AI']);

  var titleInput = $('#titleInput');
  var charCount = $('#charCount');
  var charBadge = $('#charBadge');
  var scoreDial = $('#scoreDial');
  var scoreNum = $('#scoreNum');
  var scoreVerdict = $('#scoreVerdict');
  var scoreNote = $('#scoreNote');
  var checkList = $('#checkList');
  var checkEmpty = $('#checkEmpty');
  var fixList = $('#fixList');
  var fixEmpty = $('#fixEmpty');
  var fixSuggestion = $('#fixSuggestion');
  var truncList = $('#truncList');
  var previewStack = $('#previewStack');
  var exampleGood = $('#exampleGood');
  var exampleWeak = $('#exampleWeak');

  var PV_PLACEHOLDER = 'Your video title appears here';

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cpLen(s) {
    return Array.from(s).length;
  }

  function getTitle() {
    return (titleInput.value || '').replace(/\s+/g, ' ').trim();
  }

  /* ------------------------------------------------------------------ */
  /* Scoring                                                             */
  /* ------------------------------------------------------------------ */

  function evaluate(title) {
    var L = cpLen(title);
    var checks = [];

    /* 1. Length — 20 points */
    (function () {
      var got, status, detail;
      if (L < 15) { got = 4; status = 'fail'; detail = 'Only ' + L + ' characters — too short to say what the video is about.'; }
      else if (L < 20) { got = 12; status = 'partial'; detail = L + ' characters — a little short; 20–60 is the sweet spot.'; }
      else if (L <= 60) { got = 20; status = 'pass'; detail = L + ' characters — inside the 20–60 sweet spot for feeds and search.'; }
      else if (L <= 70) { got = 12; status = 'partial'; detail = L + ' characters — may clip in some feeds (desktop feeds show roughly 60–70).'; }
      else if (L <= 100) { got = 5; status = 'partial'; detail = L + ' characters — clipped in most feeds (desktop shows about 60–70).'; }
      else { got = 0; status = 'fail'; detail = L + ' characters — over YouTube\'s 100-character limit.'; }
      checks.push({
        id: 'length', name: 'Length', max: 20, got: got, status: status, detail: detail,
        tip: 'Aim for 20–60 characters so the full title shows in feeds.'
      });
    })();

    /* 2. Specificity — 15 points */
    (function () {
      var hasNum = /\d/.test(title);
      var hasList = LIST_RE.test(title);
      var got, status, detail;
      if (hasNum) { got = 15; status = 'pass'; detail = 'Includes a number — numbers make the promise concrete and scannable.'; }
      else if (hasList) { got = 8; status = 'partial'; detail = 'Has a list word but no number — add the count (e.g. “7 mistakes”).'; }
      else { got = 0; status = 'fail'; detail = 'No concrete number or detail in the title.'; }
      checks.push({
        id: 'specific', name: 'Specificity', max: 15, got: got, status: status, detail: detail,
        tip: 'Add a number or concrete detail (7 mistakes, 30 days, $100, 2026).'
      });
    })();

    /* 3. Curiosity / hook trigger — 15 points */
    (function () {
      var isQuestion = /\?/.test(title);
      var hasHook = HOOK_RE.test(title);
      var got, status, detail;
      if (isQuestion) { got = 15; status = 'pass'; detail = 'Question format — leaves a gap the viewer wants closed.'; }
      else if (hasHook) { got = 12; status = 'partial'; detail = 'Contains a curiosity word — a clear question or stronger pattern scores higher.'; }
      else { got = 4; status = 'fail'; detail = 'No curiosity trigger or question in the title.'; }
      checks.push({
        id: 'hook', name: 'Curiosity hook', max: 15, got: got, status: status, detail: detail,
        tip: 'Try a question or a curiosity phrase: Why…, Mistake, Nobody, Before you…, Truth about…'
      });
    })();

    /* 4. Front-loading — 15 points */
    (function () {
      var words = title.split(/\s+/).filter(Boolean);
      var first6 = words.slice(0, 6).join(' ');
      var first10 = words.slice(0, 10).join(' ');
      var got, status, detail;
      if (/\d/.test(first6) || HOOK_RE.test(first6)) { got = 15; status = 'pass'; detail = 'Front-loaded — the hook or number shows up within the first 6 words.'; }
      else if (/\d/.test(first10) || HOOK_RE.test(first10)) { got = 9; status = 'partial'; detail = 'The hook sits after the first 6 words — feeds may cut before it.'; }
      else { got = 3; status = 'fail'; detail = 'No hook or number in the opening words.'; }
      checks.push({
        id: 'frontload', name: 'Front-loaded hook', max: 15, got: got, status: status, detail: detail,
        tip: 'Put the number or hook word in the first 5–6 words — viewers read left to right.'
      });
    })();

    /* 5. Visual structure — 10 points */
    (function () {
      var brackets = (title.match(/[\(\[\{【〔（]/g) || []).length;
      var pipes = (title.match(/\|/g) || []).length;
      var colons = (title.match(/[:：]/g) || []).length;
      var dashes = (title.match(/\s[—–-]\s/g) || []).length;
      var total = brackets + pipes + colons + dashes;
      var got, status, detail;
      if (total === 1) { got = 10; status = 'pass'; detail = 'One clear structure mark (bracket, colon, pipe or dash) separates the hook from the detail.'; }
      else if (total === 0) { got = 5; status = 'partial'; detail = 'No brackets or separators — nothing separates the hook from the detail.'; }
      else if (total === 2) { got = 8; status = 'partial'; detail = 'Two separators — fine if intentional, just check it still reads cleanly.'; }
      else { got = 3; status = 'partial'; detail = total + ' separators — the title looks cluttered.'; }
      checks.push({
        id: 'structure', name: 'Structure', max: 10, got: got, status: status, detail: detail,
        tip: 'Use one bracket or colon to tuck the detail away: “7 Thumbnail Mistakes (Fix #3 Today)”.'
      });
    })();

    /* 6. ALL CAPS control — 10 points */
    (function () {
      var words = title.split(/\s+/).filter(Boolean);
      var capsWords = words.filter(function (w) {
        var letters = w.replace(/[^A-Za-z]/g, '');
        return letters.length >= 3 && letters === letters.toUpperCase();
      });
      var allLetters = title.replace(/[^A-Za-z]/g, '');
      var capsLetters = capsWords.join('').replace(/[^A-Za-z]/g, '');
      var ratio = allLetters.length ? capsLetters.length / allLetters.length : 0;
      var got, status, detail;
      if (capsWords.length <= 1) { got = 10; status = 'pass'; detail = capsWords.length ? 'One ALL-CAPS word — fine for emphasis or an acronym (' + capsWords.map(escapeHtml).join(', ') + ').' : 'No shouting — normal capitalization throughout.'; }
      else if (capsWords.length === 2 && ratio <= 0.4) { got = 6; status = 'partial'; detail = 'Two ALL-CAPS words (' + capsWords.map(escapeHtml).join(', ') + ') — keep at most one for emphasis.'; }
      else { got = 2; status = 'fail'; detail = capsWords.length + ' ALL-CAPS words — it reads like shouting and lowers trust.'; }
      checks.push({
        id: 'caps', name: 'ALL CAPS control', max: 10, got: got, status: status, detail: detail,
        tip: 'Keep at most one ALL-CAPS word (acronyms like AI or GPT are fine).'
      });
    })();

    /* 7. Repeated words — 10 points */
    (function () {
      var tokens = title.toLowerCase().split(/\s+/).map(function (w) {
        return w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');
      }).filter(Boolean);
      var counts = {};
      tokens.forEach(function (t) {
        if (!t || STOP.has(t)) return;
        counts[t] = (counts[t] || 0) + 1;
      });
      var dups = Object.keys(counts).filter(function (k) { return counts[k] > 1; });
      var got, status, detail;
      if (dups.length === 0) { got = 10; status = 'pass'; detail = 'No repeated content words.'; }
      else if (dups.length === 1) { got = 6; status = 'partial'; detail = 'Repeated word: “' + escapeHtml(dups[0]) + '”.'; }
      else { got = 2; status = 'fail'; detail = 'Repeated words: ' + dups.map(function (d) { return '“' + escapeHtml(d) + '”'; }).join(', ') + '.'; }
      checks.push({
        id: 'repeat', name: 'No repetition', max: 10, got: got, status: status, detail: detail,
        tip: 'Cut repeated words — every word in a short title should earn its place.'
      });
    })();

    /* 8. Clean style — 5 points */
    (function () {
      var punctCount = (title.match(/[!?]/g) || []).length;
      var repeated = /[!?]{2,}|\.{3,}/.test(title);
      var emoji = (title.match(/\p{Extended_Pictographic}/gu) || []).length;
      var got, status, detail;
      if (punctCount <= 1 && !repeated && emoji <= 2) { got = 5; status = 'pass'; detail = 'Clean punctuation' + (emoji ? ' and a light touch of emoji.' : '.'); }
      else if (punctCount <= 2 && !repeated && emoji <= 3) { got = 3; status = 'partial'; detail = 'Slightly busy punctuation or emoji.'; }
      else { got = 0; status = 'fail'; detail = 'Heavy punctuation or too many emoji — it reads like spam.'; }
      checks.push({
        id: 'clean', name: 'Clean style', max: 5, got: got, status: status, detail: detail,
        tip: 'Use at most one “!” or “?” and no emoji spam.'
      });
    })();

    var score = checks.reduce(function (a, c) { return a + c.got; }, 0);
    return { score: score, checks: checks, capsWords: null };
  }

  function trimTo(title, max) {
    if (cpLen(title) <= max) return title;
    var cut = title.slice(0, max);
    var sp = cut.lastIndexOf(' ');
    if (sp > max * 0.6) cut = cut.slice(0, sp);
    return cut.replace(/[\s,;:–—-]+$/, '').trim();
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function gradeFor(score) {
    if (score >= 80) return { label: 'Strong title', note: 'Solid on every rule. Now check it against your thumbnail — the title and the image should not repeat each other.', ring: 'var(--good)', bar: 'var(--good)' };
    if (score >= 60) return { label: 'Decent — a few quick fixes', note: 'Work through the fixes on the right and re-score.', ring: 'var(--accent)', bar: 'var(--accent)' };
    if (score >= 40) return { label: 'Needs work', note: 'Several basic signals are missing. Try the suggestions on the right before publishing.', ring: 'var(--warn)', bar: 'var(--warn)' };
    return { label: 'Weak', note: 'Rewrite the hook first: a number plus a curiosity word, in the first 5–6 words.', ring: 'var(--bad)', bar: 'var(--bad)' };
  }

  function statusBadge(status) {
    if (status === 'pass') return '<span class="badge badge-good">Pass</span>';
    if (status === 'partial') return '<span class="badge badge-warn">Partly</span>';
    return '<span class="badge badge-bad">Miss</span>';
  }

  function renderPreviews(title) {
    var text = title || PV_PLACEHOLDER;
    $$('[data-pvtitle]').forEach(function (el) { el.textContent = text; });
  }

  function renderTruncation(title) {
    truncList.innerHTML = '';
    if (!title) {
      truncList.innerHTML = '<li><span class="trunc-what">Truncation preview</span><span class="trunc-meta">Type a title to see where mobile and desktop feeds cut it off.</span></li>';
      return;
    }
    var configs = [
      { key: 'mobile', label: 'Mobile (~45 chars)', lines: 2 },
      { key: 'desktop', label: 'Desktop (~60 chars)', lines: 2 }
    ];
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
        '<span class="trunc-meta">' + meta + '</span>' + badge;
      truncList.appendChild(li);
    });
  }

  function deShout(title) {
    return title.split(/\s+/).map(function (w, i) {
      if (i === 0) return w;
      var letters = w.replace(/[^A-Za-z]/g, '');
      if (letters.length >= 3 && letters === letters.toUpperCase() && !ACRONYMS.has(letters)) {
        return w.replace(/[A-Za-z]+/, function (m) {
          return m.charAt(0).toUpperCase() + m.slice(1).toLowerCase();
        });
      }
      return w;
    }).join(' ');
  }

  function render() {
    var title = getTitle();
    var L = cpLen(title);

    // char counter
    charCount.textContent = L + ' / 100 characters';
    if (!title) {
      charBadge.innerHTML = '';
    } else if (L <= 60) {
      charBadge.innerHTML = '<span class="badge badge-good">Good length</span>';
    } else if (L <= 70) {
      charBadge.innerHTML = '<span class="badge badge-warn">May clip on mobile</span>';
    } else {
      charBadge.innerHTML = '<span class="badge badge-bad">Clipped in most feeds</span>';
    }

    renderPreviews(title);
    renderTruncation(title);

    if (!title) {
      scoreDial.style.setProperty('--pct', '0');
      scoreDial.style.setProperty('--ring', 'var(--border-strong)');
      scoreNum.innerHTML = '—<small> / 100</small>';
      scoreVerdict.textContent = 'Waiting for a title';
      scoreNote.textContent = 'Type or paste a title to get a heuristic score out of 100 and concrete fixes.';
      checkEmpty.hidden = false;
      checkList.hidden = true;
      fixEmpty.hidden = false;
      fixList.hidden = true;
      fixSuggestion.hidden = true;
      return;
    }

    var res = evaluate(title);
    var grade = gradeFor(res.score);

    scoreDial.style.setProperty('--pct', String(res.score));
    scoreDial.style.setProperty('--ring', grade.ring);
    scoreNum.innerHTML = res.score + '<small> / 100</small>';
    scoreVerdict.textContent = grade.label;
    scoreNote.textContent = grade.note;

    // checks
    checkEmpty.hidden = true;
    checkList.hidden = false;
    var html = '';
    res.checks.forEach(function (c) {
      html +=
        '<li class="check-item">' +
        '<div class="check-main">' +
        '<div class="check-name">' + c.name + ' <span class="check-pts">' + c.got + '/' + c.max + '</span></div>' +
        '<div class="check-detail">' + c.detail + '</div>' +
        '</div>' +
        statusBadge(c.status) +
        '</li>';
    });
    checkList.innerHTML = html;

    // fixes
    var tips = res.checks.filter(function (c) { return c.status !== 'pass'; });
    if (tips.length === 0) {
      fixEmpty.hidden = false;
      fixList.hidden = true;
    } else {
      fixEmpty.hidden = true;
      fixList.hidden = false;
      fixList.innerHTML = tips.map(function (c) {
        return '<li><strong>' + c.name + ':</strong> ' + escapeHtml(c.tip) + '</li>';
      }).join('');
    }

    // dynamic suggestions
    var sug = [];
    if (L > 60) {
      sug.push({ label: 'Trimmed to 60 characters', text: trimTo(title, 60) });
    }
    var capsWords = title.split(/\s+/).filter(function (w) {
      var letters = w.replace(/[^A-Za-z]/g, '');
      return letters.length >= 3 && letters === letters.toUpperCase() && !ACRONYMS.has(letters);
    });
    if (capsWords.length >= 2) {
      sug.push({ label: 'CALMER CAPITALIZATION', text: deShout(title) });
    }
    if (sug.length === 0) {
      fixSuggestion.hidden = true;
    } else {
      fixSuggestion.hidden = false;
      fixSuggestion.innerHTML = sug.map(function (s) {
        return '<div class="fix-suggestion"><span>' + s.label + '</span>' + escapeHtml(s.text) + '</div>';
      }).join('');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  titleInput.addEventListener('input', render);

  $$('input[name="titleFeedTheme"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (radio.checked) previewStack.classList.toggle('feed--dark', radio.value === 'dark');
    });
  });

  if (exampleGood) {
    exampleGood.addEventListener('click', function () {
      titleInput.value = '7 Thumbnail Mistakes That Kill Your CTR (Fix #3 Today)';
      render();
    });
  }
  if (exampleWeak) {
    exampleWeak.addEventListener('click', function () {
      titleInput.value = 'MY NEW VIDEO PLEASE WATCH IT NOW !!!';
      render();
    });
  }

  render();

  window.ClipmintTitleChecker = {
    evaluate: function (t) { return evaluate(t); },
    setTitle: function (t) { titleInput.value = t; render(); }
  };
})();
