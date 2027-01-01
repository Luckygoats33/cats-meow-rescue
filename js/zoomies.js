/* Zoomies — Road to a Forever Home.
   Guide the logo cat through three short rooms, collect toys, and reach the door.
*/
(function () {
  'use strict';

  var BEST_KEY = 'cmcr-zoomies-best';
  var ADOPT = '/#cats';
  var W = 960;
  var H = 540;
  var CAT_R = 22;

  var LEVELS = [
    {
      name: 'Living room',
      floor: '#F3D7B0',
      photo: 'images/fold-kitten-7725961.webp',
      line: 'A warm nap is waiting after this room.',
      items: [{ x: 220, y: 150, label: 'Yarn' }, { x: 500, y: 390, label: 'Treat' }, { x: 700, y: 150, label: 'Mouse' }],
      blocks: [{ x: 340, y: 120, w: 90, h: 70, label: 'Box' }],
      hazard: { x: 560, y: 400, r: 28, vx: 70, label: 'Vacuum' }
    },
    {
      name: 'Kitchen',
      floor: '#F6E7C8',
      photo: 'images/help-foster-tuxedo.webp',
      line: 'The kitchen is quieter with a full bowl.',
      items: [{ x: 180, y: 150, label: 'Treat' }, { x: 430, y: 400, label: 'Yarn' }, { x: 760, y: 150, label: 'Feather' }],
      blocks: [{ x: 300, y: 120, w: 120, h: 54, label: 'Chair' }],
      hazard: { x: 620, y: 400, r: 26, vx: -80, label: 'Vacuum' }
    },
    {
      name: 'Front hall',
      floor: '#EED3B4',
      photo: 'images/help-volunteer-gray.webp',
      line: 'The last door is the one that matters.',
      items: [{ x: 200, y: 150, label: 'Toy' }, { x: 390, y: 400, label: 'Treat' }, { x: 640, y: 150, label: 'Yarn' }],
      blocks: [{ x: 500, y: 120, w: 80, h: 80, label: 'Plant' }],
      hazard: { x: 360, y: 400, r: 26, vx: 90, label: 'Vacuum' }
    }
  ];

  var canvas, ctx, overlay, hud, roomEl, scoreEl, helpBtn, liveEl;
  var catImg = new Image();
  var mode = 'howto';
  var levelIndex = 0;
  var score = 0;
  var best = 0;
  var cat = { x: 80, y: 270, tx: 80, ty: 270 };
  var keys = { l: false, r: false, u: false, d: false };
  var items = [];
  var blocks = [];
  var hazard = null;
  var doorOpen = false;
  var reduce = false;
  var last = 0;
  var pausedHelp = false;
  var safeT = 0;

  function loadBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (err) { return 0; }
  }
  function saveBest(n) {
    try { localStorage.setItem(BEST_KEY, String(n)); } catch (err) { /* private mode */ }
  }
  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(function () { liveEl.textContent = text; }, 30);
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function level() { return LEVELS[levelIndex]; }

  function resetLevel() {
    var lv = level();
    cat.x = 80;
    cat.y = H / 2;
    cat.tx = cat.x;
    cat.ty = cat.y;
    items = lv.items.map(function (it) { return { x: it.x, y: it.y, label: it.label, got: false }; });
    blocks = lv.blocks.slice();
    hazard = { x: lv.hazard.x, y: lv.hazard.y, r: lv.hazard.r, vx: lv.hazard.vx, label: lv.hazard.label };
    doorOpen = false;
    safeT = 0;
    score = items.length ? 0 : score;
    updateHud();
  }

  function collected() {
    return items.filter(function (it) { return it.got; }).length;
  }

  function updateHud() {
    if (roomEl) roomEl.textContent = level().name;
    if (scoreEl) scoreEl.textContent = 'Toys ' + collected() + '/' + items.length;
  }

  function howToHTML(startLabel) {
    return '<div class="zm-card">'
      + '<h2>How to play</h2>'
      + '<p class="zm-goal">Guide the rescue cat to the Forever Home door.</p>'
      + '<ol class="zm-steps">'
      + '<li><img src="logo-cats-64.png" alt="">Tap or click where the cat should go.</li>'
      + '<li><img src="logo-cats-64.png" alt="">Collect the toys and treats in the room.</li>'
      + '<li><img src="logo-cats-64.png" alt="">Avoid the obstacles, then reach the door.</li>'
      + '</ol>'
      + '<button type="button" class="btn btn--pri" data-act="start">' + startLabel + '</button>'
      + '</div>';
  }

  function levelCardHTML() {
    var lv = level();
    var last = levelIndex === LEVELS.length - 1;
    return '<div class="zm-card">'
      + '<img class="zm-photo" src="' + lv.photo + '" alt="A cat from Cat\'s Meow Cat Rescue">'
      + '<h2>' + (last ? 'Forever Home' : 'Room clear') + '</h2>'
      + '<p>' + lv.line + '</p>'
      + '<p class="fine">Cats like this are waiting at Cat\'s Meow.</p>'
      + '<a class="btn btn--outline" href="' + ADOPT + '">Adopt a Real Cat</a>'
      + '<button type="button" class="btn btn--pri" data-act="' + (last ? 'again' : 'next') + '">' + (last ? 'Play Again' : 'Next Level') + '</button>'
      + '</div>';
  }

  function showOverlay(html) {
    overlay.hidden = false;
    overlay.innerHTML = html;
    var focus = overlay.querySelector('[data-act], a, button');
    if (focus) focus.focus({ preventScroll: true });
  }

  function hideOverlay() {
    overlay.hidden = true;
    overlay.innerHTML = '';
  }

  function startLevel(announceStart) {
    mode = 'play';
    pausedHelp = false;
    resetLevel();
    hud.hidden = false;
    hideOverlay();
    canvas.focus({ preventScroll: true });
    if (announceStart) announce(level().name + '. Collect the toys, then reach the door.');
  }

  function openHelp() {
    if (mode !== 'play') return;
    pausedHelp = true;
    showOverlay(howToHTML('Keep playing'));
    announce('How to play. The game is paused.');
  }

  function finishLevel() {
    mode = 'level';
    hud.hidden = true;
    if (levelIndex + 1 > best) {
      best = levelIndex + 1;
      saveBest(best);
    }
    showOverlay(levelCardHTML());
    announce(level().name + ' clear. Cats like this are waiting at Cat\'s Meow.');
  }

  function hitBlock(x, y) {
    var i, b;
    for (i = 0; i < blocks.length; i++) {
      b = blocks[i];
      if (x > b.x - CAT_R && x < b.x + b.w + CAT_R && y > b.y - CAT_R && y < b.y + b.h + CAT_R) return true;
    }
    return false;
  }

  function bumpHome() {
    cat.x = 80;
    cat.y = H / 2;
    cat.tx = cat.x;
    cat.ty = cat.y;
    safeT = 1.1;
    announce('Oops. The cat stepped back to try again.');
  }

  function tick(dt) {
    var sp = reduce ? 220 : 180;
    var dx, dy, dist, nx, ny;
    if (mode !== 'play' || pausedHelp) return;
    if (safeT > 0) safeT -= dt;
    if (keys.l) cat.tx = cat.x - 40;
    if (keys.r) cat.tx = cat.x + 40;
    if (keys.u) cat.ty = cat.y - 40;
    if (keys.d) cat.ty = cat.y + 40;
    dx = cat.tx - cat.x;
    dy = cat.ty - cat.y;
    dist = Math.sqrt(dx * dx + dy * dy) || 1;
    if (dist > 2) {
      nx = cat.x + (dx / dist) * sp * dt;
      ny = cat.y + (dy / dist) * sp * dt;
      if (!hitBlock(nx, cat.y)) cat.x = nx;
      else if (!hitBlock(cat.x, cat.y + (dy < 0 ? -sp * dt : sp * dt))) cat.y += dy < 0 ? -sp * dt : sp * dt;
      if (!hitBlock(cat.x, ny)) cat.y = ny;
    }
    cat.x = clamp(cat.x, CAT_R + 8, W - CAT_R - 8);
    cat.y = clamp(cat.y, CAT_R + 8, H - CAT_R - 8);

    if (hazard) {
      hazard.x += hazard.vx * dt;
      if (hazard.x < 210 || hazard.x > W - 170) hazard.vx *= -1;
      dx = cat.x - hazard.x;
      dy = cat.y - hazard.y;
      if (safeT <= 0 && dx * dx + dy * dy < (CAT_R + hazard.r) * (CAT_R + hazard.r)) bumpHome();
    }

    items.forEach(function (it) {
      var ix, iy;
      if (it.got) return;
      ix = cat.x - it.x;
      iy = cat.y - it.y;
      if (ix * ix + iy * iy < (CAT_R + 16) * (CAT_R + 16)) {
        it.got = true;
        updateHud();
        announce('Collected ' + it.label + '. Toys ' + collected() + ' of ' + items.length + '.');
      }
    });
    doorOpen = collected() === items.length;
    if (doorOpen && cat.x > W - 78 && cat.y > H / 2 - 54 && cat.y < H / 2 + 54) finishLevel();
  }

  function fitCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.max(1, Math.round(rect.width));
    var cssH = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.setTransform(dpr * cssW / W, 0, 0, dpr * cssH / H, 0, 0);
  }

  function drawYarn(x, y) {
    ctx.fillStyle = '#C45C26';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F3D48A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x - 2, y, 10, 0.4, 2.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 3, y + 1, 7, 3.4, 5.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 8);
    ctx.quadraticCurveTo(x + 22, y + 16, x + 14, y + 22);
    ctx.stroke();
  }

  function drawMouse(x, y) {
    ctx.fillStyle = '#8A8178';
    ctx.beginPath();
    ctx.ellipse(x - 2, y + 2, 14, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 12, y - 6, 5, 0, Math.PI * 2);
    ctx.arc(x - 4, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E7B7B0';
    ctx.beginPath();
    ctx.arc(x - 12, y - 6, 2.4, 0, Math.PI * 2);
    ctx.arc(x - 4, y - 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1810';
    ctx.beginPath();
    ctx.arc(x - 14, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8A8178';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 4);
    ctx.quadraticCurveTo(x + 22, y + 2, x + 20, y - 8);
    ctx.stroke();
  }

  function drawTreat(x, y) {
    ctx.fillStyle = '#C47A2C';
    ctx.beginPath();
    ctx.ellipse(x - 2, y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 18, y - 7);
    ctx.lineTo(x + 18, y + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF9F2';
    ctx.beginPath();
    ctx.arc(x - 8, y - 1, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFeather(x, y) {
    ctx.strokeStyle = '#6B4A32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 16);
    ctx.quadraticCurveTo(x + 2, y, x + 4, y - 16);
    ctx.stroke();
    ctx.fillStyle = '#D4A017';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 14);
    ctx.quadraticCurveTo(x + 16, y - 6, x + 4, y + 2);
    ctx.quadraticCurveTo(x - 10, y - 4, x + 3, y - 14);
    ctx.fill();
    ctx.fillStyle = '#B22222';
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 2);
    ctx.quadraticCurveTo(x + 14, y + 4, x + 2, y + 12);
    ctx.quadraticCurveTo(x - 8, y + 6, x + 2, y - 2);
    ctx.fill();
  }

  function drawBall(x, y) {
    ctx.fillStyle = '#B22222';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF9F2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0.6, 2.4);
    ctx.stroke();
    ctx.fillStyle = '#D4A017';
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawToy(it) {
    if (it.label === 'Yarn') drawYarn(it.x, it.y);
    else if (it.label === 'Mouse') drawMouse(it.x, it.y);
    else if (it.label === 'Treat') drawTreat(it.x, it.y);
    else if (it.label === 'Feather') drawFeather(it.x, it.y);
    else drawBall(it.x, it.y);
  }

  function draw() {
    var lv = level();
    var i, it, b;
    fitCanvas();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = lv.floor;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#C9A27A';
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);

    ctx.fillStyle = doorOpen ? '#B22222' : '#8B5A3C';
    ctx.fillRect(W - 70, H / 2 - 54, 52, 108);
    ctx.fillStyle = '#FFF9F2';
    ctx.font = '700 13px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(doorOpen ? 'Forever' : 'Locked', W - 44, H / 2 - 4);
    ctx.fillText(doorOpen ? 'Home' : 'Door', W - 44, H / 2 + 14);

    for (i = 0; i < blocks.length; i++) {
      b = blocks[i];
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#FFF9F2';
      ctx.font = '700 14px Montserrat, sans-serif';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 4);
    }
    if (hazard) {
      ctx.fillStyle = '#2D1810';
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, hazard.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF9F2';
      ctx.font = '700 12px Montserrat, sans-serif';
      ctx.fillText(hazard.label, hazard.x, hazard.y + 4);
    }
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.got) continue;
      drawToy(it);
      ctx.fillStyle = '#2D1810';
      ctx.font = '700 12px Montserrat, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.label, it.x, it.y + 34);
    }
    if (catImg.complete) ctx.drawImage(catImg, cat.x - 22, cat.y - 22, 44, 44);
  }

  function loop(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    tick(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function canvasPoint(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height)
    };
  }

  function focusIsInteractive() {
    var ae = document.activeElement;
    var tag, role;
    if (!ae || ae === document.body || ae === document.documentElement) return false;
    tag = ae.tagName;
    if (tag === 'A' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    role = ae.getAttribute('role');
    return role === 'button' || role === 'link';
  }

  function bind() {
    canvas.addEventListener('pointerdown', function (e) {
      var p;
      if (mode !== 'play' || pausedHelp) return;
      p = canvasPoint(e);
      cat.tx = p.x;
      cat.ty = p.y;
    });
    helpBtn.addEventListener('click', openHelp);
    overlay.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.getAttribute('data-act') === 'start') {
        if (pausedHelp) {
          pausedHelp = false;
          hideOverlay();
          canvas.focus({ preventScroll: true });
          announce('Back to the game.');
        } else {
          levelIndex = 0;
          startLevel(true);
        }
      } else if (act.getAttribute('data-act') === 'next') {
        levelIndex += 1;
        startLevel(true);
      } else if (act.getAttribute('data-act') === 'again') {
        levelIndex = 0;
        mode = 'howto';
        showOverlay(howToHTML('Start'));
      }
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && focusIsInteractive()) return;
      if (mode === 'play' && !pausedHelp && document.activeElement === canvas) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; e.preventDefault(); }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; e.preventDefault(); }
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.u = true; e.preventDefault(); }
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.d = true; e.preventDefault(); }
      }
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
    });
  }

  function init() {
    canvas = document.getElementById('zoomies-canvas');
    ctx = canvas.getContext('2d');
    overlay = document.getElementById('zm-overlay');
    hud = document.getElementById('zm-hud');
    roomEl = document.getElementById('zm-room');
    scoreEl = document.getElementById('zm-score');
    helpBtn = document.getElementById('zm-help');
    liveEl = document.getElementById('zm-live');
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    best = loadBest();
    catImg.src = 'logo-cats-64.png';
    bind();
    resetLevel();
    showOverlay(howToHTML('Start'));
    announce('Zoomies. Road to a Forever Home.');
    requestAnimationFrame(loop);
    window.Zoomies = {
      state: function () {
        return {
          mode: mode,
          level: levelIndex,
          room: level().name,
          toys: collected(),
          doorOpen: doorOpen,
          cat: { x: cat.x, y: cat.y },
          items: items.map(function (it) { return { x: it.x, y: it.y, got: it.got, label: it.label }; }),
          hazard: hazard ? { x: hazard.x, y: hazard.y } : null,
          best: best
        };
      },
      canvasSize: function () { return { w: W, h: H }; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
