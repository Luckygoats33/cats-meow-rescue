/* Cat Bingo — classic 5x5 number bingo for Cat's Meow Cat Rescue. */
(function () {
  'use strict';

  var BEST_KEY = 'cmcr-cat-bingo-best';
  var SOUND_KEY = 'cmcr-cat-bingo-sound';
  var DIFF_KEY = 'cmcr-cat-bingo-difficulty';
  var AUTO_CLAIM_KEY = 'cmcr-cat-bingo-auto-claim';
  var LETTERS = ['B', 'I', 'N', 'G', 'O'];
  var RANGES = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
  var HUMAN_CLAIM_MS = 1500;
  var DIFFS = {
    easy: { id: 'easy', label: 'Easy', players: 15, markDelay: 420, missDab: 0.73, missBingo: 0.972, claimCalls: 5 },
    medium: { id: 'medium', label: 'Medium', players: 50, markDelay: 220, missDab: 0.60, missBingo: 0.972, claimCalls: 5 },
    hard: { id: 'hard', label: 'Hard', players: 100, markDelay: 0, missDab: 0.38, missBingo: 0.940, claimCalls: 5 }
  };
  var FIRST_NAMES = [
    'Maya', 'Jordan', 'Sam', 'Riley', 'Casey', 'Avery', 'Quinn', 'Morgan', 'Jamie', 'Taylor',
    'Alex', 'Cameron', 'Drew', 'Harper', 'Reese', 'Skyler', 'Rowan', 'Parker', 'Finley', 'Sage',
    'Eden', 'Blair', 'Kai', 'Noel', 'Remy', 'Shiloh', 'Marley', 'Lennox', 'Emery', 'Dakota',
    'Hayden', 'Peyton', 'Charlie', 'Frankie', 'Jesse', 'Robin', 'Shawn', 'Adrian', 'Logan', 'Sasha',
    'Nina', 'Omar', 'Priya', 'Elena', 'Mateo', 'Leah', 'Jonah', 'Amira', 'Theo', 'Lucia',
    'Hugo', 'Ivy', 'Felix', 'Nora', 'Owen', 'Clara', 'Miles', 'Ruby', 'Silas', 'Willa',
    'Arlo', 'June', 'Ellis', 'Pia', 'Nico', 'Vera', 'Lars', 'Mina', 'Otto', 'Thea'
  ];
  var PLACE_TAGS = [
    'from Sellwood', 'from Alberta', 'from Hawthorne', 'from Division', 'from Mississippi',
    'from the Pearl', 'from St. Johns', 'from Woodstock', 'from Multnomah Village', 'from Brooklyn',
    'from Foster-Powell', 'from Lents', 'from Montavilla', 'from Hollywood', 'from Laurelhurst',
    'from Irvington', 'from Buckman', 'from Sunnyside', 'from Richmond', 'from Belmont',
    'from Kerns', 'from Overlook', 'from Kenton', 'from University Park', 'from Portsmouth',
    'from Cathedral Park', 'from Arbor Lodge', 'from Boise', 'from Eliot', 'from Concordia',
    'from Cully', 'from Beaumont', 'from Rose City', 'from Parkrose', 'from Milwaukie',
    'from Gladstone', 'from Oak Grove', 'from Jennings Lodge', 'from Oregon City', 'from Lake Oswego'
  ];
  var CAT_TAGS = [
    'and Miso', 'and Nori', 'and Bean', 'and Pixel', 'and Maple', 'and Biscuit', 'and Pepper',
    'and Olive', 'and Clover', 'and Fig', 'and Mochi', 'and Sesame', 'and Truffle', 'and Waffle',
    'and Pebble', 'and Cricket', 'and Noodle', 'and Pickle', 'and Turnip', 'and Acorn',
    'Paws', 'Whiskers', 'Mittens', 'Boots', 'Socks', 'the Tabby', 'the Tuxedo', 'the Calico',
    'of Catnip Club', 'of Yarn Circle', 'of Sunbeam Society', 'of Cardboard Fort'
  ];
  var AVATAR_COLORS = ['#8B1A1A', '#1A4F8B', '#1B5E32', '#6F5208', '#5C3A6E', '#0F4C5C', '#7A2E12', '#2D1810'];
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
  var CELL_LINES = (function () {
    var map = [];
    var i, L, c;
    for (i = 0; i < 25; i++) map[i] = [];
    for (L = 0; L < LINES.length; L++) {
      for (c = 0; c < LINES[L].cells.length; c++) map[LINES[L].cells[c]].push(L);
    }
    return map;
  })();
  var LINE_MASKS = LINES.map(function (line) {
    var mask = 0;
    var i;
    for (i = 0; i < line.cells.length; i++) mask |= (1 << line.cells[i]);
    return mask;
  });

  var cardEl, callBtn, newBtn, againBtn, autoBtn, soundBtn, speedEl, callNowEl, callsEl, recentEl, bestEl, hintEl, liveEl, winPanel, winCallsEl;
  var ballEl, ballLetterEl, ballNumEl, startEl, startNumEl, nextEl, ringEl, ringValueEl;
  var bingoBtn, autoClaimEl, lobbyEl, lobbyStartBtn, changeDiffBtn, winTitleEl, winMiniEl;
  var playersEl, topEl, feedEl, sideToggle, sideBody, sideToggleLabel;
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
  var CLIP_DIR = 'audio/bingo/';
  var WARM_COUNT = 8;
  var LOOKAHEAD = 3;
  var clipsArmed = false;
  var clipCache = {};
  var clipFailed = {};
  var upcomingDraws = [];
  var clipQueue = [];
  var clipCurrent = null;
  var clipSeq = 0;
  var clipGapTimer = 0;
  var callsSinceWarm = 0;
  var lastWarmIdx = -1;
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
  var difficulty = 'easy';
  var autoClaim = false;
  var gameReady = false;
  var humanReady = false;
  var opponents = [];
  var jobs = [];
  var jobTimer = 0;
  var jobPausedAt = 0;
  var pauseUser = false;
  var pauseHidden = false;
  var autoWanted = false;
  var startEndsAt = 0;
  var startLeftMs = 0;
  var startFrozen = false;
  var startFinishPending = false;
  var feed = [];
  var lastAwayAnnounce = '';
  var simMode = false;
  var simNow = 0;
  var winnerInfo = null;
  var gamePaused = false;
  var humanClaimAt = 0;
  var tableFrozen = false;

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
    if (!liveEl || simMode) return;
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
    return soundOn && speechAvailable() && !simMode;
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
    stopClips();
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
    if (!soundOn || simMode) return;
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
    if (!soundOn || simMode) return;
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


  /* Pre-recorded caller clips (warm, gentle older woman's voice). Loaded only after Start. */
  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function callClipSrc(n) {
    return CLIP_DIR + 'call-' + pad2(n) + '.mp3';
  }

  function warmClipSrc(i) {
    return CLIP_DIR + 'warm-' + (i + 1) + '.mp3';
  }

  function loadClip(src) {
    var entry = clipCache[src];
    var audio;
    if (entry) return entry;
    if (!clipsArmed || simMode || typeof window.Audio !== 'function') return null;
    try {
      audio = new window.Audio();
      audio.preload = 'auto';
      entry = { audio: audio, ready: false, failed: false, waiters: [] };
      clipCache[src] = entry;
      audio.addEventListener('canplaythrough', function () {
        entry.ready = true;
        settleClip(entry, true);
      });
      audio.addEventListener('error', function () {
        entry.failed = true;
        clipFailed[src] = true;
        settleClip(entry, false);
      });
      audio.src = src;
      audio.load();
    } catch (err) {
      clipFailed[src] = true;
      return null;
    }
    return entry;
  }

  function settleClip(entry, ok) {
    var waiters = entry.waiters.slice();
    var i;
    entry.waiters = [];
    for (i = 0; i < waiters.length; i++) waiters[i](ok);
  }

  function whenClipReady(entry, cb) {
    if (!entry || entry.failed) {
      cb(false);
      return;
    }
    if (entry.ready || entry.audio.readyState >= 3) {
      entry.ready = true;
      cb(true);
      return;
    }
    entry.waiters.push(cb);
    window.setTimeout(function () {
      var idx = entry.waiters.indexOf(cb);
      if (idx !== -1) {
        entry.waiters.splice(idx, 1);
        cb(entry.ready || entry.audio.readyState >= 3);
      }
    }, 2500);
  }

  function fillUpcomingDraws() {
    var left, n, i;
    if (simMode) return;
    while (upcomingDraws.length < LOOKAHEAD) {
      left = [];
      for (n = 1; n <= 75; n++) {
        if (!calledSet[n] && upcomingDraws.indexOf(n) === -1) left.push(n);
      }
      if (!left.length) break;
      i = Math.floor(Math.random() * left.length);
      upcomingDraws.push(left[i]);
    }
  }

  function preloadUpcoming() {
    var i;
    if (!clipsArmed || simMode) return;
    fillUpcomingDraws();
    for (i = 0; i < upcomingDraws.length; i++) loadClip(callClipSrc(upcomingDraws[i]));
  }

  function armClips() {
    var i;
    if (clipsArmed || simMode) return;
    clipsArmed = true;
    loadCountdownClips();
    for (i = 0; i < WARM_COUNT; i++) loadClip(warmClipSrc(i));
    loadClip(CLIP_DIR + 'win.mp3');
    loadClip(CLIP_DIR + 'loss.mp3');
  }

  var COUNTDOWN_CLIPS = {
    '3': CLIP_DIR + 'countdown-3.mp3',
    '2': CLIP_DIR + 'countdown-2.mp3',
    '1': CLIP_DIR + 'countdown-1.mp3',
    'Go!': CLIP_DIR + 'countdown-go.mp3'
  };

  function loadCountdownClips() {
    var key;
    for (key in COUNTDOWN_CLIPS) loadClip(COUNTDOWN_CLIPS[key]);
  }

  var countdownWaiting = false;
  var countdownWaitDeadline = 0;
  var countdownUseFallback = false;
  var countdownHoldSince = 0;

  function countdownClipReady(entry) {
    return !!(entry && !entry.failed && (entry.ready || entry.audio.readyState >= 4));
  }

  function countdownLoadState() {
    var key, entry, pending = false, failed = false;
    for (key in COUNTDOWN_CLIPS) {
      entry = clipCache[COUNTDOWN_CLIPS[key]];
      if (!entry || entry.failed) failed = true;
      else if (!countdownClipReady(entry)) pending = true;
    }
    return { pending: pending, failed: failed };
  }

  function waitForCountdownClips() {
    var state, left;
    if (!startActive || !countdownWaiting || pauseActive() || startFrozen) return;
    state = countdownLoadState();
    left = countdownWaitDeadline - Date.now();
    if (soundOn && state.pending && !state.failed && left > 0) {
      startTimer = window.setTimeout(waitForCountdownClips, Math.min(50, left));
      startEndsAt = Date.now() + Math.min(50, left);
      return;
    }
    startTimer = 0;
    countdownWaiting = false;
    countdownUseFallback = soundOn && (state.pending || state.failed);
    if (startEl) startEl.hidden = false;
    showStartStep();
  }

  function playCountdownStep(label) {
    var src = COUNTDOWN_CLIPS[label];
    var text = label === 'Go!' ? 'Here we go, dear' : label;
    if (!soundOn || simMode || pauseActive() || document.hidden) return false;
    if (!clipsArmed) armClips();
    if (src && typeof window.Audio === 'function' && !clipFailed[src] && !countdownUseFallback && countdownClipReady(clipCache[src])) {
      startClipQueue([{ src: src, fallback: text, rate: 1, countdown: true, at: Date.now() }]);
      return true;
    }
    return speakText(text);
  }

  function stopClips() {
    var item = clipCurrent;
    clipSeq += 1;
    clipQueue = [];
    clipCurrent = null;
    if (clipGapTimer) {
      window.clearTimeout(clipGapTimer);
      clipGapTimer = 0;
    }
    if (item && item.audio) {
      try {
        item.audio.pause();
        item.audio.currentTime = 0;
      } catch (err) { /* clip already stopped */ }
    }
  }

  function clipOutputBlocked(item) {
    if (!soundOn || document.hidden || pauseHidden) return true;
    /* The end-of-game lines play after showEnd pauses auto-call. */
    if (item && item.endLine) return false;
    return pauseActive() || won;
  }

  function finishClipQueue(seq) {
    if (seq !== clipSeq) return;
    clipCurrent = null;
    flushSpeechWaiters();
  }

  function fallbackForItem(item) {
    if (!item || !item.fallback) {
      flushSpeechWaiters();
      return;
    }
    if (clipOutputBlocked(item)) {
      flushSpeechWaiters();
      return;
    }
    synthSpeak(item.fallback, item.rate || 0.95, 8000);
  }

  function playQueueItem(seq) {
    var item, entry;
    if (seq !== clipSeq) return;
    if (!clipQueue.length) {
      finishClipQueue(seq);
      return;
    }
    item = clipQueue.shift();
    if (clipOutputBlocked(item)) {
      clipQueue = [];
      finishClipQueue(seq);
      return;
    }
    entry = loadClip(item.src);
    clipCurrent = { item: item, audio: entry ? entry.audio : null };
    whenClipReady(entry, function (ok) {
      var played;
      if (seq !== clipSeq) return;
      if (clipOutputBlocked(item)) {
        clipQueue = [];
        finishClipQueue(seq);
        return;
      }
      if (!ok || !entry) {
        clipCurrent = null;
        if (!item.fallback && item.callItem && clipQueue.length) {
          /* A warm line failed to load: skip it and still play the recorded call. */
          playQueueItem(seq);
          return;
        }
        clipQueue = [];
        fallbackForItem(item.fallback ? item : item.callItem);
        return;
      }
      if (item.countdown && Date.now() - item.at > 700) {
        clipQueue = [];
        finishClipQueue(seq);
        return;
      }
      try {
        entry.audio.currentTime = 0;
        entry.audio.muted = false;
        played = entry.audio.play();
      } catch (err) {
        played = null;
        ok = false;
      }
      entry.audio.onended = function () {
        if (seq !== clipSeq) return;
        clipCurrent = null;
        if (clipQueue.length) {
          clipGapTimer = window.setTimeout(function () {
            clipGapTimer = 0;
            playQueueItem(seq);
          }, 180);
        } else {
          finishClipQueue(seq);
        }
      };
      entry.audio.onerror = function () {
        if (seq !== clipSeq) return;
        clipCurrent = null;
        clipQueue = [];
        fallbackForItem(item.fallback ? item : item.callItem);
      };
      if (played && typeof played.catch === 'function') {
        played.catch(function () {
          if (seq !== clipSeq) return;
          clipCurrent = null;
          clipQueue = [];
          fallbackForItem(item.fallback ? item : item.callItem);
        });
      } else if (!ok) {
        clipCurrent = null;
        clipQueue = [];
        fallbackForItem(item.fallback ? item : item.callItem);
      }
    });
  }

  function startClipQueue(items) {
    cancelSpeech(false);
    clipSeq += 1;
    clipQueue = items.slice();
    speechBusy = true;
    playQueueItem(clipSeq);
  }

  function pickWarmLine() {
    var idx;
    callsSinceWarm += 1;
    if (autoSpeed <= 3000) return -1;
    if (callsSinceWarm < 4) return -1;
    if (callsSinceWarm < 6 && Math.random() > 0.5) return -1;
    idx = Math.floor(Math.random() * WARM_COUNT);
    if (idx === lastWarmIdx) idx = (idx + 1) % WARM_COUNT;
    lastWarmIdx = idx;
    callsSinceWarm = 0;
    return idx;
  }

  function playClipCall(n) {
    var items = [];
    var warm = -1;
    var callItem;
    if (!clipsArmed) armClips();
    callItem = { src: callClipSrc(n), fallback: speechText(n), rate: 0.95 };
    if (soundOn && !clipFailed[callItem.src]) warm = pickWarmLine();
    else callsSinceWarm += 1;
    if (warm !== -1 && !clipFailed[warmClipSrc(warm)]) {
      items.push({ src: warmClipSrc(warm), callItem: callItem });
    }
    items.push(callItem);
    lastSpeech = speechText(n);
    startClipQueue(items);
    preloadUpcoming();
    return true;
  }

  function playClipLine(src, fallback) {
    if (!clipsArmed) armClips();
    lastSpeech = fallback;
    startClipQueue([{ src: src, fallback: fallback, rate: 1, endLine: true }]);
    return true;
  }

  function synthSpeak(text, rate, watchMs) {
    var synth = speechApi();
    var utter, token;
    if (!voiceWillSpeak()) {
      flushSpeechWaiters();
      return false;
    }
    token = speechToken;
    try {
      utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = (chosenVoice && chosenVoice.lang) || 'en-US';
      utter.rate = rate;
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
      }, watchMs);
      return true;
    } catch (err) {
      flushSpeechWaiters();
      return false;
    }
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
    if (!simMode && soundOn && typeof window.Audio === 'function' && !clipFailed[callClipSrc(n)]) {
      return playClipCall(n);
    }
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

  function makeCardData() {
    var col, picks, row, idx;
    var nextCard = [];
    var nextMarked = [];
    var pos = [];
    var n;
    for (n = 0; n < 76; n++) pos[n] = -1;
    for (col = 0; col < 5; col++) {
      picks = shuffle(rangeList(RANGES[col][0], RANGES[col][1])).slice(0, 5);
      for (row = 0; row < 5; row++) {
        idx = row * 5 + col;
        if (idx === 12) {
          nextCard[idx] = { free: true, n: 0, letter: 'N' };
          nextMarked[idx] = true;
        } else {
          nextCard[idx] = { free: false, n: picks[row], letter: LETTERS[col] };
          nextMarked[idx] = false;
          pos[picks[row]] = idx;
        }
      }
    }
    return { card: nextCard, marked: nextMarked, pos: pos };
  }

  function dealCard() {
    var dealt = makeCardData();
    card = dealt.card;
    marked = dealt.marked;
    called = [];
    calledSet = {};
    won = false;
    winLine = null;
    humanReady = false;
    winnerInfo = null;
  }

  function nowMs() {
    return simMode ? simNow : Date.now();
  }

  function currentDiff() {
    return DIFFS[difficulty] || DIFFS.easy;
  }

  function shortName(name) {
    return String(name || '').split(' ')[0] || name;
  }

  function claimDelayMs() {
    return Math.max(1700, Math.round(autoSpeed * 0.4));
  }

  function uniqueNames(count) {
    var combos = [];
    var tags = PLACE_TAGS.concat(CAT_TAGS);
    var i, j;
    for (i = 0; i < FIRST_NAMES.length; i++) {
      for (j = 0; j < tags.length; j++) combos.push(FIRST_NAMES[i] + ' ' + tags[j]);
    }
    return shuffle(combos).slice(0, count);
  }

  function makeOpponent(name, idx) {
    var dealt = makeCardData();
    var counts = [];
    var i;
    for (i = 0; i < 12; i++) counts[i] = 0;
    counts[2] = 1;
    counts[7] = 1;
    counts[10] = 1;
    counts[11] = 1;
    return {
      name: name,
      initial: name.charAt(0).toUpperCase(),
      color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
      card: dealt.card,
      pos: dealt.pos,
      markedNums: {},
      mask: 1 << 12,
      counts: counts,
      away: 4,
      bingo: false,
      claimAt: 0,
      bingoCall: 0,
      announcedAway: 99,
      missed: []
    };
  }

  function dealOpponents() {
    var diff = currentDiff();
    var names = uniqueNames(diff.players);
    var i;
    opponents = [];
    for (i = 0; i < names.length; i++) opponents.push(makeOpponent(names[i], i));
    jobs = [];
    feed = [];
    lastAwayAnnounce = '';
  }

  function opponentAway(opp) {
    var bestAway = 5;
    var i, left;
    for (i = 0; i < 12; i++) {
      left = 5 - opp.counts[i];
      if (left < bestAway) bestAway = left;
    }
    return bestAway;
  }

  function markOpponentNumber(opp, n) {
    var idx = opp.pos[n];
    var lines, i, lineId;
    if (idx < 0 || opp.markedNums[n]) return;
    opp.markedNums[n] = true;
    opp.mask |= (1 << idx);
    lines = CELL_LINES[idx];
    for (i = 0; i < lines.length; i++) {
      lineId = lines[i];
      opp.counts[lineId] += 1;
      if (opp.counts[lineId] >= 5) opp.bingo = true;
    }
    opp.away = opponentAway(opp);
  }

  function winningLineFromMask(mask) {
    var i;
    for (i = 0; i < LINE_MASKS.length; i++) {
      if ((mask & LINE_MASKS[i]) === LINE_MASKS[i]) return LINES[i];
    }
    return null;
  }

  function pushFeed(text) {
    feed.unshift(text);
    if (feed.length > 6) feed.length = 6;
  }

  function scheduleJob(job) {
    jobs.push(job);
  }

  function clearJobs() {
    jobs = [];
    if (jobTimer) {
      window.clearTimeout(jobTimer);
      jobTimer = 0;
    }
    jobPausedAt = 0;
  }

  function nextJobTime() {
    var i, soon = 0;
    for (i = 0; i < jobs.length; i++) {
      if (!soon || jobs[i].at < soon) soon = jobs[i].at;
    }
    return soon;
  }

  function noteOpponentProgress(opp) {
    if (opp.away === 1 && opp.announcedAway !== 1) {
      opp.announcedAway = 1;
      pushFeed(shortName(opp.name) + ' is 1 away!');
      if (!simMode && lastAwayAnnounce !== opp.name) {
        lastAwayAnnounce = opp.name;
        announce(opp.name + ' is 1 away.');
      }
    }
    if (opp.bingo && !opp.bingoCall) {
      opp.bingoCall = called.length;
      pushFeed(shortName(opp.name) + ' has a line... hurry!');
    }
  }

  function considerOpponentClaims(atTime) {
    var diff = currentDiff();
    var i, opp;
    for (i = 0; i < opponents.length; i++) {
      opp = opponents[i];
      if (!opp.bingo || opp.claimAt) continue;
      if (called.length < opp.bingoCall + diff.claimCalls) continue;
      if (Math.random() < diff.missBingo) continue;
      opp.claimAt = atTime + claimDelayMs();
      scheduleJob({ type: 'claim', opp: i, at: opp.claimAt });
    }
  }

  function tryOpponentDab(opp, n, missChance) {
    var idx;
    if (!opp || opp.pos[n] < 0 || opp.markedNums[n]) return;
    idx = opp.missed.indexOf(n);
    if (Math.random() < missChance) {
      if (idx === -1) opp.missed.push(n);
      return;
    }
    if (idx !== -1) opp.missed.splice(idx, 1);
    markOpponentNumber(opp, n);
    noteOpponentProgress(opp);
  }

  function processJobs(until) {
    var job, opp;
    var claimed = [];
    if (won || ((pauseActive() || gamePaused) && !simMode)) return;
    jobs.sort(function (a, b) { return a.at - b.at; });
    while (jobs.length && jobs[0].at <= until) {
      job = jobs.shift();
      if (won) return;
      if (job.type !== 'consider') {
        opp = opponents[job.opp];
        if (!opp) continue;
      } else {
        opp = null;
      }
      if (job.type === 'mark') {
        tryOpponentDab(opp, job.n, job.catchUp ? currentDiff().missDab * 0.5 : currentDiff().missDab);
      } else if (job.type === 'consider') {
        considerOpponentClaims(job.at);
      } else if (job.type === 'claim' && opp.bingo) {
        claimed.push(opp);
      }
    }
    if (!simMode && !won) renderSide();
    if (claimed.length && !won) {
      if (humanReady && autoClaim) claimHuman();
      else finishOpponentWin(claimed[0]);
    }
    if (!simMode) armJobTimer();
  }

  function armJobTimer() {
    var wait, soon;
    if (jobTimer) {
      window.clearTimeout(jobTimer);
      jobTimer = 0;
    }
    if (simMode || won || pauseActive() || gamePaused || !jobs.length || document.hidden) return;
    soon = nextJobTime();
    wait = Math.max(0, soon - Date.now());
    jobTimer = window.setTimeout(function () {
      jobTimer = 0;
      processJobs(Date.now());
    }, wait);
  }

  function pauseActive() {
    return pauseUser || pauseHidden;
  }

  function pauseJobs() {
    if (simMode) return;
    if (jobTimer) {
      window.clearTimeout(jobTimer);
      jobTimer = 0;
    }
    if (!jobPausedAt) jobPausedAt = Date.now();
  }

  function resumeJobs() {
    var delta, i;
    if (simMode) return;
    if (pauseActive()) return;
    if (!jobPausedAt) {
      armJobTimer();
      return;
    }
    delta = Date.now() - jobPausedAt;
    jobPausedAt = 0;
    for (i = 0; i < jobs.length; i++) jobs[i].at += delta;
    for (i = 0; i < opponents.length; i++) {
      if (opponents[i].claimAt) opponents[i].claimAt += delta;
    }
    armJobTimer();
  }

  function freezeStartCountdown() {
    if (!startActive || startFrozen) return;
    startLeftMs = Math.max(0, (countdownWaiting ? countdownWaitDeadline : startEndsAt) - Date.now());
    startFrozen = true;
    clearStartTimer();
  }

  function resumeStartCountdown() {
    if (!startActive || !startFrozen || pauseActive()) return;
    startFrozen = false;
    if (countdownWaiting) {
      countdownWaitDeadline = Date.now() + Math.min(1500, Math.max(0, startLeftMs));
      waitForCountdownClips();
      return;
    }
    startEndsAt = Date.now() + startLeftMs;
    startTimer = window.setTimeout(advanceStartCountdown, startLeftMs);
  }

  function capturePauseClock() {
    if (jobPausedAt) return;
    pauseJobs();
    freezeNextCountdown();
    freezeStartCountdown();
    clearAutoTimer();
    speechWaiters = [];
    cancelSpeech(false);
  }

  function restorePauseClock() {
    if (pauseActive()) return;
    resumeJobs();
    resumeStartCountdown();
    if (startFinishPending && !startActive) {
      startFinishPending = false;
    }
    if (autoWanted && !won && !startActive && gameReady) {
      autoPlaying = true;
      updateAutoBtn();
      if (nextActive && nextFrozen) {
        beginNextCountdown(nextLeftMs || autoSpeed);
      } else if (called.length && !nextActive) {
        scheduleAuto();
      }
    }
  }

  function claimLeftMs() {
    var i, left, bestLeft = 0;
    var now = jobPausedAt || Date.now();
    for (i = 0; i < jobs.length; i++) {
      if (jobs[i].type !== 'claim') continue;
      left = Math.max(0, jobs[i].at - now);
      if (!bestLeft || left < bestLeft) bestLeft = left;
    }
    return bestLeft;
  }

  function scheduleOpponentMarks(n) {
    var diff = currentDiff();
    if (won) return;
    var i, j, opp, at, missed;
    for (i = 0; i < opponents.length; i++) {
      opp = opponents[i];
      missed = opp.missed.slice();
      for (j = 0; j < missed.length; j++) {
        at = nowMs() + diff.markDelay;
        if (diff.markDelay <= 0) tryOpponentDab(opp, missed[j], diff.missDab * 0.5);
        else scheduleJob({ type: 'mark', opp: i, n: missed[j], at: at, catchUp: true });
      }
      if (opp.pos[n] < 0) continue;
      at = nowMs() + diff.markDelay;
      if (diff.markDelay <= 0) tryOpponentDab(opp, n, diff.missDab);
      else scheduleJob({ type: 'mark', opp: i, n: n, at: at, catchUp: false });
    }
    if (diff.markDelay <= 0) considerOpponentClaims(nowMs());
    else scheduleJob({ type: 'consider', at: nowMs() + diff.markDelay + 1 });
    if (!simMode) {
      renderSide();
      armJobTimer();
    }
  }

  function drawNumber() {
    var left = [];
    var n;
    if (!simMode && upcomingDraws.length) {
      n = upcomingDraws.shift();
      if (!calledSet[n]) return n;
    }
    for (n = 1; n <= 75; n++) {
      if (!calledSet[n] && upcomingDraws.indexOf(n) === -1) left.push(n);
    }
    if (!left.length) return 0;
    return left[Math.floor(Math.random() * left.length)];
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

  function updateBingoBtn() {
    if (!bingoBtn) return;
    bingoBtn.disabled = !gameReady || won;
    bingoBtn.classList.toggle('is-ready', !!humanReady && !won);
    bingoBtn.setAttribute('aria-disabled', bingoBtn.disabled ? 'true' : 'false');
  }

  function refreshHumanReady() {
    var line = findWin();
    var wasReady = humanReady;
    humanReady = !!line;
    winLine = line;
    updateBingoBtn();
    if (humanReady && !won) {
      if (!wasReady) announce('You have BINGO. Press BINGO to claim.');
      if (simMode) {
        if (!humanClaimAt) humanClaimAt = nowMs() + HUMAN_CLAIM_MS;
      } else if (autoClaim) {
        claimHuman();
      }
    }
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
    if (!cardEl) return;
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
    var buttons, i, btn, idx, win;
    if (!cardEl) return;
    buttons = cardEl.querySelectorAll('.cb-cell');
    for (i = 0; i < buttons.length; i++) {
      btn = buttons[i];
      idx = parseInt(btn.getAttribute('data-idx'), 10);
      win = winLine && winLine.cells.indexOf(idx) !== -1 && won;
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
    if (!recentEl) return;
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
    if (!bestEl) return;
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

  function awayLabel(away) {
    if (away <= 0) return 'Has a line!';
    if (away === 1) return '1 away';
    return away + ' away';
  }

  function renderSide() {
    var diff = currentDiff();
    if (tableFrozen) return;
    var ranked, i, opp, html, label;
    var compact = window.matchMedia && window.matchMedia('(max-width:800px)').matches;
    label = 'Players: ' + diff.players;
    if (playersEl) playersEl.textContent = label;
    if (sideToggleLabel) sideToggleLabel.textContent = label;
    if (!topEl || !feedEl) return;
    ranked = opponents.slice().sort(function (a, b) {
      if (a.away !== b.away) return a.away - b.away;
      return a.name < b.name ? -1 : 1;
    }).slice(0, 5);
    html = '';
    for (i = 0; i < ranked.length; i++) {
      opp = ranked[i];
      html += '<li><span class="cb-avatar" style="background:' + opp.color + '" aria-hidden="true">' + opp.initial + '</span>';
      html += '<span class="cb-top-name">' + opp.name + '</span>';
      html += '<span class="cb-away' + (opp.away <= 1 ? ' is-close' : '') + '">' + awayLabel(opp.away) + '</span></li>';
    }
    if (!html) html = '<li class="cb-top-name">Sit down to meet the table.</li>';
    topEl.innerHTML = html;
    html = '';
    if (!feed.length) html = '<li class="is-empty">The table is quiet.</li>';
    for (i = 0; i < feed.length; i++) html += '<li>' + feed[i] + '</li>';
    feedEl.innerHTML = html;
    if (sideBody && sideToggle) {
      if (!compact) {
        sideBody.hidden = false;
        sideToggle.setAttribute('aria-expanded', 'true');
      }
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
    startFrozen = false;
    startFinishPending = false;
    startLeftMs = 0;
    startEndsAt = 0;
    countdownWaiting = false;
    countdownUseFallback = false;
    countdownHoldSince = 0;
    clearStartTimer();
    if (startEl) startEl.hidden = true;
  }

  function finishStartCountdown() {
    var mode = startMode;
    if (pauseActive() || document.hidden) {
      startFinishPending = true;
      startFrozen = true;
      startLeftMs = 0;
      return;
    }
    startFinishPending = false;
    startFrozen = false;
    hideStartCountdown();
    cancelSpeech(false);
    announce('Go!');
    if (mode === 'auto') {
      autoWanted = true;
      autoPlaying = true;
      updateAutoBtn();
      callNext();
      if (autoPlaying && !won && !nextActive) scheduleAuto();
    } else {
      callNext();
    }
  }

  function advanceStartCountdown() {
    var now = Date.now();
    startTimer = 0;
    if (!startActive || startFrozen || pauseActive()) return;
    /* Let the current countdown clip finish before moving to the next step. */
    if (soundOn && clipCurrent && clipCurrent.item && clipCurrent.item.countdown &&
        clipCurrent.audio && !clipCurrent.audio.ended) {
      if (!countdownHoldSince) countdownHoldSince = now;
      if (now - countdownHoldSince < 1200) {
        startEndsAt = now + 30;
        startTimer = window.setTimeout(advanceStartCountdown, 30);
        return;
      }
    }
    countdownHoldSince = 0;
    if (startFinishPending) finishStartCountdown();
    else showStartStep();
  }

  function showStartStep() {
    var labels = ['3', '2', '1', 'Go!'];
    var label;
    var waitMs;
    if (countdownWaiting) {
      waitForCountdownClips();
      return;
    }
    if (!startActive || pauseActive()) return;
    countdownHoldSince = 0;
    label = labels[startStep] || 'Go!';
    if (startNumEl) startNumEl.textContent = label;
    playTick(false);
    playCountdownStep(label);
    if (startStep >= 3) {
      startFinishPending = true;
      waitMs = 700;
      startEndsAt = Date.now() + waitMs;
      startTimer = window.setTimeout(advanceStartCountdown, waitMs);
      return;
    }
    startFinishPending = false;
    startStep += 1;
    waitMs = 1000;
    startEndsAt = Date.now() + waitMs;
    startTimer = window.setTimeout(advanceStartCountdown, waitMs);
  }

  function beginStartCountdown(mode, btn) {
    unlockAudio();
    if (won || startActive || !gameReady) return;
    armClips();
    loadCountdownClips();
    preloadUpcoming();
    startActive = true;
    startMode = mode;
    startSkipBtn = btn || null;
    startStep = 0;
    startFrozen = false;
    startFinishPending = false;
    startLeftMs = 0;
    countdownWaiting = true;
    countdownUseFallback = false;
    countdownHoldSince = 0;
    countdownWaitDeadline = Date.now() + 1500;
    announce('Countdown starting.');
    if (pauseActive() || document.hidden) {
      freezeStartCountdown();
      return;
    }
    waitForCountdownClips();
  }

  function skipStartCountdown() {
    if (!startActive) return;
    finishStartCountdown();
  }

  function pauseAuto() {
    autoPlaying = false;
    autoWanted = false;
    pausedSpeed = autoSpeed;
    pauseUser = true;
    gamePaused = true;
    capturePauseClock();
    updateAutoBtn();
  }

  function resumePlay() {
    if (!pauseUser && !gamePaused) return;
    pauseUser = false;
    gamePaused = pauseActive();
    if (!pauseActive()) restorePauseClock();
  }

  function pauseForHidden() {
    pauseHidden = true;
    gamePaused = true;
    if (autoPlaying || (startActive && startMode === 'auto')) autoWanted = true;
    autoPlaying = false;
    capturePauseClock();
    updateAutoBtn();
  }

  function resumeFromHidden() {
    pauseHidden = false;
    gamePaused = pauseActive();
    if (!pauseActive()) restorePauseClock();
  }

  function scheduleAuto() {
    clearAutoTimer();
    if (!autoPlaying || won || pauseActive() || document.hidden) return;
    /* Keep the chosen 3s / 5s / 8s cadence: start the countdown right away
       instead of waiting for the caller clip to finish. A clip still playing
       when the next call arrives is stopped by that call. */
    beginNextCountdown(autoSpeed);
  }

  function startAuto() {
    unlockAudio();
    if (won || startActive || !gameReady) return;
    if (!called.length) {
      beginStartCountdown('auto', autoBtn);
      return;
    }
    resumePlay();
    autoWanted = true;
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
    if (won || !gameReady) return;
    resumePlay();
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
    if (won || !gameReady || idx < 0 || idx > 24) return;
    sq = card[idx];
    if (sq.free) {
      announce('Free square, already marked.');
      return;
    }
    marked[idx] = !marked[idx];
    focusIdx = idx;
    refreshCard();
    if (!simMode) focusCell(idx);
    if (marked[idx] && !calledSet[sq.n]) {
      showHint(sq.letter + ' ' + sq.n + ' has not been called yet.');
      announce('Marked ' + sq.letter + ' ' + sq.n + '. That number has not been called yet.');
    } else {
      showHint('');
      announce((marked[idx] ? 'Marked ' : 'Unmarked ') + sq.letter + ' ' + sq.n + '.');
    }
    refreshHumanReady();
  }

  function markAllCalled() {
    var i;
    for (i = 0; i < 25; i++) {
      if (card[i].free || calledSet[card[i].n]) marked[i] = true;
    }
  }

  function humanMask() {
    var mask = 0;
    var i;
    for (i = 0; i < 25; i++) {
      if (marked[i] && (card[i].free || calledSet[card[i].n])) mask |= (1 << i);
    }
    return mask;
  }

  function renderMiniCard(source) {
    var html = '';
    var i, sq, line, win, mask, miniCard;
    if (!winMiniEl) return;
    if (!source) {
      winMiniEl.hidden = true;
      winMiniEl.innerHTML = '';
      winMiniEl.removeAttribute('aria-label');
      return;
    }
    miniCard = source.card;
    mask = source.mask;
    line = source.line || winningLineFromMask(mask);
    for (i = 0; i < 25; i++) {
      sq = miniCard[i];
      win = line && line.cells.indexOf(i) !== -1;
      html += '<span class="' + (sq.free ? 'is-free ' : '') + (mask & (1 << i) ? 'is-marked ' : '') + (win ? 'is-win' : '') + '">' + (sq.free ? '★' : sq.n) + '</span>';
    }
    winMiniEl.innerHTML = html;
    winMiniEl.hidden = false;
    winMiniEl.setAttribute('aria-label', source.label || 'Winning bingo card');
  }

  function showEnd(kind, detail) {
    won = true;
    pauseAuto();
    hideNextCountdown();
    hideStartCountdown();
    clearJobs();
    refreshCard();
    renderSide();
    tableFrozen = true;
    updateBingoBtn();
    if (kind === 'win') {
      if (!best || called.length < best) {
        best = called.length;
        storageSet(BEST_KEY, String(best));
      }
      updateBest();
      if (winTitleEl) winTitleEl.textContent = 'BINGO!';
      winCallsEl.textContent = 'You beat ' + currentDiff().players + ' players!';
      renderMiniCard({ card: card, mask: humanMask(), line: winLine, label: 'Your winning bingo card' });
      announce('BINGO! You beat ' + currentDiff().players + ' players in ' + called.length + ' calls.');
      if (!simMode && soundOn && typeof window.Audio === 'function' && !clipFailed[CLIP_DIR + 'win.mp3']) playClipLine(CLIP_DIR + 'win.mp3', 'Bingo! Oh, well done, honey.');
      else speakText('Bingo!');
    } else {
      if (winTitleEl) winTitleEl.textContent = 'So close!';
      winCallsEl.textContent = detail.name + ' got BINGO first.';
      renderMiniCard({ card: detail.card, mask: detail.mask, label: detail.name + ' winning bingo card' });
      announce(detail.name + ' got BINGO first.');
      if (!simMode && soundOn && typeof window.Audio === 'function' && !clipFailed[CLIP_DIR + 'loss.mp3']) playClipLine(CLIP_DIR + 'loss.mp3', 'Oh, so close, sweetheart. Let\'s play again.');
    }
    winPanel.hidden = false;
    window.setTimeout(function () {
      if (againBtn) againBtn.focus();
    }, 0);
  }

  function claimHuman() {
    if (won || !gameReady) return false;
    winLine = findWin();
    humanReady = !!winLine;
    updateBingoBtn();
    if (!humanReady) {
      showHint('No BINGO yet. Mark every called square in a line first.');
      announce('No BINGO yet.');
      return false;
    }
    winnerInfo = { kind: 'human' };
    showEnd('win');
    return true;
  }

  function finishOpponentWin(opp) {
    if (won) return;
    winnerInfo = { kind: 'opponent', name: opp.name };
    showEnd('loss', opp);
  }

  function hideWin() {
    if (winPanel) winPanel.hidden = true;
    renderMiniCard(null);
  }

  function selectedDifficulty() {
    var picked = document.querySelector('input[name="cb-diff"]:checked');
    var value = picked ? picked.value : difficulty;
    return DIFFS[value] ? value : 'easy';
  }

  function applyDifficultyChoice(value) {
    var input;
    difficulty = DIFFS[value] ? value : 'easy';
    storageSet(DIFF_KEY, difficulty);
    input = document.querySelector('input[name="cb-diff"][value="' + difficulty + '"]');
    if (input) input.checked = true;
    renderSide();
  }

  function showLobby() {
    gameReady = false;
    pauseAuto();
    hideNextCountdown();
    hideStartCountdown();
    clearJobs();
    hideWin();
    if (lobbyEl) lobbyEl.hidden = false;
    applyDifficultyChoice(difficulty);
    updateBingoBtn();
    window.setTimeout(function () {
      if (lobbyStartBtn) lobbyStartBtn.focus();
    }, 0);
  }

  function hideLobby() {
    if (lobbyEl) lobbyEl.hidden = true;
  }

  function resetRound(keepLobby) {
    pauseAuto();
    hideNextCountdown();
    hideStartCountdown();
    cancelSpeech(false);
    clearJobs();
    upcomingDraws = [];
    callsSinceWarm = 0;
    pauseUser = false;
    pauseHidden = !!document.hidden;
    gamePaused = pauseActive();
    autoWanted = false;
    startFrozen = false;
    startFinishPending = false;
    humanClaimAt = 0;
    tableFrozen = false;
    dealCard();
    dealOpponents();
    focusIdx = 0;
    hideWin();
    renderBall(0);
    if (callNowEl) callNowEl.textContent = '—';
    if (callsEl) callsEl.textContent = 'Calls: 0';
    showHint('');
    renderCard();
    renderRecent();
    updateBest();
    renderSide();
    updateBingoBtn();
    if (!keepLobby) {
      announce('New card dealt. The free square is marked. Call next to start.');
      if (callBtn) callBtn.focus();
    }
    preloadUpcoming();
  }

  function startGame(diffValue) {
    unlockAudio();
    armClips();
    applyDifficultyChoice(diffValue || selectedDifficulty());
    hideLobby();
    gameReady = true;
    resetRound(false);
  }

  function newCard() {
    if (!gameReady) {
      showLobby();
      return;
    }
    resetRound(false);
  }

  function callNext() {
    var n, spoke;
    if (won || !gameReady) return;
    if (!simMode) unlockAudio();
    n = drawNumber();
    if (!n) {
      pauseAuto();
      announce('Every number has been called.');
      return;
    }
    called.push(n);
    calledSet[n] = true;
    if (!simMode) {
      callNowEl.textContent = callText(n);
      if (callsEl) callsEl.textContent = 'Calls: ' + called.length;
      renderBall(n);
      renderRecent();
      refreshCard();
      playPop();
      spoke = speakCall(n);
      if (!spoke) announce('Called ' + callText(n) + '.');
    }
    scheduleOpponentMarks(n);
    if (simMode) {
      markAllCalled();
      refreshHumanReady();
    } else {
      refreshHumanReady();
    }
    if (!simMode && autoPlaying && !won) scheduleAuto();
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

  function trapFocus(panel, e) {
    var nodes, first, last;
    if (e.key !== 'Tab' || panel.hidden) return;
    nodes = panel.querySelectorAll('a,button,input');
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
  }

  function simulateOne(diffValue, interval) {
    var guard = 0;
    var nextAt, stepTo;
    simMode = true;
    autoClaim = false;
    autoSpeed = interval || 5000;
    applyDifficultyChoice(diffValue);
    gameReady = true;
    resetRound(true);
    simNow = 0;
    humanClaimAt = 0;
    while (!won && guard < 80) {
      guard += 1;
      callNext();
      if (humanReady && !humanClaimAt) humanClaimAt = simNow + HUMAN_CLAIM_MS;
      nextAt = simNow + autoSpeed;
      stepTo = nextAt;
      if (humanClaimAt && humanClaimAt < stepTo) stepTo = humanClaimAt;
      processJobs(stepTo);
      if (!won && humanClaimAt && humanClaimAt <= nextAt) {
        simNow = humanClaimAt;
        claimHuman();
      }
      if (won) break;
      processJobs(nextAt);
      simNow = nextAt;
    }
    simMode = false;
    autoClaim = storageGet(AUTO_CLAIM_KEY) === 'on';
    autoSpeed = 5000;
    return {
      won: !!(winnerInfo && winnerInfo.kind === 'human'),
      calls: called.length,
      winner: winnerInfo
    };
  }

  function simulateGames(count, diffValue, interval) {
    var i, result, wins = 0, calls = 0;
    var n = Math.max(1, count || 1000);
    var diff = DIFFS[diffValue] ? diffValue : difficulty;
    var speed = interval || 5000;
    var started = Date.now();
    for (i = 0; i < n; i++) {
      result = simulateOne(diff, speed);
      if (result.won) wins += 1;
      calls += result.calls;
    }
    gameReady = false;
    showLobby();
    resetRound(true);
    updateSpeedBtns();
    return {
      difficulty: diff,
      games: n,
      wins: wins,
      winRate: wins / n,
      avgCalls: calls / n,
      ms: Date.now() - started,
      missDab: DIFFS[diff].missDab,
      missBingo: DIFFS[diff].missBingo,
      claimCalls: DIFFS[diff].claimCalls,
      callInterval: speed,
      humanClaimMs: HUMAN_CLAIM_MS
    };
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
    bingoBtn.addEventListener('keydown', ignoreHeldKey);
    callBtn.addEventListener('click', requestCall);
    autoBtn.addEventListener('click', toggleAuto);
    bingoBtn.addEventListener('click', function () {
      unlockAudio();
      claimHuman();
    });
    autoClaimEl.addEventListener('change', function () {
      autoClaim = !!autoClaimEl.checked;
      storageSet(AUTO_CLAIM_KEY, autoClaim ? 'on' : 'off');
      if (autoClaim && humanReady && !won) claimHuman();
    });
    soundBtn.addEventListener('click', function () {
      unlockAudio();
      setSound(!soundOn);
    });
    speedEl.addEventListener('click', onSpeedClick);
    newBtn.addEventListener('click', newCard);
    againBtn.addEventListener('click', function () { startGame(difficulty); });
    changeDiffBtn.addEventListener('click', showLobby);
    lobbyStartBtn.addEventListener('click', function () { startGame(selectedDifficulty()); });
    cardEl.addEventListener('click', onCardClick);
    cardEl.addEventListener('keydown', onCardKey);
    cardEl.addEventListener('focusin', onCardFocus);
    sideToggle.addEventListener('click', function () {
      var open = sideToggle.getAttribute('aria-expanded') === 'true';
      sideToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      sideToggle.querySelector('[aria-hidden="true"]').textContent = open ? 'Show' : 'Hide';
      sideBody.hidden = open;
    });
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && startActive) {
        e.preventDefault();
        skipStartCountdown();
      }
      if ((e.key === 'b' || e.key === 'B') && gameReady && !won && lobbyEl.hidden && winPanel.hidden) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        e.preventDefault();
        claimHuman();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        pauseForHidden();
      } else {
        resumeFromHidden();
      }
    });
    winPanel.addEventListener('keydown', function (e) { trapFocus(winPanel, e); });
    lobbyEl.addEventListener('keydown', function (e) { trapFocus(lobbyEl, e); });
    window.addEventListener('resize', renderSide);
  }

  function init() {
    var storedSound, storedDiff, storedClaim;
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
    winTitleEl = document.getElementById('cb-win-title');
    winMiniEl = document.getElementById('cb-win-mini');
    ballEl = document.getElementById('cb-ball');
    ballLetterEl = document.getElementById('cb-ball-letter');
    ballNumEl = document.getElementById('cb-ball-num');
    startEl = document.getElementById('cb-start');
    startNumEl = document.getElementById('cb-start-num');
    nextEl = document.getElementById('cb-next');
    ringEl = document.getElementById('cb-ring');
    ringValueEl = document.getElementById('cb-ring-value');
    bingoBtn = document.getElementById('cb-bingo');
    autoClaimEl = document.getElementById('cb-auto-claim');
    lobbyEl = document.getElementById('cb-lobby');
    lobbyStartBtn = document.getElementById('cb-lobby-start');
    changeDiffBtn = document.getElementById('cb-change-diff');
    playersEl = document.getElementById('cb-players');
    topEl = document.getElementById('cb-top');
    feedEl = document.getElementById('cb-feed');
    sideToggle = document.getElementById('cb-side-toggle');
    sideBody = document.getElementById('cb-side-body');
    sideToggleLabel = document.getElementById('cb-side-toggle-label');
    if (ringValueEl) {
      ringValueEl.style.strokeDasharray = String(RING);
      ringValueEl.style.strokeDashoffset = String(RING);
    }
    best = parseInt(storageGet(BEST_KEY) || '0', 10) || 0;
    storedSound = storageGet(SOUND_KEY);
    soundOn = storedSound !== 'off';
    storedDiff = storageGet(DIFF_KEY);
    difficulty = DIFFS[storedDiff] ? storedDiff : 'easy';
    storedClaim = storageGet(AUTO_CLAIM_KEY);
    autoClaim = storedClaim === 'on';
    if (autoClaimEl) autoClaimEl.checked = autoClaim;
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
    applyDifficultyChoice(difficulty);
    resetRound(true);
    showLobby();
    if (window.matchMedia && window.matchMedia('(max-width:800px)').matches && sideBody) {
      sideBody.hidden = true;
    }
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
          nextLeftMs: nextLeftMs,
          difficulty: difficulty,
          players: currentDiff().players,
          opponents: opponents.length,
          names: opponents.map(function (opp) { return opp.name; }),
          humanReady: humanReady,
          autoClaim: autoClaim,
          gameReady: gameReady,
          winner: winnerInfo,
          paused: gamePaused,
          pauseUser: pauseUser,
          pauseHidden: pauseHidden,
          autoWanted: autoWanted,
          claimLeftMs: claimLeftMs(),
          startFrozen: startFrozen,
          feed: feed.slice(),
          opponentSnap: opponents.map(function (opp) {
            return { name: opp.name, away: opp.away, bingo: opp.bingo, mask: opp.mask, missed: opp.missed.length, claimAt: opp.claimAt };
          }),
          top: opponents.slice().sort(function (a, b) { return a.away - b.away; }).slice(0, 5).map(function (opp) {
            return { name: opp.name, away: opp.away };
          })
        };
      },
      callNext: callNext,
      requestCall: requestCall,
      skipStart: skipStartCountdown,
      newCard: newCard,
      mark: toggleMark,
      startAuto: startAuto,
      pauseAuto: pauseAuto,
      startGame: startGame,
      claim: claimHuman,
      setAutoClaim: function (on) {
        autoClaim = !!on;
        if (autoClaimEl) autoClaimEl.checked = autoClaim;
        storageSet(AUTO_CLAIM_KEY, autoClaim ? 'on' : 'off');
        if (autoClaim && !won) refreshHumanReady();
      },
      simulateGames: simulateGames
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
