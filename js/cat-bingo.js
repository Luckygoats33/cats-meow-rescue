/* Cat Bingo — classic 5x5 number bingo for Cat's Meow Cat Rescue. */
(function () {
  'use strict';

  var BEST_KEY = 'cmcr-cat-bingo-best';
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

  var cardEl, callBtn, newBtn, againBtn, callNowEl, callsEl, recentEl, bestEl, hintEl, liveEl, winPanel, winCallsEl;
  var card = [];
  var marked = [];
  var called = [];
  var calledSet = {};
  var remaining = [];
  var won = false;
  var winLine = null;
  var best = 0;
  var focusIdx = 0;
  var hintTimer = 0;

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

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(function () { liveEl.textContent = text; }, 30);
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
    remaining = [];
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

  function renderRecent() {
    var html = '';
    var i, start;
    if (!called.length) {
      recentEl.innerHTML = '<li class="is-empty">No calls yet</li>';
      return;
    }
    start = Math.max(0, called.length - 5);
    for (i = called.length - 1; i >= start; i--) {
      html += '<li>' + callText(called[i]) + '</li>';
    }
    recentEl.innerHTML = html;
  }

  function updateBest() {
    bestEl.textContent = best ? ('Fewest calls to BINGO: ' + best) : 'No BINGO yet';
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
    dealCard();
    focusIdx = 0;
    hideWin();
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
    var n;
    if (won) return;
    n = drawNumber();
    if (!n) {
      announce('Every number has been called.');
      return;
    }
    called.push(n);
    calledSet[n] = true;
    callNowEl.textContent = callText(n);
    if (callsEl) callsEl.textContent = 'Calls: ' + called.length;
    renderRecent();
    refreshCard();
    announce('Called ' + callText(n) + '.');
    maybeWin();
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

  function bind() {
    callBtn.addEventListener('click', callNext);
    newBtn.addEventListener('click', newCard);
    againBtn.addEventListener('click', newCard);
    cardEl.addEventListener('click', onCardClick);
    cardEl.addEventListener('keydown', onCardKey);
    cardEl.addEventListener('focusin', onCardFocus);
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
    cardEl = document.getElementById('cb-card');
    callBtn = document.getElementById('cb-call');
    newBtn = document.getElementById('cb-new');
    againBtn = document.getElementById('cb-again');
    callNowEl = document.getElementById('cb-call-now');
    callsEl = document.getElementById('cb-calls');
    recentEl = document.getElementById('cb-recent');
    bestEl = document.getElementById('cb-best');
    hintEl = document.getElementById('cb-hint');
    liveEl = document.getElementById('cb-live');
    winPanel = document.getElementById('cb-win');
    winCallsEl = document.getElementById('cb-win-calls');
    best = parseInt(storageGet(BEST_KEY) || '0', 10) || 0;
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
          best: best
        };
      },
      callNext: callNext,
      newCard: newCard,
      mark: toggleMark
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
