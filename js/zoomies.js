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
  var portrait = false;

  var LEVELS = [
    {
      name: 'Living room',
      floor: '#F3D7B0',
      photo: 'images/fold-kitten-7725961.webp',
      line: 'A warm nap is waiting after this room.',
      tip: 'Go around the box. Touching the vacuum sends you back to the start.',
      items: [{ x: 200, y: 140, label: 'Yarn' }, { x: 470, y: 400, label: 'Treat' }, { x: 720, y: 140, label: 'Mouse' }],
      blocks: [{ x: 330, y: 210, w: 100, h: 78, label: 'Box' }],
      hazard: { kind: 'vacuum', x: 620, y: 390, r: 28, vx: 70, label: 'Vacuum' },
      portrait: {
        items: [{ x: 90, y: 120, label: 'Yarn' }, { x: 200, y: 400, label: 'Treat' }, { x: 300, y: 140, label: 'Mouse' }],
        blocks: [{ x: 140, y: 220, w: 100, h: 72, label: 'Box' }],
        hazard: { kind: 'vacuum', x: 250, y: 430, r: 26, vx: 55, label: 'Vacuum' }
      }
    },
    {
      name: 'Kitchen',
      floor: '#F6E7C8',
      photo: 'images/help-foster-tuxedo.webp',
      line: 'The kitchen is quieter with a full bowl.',
      tip: 'The shiny patch is slippery. Go around it, or cross slowly.',
      items: [{ x: 170, y: 150, label: 'Treat' }, { x: 250, y: 400, label: 'Yarn' }, { x: 760, y: 150, label: 'Feather' }],
      blocks: [{ x: 620, y: 300, w: 110, h: 58, label: 'Chair' }],
      slip: { x: 340, y: 180, w: 220, h: 180, label: 'Slippery' },
      hazard: null,
      portrait: {
        items: [{ x: 80, y: 120, label: 'Treat' }, { x: 90, y: 400, label: 'Yarn' }, { x: 300, y: 130, label: 'Feather' }],
        blocks: [{ x: 230, y: 330, w: 100, h: 54, label: 'Chair' }],
        slip: { x: 110, y: 190, w: 170, h: 150, label: 'Slippery' },
        hazard: null
      }
    },
    {
      name: 'Bedroom',
      floor: '#E7D3C4',
      photo: 'images/help-volunteer-gray.webp',
      line: 'The last door is the one that matters.',
      tip: 'Sneak around the sleeping dog. Stepping on the dog sends you back.',
      items: [{ x: 180, y: 150, label: 'Toy' }, { x: 180, y: 400, label: 'Treat' }, { x: 700, y: 400, label: 'Yarn' }],
      blocks: [{ x: 300, y: 118, w: 150, h: 70, label: 'Bed' }],
      dog: { x: 470, y: 300, w: 150, h: 90, label: 'Sleeping dog' },
      hazard: null,
      portrait: {
        items: [{ x: 80, y: 130, label: 'Toy' }, { x: 80, y: 410, label: 'Treat' }, { x: 300, y: 400, label: 'Yarn' }],
        blocks: [{ x: 150, y: 200, w: 130, h: 64, label: 'Bed' }],
        dog: { x: 140, y: 300, w: 140, h: 84, label: 'Sleeping dog' },
        hazard: null
      }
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
  var slip = null;
  var dog = null;
  var doorOpen = false;
  var reduce = false;
  var last = 0;
  var pausedHelp = false;
  var roomIntro = false;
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

  function wantsPortrait() {
    return window.innerWidth < window.innerHeight || window.innerWidth <= 600;
  }

  function applyLayout() {
    portrait = wantsPortrait();
    W = portrait ? 390 : 960;
    H = portrait ? 520 : 540;
  }

  function roomSpec() {
    var lv = level();
    return portrait && lv.portrait ? lv.portrait : lv;
  }

  function resetLevel() {
    var spec = roomSpec();
    applyLayout();
    spec = roomSpec();
    cat.x = portrait ? 52 : 80;
    cat.y = H / 2;
    cat.tx = cat.x;
    cat.ty = cat.y;
    items = spec.items.map(function (it) { return { x: it.x, y: it.y, label: it.label, got: false }; });
    blocks = spec.blocks.slice();
    hazard = spec.hazard ? { kind: spec.hazard.kind, x: spec.hazard.x, y: spec.hazard.y, r: spec.hazard.r, vx: spec.hazard.vx, label: spec.hazard.label } : null;
    slip = spec.slip ? { x: spec.slip.x, y: spec.slip.y, w: spec.slip.w, h: spec.slip.h, label: spec.slip.label } : null;
    dog = spec.dog ? { x: spec.dog.x, y: spec.dog.y, w: spec.dog.w, h: spec.dog.h, label: spec.dog.label } : null;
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
      + '<ul class="zm-rules">'
      + '<li>Collect all 3 toys to unlock the door.</li>'
      + '<li>Touching the vacuum sends you back to the start of the room.</li>'
      + '<li>Tap or click where to go, or use the arrow keys.</li>'
      + '</ul>'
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

  function roomIntroHTML() {
    var lv = level();
    return '<div class="zm-card zm-tip">'
      + '<h2>' + lv.name + '</h2>'
      + '<p class="zm-goal">' + lv.tip + '</p>'
      + '<p class="fine">Tap, click, or press a key to start.</p>'
      + '</div>';
  }

  function startLevel(announceStart) {
    mode = 'play';
    pausedHelp = false;
    roomIntro = true;
    resetLevel();
    hud.hidden = false;
    showOverlay(roomIntroHTML());
    if (announceStart) announce(level().name + '. ' + level().tip);
  }

  function beginRoom(point) {
    if (!roomIntro) return;
    roomIntro = false;
    hideOverlay();
    canvas.focus({ preventScroll: true });
    if (point) {
      cat.tx = clamp(point.x, CAT_R + 8, W - CAT_R - 8);
      cat.ty = clamp(point.y, CAT_R + 8, H - CAT_R - 8);
    }
    announce('Go. Collect all 3 toys, then reach the door.');
  }

  function pointFromClient(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var scale = Math.min(rect.width / W, rect.height / H) || 1;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    return {
      x: (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale
    };
  }

  function openHelp() {
    if (mode !== 'play' || roomIntro) return;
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

  function bumpHome(reason) {
    cat.x = 80;
    cat.y = H / 2;
    cat.tx = cat.x;
    cat.ty = cat.y;
    safeT = 1.1;
    announce(reason || 'Back to the start of the room.');
  }

  function inRect(x, y, rect, pad) {
    pad = pad || 0;
    return x > rect.x - pad && x < rect.x + rect.w + pad && y > rect.y - pad && y < rect.y + rect.h + pad;
  }

  function tick(dt) {
    var sp = reduce ? 220 : 180;
    var dx, dy, dist, nx, ny;
    if (mode !== 'play' || pausedHelp || roomIntro) return;
    if (safeT > 0) safeT -= dt;
    if (slip && inRect(cat.x, cat.y, slip, 0)) sp *= 1.35;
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
      if (slip && inRect(cat.x, cat.y, slip, 0)) {
        nx += (dx / dist) * 40 * dt;
        ny += 18 * dt;
      }
      if (!hitBlock(nx, cat.y)) cat.x = nx;
      else if (!hitBlock(cat.x, cat.y + (dy < 0 ? -sp * dt : sp * dt))) cat.y += dy < 0 ? -sp * dt : sp * dt;
      if (!hitBlock(cat.x, ny)) cat.y = ny;
    }
    cat.x = clamp(cat.x, CAT_R + 8, W - CAT_R - 8);
    cat.y = clamp(cat.y, CAT_R + 8, H - CAT_R - 8);

    if (hazard) {
      hazard.x += hazard.vx * dt;
      if (hazard.x < (portrait ? 70 : 210) || hazard.x > W - (portrait ? 78 : 170)) hazard.vx *= -1;
      dx = cat.x - hazard.x;
      dy = cat.y - hazard.y;
      if (safeT <= 0 && dx * dx + dy * dy < (CAT_R + hazard.r) * (CAT_R + hazard.r)) {
        bumpHome('The vacuum sent you back to the start of the room.');
      }
    }
    if (dog && safeT <= 0 && inRect(cat.x, cat.y, dog, CAT_R * 0.35)) {
      bumpHome('The dog woke up. Back to the start of the room.');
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
    if (doorOpen && cat.x > W - (portrait ? 62 : 78) && cat.y > H / 2 - 54 && cat.y < H / 2 + 54) finishLevel();
  }

  function fitCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.max(1, rect.width);
    var cssH = Math.max(1, rect.height);
    var scale = Math.min(cssW / W, cssH / H);
    var pixelW = Math.max(1, Math.round(cssW * dpr));
    var pixelH = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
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

  function cssScale() {
    var rect = canvas.getBoundingClientRect();
    return Math.min(rect.width / W, rect.height / H) || 1;
  }

  function labelFont(px) {
    return '700 ' + Math.max(px, Math.ceil(12 / cssScale())) + 'px Montserrat, sans-serif';
  }

  function drawFloor(lv) {
    var x, y;
    ctx.fillStyle = lv.floor;
    ctx.fillRect(0, 0, W, H);
    if (lv.name === 'Living room') {
      ctx.strokeStyle = 'rgba(122, 74, 42, 0.38)';
      ctx.lineWidth = 2;
      for (y = 34; y < H - 18; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(((y / 22) % 2) * 48, y - 22);
        ctx.lineTo(((y / 22) % 2) * 48, y);
        ctx.stroke();
      }
    } else if (lv.name === 'Kitchen') {
      ctx.strokeStyle = 'rgba(90, 110, 120, 0.28)';
      ctx.lineWidth = 1.5;
      for (x = 0; x <= W; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 18);
        ctx.lineTo(x, H - 18);
        ctx.stroke();
      }
      for (y = 18; y <= H - 18; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(122, 78, 92, 0.16)';
      ctx.fillRect(24, 36, W - 48, H - 72);
      ctx.strokeStyle = 'rgba(90, 52, 64, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 48, W - 72, H - 96);
    }
    ctx.fillStyle = '#C9A27A';
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
  }

  function furnitureColor(label) {
    if (label === 'Box') return '#7A4318';
    if (label === 'Chair') return '#2F6B4F';
    if (label === 'Bed') return '#5C4A78';
    return '#6B4226';
  }

  function draw() {
    var lv = level();
    var i, it, b, catSize;
    fitCanvas();
    ctx.clearRect(0, 0, W, H);
    drawFloor(lv);
    if (slip) {
      ctx.fillStyle = 'rgba(120, 176, 196, 0.55)';
      ctx.fillRect(slip.x, slip.y, slip.w, slip.h);
      ctx.fillStyle = '#2D1810';
      ctx.font = labelFont(14);
      ctx.textAlign = 'center';
      ctx.fillText(slip.label, slip.x + slip.w / 2, slip.y + slip.h / 2);
    }
    if (dog) {
      ctx.fillStyle = '#8B5A3C';
      ctx.beginPath();
      ctx.ellipse(dog.x + dog.w / 2, dog.y + dog.h / 2 + 6, dog.w / 2, dog.h / 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF9F2';
      ctx.font = labelFont(13);
      ctx.textAlign = 'center';
      ctx.fillText(dog.label, dog.x + dog.w / 2, dog.y + dog.h / 2 + 4);
      ctx.fillStyle = '#2D1810';
      ctx.fillText('Zzz', dog.x + dog.w / 2 + 48, dog.y + 8);
    }

    ctx.fillStyle = doorOpen ? '#B22222' : '#6E3B24';
    ctx.fillRect(W - (portrait ? 58 : 70), H / 2 - 54, portrait ? 46 : 52, 108);
    ctx.fillStyle = '#2D1810';
    ctx.font = labelFont(12);
    ctx.textAlign = 'center';
    ctx.fillText(doorOpen ? 'Forever' : 'Locked', W - (portrait ? 35 : 44), H / 2 + 72);
    ctx.fillText(doorOpen ? 'Home' : 'Door', W - (portrait ? 35 : 44), H / 2 + 88);

    for (i = 0; i < blocks.length; i++) {
      b = blocks[i];
      ctx.fillStyle = furnitureColor(b.label);
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#FFF9F2';
      ctx.font = labelFont(14);
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 4);
    }
    if (hazard) {
      ctx.fillStyle = '#2D1810';
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, hazard.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2D1810';
      ctx.font = labelFont(12);
      ctx.fillText(hazard.label, hazard.x, hazard.y + hazard.r + 16);
    }
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.got) continue;
      drawToy(it);
      ctx.fillStyle = '#2D1810';
      ctx.font = labelFont(12);
      ctx.textAlign = 'center';
      ctx.fillText(it.label, it.x, it.y + 34);
    }
    catSize = Math.max(44, 40 / cssScale());
    if (catImg.complete) ctx.drawImage(catImg, cat.x - catSize / 2, cat.y - catSize / 2, catSize, catSize);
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
    var scale = Math.min(rect.width / W, rect.height / H) || 1;
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale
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
      if (roomIntro) beginRoom(p);
      else {
        cat.tx = p.x;
        cat.ty = p.y;
      }
    });
    helpBtn.addEventListener('click', openHelp);
    overlay.addEventListener('pointerdown', function (e) {
      if (!roomIntro || mode !== 'play') return;
      beginRoom(pointFromClient(e.clientX, e.clientY));
    });
    overlay.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (roomIntro) return;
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
      if (roomIntro && mode === 'play') {
        beginRoom(null);
      }
      if (e.key === 'Enter' && focusIsInteractive()) return;
      if (mode === 'play' && !pausedHelp && !roomIntro && document.activeElement === canvas) {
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
    applyLayout();
    bind();
    resetLevel();
    window.addEventListener('resize', function () {
      var next = wantsPortrait();
      if (next === portrait) return;
      applyLayout();
      if (mode === 'play') resetLevel();
    });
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
          cat: { x: cat.x, y: cat.y, tx: cat.tx, ty: cat.ty },
          tip: level().tip,
          items: items.map(function (it) { return { x: it.x, y: it.y, got: it.got, label: it.label }; }),
          hazard: hazard ? { x: hazard.x, y: hazard.y } : null,
          best: best
        };
      },
      canvasSize: function () { return { w: W, h: H, portrait: portrait }; },
      roomIntro: function () { return roomIntro; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
