// StudyOnTV Early Learning Mode (Preschool - Grade 1): Counting Ten-Frame, 29 Vietnamese Letters, Spelling & Numbers (strict ES5)
(function () {
  'use strict';
  var app = window.SOTVApp;
  var $ = app.$;
  var state = app.state;
  var T = function (k, p) { return window.SOTV_T ? window.SOTV_T(k, p) : k; };

  var ALPHABET = ['A', 'Ă', 'Â', 'B', 'C', 'D', 'Đ', 'E', 'Ê', 'G', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'Ô', 'Ơ', 'P', 'Q', 'R', 'S', 'T', 'U', 'Ư', 'V', 'X', 'Y'];
  var LETTER_CODE = {
    'A': 'A', 'Ă': 'AW', 'Â': 'AA', 'B': 'B', 'C': 'C', 'D': 'D', 'Đ': 'DD',
    'E': 'E', 'Ê': 'EE', 'G': 'G', 'H': 'H', 'I': 'I', 'K': 'K', 'L': 'L',
    'M': 'M', 'N': 'N', 'O': 'O', 'Ô': 'OO', 'Ơ': 'OW', 'P': 'P', 'Q': 'Q',
    'R': 'R', 'S': 'S', 'T': 'T', 'U': 'U', 'Ư': 'UW', 'V': 'V', 'X': 'X', 'Y': 'Y'
  };
  var LETTER_WORDS = {
    'A': 'con cá', 'Ă': 'con rắn', 'Â': 'cái ấm', 'B': 'ba lô', 'C': 'cái ca', 'D': 'đôi dép', 'Đ': 'đèn lồng',
    'E': 'em bé', 'Ê': 'búp bê', 'G': 'gà trống', 'H': 'hoa hồng', 'I': 'bút chì', 'K': 'cái kèn', 'L': 'chiếc lá',
    'M': 'mèo con', 'N': 'nón lá', 'O': 'con ong', 'Ô': 'hộp sữa', 'Ơ': 'lá cờ', 'P': 'phố phường', 'Q': 'cái quạt',
    'R': 'cái rổ', 'S': 'chim sẻ', 'T': 'tàu thủy', 'U': 'quả su su', 'Ư': 'bức thư', 'V': 'vẽ tranh', 'X': 'xe đạp', 'Y': 'đôi giày'
  };
  var CONFUSE = [['A', 'Ă', 'Â'], ['O', 'Ô', 'Ơ', 'Q', 'C'], ['U', 'Ư', 'V', 'Y'], ['D', 'Đ', 'B', 'P', 'R'], ['E', 'Ê'], ['I', 'L', 'T'], ['M', 'N', 'H'], ['C', 'G', 'O'], ['K', 'X'], ['S', 'G']];
  var COUNT_ITEMS = [
    ['oto', 'chiếc ô tô'], ['xe_buyt', 'chiếc xe buýt'], ['xe_dap', 'chiếc xe đạp'], ['may_bay', 'chiếc máy bay'],
    ['thuyen', 'chiếc thuyền'], ['tau_hoa', 'chiếc tàu hỏa'], ['tao', 'quả táo'], ['chuoi', 'quả chuối'],
    ['cam', 'quả cam'], ['nho', 'chùm nho'], ['dua_hau', 'miếng dưa hấu'], ['dau_tay', 'quả dâu tây'],
    ['cho', 'con chó'], ['meo', 'con mèo'], ['ga', 'con gà'], ['vit', 'con vịt'],
    ['ca', 'con cá'], ['heo', 'con heo'], ['set', 'đám mây sét'], ['anh_nang', 'ông mặt trời'],
    ['mat_trang', 'mặt trăng'], ['mua', 'đám mây mưa'], ['cay', 'cái cây'], ['nha', 'ngôi nhà']
  ];
  var ONSETS = ['ngh', 'ng', 'gh', 'gi', 'nh', 'ph', 'th', 'tr', 'ch', 'kh', 'qu', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x'];
  var TONES = { '\u0300': 'huyền', '\u0301': 'sắc', '\u0303': 'ngã', '\u0309': 'hỏi', '\u0323': 'nặng' };

  var session = null;
  var stepTimer = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) {
    var out = arr.slice(), i, j, tmp;
    for (i = out.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }
  function numClip(n) {
    var v = parseInt(n, 10);
    return (!isNaN(v) && v >= 0 && v <= 100) ? 'num_' + v : 'tts:' + n;
  }
  function topicImgSrc(artKey) {
    return 'assets/img/topics/' + artKey.replace(/_/g, '-') + '.webp';
  }
  function letterImgSrc(ch) {
    return 'assets/img/letters/' + (LETTER_CODE[ch] || 'A').toLowerCase() + '.webp';
  }
  function baseLetter(ch) {
    try { return ch.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').toUpperCase(); }
    catch (e) { return ch.toUpperCase(); }
  }
  function wordHtml(letter) {
    var w = LETTER_WORDS[letter] || '';
    if (!w) return '';
    var chars = w.split(''), out = [];
    for (var i = 0; i < chars.length; i++) {
      out.push(baseLetter(chars[i]) === letter ? '<span class="early-hi">' + esc(chars[i]) + '</span>' : esc(chars[i]));
    }
    return '<div class="early-word">' + out.join('') + '</div>';
  }
  function spellParts(word) {
    var syls = word.toLowerCase().split(' '), out = [];
    for (var i = 0; i < syls.length; i++) {
      var syl = syls[i], d = syl, tone = '';
      try { d = syl.normalize('NFD'); } catch (e) {}
      for (var m in TONES) if (TONES.hasOwnProperty(m) && d.indexOf(m) >= 0) tone = TONES[m];
      var base = d.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '');
      try { base = base.normalize('NFC'); } catch (e) {}
      var on = '';
      for (var j = 0; j < ONSETS.length; j++) {
        if (base.indexOf(ONSETS[j]) === 0 && base.length > ONSETS[j].length) { on = ONSETS[j]; break; }
      }
      out.push({ syl: syl, on: on, rime: base.slice(on.length), tone: tone });
    }
    return out;
  }
  function letterDistractors(ch) {
    var near = [], i, j;
    for (i = 0; i < CONFUSE.length; i++) {
      if (CONFUSE[i].indexOf(ch) >= 0) {
        for (j = 0; j < CONFUSE[i].length; j++) {
          if (CONFUSE[i][j] !== ch && near.indexOf(CONFUSE[i][j]) < 0) near.push(CONFUSE[i][j]);
        }
      }
    }
    var out = shuffle(near).slice(0, 2);
    var rest = shuffle(ALPHABET.filter(function (x) { return x !== ch && out.indexOf(x) < 0; }));
    while (out.length < 2 && rest.length) out.push(rest.shift());
    return out;
  }
  function buildRound(mode) {
    var count = 6, qs = [], i;
    if (mode === 'dem') {
      var items = shuffle(COUNT_ITEMS), lastN = 0;
      for (i = 0; i < count; i++) {
        var it = items[i % items.length], n;
        do { n = rnd(1, 10); } while (n === lastN);
        lastN = n;
        var d = [n - 1, n + 1, n - 2, n + 2].filter(function (x) { return x >= 1 && x <= 10; }).slice(0, 2);
        qs.push({ mode: 'dem', count: n, art: it[0], label: it[1], answer: String(n), options: shuffle([String(n)].concat(d.map(String))) });
      }
    } else if (mode === 'chu') {
      var letters = shuffle(ALPHABET);
      for (i = 0; i < count; i++) {
        var ch = letters[i % letters.length];
        qs.push({ mode: 'chu', letter: ch, answer: ch, options: shuffle([ch].concat(letterDistractors(ch))) });
      }
    } else if (mode === 'van') {
      var vLetters = shuffle(ALPHABET);
      for (i = 0; i < count; i++) {
        var vl = vLetters[i % vLetters.length];
        qs.push({ mode: 'van', letter: vl, word: LETTER_WORDS[vl] || '' });
      }
    } else {
      var used = {};
      for (i = 0; i < count; i++) {
        var num, tries = 0;
        do { num = rnd(1, 30); tries++; } while (used[num] && tries < 25);
        used[num] = 1;
        qs.push({ mode: 'so', target: String(num) });
      }
    }
    return qs;
  }
  function countPositions(n) {
    var P = {
      1: [[50, 50]],
      2: [[32, 50], [68, 50]],
      3: [[22, 50], [50, 50], [78, 50]],
      4: [[35, 28], [65, 28], [35, 72], [65, 72]],
      5: [[24, 26], [76, 26], [50, 50], [24, 74], [76, 74]],
      6: [[25, 28], [50, 28], [75, 28], [25, 72], [50, 72], [75, 72]]
    };
    if (P[n]) return P[n];
    var out = [];
    for (var i = 0; i < n; i++) out.push([12 + (i % 5) * 19, i < 5 ? 28 : 72]);
    return out;
  }
  function speakCurrent(withSample, force) {
    if (!session || !app.playClips) return;
    var q = session.qs[session.i];
    if (!q) return;
    if (q.mode === 'dem') {
      app.playClips(['dem_' + q.art], null, 1.0, force);
    } else if (q.mode === 'chu') {
      app.playClips(['prompt_chu', 'chu_word_' + (LETTER_CODE[q.letter] || 'A')], null, 1.0, force);
    } else if (q.mode === 'van') {
      var vc = LETTER_CODE[q.letter] || 'A';
      app.playClips(withSample ? ['van_' + vc] : ['prompt_van'], null, 1.0, force);
    } else {
      app.playClips(withSample ? ['prompt_so', numClip(q.target)] : ['prompt_so'], null, 1.0, force);
    }
  }
  function renderCurrent() {
    var root = $('earlyWrap');
    if (!root || !session) return;
    var q = session.qs[session.i];
    if (!q) { finishEarly(); return; }
    var dots = '';
    for (var i = 0; i < session.qs.length; i++) {
      dots += '<span class="early-dot' + (i < session.i ? ' done' : i === session.i ? ' cur' : '') + '"></span>';
    }
    var promptText = q.mode === 'dem'
      ? T('early.promptCount', { item: q.label })
      : q.mode === 'chu' ? T('early.promptLetter')
      : q.mode === 'van' ? T('early.promptSpell')
      : T('early.promptNumber');

    var cardHtml = '';
    if (q.mode === 'dem') {
      var pos = countPositions(q.count), frame = '', items = '';
      if (q.count > 6) {
        for (var f = 0; f < 10; f++) {
          frame += '<span class="early-cell" style="left:' + (12 + (f % 5) * 19) + '%;top:' + (f < 5 ? 28 : 72) + '%"></span>';
        }
      }
      for (var k = 0; k < pos.length; k++) {
        items += '<span class="early-cnt-item anim-pop" style="left:' + pos[k][0] + '%;top:' + pos[k][1] + '%;animation-delay:' + (0.08 * k).toFixed(2) + 's">' +
          '<span class="early-cnt-badge">' + (k + 1) + '</span>' +
          '<img class="early-cnt-pic" src="' + topicImgSrc(q.art) + '" alt=""></span>';
      }
      cardHtml = '<div class="early-board early-count-board">' + frame + items + '</div><div class="early-sublabel">' + esc(q.label) + '</div>';
    } else if (q.mode === 'chu') {
      cardHtml = '<div class="early-board early-letter-board">' +
        '<div class="early-big-glyph">' + esc(q.letter) + '</div>' +
        '<div class="early-letter-side"><img class="early-letter-pic" src="' + letterImgSrc(q.letter) + '" alt="">' + wordHtml(q.letter) + '</div></div>';
    } else if (q.mode === 'van') {
      var parts = spellParts(q.word), cols = '';
      for (var p = 0; p < parts.length; p++) {
        var pt = parts[p];
        cols += '<div class="early-syl-col"><div class="early-tiles">' +
          (pt.on ? '<span class="early-tile">' + esc(pt.on) + '</span>' : '') +
          '<span class="early-tile">' + esc(pt.rime) + '</span></div>' +
          '<div class="early-tone">' + (pt.tone ? T('early.tonePrefix', { tone: pt.tone }) : '&nbsp;') + '</div>' +
          '<div class="early-syl">' + esc(pt.syl) + '</div></div>';
      }
      cardHtml = '<div class="early-board early-spell-board"><img class="early-letter-pic" src="' + letterImgSrc(q.letter) + '" alt=""><div class="early-syl-row">' + cols + '</div></div>';
    } else {
      cardHtml = '<div class="early-board early-num-board"><div class="early-big-glyph">' + esc(q.target) + '</div></div>';
    }

    var optsHtml = '';
    if (q.mode === 'dem' || q.mode === 'chu') {
      for (var oi = 0; oi < q.options.length; oi++) {
        optsHtml += '<button class="btn early-opt focusable" data-action="early-answer" data-val="' + esc(q.options[oi]) + '">' + esc(q.options[oi]) + '</button>';
      }
    } else {
      optsHtml = '<button class="btn btn-primary early-read-btn focusable" data-action="early-read-ok">' + T('early.readOk') + '</button>' +
        '<button class="btn btn-ghost early-read-btn focusable" data-action="early-read-help">' + T('early.readHelp') + '</button>';
    }

    root.innerHTML =
      '<div class="early-head"><div class="early-head-left"><img class="early-mascot" src="' + (app.avatarSrc ? app.avatarSrc() : 'assets/img/avatars/cloud.svg') + '" alt="">' +
      '<h1 class="early-prompt">' + esc(promptText) + '</h1></div><div class="early-dots">' + dots + '</div></div>' +
      '<div class="early-center">' + cardHtml + '</div>' +
      '<div class="early-foot"><div class="early-tools">' +
        '<button class="btn btn-ghost focusable" data-action="early-speak">' + T('early.listenAgain') + '</button>' +
        '<button class="btn btn-ghost focusable" data-action="early-skip">' + T('early.skip') + '</button>' +
        '<span class="early-msg" id="earlyMsg" role="status">' + esc(session.msg || '') + '</span></div>' +
      '<div class="early-opts">' + optsHtml + '</div></div>';
    app.focusDefault();
    speakCurrent(false, false);
  }

  function advance() {
    if (!session) return;
    session.busy = false;
    session.i++;
    session.msg = '';
    session.attempts = 0;
    if (session.i >= session.qs.length) finishEarly();
    else renderCurrent();
  }

  function finishEarly() {
    var mode = session ? session.mode : 'dem';
    var done = session ? session.correct : 0;
    var total = session ? session.qs.length : 0;
    session = null;
    app.showRoundResult({ title: T('early.doneTitle'), desc: T('early.doneDesc'), done: done, total: total, passed: true, minutes: 0 });
    $('lockActions').innerHTML =
      '<button class="btn btn-primary focusable" data-action="early-start" data-mode="' + esc(mode) + '">' + T('early.playAgain') + '</button>' +
      '<button class="btn btn-ghost focusable" data-action="back-hub">' + T('common.backHub') + '</button>';
    app.focusDefault();
  }

  function answerChoice(val, btn) {
    if (!session || session.busy) return;
    var q = session.qs[session.i];
    if (!q) return;
    var msgEl = $('earlyMsg');
    if (val === q.answer) {
      session.busy = true;
      if (session.attempts === 0) session.correct++;
      if (msgEl) msgEl.textContent = T('early.rightMsg');
      if (btn) btn.className += ' is-right anim-hop';
      if (q.mode === 'dem') {
        var nodes = document.querySelectorAll('#earlyWrap .early-cnt-item');
        var step = function (idx) {
          if (!session || session.qs[session.i] !== q) return;
          if (idx < nodes.length) {
            nodes[idx].className += ' is-hl';
            app.playClips([numClip(idx + 1)], function () { step(idx + 1); }, 1.25, false);
          } else {
            app.playClips(['ui_dung_roi', numClip(q.count), 'item_' + q.art], advance, 1.0, false);
          }
        };
        stepTimer = window.setTimeout(function () { step(0); }, 180);
      } else {
        app.playClips(['ui_dung_roi', 'chu_word_' + (LETTER_CODE[q.letter] || 'A')], advance, 1.0, false);
      }
    } else {
      session.attempts++;
      if (msgEl) msgEl.textContent = T('early.tryAgainMsg');
      app.playClips(['ui_thu_lai'], null, 1.0, false);
      if (session.attempts >= 2) {
        var allOpts = document.querySelectorAll('#earlyWrap [data-action="early-answer"]');
        for (var i = 0; i < allOpts.length; i++) {
          if (allOpts[i].getAttribute('data-val') === q.answer) allOpts[i].className += ' is-hint';
        }
      }
    }
  }

  function finishRead(selfDone) {
    if (!session || session.busy) return;
    var q = session.qs[session.i];
    if (!q) return;
    session.busy = true;
    var msgEl = $('earlyMsg');
    if (selfDone) {
      session.correct++;
      if (msgEl) msgEl.textContent = T('early.rightMsg');
      var okClip = q.mode === 'so' ? numClip(q.target) : ('word_' + (LETTER_CODE[q.letter] || 'A'));
      app.playClips(['ui_dung_roi', okClip], advance, 1.0, false);
    } else {
      if (msgEl) msgEl.textContent = T('early.helpMsg');
      var helpClip = q.mode === 'so' ? numClip(q.target) : ('van_' + (LETTER_CODE[q.letter] || 'A'));
      app.playClips(['ui_ba_me_giup', helpClip], advance, 1.0, false);
    }
  }

  function startEarly(mode) {
    if (stepTimer) { window.clearTimeout(stepTimer); stepTimer = null; }
    if (app.stopClips) app.stopClips();
    if (app.stopQuestionTimer) app.stopQuestionTimer();
    session = { mode: mode || 'dem', qs: buildRound(mode || 'dem'), i: 0, correct: 0, attempts: 0, busy: false, msg: '' };
    app.show('early');
    app.setTopNav(T('common.back'), 'back-hub');
    renderCurrent();
  }

  function handleEarlyAction(action, el) {
    if (action === 'early-start') {
      startEarly(el.getAttribute('data-mode') || 'dem');
      return true;
    }
    if (action === 'early-answer') {
      answerChoice(el.getAttribute('data-val') || '', el);
      return true;
    }
    if (action === 'early-read-ok') { finishRead(true); return true; }
    if (action === 'early-read-help') { finishRead(false); return true; }
    if (action === 'early-speak') { if (session && !session.busy) speakCurrent(true, true); return true; }
    if (action === 'early-skip') {
      if (stepTimer) { window.clearTimeout(stepTimer); stepTimer = null; }
      if (app.stopClips) app.stopClips();
      advance();
      return true;
    }
    return false;
  }

  app.startEarly = startEarly;
  app.handleEarlyAction = handleEarlyAction;
})();
