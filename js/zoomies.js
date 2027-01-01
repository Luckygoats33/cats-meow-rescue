/* Zoomies — original top-down house chase for Cat's Meow Cat Rescue.
   A cat with the 3 AM zoomies tears through the living room, kitchen, and bedroom.
   Drawn with canvas shapes. No third-party art or audio files.

   Controls
   - Desktop: arrow keys, WASD, or move the mouse over the picture.
   - Phone: drag, tap where to go, or use the on-screen joystick.
   - R restarts. Sound can be muted.
*/
(function () {
  'use strict';

  var WORLD_W = 1080;
  var WORLD_H = 620;
  var ROUND = 60;
  var CAT_R = 16;
  var BEST_KEY = 'cmcr-zoomies-best';
  var SOUND_KEY = 'zoomies-sound';
  var ADOPT = '/#cats';
  var DONATE = '/#help';

  var ROOMS = [
    { name: 'Living room', x: 24, y: 24, w: 332, h: 572, floor: '#C9A27A', wall: '#8B5A3C' },
    { name: 'Kitchen', x: 374, y: 24, w: 332, h: 572, floor: '#E4D3B8', wall: '#8B5A3C' },
    { name: 'Bedroom', x: 724, y: 24, w: 332, h: 572, floor: '#B9A48C', wall: '#8B5A3C' }
  ];

  var canvas, ctx, frame, overlay, hud, joy, joyKnob, scoreEl, timeEl, roomEl, meterEl, meterFill, soundBtn, liveEl;
  var view = { dpr: 1, cssW: 960, cssH: 520, scale: 1, camX: 0, camY: 0 };
  var mode = 'title';
  var paintedMode = '';
  var score = 0;
  var best = 0;
  var timeLeft = ROUND;
  var elapsed = 0;
  var combo = 0;
  var comboT = 0;
  var meter = 0;
  var turbo = 0;
  var soundOn = true;
  var audio = null;
  var reduce = false;
  var paused = false;
  var shake = 0;
  var roomName = 'Living room';

  var cat = { x: 160, y: 360, vx: 0, vy: 0, face: 0, stun: 0, invuln: 0, phase: 0 };
  var laser = { x: 260, y: 220, vx: 40, vy: 20, wait: 0 };
  var keys = { l: false, r: false, u: false, d: false };
  var mouse = { on: false, x: 0, y: 0 };
  var tap = { on: false, x: 0, y: 0 };
  var joyVec = { x: 0, y: 0, id: null };
  var pickups = [];
  var knockables = [];
  var solids = [];
  var hazards = [];
  var parts = [];
  var floats = [];
  var spray = { on: false, x: 0, y: 0, a: 0, life: 0 };
  var dog = { x: 0, y: 0, awake: 0, vx: 0, vy: 0 };
  var vac = { x: 0, y: 0, a: 0 };
  var bath = { x: 0, y: 0, r: 34 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[(Math.random() * list.length) | 0]; }

  function loadBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (err) { return 0; }
  }
  function saveBest(n) {
    try { localStorage.setItem(BEST_KEY, String(n)); } catch (err) { /* private mode */ }
  }
  function storageGet(key) {
    try { return sessionStorage.getItem(key); } catch (err) { return null; }
  }
  function storageSet(key, val) {
    try { sessionStorage.setItem(key, val); } catch (err) { /* private mode */ }
  }

  function unlockAudio() {
    if (!soundOn) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audio) audio = new AC();
      if (audio.state === 'suspended') audio.resume();
    } catch (err) { /* no audio output */ }
  }

  function tone(freq, dur, type, when, gain) {
    if (!soundOn || !audio) return;
    var t = audio.currentTime + (when || 0);
    var o = audio.createOscillator();
    var g = audio.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain || 0.04, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, gain) {
    if (!soundOn || !audio) return;
    var n = Math.floor(audio.sampleRate * dur);
    var buf = audio.createBuffer(1, n, audio.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = audio.createBufferSource();
    var g = audio.createGain();
    src.buffer = buf;
    g.gain.value = gain || 0.05;
    src.connect(g);
    g.connect(audio.destination);
    src.start();
  }

  function sfx(name) {
    if (name === 'laser') { tone(880, 0.06, 'sine'); tone(1180, 0.08, 'sine', 0.05); }
    else if (name === 'pickup') { tone(640, 0.07, 'triangle'); tone(860, 0.1, 'sine', 0.05); }
    else if (name === 'crash') { noise(0.16, 0.07); tone(140, 0.14, 'square', 0, 0.03); }
    else if (name === 'hurt') { tone(220, 0.12, 'sawtooth', 0, 0.03); tone(110, 0.16, 'triangle', 0.07, 0.03); }
    else if (name === 'turbo') { tone(420, 0.08, 'triangle'); tone(640, 0.1, 'triangle', 0.07); tone(860, 0.14, 'triangle', 0.14); }
    else if (name === 'end') { tone(392, 0.12, 'triangle'); tone(330, 0.16, 'triangle', 0.12); }
    else if (name === 'start') { tone(523, 0.08, 'triangle'); tone(659, 0.1, 'triangle', 0.08); }
  }

  function burst(x, y, color, n) {
    if (reduce) n = Math.min(n, 3);
    for (var i = 0; i < n; i++) {
      parts.push({
        x: x, y: y,
        vx: rand(-90, 90), vy: rand(-90, 90),
        life: rand(0.25, 0.55), color: color, s: rand(2, 4.5)
      });
    }
    if (parts.length > 48) parts.splice(0, parts.length - 48);
  }

  function floatText(text, x, y, color) {
    floats.push({ text: text, x: x, y: y, life: 0.8, color: color || '#FFF9F2' });
    if (floats.length > 8) floats.shift();
  }

  function addScore(n, x, y, label) {
    var mult = turbo > 0 ? 2 : 1;
    var add = n * mult;
    score += add;
    floatText((label ? label + ' ' : '') + '+' + add, x, y - 10, turbo > 0 ? '#F3D48A' : '#FFF9F2');
  }

  function bumpCombo() {
    combo += 1;
    comboT = 2.8;
    meter = clamp(meter + 0.22 + Math.min(combo, 6) * 0.03, 0, 1);
    if (meter >= 1 && turbo <= 0) {
      turbo = 4.6;
      meter = 0;
      sfx('turbo');
      floatText('TURBO!', cat.x, cat.y - 24, '#F3D48A');
      burst(cat.x, cat.y, '#D4A017', 12);
    }
  }

  function roomAt(x) {
    if (x < 356) return ROOMS[0];
    if (x < 706) return ROOMS[1];
    return ROOMS[2];
  }

  function inDoor(x, y) {
    return y > 236 && y < 384;
  }

  function blocked(x, y, r) {
    if (x < 40 + r || x > WORLD_W - 40 - r || y < 40 + r || y > WORLD_H - 40 - r) return true;
    if (!inDoor(x, y)) {
      if (x > 340 - r && x < 390 + r) return true;
      if (x > 690 - r && x < 740 + r) return true;
    }
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      var nx = clamp(x, s.x, s.x + s.w);
      var ny = clamp(y, s.y, s.y + s.h);
      if (dist(x, y, nx, ny) < r) return true;
    }
    return false;
  }

  function tryMove(ent, nx, ny, r) {
    if (!blocked(nx, ent.y, r)) ent.x = nx;
    if (!blocked(ent.x, ny, r)) ent.y = ny;
  }

  function spawnPickup() {
    var kinds = [
      { kind: 'yarn', pts: 12, color: '#B22222' },
      { kind: 'catnip', pts: 16, color: '#3E7A3A' },
      { kind: 'mouse', pts: 14, color: '#8A7464' },
      { kind: 'feather', pts: 10, color: '#D4A017' },
      { kind: 'treat', pts: 20, color: '#C4783A' }
    ];
    var k = pick(kinds);
    for (var n = 0; n < 12; n++) {
      var room = pick(ROOMS);
      var x = rand(room.x + 36, room.x + room.w - 36);
      var y = rand(room.y + 36, room.y + room.h - 36);
      if (blocked(x, y, 12)) continue;
      pickups.push({ x: x, y: y, kind: k.kind, pts: k.pts, color: k.color, bob: Math.random() * 6 });
      return;
    }
  }

  function resetWorld() {
    score = 0;
    timeLeft = ROUND;
    elapsed = 0;
    combo = 0;
    comboT = 0;
    meter = 0;
    turbo = 0;
    shake = 0;
    parts = [];
    floats = [];
    pickups = [];
    cat.x = 150;
    cat.y = 380;
    cat.vx = 0;
    cat.vy = 0;
    cat.face = 0;
    cat.stun = 0;
    cat.invuln = 0.6;
    cat.phase = 0;
    laser.x = 250;
    laser.y = 200;
    laser.vx = 50;
    laser.vy = 30;
    laser.wait = 0;
    spray.on = false;
    spray.life = 0;
    dog.x = 250;
    dog.y = 470;
    dog.awake = 0;
    dog.vx = 0;
    dog.vy = 0;
    vac.x = 470;
    vac.y = 160;
    vac.a = 0;
    bath.x = 980;
    bath.y = 500;
    bath.r = 36;

    solids = [
      { x: 48, y: 48, w: 150, h: 54, kind: 'sofa' },
      { x: 70, y: 250, w: 92, h: 58, kind: 'table' },
      { x: 250, y: 70, w: 70, h: 46, kind: 'tv' },
      { x: 400, y: 48, w: 120, h: 42, kind: 'counter' },
      { x: 560, y: 48, w: 110, h: 42, kind: 'counter' },
      { x: 470, y: 280, w: 110, h: 64, kind: 'island' },
      { x: 400, y: 500, w: 70, h: 50, kind: 'fridge' },
      { x: 760, y: 70, w: 150, h: 90, kind: 'bed' },
      { x: 930, y: 70, w: 70, h: 46, kind: 'night' },
      { x: 760, y: 430, w: 80, h: 50, kind: 'dresser' }
    ];

    knockables = [
      { x: 92, y: 268, table: 1, kind: 'cup', pts: 30, gone: false, fall: 0 },
      { x: 128, y: 278, table: 1, kind: 'remote', pts: 28, gone: false, fall: 0 },
      { x: 500, y: 292, table: 5, kind: 'plant', pts: 34, gone: false, fall: 0 },
      { x: 548, y: 300, table: 5, kind: 'cup', pts: 30, gone: false, fall: 0 },
      { x: 958, y: 86, table: 8, kind: 'cup', pts: 30, gone: false, fall: 0 }
    ];

    hazards = [
      { kind: 'vacuum' },
      { kind: 'spray' },
      { kind: 'bath' },
      { kind: 'dog' }
    ];

    for (var i = 0; i < 7; i++) spawnPickup();
  }

  function difficulty() {
    return clamp(elapsed / ROUND, 0, 1);
  }

  function hurt(reason) {
    if (cat.invuln > 0 || cat.stun > 0 || mode !== 'play') return;
    cat.stun = 0.7;
    cat.invuln = 1.25;
    combo = 0;
    comboT = 0;
    meter = Math.max(0, meter - 0.25);
    score = Math.max(0, score - 12);
    sfx('hurt');
    burst(cat.x, cat.y, '#B22222', 10);
    floatText(reason, cat.x, cat.y - 18, '#F3B7C0');
    if (!reduce) shake = 0.22;
  }

  function knock(item) {
    if (item.gone) return;
    item.gone = true;
    item.fall = 0.55;
    addScore(item.pts, item.x, item.y, 'Crash');
    bumpCombo();
    sfx('crash');
    burst(item.x, item.y, '#E8DDD2', 12);
    if (!reduce) shake = 0.18;
  }

  function collect(p, i) {
    addScore(p.pts, p.x, p.y, p.kind);
    bumpCombo();
    sfx('pickup');
    burst(p.x, p.y, p.color, 8);
    pickups.splice(i, 1);
    if (pickups.length < 5) spawnPickup();
  }

  function steer(dt) {
    var ax = 0, ay = 0;
    if (keys.l) ax -= 1;
    if (keys.r) ax += 1;
    if (keys.u) ay -= 1;
    if (keys.d) ay += 1;
    if (joyVec.x || joyVec.y) {
      ax = joyVec.x;
      ay = joyVec.y;
    } else if (tap.on) {
      var tdx = tap.x - cat.x;
      var tdy = tap.y - cat.y;
      var td = Math.sqrt(tdx * tdx + tdy * tdy);
      if (td > 8) { ax = tdx / td; ay = tdy / td; }
      else tap.on = false;
    } else if (mouse.on) {
      var mdx = mouse.x - cat.x;
      var mdy = mouse.y - cat.y;
      var md = Math.sqrt(mdx * mdx + mdy * mdy);
      if (md > 10) { ax = mdx / md; ay = mdy / md; }
    }
    var mag = Math.sqrt(ax * ax + ay * ay);
    if (mag > 1) { ax /= mag; ay /= mag; mag = 1; }
    var speed = 168 + difficulty() * 28;
    if (turbo > 0) speed *= 1.55;
    if (cat.stun > 0) speed *= 0.15;
    var wantX = ax * speed;
    var wantY = ay * speed;
    cat.vx += (wantX - cat.vx) * Math.min(1, dt * 10);
    cat.vy += (wantY - cat.vy) * Math.min(1, dt * 10);
    if (mag > 0.08) cat.face = Math.atan2(cat.vy, cat.vx);
    tryMove(cat, cat.x + cat.vx * dt, cat.y + cat.vy * dt, CAT_R);
    cat.phase += dt * (8 + Math.sqrt(cat.vx * cat.vx + cat.vy * cat.vy) * 0.04);
  }

  function updateLaser(dt) {
    var d = difficulty();
    var speed = 62 + d * 48;
    if (laser.wait > 0) {
      laser.wait -= dt;
    } else {
      laser.x += laser.vx * dt;
      laser.y += laser.vy * dt;
      if (blocked(laser.x, laser.y, 6) || Math.random() < dt * (0.7 + d)) {
        var ang = Math.random() * Math.PI * 2;
        laser.vx = Math.cos(ang) * speed;
        laser.vy = Math.sin(ang) * speed;
        if (blocked(laser.x, laser.y, 6)) {
          laser.x = clamp(laser.x, 56, WORLD_W - 56);
          laser.y = clamp(laser.y, 56, WORLD_H - 56);
        }
        if (Math.random() < 0.18) laser.wait = 0.18;
      }
    }
    if (dist(cat.x, cat.y, laser.x, laser.y) < CAT_R + 18) {
      addScore(18, laser.x, laser.y, 'Laser');
      bumpCombo();
      sfx('laser');
      burst(laser.x, laser.y, '#FF4A4A', 10);
      var room = pick(ROOMS);
      laser.x = rand(room.x + 40, room.x + room.w - 40);
      laser.y = rand(room.y + 40, room.y + room.h - 40);
      laser.wait = 0.12;
    }
  }

  function updateHazards(dt) {
    var d = difficulty();
    vac.a += dt * (0.7 + d * 0.55);
    vac.x = 500 + Math.cos(vac.a) * 78;
    vac.y = 200 + Math.sin(vac.a * 0.85) * 90;
    if (dist(cat.x, cat.y, vac.x, vac.y) < CAT_R + 18) hurt('Vacuum!');

    spray.life -= dt;
    if (spray.life <= 0) {
      spray.on = !spray.on;
      spray.life = spray.on ? 0.55 : (1.5 - d * 0.45);
      spray.x = 620;
      spray.y = 70;
      spray.a = Math.PI * 0.55 + Math.sin(elapsed * 1.4) * 0.35;
    }
    if (spray.on) {
      var sx = cat.x - spray.x;
      var sy = cat.y - spray.y;
      var sd = Math.sqrt(sx * sx + sy * sy);
      var ang = Math.atan2(sy, sx);
      var diff = Math.atan2(Math.sin(ang - spray.a), Math.cos(ang - spray.a));
      if (sd < 110 && Math.abs(diff) < 0.38) hurt('Spray!');
    }

    if (dist(cat.x, cat.y, bath.x, bath.y) < CAT_R + bath.r - 6) hurt('Bath!');

    if (dog.awake > 0) {
      dog.awake -= dt;
      var ddx = cat.x - dog.x;
      var ddy = cat.y - dog.y;
      var dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
      var ds = 90 + d * 30;
      dog.vx = ddx / dd * ds;
      dog.vy = ddy / dd * ds;
      tryMove(dog, dog.x + dog.vx * dt, dog.y + dog.vy * dt, 18);
      if (dist(cat.x, cat.y, dog.x, dog.y) < CAT_R + 18) hurt('Dog!');
    } else if (dist(cat.x, cat.y, dog.x, dog.y) < CAT_R + 20) {
      dog.awake = 2.6 + d;
      floatText('Woof!', dog.x, dog.y - 16, '#F3D48A');
    }
  }

  function tick(dt) {
    if (mode !== 'play' || paused) return;
    elapsed += dt;
    timeLeft = Math.max(0, ROUND - elapsed);
    if (comboT > 0) {
      comboT -= dt;
      if (comboT <= 0) combo = 0;
    }
    if (turbo > 0) turbo -= dt;
    if (cat.stun > 0) cat.stun -= dt;
    if (cat.invuln > 0) cat.invuln -= dt;
    if (shake > 0) shake -= dt;
    if (meter > 0 && turbo <= 0) meter = Math.max(0, meter - dt * 0.02);

    steer(dt);
    updateLaser(dt);
    updateHazards(dt);

    var speed = Math.sqrt(cat.vx * cat.vx + cat.vy * cat.vy);
    for (var k = 0; k < knockables.length; k++) {
      var item = knockables[k];
      if (item.gone) {
        if (item.fall > 0) item.fall -= dt;
        continue;
      }
      if (speed > 90 && dist(cat.x, cat.y, item.x, item.y) < CAT_R + 16) knock(item);
    }

    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.bob += dt * 4;
      if (dist(cat.x, cat.y, p.x, p.y) < CAT_R + 14) collect(p, i);
    }
    if (pickups.length < 4 && Math.random() < dt * 1.4) spawnPickup();

    for (var pi = parts.length - 1; pi >= 0; pi--) {
      var pt = parts[pi];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) parts.splice(pi, 1);
    }
    for (var fi = floats.length - 1; fi >= 0; fi--) {
      floats[fi].y -= 28 * dt;
      floats[fi].life -= dt;
      if (floats[fi].life <= 0) floats.splice(fi, 1);
    }

    roomName = roomAt(cat.x).name;
    if (timeLeft <= 0) endRound();
  }

  function worldToScreen(x, y) {
    return {
      x: (x - view.camX) * view.scale,
      y: (y - view.camY) * view.scale
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: sx / view.scale + view.camX,
      y: sy / view.scale + view.camY
    };
  }

  function fit() {
    if (!frame || !canvas) return;
    var rect = frame.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cssW = Math.max(1, rect.width);
    var cssH = Math.max(1, rect.height);
    var bw = Math.round(cssW * dpr);
    var bh = Math.round(cssH * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    view.dpr = dpr;
    view.cssW = cssW;
    view.cssH = cssH;
    var zoom = cssW < 520 ? 1.18 : 1;
    view.scale = Math.max(cssW / 520, cssH / 420) * zoom;
    var visW = cssW / view.scale;
    var visH = cssH / view.scale;
    view.camX = clamp(cat.x - visW / 2, 0, Math.max(0, WORLD_W - visW));
    view.camY = clamp(cat.y - visH / 2, 0, Math.max(0, WORLD_H - visH));
    if (visW >= WORLD_W) view.camX = (WORLD_W - visW) / 2;
    if (visH >= WORLD_H) view.camY = (WORLD_H - visH) / 2;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHouse() {
    ctx.fillStyle = '#3A2418';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    for (var i = 0; i < ROOMS.length; i++) {
      var rm = ROOMS[i];
      ctx.fillStyle = rm.floor;
      ctx.fillRect(rm.x, rm.y, rm.w, rm.h);
      ctx.strokeStyle = 'rgba(45,24,16,.12)';
      ctx.lineWidth = 1;
      if (i === 1) {
        for (var tx = rm.x; tx < rm.x + rm.w; tx += 28) {
          ctx.beginPath();
          ctx.moveTo(tx, rm.y);
          ctx.lineTo(tx, rm.y + rm.h);
          ctx.stroke();
        }
      } else {
        for (var ty = rm.y; ty < rm.y + rm.h; ty += 18) {
          ctx.beginPath();
          ctx.moveTo(rm.x, ty);
          ctx.lineTo(rm.x + rm.w, ty);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(255,249,242,.08)';
      ctx.fillRect(rm.x + 18, rm.y + 18, 54, 36);
      ctx.fillStyle = '#7EB6D9';
      ctx.fillRect(rm.x + 22, rm.y + 22, 46, 28);
      ctx.fillStyle = 'rgba(255,249,242,.35)';
      ctx.fillRect(rm.x + 43, rm.y + 22, 3, 28);
      ctx.fillStyle = 'rgba(45,24,16,.45)';
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.fillText(rm.name, rm.x + 16, rm.y + rm.h - 14);
    }
    ctx.fillStyle = '#5A3824';
    ctx.fillRect(356, 24, 18, 212);
    ctx.fillRect(356, 384, 18, 212);
    ctx.fillRect(706, 24, 18, 212);
    ctx.fillRect(706, 384, 18, 212);
    ctx.fillStyle = '#D4A017';
    ctx.fillRect(362, 300, 6, 28);
    ctx.fillRect(712, 300, 6, 28);
  }

  function drawSolid(s) {
    if (s.kind === 'sofa') {
      ctx.fillStyle = '#B22222';
      roundRect(s.x, s.y, s.w, s.h, 10);
      ctx.fill();
      ctx.fillStyle = '#8B1A1A';
      roundRect(s.x + 8, s.y + 10, s.w - 16, 18, 6);
      ctx.fill();
    } else if (s.kind === 'table' || s.kind === 'island' || s.kind === 'night') {
      ctx.fillStyle = '#8B5A3C';
      roundRect(s.x, s.y, s.w, s.h, 8);
      ctx.fill();
      ctx.fillStyle = '#A56B48';
      roundRect(s.x + 6, s.y + 6, s.w - 12, s.h - 12, 6);
      ctx.fill();
    } else if (s.kind === 'tv') {
      ctx.fillStyle = '#2D1810';
      roundRect(s.x, s.y, s.w, s.h, 6);
      ctx.fill();
      ctx.fillStyle = '#7EB6D9';
      ctx.fillRect(s.x + 6, s.y + 6, s.w - 12, s.h - 14);
    } else if (s.kind === 'counter' || s.kind === 'dresser') {
      ctx.fillStyle = '#6F5208';
      roundRect(s.x, s.y, s.w, s.h, 6);
      ctx.fill();
      ctx.fillStyle = '#D4A017';
      ctx.fillRect(s.x + 8, s.y + s.h / 2 - 2, 10, 4);
    } else if (s.kind === 'fridge') {
      ctx.fillStyle = '#E8DDD2';
      roundRect(s.x, s.y, s.w, s.h, 6);
      ctx.fill();
      ctx.fillStyle = '#746758';
      ctx.fillRect(s.x + s.w - 12, s.y + 10, 4, 16);
    } else if (s.kind === 'bed') {
      ctx.fillStyle = '#F3E6D4';
      roundRect(s.x, s.y, s.w, s.h, 10);
      ctx.fill();
      ctx.fillStyle = '#B22222';
      roundRect(s.x + 10, s.y + 28, s.w - 20, s.h - 38, 8);
      ctx.fill();
      ctx.fillStyle = '#FFF9F2';
      roundRect(s.x + 16, s.y + 10, 40, 22, 6);
      ctx.fill();
    }
  }

  function drawKnockable(item) {
    ctx.save();
    ctx.translate(item.x, item.y + (item.gone ? (0.55 - Math.max(0, item.fall)) * 28 : 0));
    if (item.gone) ctx.globalAlpha = Math.max(0.15, item.fall / 0.55);
    if (item.kind === 'cup') {
      ctx.fillStyle = '#FFF9F2';
      roundRect(-7, -8, 14, 16, 3);
      ctx.fill();
      ctx.strokeStyle = '#B22222';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(8, 0, 4, -1.1, 1.1);
      ctx.stroke();
    } else if (item.kind === 'remote') {
      ctx.fillStyle = '#2D1810';
      roundRect(-10, -5, 20, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#D4A017';
      ctx.beginPath();
      ctx.arc(-4, 0, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3E7A3A';
      ctx.beginPath();
      ctx.ellipse(0, -4, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(-5, 2, 10, 8);
    }
    ctx.restore();
  }

  function drawPickup(p) {
    var y = p.y + Math.sin(p.bob) * 2;
    ctx.save();
    ctx.translate(p.x, y);
    if (p.kind === 'yarn') {
      ctx.fillStyle = '#B22222';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8B1A1A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0.2, 2.6);
      ctx.stroke();
    } else if (p.kind === 'catnip') {
      ctx.fillStyle = '#3E7A3A';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6FBF62';
      ctx.beginPath();
      ctx.ellipse(3, -2, 5, 3, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'mouse') {
      ctx.fillStyle = '#8A7464';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-6, -5, 3, 0, Math.PI * 2);
      ctx.arc(-6, 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8A7464';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.quadraticCurveTo(14, 4, 16, 0);
      ctx.stroke();
    } else if (p.kind === 'feather') {
      ctx.strokeStyle = '#D4A017';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.quadraticCurveTo(0, -10, 8, 4);
      ctx.stroke();
      ctx.fillStyle = '#F3D48A';
      ctx.beginPath();
      ctx.ellipse(1, -1, 4, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#C4783A';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2D1810';
      ctx.beginPath();
      ctx.arc(3, -1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCat() {
    if (cat.invuln > 0 && ((cat.invuln * 12) | 0) % 2 === 0) return;
    ctx.save();
    ctx.translate(cat.x, cat.y);
    ctx.rotate(cat.face);
    ctx.fillStyle = 'rgba(45,24,16,.22)';
    ctx.beginPath();
    ctx.ellipse(-1, 11, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (turbo > 0 && !reduce) {
      ctx.strokeStyle = 'rgba(212,160,23,.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(-32 - Math.sin(cat.phase) * 5, -2);
      ctx.moveTo(-16, 4);
      ctx.lineTo(-30 - Math.cos(cat.phase) * 5, 5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#E8A04A';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, 1);
    ctx.quadraticCurveTo(-24, 10 + Math.sin(cat.phase) * 5, -18, -8);
    ctx.stroke();
    ctx.fillStyle = '#E8A04A';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F3D2A4';
    ctx.beginPath();
    ctx.ellipse(-1, 2, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C4783A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-8, -7);
    ctx.quadraticCurveTo(-6, 0, -8, 7);
    ctx.moveTo(-1, -8);
    ctx.quadraticCurveTo(1, 0, -1, 8);
    ctx.stroke();
    ctx.fillStyle = '#E8A04A';
    ctx.beginPath();
    ctx.ellipse(8, -7, 4, 3, 0.4, 0, Math.PI * 2);
    ctx.ellipse(8, 7, 4, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-8, -7, 4, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(-8, 7, 4, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(9, -16);
    ctx.lineTo(15, -8);
    ctx.moveTo(14, -7);
    ctx.lineTo(19, -16);
    ctx.lineTo(20, -6);
    ctx.fill();
    ctx.fillStyle = '#F5C9A0';
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(10.5, -13);
    ctx.lineTo(13.5, -8);
    ctx.moveTo(16, -8);
    ctx.lineTo(18, -13);
    ctx.lineTo(18.5, -7);
    ctx.fill();
    ctx.fillStyle = '#2D1810';
    ctx.beginPath();
    ctx.ellipse(15, -3, 1.7, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 3.2, 1.7, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9F2';
    ctx.beginPath();
    ctx.arc(15.5, -3.6, 0.6, 0, Math.PI * 2);
    ctx.arc(15.5, 2.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B22222';
    ctx.beginPath();
    ctx.moveTo(20, 0.4);
    ctx.lineTo(18.2, 2.2);
    ctx.lineTo(21.4, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2D1810';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(18, -1);
    ctx.lineTo(24, -3);
    ctx.moveTo(18, 2);
    ctx.lineTo(24, 3);
    ctx.stroke();
    ctx.fillStyle = '#B22222';
    ctx.fillRect(5, -2, 3, 10);
    ctx.fillStyle = '#D4A017';
    ctx.beginPath();
    ctx.arc(6.5, 8.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLaser() {
    ctx.save();
    ctx.translate(laser.x, laser.y);
    ctx.fillStyle = 'rgba(255,60,60,.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF3B3B';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9F2';
    ctx.beginPath();
    ctx.arc(-1.5, -1.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHazards() {
    ctx.save();
    ctx.translate(vac.x, vac.y);
    ctx.fillStyle = '#746758';
    roundRect(-16, -12, 32, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#2D1810';
    ctx.beginPath();
    ctx.arc(-8, 12, 5, 0, Math.PI * 2);
    ctx.arc(8, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D4A017';
    ctx.fillRect(8, -18, 6, 10);
    ctx.restore();

    ctx.save();
    ctx.translate(spray.x, spray.y);
    ctx.fillStyle = '#7EB6D9';
    roundRect(-7, -4, 14, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#B22222';
    ctx.fillRect(-3, -12, 6, 8);
    ctx.restore();
    if (spray.on) {
      ctx.save();
      ctx.translate(spray.x, spray.y);
      ctx.rotate(spray.a);
      ctx.fillStyle = 'rgba(126,182,217,.28)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 110, -0.38, 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bath.x, bath.y);
    ctx.fillStyle = '#D9EEF7';
    ctx.beginPath();
    ctx.ellipse(0, 0, bath.r + 8, bath.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7EB6D9';
    ctx.beginPath();
    ctx.ellipse(0, 2, bath.r, bath.r - 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(dog.x, dog.y);
    ctx.fillStyle = dog.awake > 0 ? '#C4A574' : '#A88858';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D1810';
    if (dog.awake > 0) {
      ctx.beginPath();
      ctx.arc(18, -4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2D1810';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(15, -4);
      ctx.lineTo(21, -4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.cssW, view.cssH);
    ctx.save();
    var ox = 0, oy = 0;
    if (!reduce && shake > 0) {
      ox = (Math.random() - 0.5) * 8 * shake * 4;
      oy = (Math.random() - 0.5) * 8 * shake * 4;
    }
    ctx.translate(ox, oy);
    ctx.scale(view.scale, view.scale);
    ctx.translate(-view.camX, -view.camY);
    drawHouse();
    for (var i = 0; i < solids.length; i++) drawSolid(solids[i]);
    for (var k = 0; k < knockables.length; k++) drawKnockable(knockables[k]);
    drawHazards();
    for (var p = 0; p < pickups.length; p++) drawPickup(pickups[p]);
    drawLaser();
    drawCat();
    for (var pi = 0; pi < parts.length; pi++) {
      var pt = parts[pi];
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.font = '700 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    for (var fi = 0; fi < floats.length; fi++) {
      var f = floats[fi];
      ctx.globalAlpha = Math.max(0, f.life / 0.8);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (paused && mode === 'play') {
      ctx.fillStyle = 'rgba(42,22,12,.45)';
      ctx.fillRect(0, 0, view.cssW, view.cssH);
      ctx.fillStyle = '#FFF9F2';
      ctx.font = '700 22px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', view.cssW / 2, view.cssH / 2);
    }
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }

  function cardHTML() {
    if (mode === 'title') {
      return '<div class="zm-card"><p class="kicker">Cat\'s Meow Cat Rescue</p><h2>The 3 AM zoomies</h2><p>Steer through the house, chase the laser, grab toys, and knock a few things off the tables.</p><button type="button" class="btn btn--pri" data-act="start">Start</button><p class="fine">One tap to start. Best score stays in this browser' + (best ? ': ' + best : '') + '.</p></div>';
    }
    return '<div class="zm-card"><p class="kicker">Round over</p><h2>Nap time, finally</h2><p class="zm-scoreline">Score ' + score + '</p><p class="zm-best">Best ' + best + '</p><p>Real cats need real homes. Whenever you want the real thing:</p><button type="button" class="btn btn--pri" data-act="again">Play Again</button><div class="zm-grid" style="margin-top:.4rem"><a class="btn btn--outline" href="' + ADOPT + '">Adopt a Real Cat</a><a class="btn btn--gold" href="' + DONATE + '">Donate</a></div></div>';
  }

  function liveText() {
    if (mode === 'title') return 'Zoomies ready. Start to play.';
    if (mode === 'over') return 'Round over. Score ' + score + '. Best ' + best + '.';
    return roomName + '. Score ' + score + '. Time ' + Math.ceil(timeLeft) + '.';
  }

  function syncUI() {
    if (!overlay) return;
    if (paintedMode !== mode) {
      paintedMode = mode;
      overlay.hidden = mode === 'play';
      hud.hidden = mode !== 'play';
      if (joy) joy.hidden = mode !== 'play';
      overlay.innerHTML = cardHTML();
      if (liveEl && mode !== 'play') liveEl.textContent = liveText();
      if (mode !== 'play') {
        var startBtn = overlay.querySelector('[data-act]');
        if (startBtn) startBtn.focus({ preventScroll: true });
      }
    }
    paintHud();
  }

  function paintHud() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (timeEl) timeEl.textContent = String(Math.ceil(timeLeft));
    if (roomEl) roomEl.textContent = turbo > 0 ? roomName + ' · Turbo' : roomName;
    if (meterFill) meterFill.style.width = Math.round((turbo > 0 ? 1 : meter) * 100) + '%';
    if (meterEl) meterEl.classList.toggle('is-turbo', turbo > 0);
  }

  function startRound() {
    unlockAudio();
    sfx('start');
    resetWorld();
    mode = 'play';
    paintedMode = '';
    paused = document.hidden;
    syncUI();
    if (canvas) canvas.focus({ preventScroll: true });
  }

  function endRound() {
    if (mode !== 'play') return;
    mode = 'over';
    if (score >= best) {
      best = score;
      saveBest(best);
    }
    sfx('end');
    paintedMode = '';
    syncUI();
    if (liveEl) liveEl.textContent = liveText();
  }

  function typingOrSearch() {
    var search = document.getElementById('site-search');
    if (search && search.classList.contains('is-open')) return true;
    var ae = document.activeElement;
    if (!ae) return false;
    var tag = ae.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable;
  }

  function focusIsInteractive() {
    var ae = document.activeElement;
    var tag, role;
    if (!ae || ae === document.body || ae === document.documentElement) return false;
    tag = ae.tagName;
    if (tag === 'A' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'SUMMARY') return true;
    if (ae.isContentEditable) return true;
    role = ae.getAttribute('role');
    return role === 'button' || role === 'link' || role === 'textbox' || role === 'checkbox' || role === 'switch' || role === 'menuitem' || role === 'tab';
  }

  function focusIsGame() {
    if (typingOrSearch()) return false;
    var ae = document.activeElement;
    if (!ae || ae === document.body || ae === document.documentElement || ae === canvas) return true;
    if (ae.id === 'zm-sound' || ae.id === 'zm-restart' || ae.id === 'zm-joy') return true;
    return false;
  }

  function pointerWorld(e) {
    var rect = canvas.getBoundingClientRect();
    return screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  }

  function onCanvasDown(e) {
    if (mode !== 'play') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.cancelable) e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var p = pointerWorld(e);
    tap.on = true;
    tap.x = p.x;
    tap.y = p.y;
    mouse.on = e.pointerType === 'mouse';
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onCanvasMove(e) {
    if (mode !== 'play') return;
    var p = pointerWorld(e);
    if (e.pointerType === 'mouse') {
      mouse.on = true;
      mouse.x = p.x;
      mouse.y = p.y;
    }
    if (tap.on && (e.buttons || e.pointerType !== 'mouse')) {
      tap.x = p.x;
      tap.y = p.y;
    }
  }

  function onCanvasUp() {
    tap.on = false;
  }

  function setJoy(e) {
    if (!joy) return;
    var rect = joy.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = e.clientX - cx;
    var dy = e.clientY - cy;
    var max = rect.width * 0.36;
    var mag = Math.sqrt(dx * dx + dy * dy) || 1;
    if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; mag = max; }
    joyVec.x = dx / max;
    joyVec.y = dy / max;
    if (joyKnob) {
      joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
  }

  function clearJoy() {
    joyVec.x = 0;
    joyVec.y = 0;
    joyVec.id = null;
    if (joyKnob) joyKnob.style.transform = 'translate(0,0)';
  }

  function boot() {
    canvas = document.getElementById('zoomies-canvas');
    frame = document.getElementById('zm-frame');
    overlay = document.getElementById('zm-overlay');
    hud = document.getElementById('zm-hud');
    joy = document.getElementById('zm-joy');
    joyKnob = document.getElementById('zm-joy-knob');
    scoreEl = document.getElementById('zm-score');
    timeEl = document.getElementById('zm-time');
    roomEl = document.getElementById('zm-room');
    meterEl = document.getElementById('zm-meter');
    meterFill = document.getElementById('zm-meter-fill');
    soundBtn = document.getElementById('zm-sound');
    liveEl = document.getElementById('zm-live');
    if (!canvas || !frame || !overlay) return;
    ctx = canvas.getContext('2d');
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    best = loadBest();
    soundOn = storageGet(SOUND_KEY) !== 'off';
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      soundBtn.textContent = soundOn ? 'Sound' : 'Muted';
    }

    resetWorld();
    mode = 'title';
    syncUI();
    fit();

    if (window.ResizeObserver) new ResizeObserver(fit).observe(frame);
    window.addEventListener('resize', fit);

    overlay.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'start' || act === 'again') startRound();
    });

    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        soundOn = !soundOn;
        soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
        soundBtn.textContent = soundOn ? 'Sound' : 'Muted';
        storageSet(SOUND_KEY, soundOn ? 'on' : 'off');
        if (soundOn) unlockAudio();
        canvas.focus({ preventScroll: true });
      });
    }
    var restartBtn = document.getElementById('zm-restart');
    if (restartBtn) restartBtn.addEventListener('click', startRound);

    canvas.addEventListener('pointerdown', onCanvasDown);
    canvas.addEventListener('pointermove', onCanvasMove);
    canvas.addEventListener('pointerup', onCanvasUp);
    canvas.addEventListener('pointercancel', onCanvasUp);
    canvas.addEventListener('pointerleave', function () { mouse.on = false; });
    canvas.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    if (joy) {
      joy.addEventListener('pointerdown', function (e) {
        if (mode !== 'play') return;
        e.preventDefault();
        joyVec.id = e.pointerId;
        try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        setJoy(e);
      });
      joy.addEventListener('pointermove', function (e) {
        if (joyVec.id !== e.pointerId) return;
        setJoy(e);
      });
      function joyEnd(e) {
        if (joyVec.id !== null && e.pointerId !== joyVec.id) return;
        clearJoy();
      }
      joy.addEventListener('pointerup', joyEnd);
      joy.addEventListener('pointercancel', joyEnd);
    }

    window.addEventListener('keydown', function (e) {
      if (typingOrSearch()) return;
      if (mode === 'title' && (e.code === 'Space' || e.code === 'Enter') && focusIsGame()) {
        e.preventDefault();
        startRound();
        return;
      }
      if ((mode === 'over') && (e.code === 'Enter' || e.code === 'KeyR')) {
        if (e.code === 'Enter' && focusIsInteractive()) return;
        e.preventDefault();
        startRound();
        return;
      }
      if (e.code === 'KeyR' && mode === 'play') {
        e.preventDefault();
        startRound();
        return;
      }
      if (mode !== 'play' || !focusIsGame()) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.l = true; e.preventDefault(); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.r = true; e.preventDefault(); }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.u = true; e.preventDefault(); }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.d = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', function (e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.u = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.d = false;
    });
    window.addEventListener('blur', function () {
      keys.l = keys.r = keys.u = keys.d = false;
      clearJoy();
    });
    document.addEventListener('visibilitychange', function () {
      paused = document.hidden;
    });

    window.Zoomies = {
      state: function () {
        return {
          mode: mode,
          score: score,
          best: best,
          timeLeft: timeLeft,
          meter: meter,
          turbo: turbo,
          paused: paused,
          room: roomName,
          cat: { x: cat.x, y: cat.y },
          laser: { x: laser.x, y: laser.y },
          pickups: pickups.length
        };
      },
      start: startRound,
      end: endRound
    };

    var last = 0;
    var acc = 0;
    var step = 1 / 60;
    function frameLoop(now) {
      if (!last) last = now;
      var dt = (now - last) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (!paused) {
        acc += dt;
        if (acc > 0.1) acc = 0.1;
        var n = 0;
        while (acc >= step && n < 4) {
          tick(step);
          acc -= step;
          n++;
        }
      } else {
        acc = 0;
      }
      fit();
      if (view.cssW > 2 && view.cssH > 2) draw();
      if (mode === 'play') paintHud();
      requestAnimationFrame(frameLoop);
    }
    requestAnimationFrame(frameLoop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
