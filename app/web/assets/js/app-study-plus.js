// StudyOnTV Phase 1 kid UI extensions: per-question countdown timer, selectable study levels, and Star Wallet exchange (strict ES5)
(function () {
  'use strict';
  var app = window.SOTVApp;
  var $ = app.$;
  var state = app.state;
  var rt = app.rt;
  var T = function (k, p) { return window.SOTV_T ? window.SOTV_T(k, p) : k; };
  var qTimerHandle = null;
  var qTimerDeadline = 0;
  var qTimerNonce = '';

  function escHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stopQuestionTimer() {
    if (qTimerHandle) {
      window.clearInterval(qTimerHandle);
      qTimerHandle = null;
    }
    qTimerDeadline = 0;
    qTimerNonce = '';
    var el = $('qTimer');
    if (el) { el.style.display = 'none'; el.className = 'quiz-tag quiz-timer'; el.textContent = ''; }
  }

  function updateQuestionTimerView() {
    var el = $('qTimer');
    if (!el || !qTimerDeadline) return;
    if (state.screen !== 'quiz' || !state.round || state.feedback || state.busy || rt.pagePaused || document.hidden) return;
    if (state.round.nonce !== qTimerNonce) { stopQuestionTimer(); return; }
    var leftMs = qTimerDeadline - Date.now();
    var leftSec = Math.max(0, Math.ceil(leftMs / 1000));
    el.style.display = '';
    el.textContent = T('quiz.timerSec', { seconds: leftSec });
    el.className = 'quiz-tag quiz-timer' + (leftSec <= 10 ? ' is-urgent' : '');
    if (leftMs <= 0) {
      var round = state.round;
      stopQuestionTimer();
      submitTimeout(round);
    }
  }

  function startQuestionTimer() {
    stopQuestionTimer();
    var round = state.round;
    if (!round || round.studyPhase === 'memorize' || state.feedback) return;
    var limit = +(round.questionTimeLimitSec || (state.config && state.config.questionTimeLimitSec) || 0);
    if (!(limit >= 10)) return;
    qTimerNonce = round.nonce || '';
    qTimerDeadline = Date.now() + limit * 1000;
    updateQuestionTimerView();
    qTimerHandle = window.setInterval(updateQuestionTimerView, 250);
  }

  function submitTimeout(round) {
    if (!round || state.busy || state.feedback || state.screen !== 'quiz') return;
    state.busy = true;
    app.request('/api/quiz/answer', { roundId: round.id, nonce: round.nonce, timedOut: true, selections: [], text: '', drawing: '' }, function (error, result) {
      if (state.screen !== 'quiz' || !state.round || state.round.id !== round.id || state.round.nonce !== round.nonce) return;
      state.busy = false;
      if (error) { app.toast(error); return; }
      if (result.blocked) { app.lock(result.blocked); return; }
      if (result.status) state.learning = result.status;
      if (result.study) state.study = result.study;
      if (result.finished) app.clearRound();
      else if (result.next && result.next.nonce) app.saveRound(result.next);
      app.pill();
      if (app.showFeedback) app.showFeedback(result, round.question);
    });
  }

  function renderStarBar() {
    var box = $('hubStars');
    if (!box) return;
    var stars = state.stars || {};
    var balance = +stars.balance || 0;
    var enabled = !!stars.starRewardEnabled;
    if (!enabled && balance <= 0) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    var mps = +stars.minutesPerStar || 5;
    var dailyLeft = stars.dailyRemainingMinutes != null ? +stars.dailyRemainingMinutes : 999;
    var limitOn = stars.dailyLimitEnabled !== false;
    var canRedeem = balance >= 1 && (!limitOn || dailyLeft >= mps);
    var stamp = balance + ':' + mps + ':' + dailyLeft + ':' + (canRedeem ? 1 : 0) + ':' + document.documentElement.lang;
    if (box.getAttribute('data-stamp') === stamp) { box.style.display = ''; return; }
    box.setAttribute('data-stamp', stamp);
    box.style.display = '';

    var html = '<div class="stars-summary"><span class="stars-badge">&#9733; ' + T('stars.balance', { count: balance }) + '</span>' +
      '<span class="stars-rate">' + T('stars.rateHint', { minutes: mps }) + '</span></div><div class="stars-actions">';
    var steps = [1, 2, 5];
    var added = 0;
    for (var i = 0; i < steps.length; i++) {
      var n = steps[i];
      var mins = n * mps;
      if (balance >= n && (!limitOn || mins <= dailyLeft)) {
        html += '<button class="btn btn-ghost focusable stars-btn" data-action="exchange-stars" data-stars="' + n + '">' +
          T('stars.exchangeBtn', { stars: n, minutes: mins }) + '</button>';
        added++;
      }
    }
    if (!added) {
      html += '<span class="stars-muted">' + T(balance < 1 ? 'stars.needMore' : 'stars.dailyFull') + '</span>';
    }
    html += '</div>';
    box.innerHTML = html;
  }

  function renderStudyLevels() {
    var box = $('hubLevels');
    if (!box) return;
    var data = state.studyLevels || {};
    if (data.enabled === false) { box.style.display = 'none'; box.innerHTML = ''; return; }
    var rawLevels = Array.isArray(data.levels) ? data.levels : [];
    var items = [];
    for (var i = 0; i < rawLevels.length; i++) {
      var lv = rawLevels[i];
      if (lv && lv.enabled !== false && (+lv.availableCount || 0) > 0) items.push(lv);
    }
    var wrongOn = data.wrongReviewEnabled !== false;
    var wrongCount = +data.wrongCount || 0;
    var wrongMin = +data.wrongReviewMinCount || 3;
    if (!items.length && !(wrongOn && wrongCount > 0)) {
      box.style.display = 'none'; box.innerHTML = ''; return;
    }
    var stamp = JSON.stringify(items.map(function (x) { return [x.id, x.name, x.availableCount, x.effectiveQuestionCount, x.effectiveTimeLimitSec]; })) +
      '|' + wrongOn + ':' + wrongCount + ':' + wrongMin + ':' + document.documentElement.lang;
    if (box.getAttribute('data-stamp') === stamp) { box.style.display = ''; return; }
    box.setAttribute('data-stamp', stamp);
    box.style.display = '';

    var html = '<div class="levels-title">' + T('levels.pickerTitle') + '</div><div class="levels-row">';
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var meta = T('levels.metaCount', { count: item.effectiveQuestionCount || 5 });
      if (item.effectiveTimeLimitSec > 0) meta += ' · ' + item.effectiveTimeLimitSec + 's';
      html += '<button class="level-chip focusable" data-action="start-level" data-level-id="' + escHtml(item.id) + '">' +
        '<span class="level-chip-name">' + escHtml(item.name) + '</span>' +
        '<span class="level-chip-meta">' + escHtml(meta) + '</span></button>';
    }
    if (wrongOn && wrongCount > 0) {
      var wName = data.wrongReviewName || T('levels.wrongReviewDefault');
      var wMeta = T('levels.wrongCount', { count: wrongCount, min: wrongMin });
      html += '<button class="level-chip is-wrong focusable" data-action="start-level" data-level-id="wrong-review">' +
        '<span class="level-chip-name">' + escHtml(wName) + '</span>' +
        '<span class="level-chip-meta">' + escHtml(wMeta) + '</span></button>';
    }
    html += '</div>';
    box.innerHTML = html;
  }

  function exchangeStars(starsCount) {
    if (state.busy || !(starsCount >= 1)) return;
    state.busy = true;
    var reqId = 'ex_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
    app.request('/api/stars/exchange', { stars: starsCount, requestId: reqId }, function (error, result) {
      state.busy = false;
      if (error) { app.toast(error); return; }
      if (result && result.status) state.learning = result.status;
      if (result && result.ledger) {
        state.stars = state.stars || {};
        state.stars.balance = result.ledger.balance;
        if (result.dailyRemainingMinutes != null) state.stars.dailyRemainingMinutes = result.dailyRemainingMinutes;
      }
      app.toast(T('stars.exchangedToast', { stars: starsCount, minutes: (result && result.grantedMinutes) || 0 }));
      app.loadState(function () {
        if (state.screen === 'hub') { renderStarBar(); app.focusDefault(); }
      });
    });
  }

  function handleStudyPlusAction(action, el) {
    if (action === 'start-level') {
      var id = el.getAttribute('data-level-id') || '';
      if (id) app.start({ studyLevelId: id });
      return true;
    }
    if (action === 'exchange-stars') {
      var count = parseInt(el.getAttribute('data-stars') || '0', 10);
      exchangeStars(count);
      return true;
    }
    return false;
  }

  function formatResultExtra(result) {
    var parts = [];
    if (result && result.earnedStars > 0) {
      parts.push(T('stars.earnedResult', { stars: result.earnedStars, balance: result.starBalance || 0 }));
    }
    if (result && result.penaltyMinutes > 0) {
      parts.push(T('feedback.netScoreDetail', {
        gross: Math.round((result.grossMinutes || 0) * 10) / 10,
        penalty: Math.round((result.penaltyMinutes || 0) * 10) / 10,
        net: Math.round((result.netMinutes || 0) * 10) / 10
      }));
    }
    return parts.join(' · ');
  }

  app.startQuestionTimer = startQuestionTimer;
  app.stopQuestionTimer = stopQuestionTimer;
  app.renderStarBar = renderStarBar;
  app.renderStudyLevels = renderStudyLevels;
  app.handleStudyPlusAction = handleStudyPlusAction;
  app.formatResultExtra = formatResultExtra;
})();
