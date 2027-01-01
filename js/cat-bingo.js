/* Cat Bingo — original caller game for Cat's Meow Cat Rescue.
   Deal a 5x5 card, call cat things, and mark a row, column, or diagonal.
*/
(function () {
  'use strict';

  var BEST_KEY = 'cmcr-cat-bingo-best';
  var SOUND_KEY = 'cmcr-cat-bingo-sound';
  var AUTO_KEY = 'cmcr-cat-bingo-automark';
  var FREE = { id: 'free', label: 'FREE', icon: '', free: true };

  var SQUARES = [
    { id: 'zoomies', label: 'Zoomies', icon: '💨' },
    { id: 'biscuits', label: 'Biscuit Making', icon: '🐾' },
    { id: 'slow-blink', label: 'Slow Blink', icon: '😌' },
    { id: 'knocks-cup', label: 'Knocks Cup Off Table', icon: '☕' },
    { id: 'box-sitter', label: 'Box Sitter', icon: '📦' },
    { id: 'chirp-birds', label: 'Chirp at Birds', icon: '🐦' },
    { id: 'loaf', label: 'Loaf Mode', icon: '🍞' },
    { id: 'tail-flick', label: 'Tail Flick', icon: '🐈' },
    { id: 'hairball', label: 'Hairball', icon: '🙀' },
    { id: 'lap-nap', label: 'Lap Nap', icon: '😴' },
    { id: 'sprint-3am', label: '3 AM Sprint', icon: '🌙' },
    { id: 'sunbeam', label: 'Sunbeam Nap', icon: '☀️' },
    { id: 'toe-beans', label: 'Toe Beans', icon: '🫘' },
    { id: 'catnip', label: 'Catnip Crazy', icon: '🌿' },
    { id: 'head-bonk', label: 'Head Bonk', icon: '😻' },
    { id: 'purr', label: 'Purr Motor', icon: '🎵' },
    { id: 'if-i-fits', label: 'If I Fits I Sits', icon: '📥' },
    { id: 'scratch-post', label: 'Scratching Post', icon: '🪵' },
    { id: 'bird-watch', label: 'Bird Watching', icon: '🪟' },
    { id: 'under-bed', label: 'Hiding Under Bed', icon: '🛏️' },
    { id: 'belly-trap', label: 'Belly Trap', icon: '😈' },
    { id: 'yarn', label: 'Yarn Attack', icon: '🧶' },
    { id: 'laser', label: 'Laser Chase', icon: '🔴' },
    { id: 'kneading', label: 'Kneading Blanket', icon: '🧸' },
    { id: 'keyboard', label: 'Keyboard Walker', icon: '⌨️' },
    { id: 'water-sip', label: 'Water Glass Sip', icon: '💧' },
    { id: 'tuna', label: 'Tuna Begging', icon: '🐟' },
    { id: 'bag', label: 'Bag Explorer', icon: '🛍️' },
    { id: 'window-watch', label: 'Window Watch', icon: '👀' },
    { id: 'treat-dance', label: 'Treat Dance', icon: '💃' },
    { id: 'chin-scratch', label: 'Chin Scratch', icon: '🥰' },
    { id: 'paper-bag', label: 'Paper Bag Ambush', icon: '📄' },
    { id: 'door-dash', label: 'Door Dash', icon: '🚪' },
    { id: 'burrito', label: 'Blanket Burrito', icon: '🌯' },
    { id: 'sink-drink', label: 'Sink Drinker', icon: '🚰' },
    { id: 'feather', label: 'Feather Toy', icon: '🪶' },
    { id: 'litter-kick', label: 'Litter Kick', icon: '🧹' },
    { id: 'empty-bowl', label: 'Empty Bowl Stare', icon: '🥣' },
    { id: 'closet', label: 'Closet Explorer', icon: '🧥' },
    { id: 'sock-thief', label: 'Sock Thief', icon: '🧦' },
    { id: 'plant-nibble', label: 'Plant Nibble', icon: '🪴' },
    { id: 'curtain', label: 'Curtain Climber', icon: '🧗' },
    { id: 'alarm', label: 'Alarm Clock Pounce', icon: '⏰' },
    { id: 'laptop', label: 'Warm Laptop Sit', icon: '💻' },
    { id: 'grocery', label: 'Grocery Bag Dive', icon: '🛒' },
    { id: 'shadow', label: 'Shadow Hunter', icon: '👤' },
    { id: 'cardboard', label: 'Cardboard Castle', icon: '🏰' },
    { id: 'midnight', label: 'Midnight Zoom', icon: '🏃' }
  ];

  var LINES = (function () {
    var lines = [];
    var r, c, row, col, d1, d2;
    for (r = 0; r < 5; r++) {
      row = [];
      for (c = 0; c < 5; c++) row.push(r * 5 + c);
      lines.push({ kind: 'row', index: r, name: rowName(r), cells: row });
    }
    for (c = 0; c < 5; c++) {
      col = [];
      for (r = 0; r < 5; r++) col.push(r * 5 + c);
      lines.push({ kind: 'col', index: c, name: colName(c), cells: col });
    }
    d1 = [0, 6, 12, 18, 24];
    d2 = [4, 8, 12, 16, 20];
    lines.push({ kind: 'diag', index: 0, name: 'the diagonal from top left', cells: d1 });
    lines.push({ kind: 'diag', index: 1, name: 'the diagonal from top right', cells: d2 });
    return lines;
  })();

  var startPanel, playPanel, winPanel, cardEl, callBtn, startBtn, againBtn;
  var soundBtn, autoBtn, liveEl, callIcon, callLabel, callHint, calledList, calledCount;
  var bestEl, winBestEl, winCallsEl, burstEl;
  var reduceMotion = false;
  var soundOn = false;
  var autoMark = true;
  var audio = null;
  var card = [];
  var marked = [];
  var calledIds = [];
  var calledSet = {};
  var remaining = [];
  var playing = false;
  var won = false;
  var winLine = null;
  var best = 0;

  function rowName(r) {
    return ['the top row', 'the second row', 'the middle row', 'the fourth row', 'the bottom row'][r];
  }
  function colName(c) {
    return ['the first column', 'the second column', 'the middle column', 'the fourth column', 'the last column'][c];
  }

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

  function byId(id) {
    var i;
    if (id === 'free') return FREE;
    for (i = 0; i < SQUARES.length; i++) {
      if (SQUARES[i].id === id) return SQUARES[i];
    }
    return null;
  }

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(function () { liveEl.textContent = text; }, 30);
  }

  function unlockAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audio) audio = new AC();
      if (audio.state === 'suspended') audio.resume();
    } catch (err) { /* no audio output */ }
  }

  function meow() {
    var t, osc, gain, filter, lfo, lfoGain;
    if (!soundOn) return;
    unlockAudio();
    if (!audio) return;
    t = audio.currentTime;
    osc = audio.createOscillator();
    gain = audio.createGain();
    filter = audio.createBiquadFilter();
    lfo = audio.createOscillator();
    lfoGain = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.22);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.34);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t);
    filter.Q.value = 2.4;
    lfo.frequency.value = 18;
    lfoGain.gain.value = 18;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.07, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.36);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.38);
    lfo.stop(t + 0.38);
  }

  function purrWin() {
    var i;
    if (!soundOn) return;
    unlockAudio();
    if (!audio) return;
    for (i = 0; i < 3; i++) {
      tone(523 + i * 80, 0.12, 0.08 * i);
    }
  }

  function tone(freq, dur, when) {
    var t, o, g;
    if (!soundOn || !audio) return;
    t = audio.currentTime + (when || 0);
    o = audio.createOscillator();
    g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function dealCard() {
    var picks = shuffle(SQUARES).slice(0, 24);
    var i;
    card = [];
    marked = [];
    for (i = 0; i < 25; i++) {
      if (i === 12) {
        card.push(FREE);
        marked.push(true);
      } else {
        card.push(picks[i > 12 ? i - 1 : i]);
        marked.push(false);
      }
    }
  }

  function renderCard() {
    var html = '';
    var i, sq, isMarked, called, win;
    var focusedIdx = null;
    var restore;
    if (cardEl && document.activeElement && cardEl.contains(document.activeElement)) {
      focusedIdx = document.activeElement.getAttribute('data-idx');
    }
    for (i = 0; i < 25; i++) {
      sq = card[i];
      isMarked = marked[i];
      called = sq.free || !!calledSet[sq.id];
      win = winLine && winLine.cells.indexOf(i) !== -1;
      html += '<button type="button" class="cb-cell'
        + (sq.free ? ' is-free' : '')
        + (isMarked ? ' is-marked' : '')
        + (called && !isMarked ? ' is-called' : '')
        + (win ? ' is-win' : '')
        + '" data-idx="' + i + '"'
        + ' aria-pressed="' + (isMarked ? 'true' : 'false') + '"'
        + ' aria-label="' + cellLabel(sq, isMarked, called) + '">';
      if (sq.free) {
        html += '<img src="logo-cats-64.png" alt="" width="28" height="28">';
        html += '<span class="cb-cell-label">FREE</span>';
      } else {
        html += '<span class="cb-cell-icon" aria-hidden="true">' + sq.icon + '</span>';
        html += '<span class="cb-cell-label">' + sq.label + '</span>';
      }
      html += '</button>';
    }
    cardEl.innerHTML = html;
    if (focusedIdx !== null) {
      restore = cardEl.querySelector('.cb-cell[data-idx="' + focusedIdx + '"]');
      if (restore) restore.focus();
    }
  }

  function cellLabel(sq, isMarked, called) {
    if (sq.free) return 'Free square, marked';
    if (isMarked) return sq.label + ', marked';
    if (called) return sq.label + ', called, not marked yet';
    return sq.label + ', not called yet';
  }

  function renderCalled() {
    var html = '';
    var i, item;
    for (i = calledIds.length - 1; i >= 0; i--) {
      item = byId(calledIds[i]);
      html += '<li><span aria-hidden="true">' + item.icon + '</span> ' + item.label + '</li>';
    }
    calledList.innerHTML = html || '<li class="cb-called-empty">No calls yet. Tap Meow when you are ready.</li>';
    calledCount.textContent = String(calledIds.length);
  }

  function findWin() {
    var i, line, c, ok;
    for (i = 0; i < LINES.length; i++) {
      line = LINES[i];
      ok = true;
      for (c = 0; c < line.cells.length; c++) {
        if (!marked[line.cells[c]]) { ok = false; break; }
      }
      if (ok) return line;
    }
    return null;
  }

  function markIndex(idx, silent) {
    if (!playing || won) return false;
    if (idx < 0 || idx > 24 || marked[idx]) return false;
    if (!card[idx].free && !calledSet[card[idx].id]) {
      if (!silent) announce(card[idx].label + ' has not been called yet.');
      return false;
    }
    marked[idx] = true;
    return true;
  }

  function autoMarkCalled(id) {
    var i;
    if (!autoMark) return;
    for (i = 0; i < 25; i++) {
      if (card[i].id === id) markIndex(i, true);
    }
  }

  function showReveal(item) {
    callIcon.textContent = item.icon;
    callLabel.textContent = item.label;
    callHint.textContent = cardHas(item.id)
      ? (autoMark ? 'On your card — marked!' : 'On your card — tap the square to mark it.')
      : 'Not on this card. Keep going!';
    callIcon.parentElement.classList.remove('is-pop');
    if (!reduceMotion) {
      void callIcon.parentElement.offsetWidth;
      callIcon.parentElement.classList.add('is-pop');
    }
  }

  function cardHas(id) {
    var i;
    for (i = 0; i < 25; i++) if (card[i].id === id) return true;
    return false;
  }

  function nextCall() {
    var id, item, idx;
    if (!playing || won) return;
    if (!remaining.length) {
      announce('Every cat thing has been called.');
      return;
    }
    idx = Math.floor(Math.random() * remaining.length);
    id = remaining.splice(idx, 1)[0];
    item = byId(id);
    calledIds.push(id);
    calledSet[id] = true;
    autoMarkCalled(id);
    showReveal(item);
    renderCard();
    renderCalled();
    meow();
    announce('Called: ' + item.label + '. ' + calledIds.length + ' calls so far.');
    checkWin();
  }

  function checkWin() {
    var line = findWin();
    if (!line) return;
    won = true;
    winLine = line;
    playing = false;
    renderCard();
    saveBest(calledIds.length);
    showWin(line);
  }

  function saveBest(calls) {
    if (!best || calls < best) {
      best = calls;
      storageSet(BEST_KEY, String(best));
    }
    updateBest();
  }

  function updateBest() {
    var text = best ? ('Fewest calls to BINGO: ' + best) : 'No BINGO yet — deal a card and play.';
    if (bestEl) bestEl.textContent = text;
    if (winBestEl) winBestEl.textContent = best ? ('Best: ' + best + ' calls') : '';
  }

  function showWin(line) {
    winCallsEl.textContent = 'BINGO in ' + calledIds.length + ' calls on ' + line.name + '.';
    updateBest();
    winPanel.hidden = false;
    playPanel.classList.add('is-won');
    burst(line);
    purrWin();
    announce('BINGO! You filled ' + line.name + ' in ' + calledIds.length + ' calls.');
    window.setTimeout(function () {
      if (againBtn) againBtn.focus();
    }, reduceMotion ? 0 : 280);
  }

  function burst() {
    var i, el, n;
    if (!burstEl) return;
    burstEl.innerHTML = '';
    if (reduceMotion) return;
    n = 18;
    for (i = 0; i < n; i++) {
      el = document.createElement('span');
      el.className = 'cb-paw';
      el.textContent = i % 3 === 0 ? '🐾' : (i % 3 === 1 ? '✨' : '🎉');
      el.style.left = (8 + Math.random() * 84) + '%';
      el.style.animationDelay = (Math.random() * 0.35) + 's';
      el.style.setProperty('--dx', ((Math.random() * 80) - 40) + 'px');
      burstEl.appendChild(el);
    }
  }

  function hideWin() {
    winPanel.hidden = true;
    playPanel.classList.remove('is-won');
    if (burstEl) burstEl.innerHTML = '';
  }

  function startGame() {
    dealCard();
    calledIds = [];
    calledSet = {};
    remaining = SQUARES.map(function (s) { return s.id; });
    playing = true;
    won = false;
    winLine = null;
    hideWin();
    startPanel.hidden = true;
    playPanel.hidden = false;
    callIcon.textContent = '🎱';
    callLabel.textContent = 'Ready when you are';
    callHint.textContent = autoMark
      ? 'Auto-mark is on. Tap Meow and the card fills itself.'
      : 'Auto-mark is off. After a call, tap the matching square.';
    renderCard();
    renderCalled();
    announce('Card dealt. Free square is marked. Tap Meow for the first call.');
    callBtn.focus();
  }

  function setSound(on) {
    soundOn = !!on;
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    storageSet(SOUND_KEY, soundOn ? 'on' : 'off');
    if (soundOn) unlockAudio();
  }

  function setAuto(on) {
    autoMark = !!on;
    autoBtn.setAttribute('aria-pressed', autoMark ? 'true' : 'false');
    autoBtn.textContent = autoMark ? 'Auto-mark on' : 'Auto-mark off';
    storageSet(AUTO_KEY, autoMark ? 'on' : 'off');
    if (playing && !won) {
      callHint.textContent = autoMark
        ? 'Auto-mark is on. Called squares mark themselves.'
        : 'Auto-mark is off. Tap a called square to mark it.';
    }
  }

  function onCardClick(e) {
    var btn = e.target.closest('.cb-cell');
    var idx;
    if (!btn || !cardEl.contains(btn)) return;
    idx = parseInt(btn.getAttribute('data-idx'), 10);
    if (autoMark) {
      announce(cellLabel(card[idx], marked[idx], card[idx].free || !!calledSet[card[idx].id]));
      return;
    }
    if (markIndex(idx, false)) {
      renderCard();
      announce('Marked ' + card[idx].label + '.');
      checkWin();
    }
  }

  function onKey(e) {
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target === callBtn || (playing && !won && e.target === document.body)) {
        if (e.target === document.body) {
          e.preventDefault();
          nextCall();
        }
      }
    }
  }

  function bind() {
    startBtn.addEventListener('click', startGame);
    againBtn.addEventListener('click', startGame);
    callBtn.addEventListener('click', nextCall);
    soundBtn.addEventListener('click', function () { setSound(!soundOn); });
    autoBtn.addEventListener('click', function () { setAuto(!autoMark); });
    cardEl.addEventListener('click', onCardClick);
    document.addEventListener('keydown', onKey);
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
    startPanel = document.getElementById('cb-start');
    playPanel = document.getElementById('cb-play');
    winPanel = document.getElementById('cb-win');
    cardEl = document.getElementById('cb-card');
    callBtn = document.getElementById('cb-call');
    startBtn = document.getElementById('cb-start-btn');
    againBtn = document.getElementById('cb-again');
    soundBtn = document.getElementById('cb-sound');
    autoBtn = document.getElementById('cb-auto');
    liveEl = document.getElementById('cb-live');
    callIcon = document.getElementById('cb-call-icon');
    callLabel = document.getElementById('cb-call-label');
    callHint = document.getElementById('cb-call-hint');
    calledList = document.getElementById('cb-called');
    calledCount = document.getElementById('cb-called-count');
    bestEl = document.getElementById('cb-best');
    winBestEl = document.getElementById('cb-win-best');
    winCallsEl = document.getElementById('cb-win-calls');
    burstEl = document.getElementById('cb-burst');
    reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    best = parseInt(storageGet(BEST_KEY) || '0', 10) || 0;
    soundOn = storageGet(SOUND_KEY) === 'on';
    autoMark = storageGet(AUTO_KEY) !== 'off';
    setSound(soundOn);
    setAuto(autoMark);
    updateBest();
    bind();
    window.CatBingo = {
      squares: SQUARES,
      lines: LINES,
      findWin: findWin,
      getState: function () {
        return {
          card: card,
          marked: marked.slice(),
          calledIds: calledIds.slice(),
          playing: playing,
          won: won,
          winLine: winLine,
          calls: calledIds.length,
          best: best
        };
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
