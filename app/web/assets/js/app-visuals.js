// StudyOnTV Kid Visuals, Avatars, Mascot Reactions, Positive Lock Cards & Hoai My Offline Clips (strict ES5)
(function () {
  'use strict';
  var app = window.SOTVApp;
  var $ = app.$;
  var state = app.state;
  var T = function (k, p) { return window.SOTV_T ? window.SOTV_T(k, p) : k; };

  var VALID_AVATARS = ['cloud', 'cat', 'dog', 'panda', 'bunny', 'dino', 'owl', 'fox', 'koala', 'astronaut', 'unicorn', 'dolphin', 'robot'];
  var webAudio = null;
  var webQueue = [];
  var webTimer = null;
  var clipDoneCb = null;
  var webRate = 1.0;

  var HUB_ICONS = {
    due: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#E3F2FD"/><circle cx="24" cy="25" r="13" fill="#FFFFFF" stroke="#2F67E0" stroke-width="2.6"/><path d="M24 17v8l5.5 3.5M18 10h12" fill="none" stroke="#2F67E0" stroke-width="2.6" stroke-linecap="round"/></svg>',
    wrong: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#FFF0E5"/><rect x="13" y="11" width="22" height="26" rx="4" fill="#FFFFFF" stroke="#E8833A" stroke-width="2.6"/><path d="M18 19h12M18 25h9M18 31h6" fill="none" stroke="#E8833A" stroke-width="2.6" stroke-linecap="round"/></svg>',
    quiz: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#E0F5EC"/><path d="M24 10l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L24 30l-7.9 4.4 1.7-8.9-6.6-6.2 9-1.1z" fill="#F5C243" stroke="#2C6E69" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    memorize: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#F3E8FF"/><rect x="11" y="15" width="22" height="19" rx="4" fill="#FFFFFF" stroke="#7E62AC" stroke-width="2.4"/><rect x="16" y="12" width="21" height="19" rx="4" fill="#FFFFFF" stroke="#7E62AC" stroke-width="2.4"/><path d="M21 19h11M21 24h8" fill="none" stroke="#7E62AC" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };

  function avatarIdOf() {
    var id = (state.config && state.config.avatarId) || 'cloud';
    return VALID_AVATARS.indexOf(id) >= 0 ? id : 'cloud';
  }

  function avatarSrc(id) {
    var clean = VALID_AVATARS.indexOf(id) >= 0 ? id : avatarIdOf();
    return 'assets/img/avatars/' + clean + '.svg';
  }

  function voiceEnabled() {
    return !(state.config && state.config.voiceFeedbackEnabled === false);
  }

  function finishClips() {
    var cb = clipDoneCb;
    clipDoneCb = null;
    if (cb) cb();
  }

  window.__sotvClipsDone = function () { finishClips(); };

  function stopClips() {
    webQueue = [];
    clipDoneCb = null;
    webRate = 1.0;
    if (webTimer) { window.clearTimeout(webTimer); webTimer = null; }
    if (webAudio) {
      try { webAudio.onended = null; webAudio.onerror = null; webAudio.pause(); webAudio.currentTime = 0; } catch (e) {}
      webAudio = null;
    }
    if (window.SOTVNative && typeof window.SOTVNative.stopClips === 'function') {
      try { window.SOTVNative.stopClips(); } catch (e) {}
    }
  }

  function playNextWebClip() {
    if (!webQueue.length) { webTimer = window.setTimeout(finishClips, 30); return; }
    var clip = webQueue.shift();
    if (clip.indexOf('tts:') === 0) {
      var txt = clip.slice(4);
      if (window.speechSynthesis && txt) {
        try {
          var u = new SpeechSynthesisUtterance(txt);
          u.lang = 'vi-VN';
          u.rate = 0.92 * webRate;
          u.onend = function () { webTimer = window.setTimeout(playNextWebClip, 40); };
          u.onerror = function () { webTimer = window.setTimeout(playNextWebClip, 40); };
          window.speechSynthesis.speak(u);
          return;
        } catch (e) {}
      }
      webTimer = window.setTimeout(playNextWebClip, 120);
      return;
    }
    try {
      var a = new Audio('assets/audio/clips/' + clip + '.mp3');
      a.playbackRate = webRate || 1.0;
      webAudio = a;
      var done = false;
      var next = function (delay) {
        if (done) return;
        done = true;
        if (webAudio === a) webAudio = null;
        webTimer = window.setTimeout(playNextWebClip, delay);
      };
      a.onended = function () { next(25); };
      a.onerror = function () { next(25); };
      var p = a.play();
      if (p && p.catch) p.catch(function () { next(220); });
    } catch (e) {
      webTimer = window.setTimeout(playNextWebClip, 30);
    }
  }

  function playClips(list, onDone, rate, force) {
    stopClips();
    var clean = [];
    for (var i = 0; i < (list || []).length; i++) {
      if (list[i]) clean.push(String(list[i]));
    }
    if ((!force && !voiceEnabled()) || !clean.length) {
      if (onDone) webTimer = window.setTimeout(onDone, 350);
      return;
    }
    clipDoneCb = onDone || null;
    webRate = rate || 1.0;
    if (window.SOTVNative && typeof window.SOTVNative.playClips === 'function') {
      try {
        window.SOTVNative.playClips(clean.join(','), webRate);
        return;
      } catch (e) {}
    }
    webQueue = clean.slice();
    playNextWebClip();
  }

  function applyAvatar() {
    var av = $('hubAvatar');
    if (!av) return;
    var id = avatarIdOf();
    var stamp = 'av:' + id;
    if (av.getAttribute('data-stamp') !== stamp) {
      av.setAttribute('data-stamp', stamp);
      av.innerHTML = '<img class="avatar-img" src="' + avatarSrc(id) + '" alt="">';
    }
    av.style.display = '';
  }

  function enhanceHubCards() {
    applyAvatar();
    var grid = $('hubGrid');
    if (grid) {
      var cards = grid.querySelectorAll('.hub-card');
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var focus = card.getAttribute('data-focus') || '';
        if (!HUB_ICONS[focus] || card.querySelector('.hub-card-icon')) continue;
        var span = document.createElement('span');
        span.className = 'hub-card-icon';
        span.setAttribute('aria-hidden', 'true');
        span.innerHTML = HUB_ICONS[focus];
        card.insertBefore(span, card.firstChild);
      }
    }
    renderEarlyBar();
  }

  function renderEarlyBar() {
    var bar = $('hubEarlyBar');
    if (!bar) return;
    var stamp = 'early:' + document.documentElement.lang;
    if (bar.getAttribute('data-stamp') === stamp) { bar.style.display = ''; return; }
    bar.setAttribute('data-stamp', stamp);
    bar.style.display = '';
    var modes = [
      ['dem', T('early.modeCount'), 'assets/img/topics/meo.webp'],
      ['chu', T('early.modeLetters'), 'assets/img/letters/a.webp'],
      ['van', T('early.modeSpell'), 'assets/img/letters/b.webp'],
      ['so', T('early.modeNumbers'), 'assets/img/topics/clock-60m.svg']
    ];
    var html = '<div class="early-bar-title">' + T('early.barTitle') + '</div><div class="early-bar-row">';
    for (var i = 0; i < modes.length; i++) {
      html += '<button class="early-chip focusable" data-action="early-start" data-mode="' + modes[i][0] + '">' +
        '<img class="early-chip-img" src="' + modes[i][2] + '" alt="">' +
        '<span class="early-chip-name">' + modes[i][1] + '</span></button>';
    }
    html += '</div>';
    bar.innerHTML = html;
  }

  function spawnConfetti() {
    if (app.isTv && app.isTv()) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var layer = document.createElement('div');
    layer.className = 'confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    var colors = ['#F5C243', '#2C6E69', '#E8833A', '#4A90D9', '#E87FA0', '#6BBF59'];
    for (var i = 0; i < 18; i++) {
      var p = document.createElement('span');
      p.className = 'confetti-dot';
      p.style.left = (8 + (i * 5) % 86) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = ((i % 6) * 0.08) + 's';
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1900);
  }

  function onAnswerVisualFeedback(result) {
    var fb = $('qFeedback');
    if (!fb) return;
    var old = fb.querySelector('.fb-mascot');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var right = !!(result && result.correct);
    var mascot = document.createElement('img');
    mascot.className = 'fb-mascot ' + (right ? 'anim-hop' : 'anim-pop');
    mascot.src = right ? 'assets/img/ui/sao.svg' : avatarSrc();
    mascot.alt = '';
    fb.insertBefore(mascot, fb.firstChild);
    if (voiceEnabled() && !(state.speech && state.speech.autoRead)) {
      playClips([right ? 'ui_dung_roi' : 'ui_thu_lai']);
    }
    var streak = (result && result.next && result.next.streak) || (result && result.streak) || 0;
    if (right && streak >= 3) spawnConfetti();
  }

  function onRoundResultVisual(opts) {
    var fig = $('resultFigure');
    if (!fig) return;
    if (opts && opts.passed) {
      var badge = document.createElement('img');
      badge.className = 'result-star-badge anim-spin-slow';
      badge.src = 'assets/img/ui/sao.svg';
      badge.alt = '';
      fig.insertBefore(badge, fig.firstChild);
      spawnConfetti();
      playClips(['ui_con_gioi_lam']);
    }
  }

  function renderLockVisual(reason) {
    var fig = $('resultFigure');
    if (!fig) return;
    fig.innerHTML = '';
    if (reason === 'quota' || reason === 'rounds' || reason === 'schedule' || reason === 'rest') {
      var html = '<div class="lock-visual"><img class="lock-mascot anim-bob" src="assets/img/ui/may-ngu.svg" alt="">';
      if (reason === 'quota' || reason === 'rounds' || reason === 'schedule') {
        var cards = [
          ['assets/img/ui/xep-hinh.svg', T('lock.actBlocks')],
          ['assets/img/ui/ve-tranh.svg', T('lock.actDraw')],
          ['assets/img/ui/gia-dinh.svg', T('lock.actFamily')]
        ];
        html += '<div class="lock-activities">';
        for (var i = 0; i < cards.length; i++) {
          html += '<div class="lock-act-card"><img src="' + cards[i][0] + '" alt=""><span>' + cards[i][1] + '</span></div>';
        }
        html += '</div>';
        playClips(['ui_het_gio_ngay']);
      } else {
        playClips(['ui_nghi_mot_chut']);
      }
      html += '</div>';
      fig.innerHTML = html;
    } else if (reason === 'timeup') {
      fig.innerHTML = '<div class="lock-visual"><img class="lock-mascot anim-bob" src="' + avatarSrc() + '" alt=""></div>';
    }
  }

  function renderLevelChooser(result) {
    app.show('lock');
    if (app.isHubAvailable && app.isHubAvailable()) app.setTopNav(T('common.back'), 'back-hub');
    var fig = $('resultFigure');
    if (fig) {
      fig.innerHTML = '<div class="lock-visual"><img class="lock-mascot anim-bob" src="' + avatarSrc() + '" alt=""></div>';
    }
    $('lockTitle').textContent = T('quiz.chooseLevelTitle');
    $('lockDesc').textContent = T('quiz.chooseLevelDesc');
    $('lockDesc').style.display = '';
    $('lockNote').textContent = '';
    $('lockNote').style.display = 'none';
    var actions = $('lockActions');
    actions.className = 'lock-actions grade-picker-grid';
    actions.innerHTML = '';
    var counts = (result && result.chooseLevelCounts) || {};
    var totalAll = 0;
    var list = (result && result.chooseLevel) || [];
    for (var i = 0; i < list.length; i++) {
      var lv = list[i];
      var cnt = +counts[lv] || 0;
      totalAll += cnt;
      var btn = document.createElement('button');
      btn.className = 'btn grade-card focusable';
      btn.setAttribute('data-action', 'choose-level');
      btn.setAttribute('data-level', lv);
      var numMatch = String(lv).match(/\d+/);
      var badge = numMatch ? numMatch[0] : (i + 1);
      btn.innerHTML = '<span class="grade-card-badge">' + badge + '</span>' +
        '<span class="grade-card-name">' + lv.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>' +
        (cnt > 0 ? '<span class="grade-card-count">' + T('quiz.levelQuestionCount', { count: cnt }) + '</span>' : '');
      actions.appendChild(btn);
    }
    var allBtn = document.createElement('button');
    allBtn.className = 'btn btn-ghost grade-card is-all focusable';
    allBtn.setAttribute('data-action', 'choose-level');
    allBtn.setAttribute('data-level', '__all__');
    allBtn.innerHTML = '<span class="grade-card-badge">★</span>' +
      '<span class="grade-card-name">' + T('quiz.allLevels') + '</span>' +
      (totalAll > 0 ? '<span class="grade-card-count">' + T('quiz.levelQuestionCount', { count: totalAll }) + '</span>' : '');
    actions.appendChild(allBtn);
    var earlyModes = [
      ['dem', T('early.modeCount'), 'assets/img/topics/meo.webp'],
      ['chu', T('early.modeLetters'), 'assets/img/letters/a.webp'],
      ['van', T('early.modeSpell'), 'assets/img/letters/b.webp'],
      ['so', T('early.modeNumbers'), 'assets/img/topics/clock-60m.svg']
    ];
    var earlyBox = document.createElement('div');
    earlyBox.className = 'grade-early-section';
    var eHtml = '<div class="early-bar-title">' + T('early.barTitle') + '</div><div class="early-bar-row">';
    for (var ei = 0; ei < earlyModes.length; ei++) {
      eHtml += '<button class="early-chip focusable" data-action="early-start" data-mode="' + earlyModes[ei][0] + '">' +
        '<img class="early-chip-img" src="' + earlyModes[ei][2] + '" alt="">' +
        '<span class="early-chip-name">' + earlyModes[ei][1] + '</span></button>';
    }
    eHtml += '</div>';
    earlyBox.innerHTML = eHtml;
    actions.appendChild(earlyBox);
    app.focusDefault();
  }

  app.avatarSrc = avatarSrc;
  app.applyAvatar = applyAvatar;
  app.enhanceHubCards = enhanceHubCards;
  app.playClips = playClips;
  app.stopClips = stopClips;
  app.spawnConfetti = spawnConfetti;
  app.onAnswerVisualFeedback = onAnswerVisualFeedback;
  app.onRoundResultVisual = onRoundResultVisual;
  app.renderLockVisual = renderLockVisual;
  app.renderLevelChooser = renderLevelChooser;
})();
