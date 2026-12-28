/* Clipmint — Shorts Script & Caption Formatter (client-side only). */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ */
  /* Language rules for keeping lines readable                           */
  /* ------------------------------------------------------------------ */

  var KO_PARTICLES = ['은', '는', '이', '가', '을', '를', '에', '의', '도', '와', '과', '로', '으로', '만', '에서', '까지', '부터', '보다', '처럼', '에게', '한테', '께', '이나', '나', '이란', '란'];
  var KO_CONJ = ['그리고', '그러나', '하지만', '그런데', '근데', '그래서', '그러니까', '또는', '및', '혹시', '아니면', '따라서', '또한', '게다가', '그렇지만', '그러면', '그럼', '왜냐하면'];
  var EN_BAD = new Set([
    'and', 'but', 'or', 'nor', 'so', 'yet', 'for', 'because', 'although', 'though', 'while',
    'whereas', 'if', 'than', 'that', 'which', 'who', 'whom', 'whose', 'where', 'when',
    'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'about', 'into', 'over', 'after',
    'before', 'between', 'through', 'during', 'without', 'within', 'under', 'above',
    'across', 'against', 'along', 'among', 'around', 'behind', 'below', 'beneath', 'beside',
    'beyond', 'near', 'off', 'onto', 'out', 'outside', 'past', 'per', 'since', 'till',
    'toward', 'towards', 'until', 'up', 'upon', 'via', 'a', 'an', 'the', 'is', 'are', 'was',
    'were', 'be', 'been', 'being', 'has', 'have', 'had', 'do', 'does', 'did', 'will',
    'would', 'can', 'could', 'shall', 'should', 'may', 'might', 'must', 'not', 'no'
  ]);

  function isBadStarter(token) {
    var clean = token.replace(/^[\s"'“”‘’(\[]+/, '').replace(/[\s"'“”‘’.,!?;:)\]]+$/, '');
    if (!clean) return false;
    if (KO_PARTICLES.indexOf(clean) !== -1) return true;
    if (KO_CONJ.indexOf(clean) !== -1) return true;
    return EN_BAD.has(clean.toLowerCase());
  }

  var HANGUL_RE = /[\uAC00-\uD7A3]/g;
  var LATIN_WORD_RE = /[A-Za-z]+(?:'[A-Za-z]+)?/g;

  function countHangul(s) {
    var m = s.match(HANGUL_RE);
    return m ? m.length : 0;
  }

  function countLatinWords(s) {
    var m = s.match(LATIN_WORD_RE);
    return m ? m.length : 0;
  }

  function isKoreanScript(text) {
    var hangul = countHangul(text);
    var latinChars = (text.match(/[A-Za-z]/g) || []).length;
    return hangul >= 10 && hangul >= latinChars * 0.5;
  }

  /* ------------------------------------------------------------------ */
  /* Parsing and wrapping                                                */
  /* ------------------------------------------------------------------ */

  function splitSentences(text) {
    var normalized = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim();
    if (!normalized) return [];
    var out = [];
    normalized.split('\n').forEach(function (para) {
      var p = para.trim();
      if (!p) return;
      // Sentence end punctuation followed by whitespace (simple heuristic; decimals like 3.5 stay intact)
      var parts = p.split(/(?<=[.!?。！？…])\s+/);
      parts.forEach(function (s) {
        s = s.trim();
        if (s) out.push(s);
      });
    });
    return out;
  }

  function wrapSentence(sentence, maxChars) {
    var words = sentence.split(/\s+/).filter(Boolean);
    var lines = [];
    var cur = [];
    var curLen = 0;
    var prevented = 0;
    var overlong = 0;

    words.forEach(function (w) {
      if (cur.length === 0) {
        cur = [w];
        curLen = w.length;
        if (w.length > maxChars) overlong++;
        return;
      }
      var extra = 1 + w.length;
      if (curLen + extra <= maxChars) {
        cur.push(w);
        curLen += extra;
        return;
      }
      // Natural break would put w on the next line.
      if (isBadStarter(w)) {
        if (curLen + extra <= maxChars + 4) {
          // small grace overflow keeps the conjunction/particle attached
          cur.push(w);
          curLen += extra;
          prevented++;
          return;
        }
        if (cur.length > 1) {
          var moved = cur.pop();
          curLen = cur.join(' ').length;
          lines.push(cur.join(' '));
          cur = [moved, w];
          curLen = moved.length + 1 + w.length;
          prevented++;
          return;
        }
        cur.push(w);
        curLen += extra;
        prevented++;
        return;
      }
      lines.push(cur.join(' '));
      cur = [w];
      curLen = w.length;
      if (w.length > maxChars) overlong++;
    });

    if (cur.length) lines.push(cur.join(' '));
    return { lines: lines, prevented: prevented, overlong: overlong };
  }

  /* ------------------------------------------------------------------ */
  /* Timing                                                              */
  /* ------------------------------------------------------------------ */

  function unitWeight(str, korean) {
    if (korean) {
      return countHangul(str) + countLatinWords(str) * 1.4;
    }
    return str.split(/\s+/).filter(Boolean).length;
  }

  function buildBlocks(text, maxChars, wpm) {
    var korean = isKoreanScript(text);
    var sentences = splitSentences(text);
    var blocks = [];
    var prevented = 0;
    var overlong = 0;

    sentences.forEach(function (sent) {
      var res = wrapSentence(sent, maxChars);
      prevented += res.prevented;
      overlong += res.overlong;
      res.lines.forEach(function (line, idx) {
        blocks.push({ text: line, weight: unitWeight(line, korean), sentenceStart: idx === 0 });
      });
    });

    var totalWeight = 0;
    blocks.forEach(function (b) { totalWeight += b.weight; });
    if (totalWeight <= 0) totalWeight = 1;

    // Units per minute: words per minute for English; syllables per minute (~1.4 per word) for Korean.
    var ratePerMin = wpm * (korean ? 1.4 : 1);
    var duration = totalWeight * 60 / ratePerMin;

    var acc = 0;
    blocks.forEach(function (b) {
      b.start = duration * acc / totalWeight;
      acc += b.weight;
      b.end = duration * acc / totalWeight;
    });

    // Only breaks inside a sentence are awkward — a sentence may of course begin
    // with words like "Do" or "But".
    var issues = [];
    blocks.forEach(function (b, i) {
      if (b.sentenceStart) return;
      var first = b.text.split(/\s+/)[0] || '';
      if (isBadStarter(first)) issues.push({ index: i + 1, word: first, text: b.text });
    });

    return {
      blocks: blocks,
      sentences: sentences,
      korean: korean,
      totalWeight: totalWeight,
      duration: duration,
      prevented: prevented,
      overlong: overlong,
      issues: issues,
      ratePerMin: ratePerMin
    };
  }

  /* ------------------------------------------------------------------ */
  /* Formatting                                                          */
  /* ------------------------------------------------------------------ */

  function pad(n, len) {
    var s = String(n);
    while (s.length < (len || 2)) s = '0' + s;
    return s;
  }

  function fmtSrtTime(sec) {
    var ms = Math.max(0, Math.round(sec * 1000));
    var h = Math.floor(ms / 3600000); ms -= h * 3600000;
    var m = Math.floor(ms / 60000); ms -= m * 60000;
    var s = Math.floor(ms / 1000); ms -= s * 1000;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + ',' + pad(ms, 3);
  }

  function fmtShortTime(sec) {
    var tenths = Math.round(sec * 10);
    var m = Math.floor(tenths / 600);
    var s = (tenths % 600) / 10;
    return m + ':' + pad(Math.floor(s), 2) + '.' + Math.floor((s % 1) * 10);
  }

  function fmtDuration(sec) {
    if (sec <= 0) return '0:00';
    var total = Math.round(sec);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + pad(s, 2);
  }

  function buildSrt(blocks) {
    return blocks.map(function (b, i) {
      return (i + 1) + '\n' + fmtSrtTime(b.start) + ' --> ' + fmtSrtTime(b.end) + '\n' + b.text;
    }).join('\n\n') + '\n';
  }

  /* ------------------------------------------------------------------ */
  /* DOM                                                                 */
  /* ------------------------------------------------------------------ */

  var scriptInput = $('#scriptInput');
  var maxCharsInput = $('#maxChars');
  var maxCharsVal = $('#maxCharsVal');
  var wpmRadios = $$('input[name="wpm"]');
  var statWords = $('#statWords');
  var statChars = $('#statChars');
  var statDuration = $('#statDuration');
  var statBlocks = $('#statBlocks');
  var limitChip = $('#limitChip');
  var hookText = $('#hookText');
  var hookMeta = $('#hookMeta');
  var hookBadge = $('#hookBadge');
  var breakSummary = $('#breakSummary');
  var breakBadge = $('#breakBadge');
  var breakDetail = $('#breakDetail');
  var captionEmpty = $('#captionEmpty');
  var captionWrap = $('#captionWrap');
  var captionList = $('#captionList');
  var srtPreview = $('#srtPreview');
  var copyBtn = $('#copyBtn');
  var downloadBtn = $('#downloadBtn');
  var sampleBtn = $('#sampleBtn');
  var clearBtn = $('#clearBtn');
  var toast = $('#toast');
  var estimateNote = $('#estimateNote');

  var current = { srt: '', blocks: [] };

  function selectedWpm() {
    for (var i = 0; i < wpmRadios.length; i++) {
      if (wpmRadios[i].checked) return Number(wpmRadios[i].value);
    }
    return 150;
  }

  function toastMsg(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastMsg._t);
    toastMsg._t = setTimeout(function () {
      toast.classList.remove('is-on');
    }, 1800);
  }

  function render() {
    var text = scriptInput.value || '';
    var wpm = selectedWpm();
    var maxChars = Number(maxCharsInput.value) || 22;
    maxCharsVal.textContent = String(maxChars);

    var trimmed = text.trim();
    var words = trimmed ? trimmed.split(/\s+/) : [];
    var blockCount;

    if (!trimmed) {
      statWords.textContent = '0';
      statChars.textContent = '0';
      statDuration.textContent = '0:00';
      statBlocks.textContent = '0';
      limitChip.innerHTML = '<span class="badge">Waiting for a script</span>';
      hookText.textContent = 'Your first sentence shows up here as the hook.';
      hookMeta.textContent = 'Aim to state the payoff within the first 1.5 seconds.';
      hookBadge.innerHTML = '';
      breakBadge.innerHTML = '';
      breakSummary.textContent = 'Line-break check runs automatically.';
      breakDetail.innerHTML = '';
      captionEmpty.hidden = false;
      captionWrap.hidden = true;
      copyBtn.disabled = true;
      downloadBtn.disabled = true;
      current = { srt: '', blocks: [] };
      if (estimateNote) estimateNote.style.display = '';
      return;
    }

    var res = buildBlocks(trimmed, maxChars, wpm);
    var srt = buildSrt(res.blocks);
    current = { srt: srt, blocks: res.blocks };

    // Stats
    var charCount = Array.from(trimmed.replace(/\s+/g, ' ')).length;
    blockCount = res.blocks.length;
    statWords.textContent = words.length.toLocaleString('en-US');
    statChars.textContent = charCount.toLocaleString('en-US');
    statDuration.textContent = fmtDuration(res.duration);
    statBlocks.textContent = String(blockCount);

    // Length vs Shorts limits
    var d = res.duration;
    if (d <= 60) {
      limitChip.innerHTML = '<span class="badge badge-good">Within 60 s</span> <span class="muted">' + fmtDuration(60 - d) + ' of headroom in the classic Shorts length</span>';
    } else if (d <= 180) {
      var excess = Math.max(1, Math.round((d - 60) * wpm / 60));
      limitChip.innerHTML = '<span class="badge badge-warn">Over 60 s by ' + fmtDuration(d - 60) + '</span> <span class="muted">Allowed (Shorts go up to 3 min), or cut about ' + excess + ' words to fit 60 s</span>';
    } else {
      var excess3 = Math.max(1, Math.round((d - 180) * wpm / 60));
      limitChip.innerHTML = '<span class="badge badge-bad">Over 3 minutes</span> <span class="muted">Too long for Shorts (3-minute max) — cut about ' + excess3 + ' words</span>';
    }

    // Hook
    var firstSentence = res.sentences[0] || '';
    var hookWeight = unitWeight(firstSentence, res.korean);
    var hookDur = hookWeight * 60 / res.ratePerMin;
    var wordsIn15 = Math.max(1, Math.round((res.korean ? wpm * 1.4 : wpm) * 1.5 / 60));
    var firstWords = trimmed.split(/\s+/).slice(0, wordsIn15).join(' ');
    hookText.textContent = '“' + firstSentence + '”';

    var hookStatus;
    if (hookDur <= 1.6) {
      hookStatus = '<span class="badge badge-good">Tight hook</span>';
    } else if (hookDur <= 2.8) {
      hookStatus = '<span class="badge badge-warn">Slightly long</span>';
    } else {
      hookStatus = '<span class="badge badge-bad">Long hook</span>';
    }
    hookBadge.innerHTML = hookStatus;
    hookMeta.innerHTML =
      'Runs about <strong>' + hookDur.toFixed(1) + ' s</strong> at ' + wpm + ' WPM. ' +
      'The first 1.5 s is roughly the first ' + wordsIn15 + ' word' + (wordsIn15 === 1 ? '' : 's') +
      ': “' + escapeHtml(firstWords) + '”.';

    // Line-break check
    var fixedNote = res.prevented > 0
      ? res.prevented + ' awkward line break' + (res.prevented === 1 ? '' : 's') + ' avoided'
      : 'no awkward breaks needed fixing';
    var overNote = res.overlong > 0
      ? ' · ' + res.overlong + ' word' + (res.overlong === 1 ? '' : 's') + ' longer than ' + maxChars + ' chars kept on one line'
      : '';
    if (res.issues.length === 0) {
      breakBadge.innerHTML = '<span class="badge badge-good">Clean</span>';
      breakSummary.textContent = 'No line starts with a conjunction, preposition or particle (' + fixedNote + overNote + ').';
      breakDetail.innerHTML = '';
    } else {
      breakBadge.innerHTML = '<span class="badge badge-warn">' + res.issues.length + ' to review</span>';
      breakSummary.textContent = fixedNote + overNote + '. A few lines still start with a weak word:';
      breakDetail.innerHTML = '<ul class="fix-list">' + res.issues.slice(0, 8).map(function (it) {
        return '<li><strong>Line ' + it.index + ':</strong> starts with “' + escapeHtml(it.word) + '” — “' + escapeHtml(it.text) + '”</li>';
      }).join('') + '</ul>';
    }

    if (estimateNote) {
      estimateNote.innerHTML = res.korean
        ? 'Korean script detected: timing uses Korean syllable rate (≈ ' + (wpm * 1.4).toFixed(0) + ' syllables/min at ' + wpm + ' WPM). Word count is space-separated words (eojeol).'
        : 'Timing assumes a steady ' + wpm + ' words-per-minute read with no pauses. Numbers, B-roll and on-screen text will change real timing — treat it as a first pass.';
    }

    // Caption blocks
    captionEmpty.hidden = true;
    captionWrap.hidden = false;
    var maxShow = 24;
    var html = '';
    res.blocks.slice(0, maxShow).forEach(function (b, i) {
      html +=
        '<li class="caption-block">' +
        '<span class="caption-idx">' + (i + 1) + '</span>' +
        '<span class="caption-text">' + escapeHtml(b.text) + '</span>' +
        '<span class="caption-time">' + fmtShortTime(b.start) + ' → ' + fmtShortTime(b.end) + '</span>' +
        '</li>';
    });
    if (res.blocks.length > maxShow) {
      html += '<li class="caption-block"><span class="caption-idx">…</span><span class="caption-text">' +
        (res.blocks.length - maxShow) + ' more blocks — the full list is in the .srt download.</span></li>';
    }
    captionList.innerHTML = html;

    srtPreview.textContent = previewSrt(res.blocks, 8);
    copyBtn.disabled = false;
    downloadBtn.disabled = false;
  }

  function previewSrt(blocks, maxBlocks) {
    var slice = blocks.slice(0, maxBlocks);
    var s = buildSrt(slice);
    if (blocks.length > maxBlocks) {
      s += '\n… ' + (blocks.length - maxBlocks) + ' more blocks in the downloaded file';
    }
    return s;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------ */
  /* Copy + download                                                     */
  /* ------------------------------------------------------------------ */

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function copySrt() {
    if (!current.srt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(current.srt).then(function () {
        toastMsg('SRT copied to clipboard');
      }).catch(function () {
        toastMsg(fallbackCopy(current.srt) ? 'SRT copied to clipboard' : 'Copy failed — select the preview text instead');
      });
    } else {
      toastMsg(fallbackCopy(current.srt) ? 'SRT copied to clipboard' : 'Copy failed — select the preview text instead');
    }
  }

  function downloadSrt() {
    if (!current.srt) return;
    var blob = new Blob([current.srt], { type: 'application/x-subrip;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'shorts-captions.srt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toastMsg('shorts-captions.srt downloaded');
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  var debounceTimer = null;
  scriptInput.addEventListener('input', function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 80);
  });
  maxCharsInput.addEventListener('input', render);
  wpmRadios.forEach(function (r) { r.addEventListener('change', render); });

  copyBtn.addEventListener('click', copySrt);
  downloadBtn.addEventListener('click', downloadSrt);
  clearBtn.addEventListener('click', function () {
    scriptInput.value = '';
    render();
    scriptInput.focus();
  });
  sampleBtn.addEventListener('click', function () {
    scriptInput.value =
      'Most creators lose viewers in the first two seconds. Here is the fix. ' +
      'Stop starting your Shorts with a long intro. Open with the result, then explain how you got there. ' +
      'Keep one idea per video and cut every sentence that does not push the story forward. ' +
      'Do this for seven days and compare your average view duration.';
    render();
  });

  render();

  window.ClipmintCaptions = {
    render: render,
    getState: function () {
      return {
        blocks: current.blocks.length,
        srt: current.srt,
        duration: current.blocks.length ? current.blocks[current.blocks.length - 1].end : 0
      };
    }
  };
})();
