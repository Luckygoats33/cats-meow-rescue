/* Cat Bingo — classic 5x5 number bingo for Cat's Meow Cat Rescue. */
(function () {
  'use strict';

  var BEST_KEY = 'cmcr-cat-bingo-best';
  var SOUND_KEY = 'cmcr-cat-bingo-sound';
  var LETTERS = ['B', 'I', 'N', 'G', 'O'];
  var RANGES = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
  var LINES = (function () {
    var lines = [];
    var r, c, row, col;
    for (r = 0; r < 5; r++) {
      row = [];
      for (c = 0; c < 5; c++) row.push(r * 5 + c);
      lines.push({ name: 'a row', cells: row });
    }
    for (c = 0; c < 5; c++) {
      col = [];
      for (r = 0; r < 5; r++) col.push(r * 5 + c);
      lines.push({ name: 'a column', cells: col });
    }
    lines.push({ name: 'a diagonal', cells: [0, 6, 12, 18, 24] });
    lines.push({ name: 'a diagonal', cells: [4, 8, 12, 16, 20] });
    return lines;
  })();

  var cardEl, callBtn, newBtn, againBtn, autoBtn, soundBtn, speedEl, callNowEl, callsEl, recentEl, bestEl, hintEl, liveEl, winPanel, winCallsEl;
  var ballEl, ballLetterEl, ballNumEl, startEl, startNumEl, nextEl, ringEl, ringValueEl;
  var card = [];
  var marked = [];
  var called = [];
  var calledSet = {};
  var won = false;
  var winLine = null;
  var best = 0;
  var focusIdx = 0;
  var hintTimer = 0;
  var soundOn = true;
  var autoPlaying = false;
  var autoSpeed = 5000;
  var autoTimer = 0;
  var speechWaiters = [];
  var speechBusy = false;
  var speechToken = 0;
  var speechWatch = 0;
  var chosenVoice = null;
  var audioCtx = null;
  var audioUnlocked = false;
  var lastSpeech = '';
  var startActive = false;
  var startStep = 0;
  var startTimer = 0;
  var startMode = '';
  var startSkipBtn = null;
  var nextActive = false;
  var nextFrozen = false;
  var nextEndsAt = 0;
  var nextLeftMs = 0;
  var nextRaf = 0;
  var nextShownSec = -1;
  var pausedSpeed = 0;
  var RING = 2 * Math.PI * 54;

  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (err) { return null; }
  }
  function storageSet(key, val) {
    try { localStorage.setItem(key, val); } catch (err) { /* private mode */ }
  }

  function shuffle(list) {
    var arr = list.slice();
    var i, j, tmp;
    for (i = arr.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function letterFor(n) {
    if (n <= 15) return 'B';
    if (n <= 30) return 'I';
    if (n <= 45) return 'N';
    if (n <= 60) return 'G';
    return 'O';
  }

  function callText(n) {
    return letterFor(n) + ' ' + n;
  }

  function speechText(n) {
    return letterFor(n) + '... ' + n;
  }

  function ballClass(n) {
    return 'is-' + letterFor(n).toLowerCase();
  }

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(function () { liveEl.textContent = text; }, 30);
  }

  function speechApi() {
    try { return window.speechSynthesis || null; } catch (err) { return null; }
  }

  function voiceScore(voice) {
    var lang = String(voice && voice.lang || '').toLowerCase();
    var local = voice && voice.localService ? 2 : 0;
    if (lang === 'en-us' || lang.indexOf('en-us') === 0) return 40 + local;
    if (lang === 'en-gb' || lang.indexOf('en-gb') === 0) return 30 + local;
    if (lang.indexOf('en') === 0) return 10 + local;
    return 0;
  }

  function pickVoice() {
    var synth = speechApi();
    var voices, i, bestVoice = null, bestScore = 0, score;
    if (!synth || typeof synth.getVoices !== 'function') {
      chosenVoice = null;
      return;
    }
    try { voices = synth.getVoices() || []; } catch (err) { voices = []; }
    for (i = 0; i < voices.length; i++) {
      score = voiceScore(voices[i]);
      if (score > bestScore) {
        bestScore = score;
        bestVoice = voices[i];
      }
    }
    chosenVoice = bestVoice;
  }

  function speechAvailable() {
    var synth = speechApi();
    return !!(synth && typeof synth.speak === 'function' && typeof window.SpeechSynthesisUtterance === 'function');
  }

  function voiceWillSpeak() {
    return soundOn && speechAvailable();
  }

  function flushSpeechWaiters() {
    var waiters = speechWaiters.slice();
    var i;
    speechWaiters = [];
    speechBusy = false;
    if (speechWatch) {
      window.clearTimeout(speechWatch);
      speechWatch = 0;
    }
    for (i = 0; i < waiters.length; i++) waiters[i]();
  }

  function whenSpeechDone(cb) {
    if (!speechBusy) {
      cb();
      return;
    }
    speechWaiters.push(cb);
  }

  function cancelSpeech(resumeWaiters) {
    var synth = speechApi();
    speechToken += 1;
    lastSpeech = '';
    if (synth && typeof synth.cancel === 'function') {
      try { synth.cancel(); } catch (err) { /* speech unavailable */ }
    }
    if (resumeWaiters) flushSpeechWaiters();
    else {
      speechWaiters = [];
      speechBusy = false;
      if (speechWatch) {
        window.clearTimeout(speechWatch);
        speechWatch = 0;
      }
    }
  }

  function unlockAudio() {
    var Ctx;
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = audioCtx || new Ctx();
        if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      }
    } catch (err) { /* audio optional */ }
    pickVoice();
  }

  function playPop() {
    var osc, gain, now;
    if (!soundOn) return;
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      now = audioCtx.currentTime;
      osc = audioCtx.createOscillator();
      gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (err) { /* pop is optional */ }
  }

  function playTick(soft) {
    var osc, gain, now;
    if (!soundOn) return;
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      now = audioCtx.currentTime;
      osc = audioCtx.createOscillator();
      gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(soft ? 660 : 880, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(soft ? 0.05 : 0.12, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (soft ? 0.08 : 0.12));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (err) { /* tick is optional */ }
  }

  function speakText(text) {
    var synth = speechApi();
    var utter, token;
    if (!voiceWillSpeak()) return false;
    cancelSpeech(false);
    token = speechToken;
    try {
      utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = (chosenVoice && chosenVoice.lang) || 'en-US';
      utter.rate = 1;
      if (chosenVoice) {
        try { utter.voice = chosenVoice; } catch (err) { /* keep the default voice */ }
      }
      lastSpeech = utter.text;
      speechBusy = true;
      utter.onend = utter.onerror = function () {
        if (token !== speechToken) return;
        flushSpeechWaiters();
      };
      synth.speak(utter);
      speechWatch = window.setTimeout(function () {
        if (token !== speechToken) return;
        flushSpeechWaiters();
      }, 4000);
      return true;
    } catch (err) {
      flushSpeechWaiters();
      return false;
    }
  }

  function speakCall(n) {
    var synth = speechApi();
    var utter, token;
    lastSpeech = '';
    if (!voiceWillSpeak()) {
      flushSpeechWaiters();
      return false;
    }
    cancelSpeech(false);
    token = speechToken;
    try {
      utter = new window.SpeechSynthesisUtterance(speechText(n));
      utter.lang = (chosenVoice && chosenVoice.lang) || 'en-US';
      utter.rate = 0.95;
      utter.pitch = 1;
      if (chosenVoice) {
        try { utter.voice = chosenVoice; } catch (err) { /* keep the default voice */ }
      }
      lastSpeech = utter.text;
      speechBusy = true;
      utter.onend = utter.onerror = function () {
        if (token !== speechToken) return;
        flushSpeechWaiters();
      };
      synth.speak(utter);
      speechWatch = window.setTimeout(function () {
        if (token !== speechToken) return;
        flushSpeechWaiters();
      }, 8000);
      return true;
    } catch (err) {
      flushSpeechWaiters();
      return false;
    }
  }

  function rangeList(min, max) {
    var list = [];
    var n;
    for (n = min; n <= max; n++) list.push(n);
    return list;
  }

  function dealCard() {
    var col, picks, row, idx;
    card = [];
    marked = [];
    for (col = 0; col < 5; col++) {
      picks = shuffle(rangeList(RANGES[col][0], RANGES[col][1])).slice(0, 5);
      for (row = 0; row < 5; row++) {
        idx = row * 5 + col;
        if (idx === 12) {
          card[idx] = { free: true, n: 0, letter: 'N' };
          marked[idx] = true;
        } else {
          card[idx] = { free: false, n: picks[row], letter: LETTERS[col] };
          marked[idx] = false;
        }
      }
    }
    called = [];
    calledSet = {};
    won = false;
    winLine = null;
  }

  function cardNumbersLeft() {
    var left = [];
    var i;
    for (i = 0; i < card.length; i++) {
      if (!card[i].free && !calledSet[card[i].n]) left.push(card[i].n);
    }
    return left;
  }

  function otherNumbersLeft() {
    var onCard = {};
    var left = [];
    var i, n;
    for (i = 0; i < card.length; i++) {
      if (!card[i].free) onCard[card[i].n] = true;
    }
    for (n = 1; n <= 75; n++) {
      if (!calledSet[n] && !onCard[n]) left.push(n);
    }
    return left;
  }

  function drawNumber() {
    var onCard = cardNumbersLeft();
    var others = otherNumbersLeft();
    var pool;
    if (onCard.length && (!others.length || Math.random() < 0.78)) pool = onCard;
    else pool = others.length ? others : onCard;
    if (!pool.length) return 0;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function cellReady(idx) {
    return !!marked[idx] && (card[idx].free || !!calledSet[card[idx].n]);
  }

  function findWin() {
    var i, line, c;
    for (i = 0; i < LINES.length; i++) {
      line = LINES[i];
      for (c = 0; c < line.cells.length; c++) {
        if (!cellReady(line.cells[c])) break;
      }
      if (c === line.cells.length) return line;
    }
    return null;
  }

  function maybeWin() {
    if (won) return;
    winLine = findWin();
    if (winLine) showWin(winLine);
  }

  function cellLabel(idx) {
    var sq = card[idx];
    var bits;
    if (sq.free) return 'Free square, marked';
    bits = sq.letter + ' ' + sq.n;
    if (marked[idx]) bits += ', marked';
    else bits += ', not marked';
    if (calledSet[sq.n]) bits += ', called';
    else bits += ', not called yet';
    return bits;
  }

  function renderCard() {
    var html = '';
    var idx, sq;
    for (idx = 0; idx < 25; idx++) {
      sq = card[idx];
      html += '<button type="button" class="cb-cell' + (sq.free ? ' is-free is-marked' : '') + '" data-idx="' + idx + '" data-col="' + (idx % 5) + '" data-row="' + Math.floor(idx / 5) + '" tabindex="' + (idx === focusIdx ? '0' : '-1') + '" aria-label="' + cellLabel(idx) + '" aria-pressed="' + (sq.free ? 'true' : 'false') + '">';
      if (sq.free) {
        html += '<img class="cb-free-logo" src="logo-cats-64.png" alt="" width="36" height="36">';
        html += '<span class="cb-num">FREE</span>';
      } else {
        html += '<img class="cb-mark" src="logo-cats-64.png" alt="" width="40" height="40">';
        html += '<span class="cb-num">' + sq.n + '</span>';
      }
      html += '</button>';
    }
    cardEl.innerHTML = html;
  }

  function refreshCard() {
    var buttons = cardEl.querySelectorAll('.cb-cell');
    var i, btn, idx, win;
    for (i = 0; i < buttons.length; i++) {
      btn = buttons[i];
      idx = parseInt(btn.getAttribute('data-idx'), 10);
      win = winLine && winLine.cells.indexOf(idx) !== -1;
      btn.classList.toggle('is-called', !card[idx].free && !!calledSet[card[idx].n] && !marked[idx]);
      btn.classList.toggle('is-marked', !!marked[idx]);
      btn.classList.toggle('is-win', !!win);
      btn.setAttribute('aria-label', cellLabel(idx));
      btn.tabIndex = idx === focusIdx ? 0 : -1;
      btn.setAttribute('aria-pressed', marked[idx] ? 'true' : 'false');
    }
  }

  function renderBall(n) {
    var letter;
    if (!ballEl) return;
    ballEl.className = 'cb-ball';
    if (!n) {
      ballEl.classList.add('is-empty');
      ballLetterEl.textContent = '';
      ballNumEl.textContent = '—';
      return;
    }
    letter = letterFor(n);
    ballEl.classList.add(ballClass(n));
    ballLetterEl.textContent = letter;
    ballNumEl.textContent = String(n);
    void ballEl.offsetWidth;
    ballEl.classList.add('is-pop');
  }

  function renderRecent() {
    var html = '';
    var i, start, n, letter;
    if (!called.length) {
      recentEl.innerHTML = '<li class="is-empty">No calls yet</li>';
      return;
    }
    start = Math.max(0, called.length - 5);
    for (i = called.length - 1; i >= start; i--) {
      n = called[i];
      letter = letterFor(n);
      html += '<li class="cb-mini-ball ' + ballClass(n) + '" aria-label="' + callText(n) + '"><span>' + letter + '</span><span>' + n + '</span></li>';
    }
    recentEl.innerHTML = html;
  }

  function updateBest() {
    bestEl.textContent = best ? ('Fewest calls to BINGO: ' + best) : 'No BINGO yet';
  }

  function updateSoundBtn() {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  }

  function updateAutoBtn() {
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', autoPlaying ? 'true' : 'false');
    autoBtn.textContent = autoPlaying ? 'Pause auto-call' : 'Play auto-call';
  }

  function updateSpeedBtns() {
    var buttons, i, speed;
    if (!speedEl) return;
    buttons = speedEl.querySelectorAll('button');
    for (i = 0; i < buttons.length; i++) {
      speed = parseInt(buttons[i].getAttribute('data-speed'), 10);
      buttons[i].setAttribute('aria-pressed', speed === autoSpeed ? 'true' : 'false');
    }
  }

  function showHint(text) {
    if (!hintEl) return;
    if (hintTimer) window.clearTimeout(hintTimer);
    hintTimer = 0;
    hintEl.hidden = !text;
    hintEl.textContent = text || '';
    if (text) {
      hintTimer = window.setTimeout(function () {
        hintEl.hidden = true;
        hintEl.textContent = '';
        hintTimer = 0;
      }, 2800);
    }
  }

  function focusCell(idx) {
    var btn;
    focusIdx = idx;
    refreshCard();
    btn = cardEl.querySelector('.cb-cell[data-idx="' + idx + '"]');
    if (btn) btn.focus();
  }

  function clearAutoTimer() {
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = 0;
    }
  }

  function stopNextLoop() {
    if (nextRaf) {
      window.cancelAnimationFrame(nextRaf);
      nextRaf = 0;
    }
  }

  function hideNextCountdown() {
    nextActive = false;
    nextFrozen = false;
    nextEndsAt = 0;
    nextLeftMs = 0;
    nextShownSec = -1;
    stopNextLoop();
    clearAutoTimer();
    if (nextEl) {
      nextEl.hidden = true;
      nextEl.textContent = '';
    }
    if (ringEl) {
      ringEl.hidden = true;
      ringEl.setAttribute('hidden', '');
      ringEl.style.display = 'none';
    }
    if (ringValueEl) {
      ringValueEl.style.strokeDasharray = String(RING);
      ringValueEl.style.strokeDashoffset = String(RING);
    }
  }

  function paintNextCountdown(leftMs) {
    var sec = Math.max(0, Math.ceil(leftMs / 1000));
    var label = 'Next ball in ' + sec;
    var progress = autoSpeed ? Math.max(0, Math.min(1, leftMs / autoSpeed)) : 0;
    if (nextEl) {
      nextEl.hidden = false;
      nextEl.textContent = label;
    }
    if (ringEl && ringValueEl) {
      ringEl.hidden = false;
      ringEl.removeAttribute('hidden');
      ringEl.style.display = '';
      ringValueEl.style.strokeDasharray = String(RING);
      ringValueEl.style.strokeDashoffset = String(RING * (1 - progress));
    }
    if (sec !== nextShownSec) {
      nextShownSec = sec;
      if (sec > 0 && sec <= 3) playTick(true);
    }
  }

  function nextLoop() {
    var left;
    nextRaf = 0;
    if (!nextActive || nextFrozen || !autoPlaying || won) return;
    left = Math.max(0, nextEndsAt - Date.now());
    nextLeftMs = left;
    paintNextCountdown(left);
    if (left <= 0) {
      hideNextCountdown();
      if (autoPlaying && !won && !document.hidden) callNext();
      return;
    }
    nextRaf = window.requestAnimationFrame(nextLoop);
  }

  function beginNextCountdown(leftMs) {
    nextActive = true;
    nextFrozen = false;
    nextLeftMs = leftMs;
    nextEndsAt = Date.now() + leftMs;
    nextShownSec = -1;
    if (ringValueEl) {
      ringValueEl.style.strokeDasharray = String(RING);
      ringValueEl.style.strokeDashoffset = '0';
    }
    paintNextCountdown(leftMs);
    stopNextLoop();
    nextRaf = window.requestAnimationFrame(nextLoop);
  }

  function freezeNextCountdown() {
    if (!nextActive || nextFrozen) return;
    nextLeftMs = Math.max(0, nextEndsAt - Date.now());
    nextFrozen = true;
    stopNextLoop();
    paintNextCountdown(nextLeftMs);
  }

  function clearStartTimer() {
    if (startTimer) {
      window.clearTimeout(startTimer);
      startTimer = 0;
    }
  }

  function hideStartCountdown() {
    startActive = false;
    startStep = 0;
    startMode = '';
    startSkipBtn = null;
    clearStartTimer();
    if (startEl) startEl.hidden = true;
  }

  function finishStartCountdown() {
    var mode = startMode;
    hideStartCountdown();
    cancelSpeech(false);
    announce('Go!');
    if (mode === 'auto') {
      autoPlaying = true;
      updateAutoBtn();
      callNext();
    } else {
      callNext();
    }
  }

  function showStartStep() {
    var labels = ['3', '2', '1', 'Go!'];
    var label;
    if (!startActive) return;
    label = labels[startStep] || 'Go!';
    if (startNumEl) startNumEl.textContent = label;
    playTick(false);
    speakText(label === 'Go!' ? 'Go' : label);
    if (startStep >= 3) {
      startTimer = window.setTimeout(finishStartCountdown, 700);
      return;
    }
    startStep += 1;
    startTimer = window.setTimeout(showStartStep, 1000);
  }

  function beginStartCountdown(mode, btn) {
    unlockAudio();
    if (won || startActive) return;
    startActive = true;
    startMode = mode;
    startSkipBtn = btn || null;
    startStep = 0;
    if (startEl) startEl.hidden = false;
    announce('Countdown starting.');
    showStartStep();
  }

  function skipStartCountdown() {
    if (!startActive) return;
    finishStartCountdown();
  }

  function pauseAuto() {
    autoPlaying = false;
    freezeNextCountdown();
    pausedSpeed = autoSpeed;
    clearAutoTimer();
    speechWaiters = [];
    updateAutoBtn();
  }

  function scheduleAuto() {
    clearAutoTimer();
    if (!autoPlaying || won || document.hidden) return;
    whenSpeechDone(function () {
      if (!autoPlaying || won || document.hidden) return;
      beginNextCountdown(autoSpeed);
    });
  }

  function startAuto() {
    unlockAudio();
    if (won || startActive) return;
    if (!called.length) {
      beginStartCountdown('auto', autoBtn);
      return;
    }
    autoPlaying = true;
    updateAutoBtn();
    if (nextActive && nextFrozen) {
      beginNextCountdown(pausedSpeed && pausedSpeed !== autoSpeed ? autoSpeed : (nextLeftMs || autoSpeed));
      pausedSpeed = 0;
      return;
    }
    callNext();
  }

  function toggleAuto() {
    if (startActive && startMode === 'auto') {
      skipStartCountdown();
      return;
    }
    if (autoPlaying) pauseAuto();
    else startAuto();
  }

  function requestCall() {
    unlockAudio();
    if (won) return;
    if (startActive && startMode === 'manual') {
      skipStartCountdown();
      return;
    }
    if (startActive) return;
    if (!called.length) {
      beginStartCountdown('manual', callBtn);
      return;
    }
    callNext();
  }

  function setSound(on) {
    soundOn = !!on;
    storageSet(SOUND_KEY, soundOn ? 'on' : 'off');
    updateSoundBtn();
    if (!soundOn) cancelSpeech(true);
  }

  function toggleMark(idx) {
    var sq;
    if (won || idx < 0 || idx > 24) return;
    sq = card[idx];
    if (sq.free) {
      announce('Free square, already marked.');
      return;
    }
    marked[idx] = !marked[idx];
    focusIdx = idx;
    refreshCard();
    focusCell(idx);
    if (marked[idx] && !calledSet[sq.n]) {
      showHint(sq.letter + ' ' + sq.n + ' has not been called yet.');
      announce('Marked ' + sq.letter + ' ' + sq.n + '. That number has not been called yet.');
    } else {
      showHint('');
      announce((marked[idx] ? 'Marked ' : 'Unmarked ') + sq.letter + ' ' + sq.n + '.');
    }
    maybeWin();
  }

  function showWin(line) {
    won = true;
    winLine = line;
    pauseAuto();
    hideNextCountdown();
    hideStartCountdown();
    refreshCard();
    if (!best || called.length < best) {
      best = called.length;
      storageSet(BEST_KEY, String(best));
    }
    updateBest();
    winCallsEl.textContent = 'BINGO in ' + called.length + ' calls on ' + line.name + '.';
    winPanel.hidden = false;
    announce('BINGO! You filled ' + line.name + ' in ' + called.length + ' calls.');
    window.setTimeout(function () {
      if (againBtn) againBtn.focus();
    }, 0);
  }

  function hideWin() {
    winPanel.hidden = true;
  }

  function newCard() {
    pauseAuto();
    hideNextCountdown();
    hideStartCountdown();
    cancelSpeech(false);
    dealCard();
    focusIdx = 0;
    hideWin();
    renderBall(0);
    callNowEl.textContent = '—';
    if (callsEl) callsEl.textContent = 'Calls: 0';
    showHint('');
    renderCard();
    renderRecent();
    updateBest();
    announce('New card dealt. The free square is marked. Call next to start.');
    callBtn.focus();
  }

  function callNext() {
    var n, spoke;
    if (won) return;
    unlockAudio();
    n = drawNumber();
    if (!n) {
      pauseAuto();
      announce('Every number has been called.');
      return;
    }
    called.push(n);
    calledSet[n] = true;
    callNowEl.textContent = callText(n);
    if (callsEl) callsEl.textContent = 'Calls: ' + called.length;
    renderBall(n);
    renderRecent();
    refreshCard();
    playPop();
    spoke = speakCall(n);
    if (!spoke) announce('Called ' + callText(n) + '.');
    maybeWin();
    if (autoPlaying && !won) scheduleAuto();
  }

  function onCardClick(e) {
    var btn = e.target.closest('.cb-cell');
    if (!btn || !cardEl.contains(btn)) return;
    toggleMark(parseInt(btn.getAttribute('data-idx'), 10));
  }

  function onCardKey(e) {
    var idx = focusIdx;
    var row = Math.floor(idx / 5);
    var col = idx % 5;
    if (e.key === 'ArrowRight') { e.preventDefault(); focusCell(row * 5 + Math.min(4, col + 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); focusCell(row * 5 + Math.max(0, col - 1)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); focusCell(Math.min(4, row + 1) * 5 + col); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(Math.max(0, row - 1) * 5 + col); }
    else if (e.key === 'Home') { e.preventDefault(); focusCell(row * 5); }
    else if (e.key === 'End') { e.preventDefault(); focusCell(row * 5 + 4); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleMark(idx);
    }
  }

  function onCardFocus(e) {
    var btn = e.target.closest('.cb-cell');
    if (!btn) return;
    focusIdx = parseInt(btn.getAttribute('data-idx'), 10);
  }

  function onSpeedClick(e) {
    var btn = e.target.closest('button');
    var speed;
    if (!btn || !speedEl.contains(btn)) return;
    speed = parseInt(btn.getAttribute('data-speed'), 10);
    if (speed !== 8000 && speed !== 5000 && speed !== 3000) return;
    autoSpeed = speed;
    updateSpeedBtns();
    if (autoPlaying && nextActive && !nextFrozen) beginNextCountdown(autoSpeed);
    else if (autoPlaying) scheduleAuto();
  }

  function bind() {
    function ignoreHeldKey(e) {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    callBtn.addEventListener('keydown', ignoreHeldKey);
    autoBtn.addEventListener('keydown', ignoreHeldKey);
    callBtn.addEventListener('click', requestCall);
    autoBtn.addEventListener('click', toggleAuto);
    soundBtn.addEventListener('click', function () {
      unlockAudio();
      setSound(!soundOn);
    });
    speedEl.addEventListener('click', onSpeedClick);
    newBtn.addEventListener('click', newCard);
    againBtn.addEventListener('click', newCard);
    cardEl.addEventListener('click', onCardClick);
    cardEl.addEventListener('keydown', onCardKey);
    cardEl.addEventListener('focusin', onCardFocus);
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && startActive) {
        e.preventDefault();
        skipStartCountdown();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pauseAuto();
    });
    winPanel.addEventListener('keydown', function (e) {
      var nodes, first, last;
      if (e.key !== 'Tab' || winPanel.hidden) return;
      nodes = winPanel.querySelectorAll('a,button');
      if (!nodes.length) return;
      first = nodes[0];
      last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  function init() {
    var storedSound;
    cardEl = document.getElementById('cb-card');
    callBtn = document.getElementById('cb-call');
    newBtn = document.getElementById('cb-new');
    againBtn = document.getElementById('cb-again');
    autoBtn = document.getElementById('cb-auto');
    soundBtn = document.getElementById('cb-sound');
    speedEl = document.getElementById('cb-speed');
    callNowEl = document.getElementById('cb-call-now');
    callsEl = document.getElementById('cb-calls');
    recentEl = document.getElementById('cb-recent');
    bestEl = document.getElementById('cb-best');
    hintEl = document.getElementById('cb-hint');
    liveEl = document.getElementById('cb-live');
    winPanel = document.getElementById('cb-win');
    winCallsEl = document.getElementById('cb-win-calls');
    ballEl = document.getElementById('cb-ball');
    ballLetterEl = document.getElementById('cb-ball-letter');
    ballNumEl = document.getElementById('cb-ball-num');
    startEl = document.getElementById('cb-start');
    startNumEl = document.getElementById('cb-start-num');
    nextEl = document.getElementById('cb-next');
    ringEl = document.getElementById('cb-ring');
    ringValueEl = document.getElementById('cb-ring-value');
    if (ringValueEl) {
      ringValueEl.style.strokeDasharray = String(RING);
      ringValueEl.style.strokeDashoffset = String(RING);
    }
    best = parseInt(storageGet(BEST_KEY) || '0', 10) || 0;
    storedSound = storageGet(SOUND_KEY);
    soundOn = storedSound !== 'off';
    updateSoundBtn();
    updateAutoBtn();
    updateSpeedBtns();
    pickVoice();
    if (speechApi() && typeof speechApi().addEventListener === 'function') {
      speechApi().addEventListener('voiceschanged', pickVoice);
    } else if (speechApi()) {
      speechApi().onvoiceschanged = pickVoice;
    }
    bind();
    newCard();
    window.CatBingo = {
      getState: function () {
        return {
          card: card,
          marked: marked.slice(),
          called: called.slice(),
          won: won,
          winLine: winLine,
          calls: called.length,
          best: best,
          soundOn: soundOn,
          autoPlaying: autoPlaying,
          autoSpeed: autoSpeed,
          lastSpeech: lastSpeech,
          startActive: startActive,
          startLabel: startNumEl ? startNumEl.textContent : '',
          nextActive: nextActive,
          nextFrozen: nextFrozen,
          nextLeftMs: nextLeftMs
        };
      },
      callNext: callNext,
      requestCall: requestCall,
      skipStart: skipStartCountdown,
      newCard: newCard,
      mark: toggleMark,
      startAuto: startAuto,
      pauseAuto: pauseAuto
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
