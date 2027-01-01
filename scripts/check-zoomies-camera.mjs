/* Playwright checks for the Zoomies chase camera.
   Run from a folder that has playwright installed:
   node scripts/check-zoomies-camera.mjs
   Optional: BASE_URL=http://127.0.0.1:8765
*/
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const out = process.env.SHOT_DIR || '/opt/cursor/artifacts';
const shots = [];
const results = [];
const DELTA_LIMIT = 0.42;
const TURN_LIMIT = 0.12;

function fail(label, problems) {
  throw new Error(label + ': ' + problems.join(', '));
}

function assertCam(label, st) {
  const problems = [];
  if (!st.camera) problems.push('missing camera');
  if (st.camDist < 4 || st.camDist > 5.15) problems.push('distance ' + st.camDist);
  if (st.camPitchDeg < 19 || st.camPitchDeg > 31) problems.push('pitch ' + st.camPitchDeg);
  if (st.camera && st.camera.y > 3.4) problems.push('camera overhead y ' + st.camera.y);
  if (!st.catInFrame) problems.push('cat not fully in frame');
  if (st.catOccluded) problems.push('cat occluded');
  const body = st.catScreen && st.catScreen.body;
  const face = st.catScreen && st.catScreen.face;
  const ears = st.catScreen && st.catScreen.ears;
  const down = body ? (1 - body.y) / 2 : 0;
  if (!body || Math.abs(body.x) > 0.38 || down < 0.58 || down > 0.67) {
    problems.push('cat not 60-65% down ' + JSON.stringify(body) + ' down ' + down);
  }
  if (!face || face.y > 0.9 || face.y < -0.9) problems.push('face off screen');
  if (!ears || ears.y > 0.92 || ears.y < -0.92) problems.push('ears off screen');
  if (st.catClearance < 0.02) problems.push('cat clips wall ' + st.catClearance);
  if (st.emptyBackground > 0.10) problems.push('empty background ' + st.emptyBackground);
  if (problems.length) fail(label, problems);
}

async function startGame(page) {
  await page.goto(base + '/zoomies.html?zoomiesTest=1', { waitUntil: 'networkidle' });
  await page.click('[data-act="start"]');
  await page.waitForFunction(() => window.Zoomies && window.Zoomies.ready && window.Zoomies.beginRoom);
  await page.evaluate(() => window.Zoomies.beginRoom());
  await page.waitForTimeout(280);
}

async function shot(page, name) {
  const path = out + '/' + name;
  await page.screenshot({ path });
  shots.push(path);
}

async function settledState(page) {
  const until = Date.now() + 1000;
  let st = await page.evaluate(() => window.Zoomies.state());
  while ((st.catOccluded || !st.catInFrame) && Date.now() < until) {
    await page.waitForTimeout(80);
    st = await page.evaluate(() => window.Zoomies.state());
  }
  return st;
}

async function holdUntil(page, key, done) {
  await page.keyboard.down(key);
  const started = Date.now();
  let still = 0;
  let prev = await page.evaluate(() => window.Zoomies.state().cat);
  while (Date.now() - started < 8000) {
    const st = await page.evaluate(() => window.Zoomies.state());
    const body = st.catScreen && st.catScreen.body;
    const down = body ? (1 - body.y) / 2 : 0;
    if (!st.catInFrame || !body || Math.abs(body.x) > 0.42 || down < 0.52 || down > 0.74 || st.catClearance < 0) {
      await page.keyboard.up(key);
      return { ok: false, st };
    }
    if (done(st)) break;
    if (Math.hypot(st.cat.x - prev.x, st.cat.z - prev.z) < 0.03) still += 1;
    else still = 0;
    prev = st.cat;
    if (still >= 8 && Date.now() - started > 400) break;
    await page.waitForTimeout(40);
  }
  await page.keyboard.up(key);
  await page.waitForTimeout(280);
  let st = await page.evaluate(() => window.Zoomies.state());
  const fadeUntil = Date.now() + 700;
  while (st.catOccluded && Date.now() < fadeUntil) {
    await page.waitForTimeout(80);
    st = await page.evaluate(() => window.Zoomies.state());
  }
  if (st.catOccluded || !st.catInFrame) return { ok: false, st };
  return { ok: true, st };
}

async function walkRoom(page) {
  await page.evaluate(() => {
    window.Zoomies.holdSafe();
    window.Zoomies.resetCamStats();
  });
  const legs = [
    ['w', (st) => st.cat.z < -5.7],
    ['a', (st) => st.cat.x < -6.7],
    ['s', (st) => st.cat.z > 5.7],
    ['d', (st) => st.cat.x > 6.7],
    ['w', (st) => st.cat.z < -5.7],
    ['d', (st) => st.cat.x > 6.7],
    ['s', (st) => st.cat.z > 5.7],
    ['a', (st) => st.cat.x < -6.7]
  ];
  let last = null;
  for (const [key, done] of legs) {
    last = await holdUntil(page, key, done);
    if (!last.ok) return last;
  }
  await page.keyboard.down('q');
  await page.waitForTimeout(500);
  await page.keyboard.up('q');
  await page.waitForTimeout(350);
  let st = await page.evaluate(() => window.Zoomies.state());
  const fadeUntil = Date.now() + 700;
  while (st.catOccluded && Date.now() < fadeUntil) {
    await page.waitForTimeout(80);
    st = await page.evaluate(() => window.Zoomies.state());
  }
  if (st.catOccluded || !st.catInFrame) return { ok: false, st };
  return { ok: true, st, maxCamDelta: st.maxCamDelta, maxCamTurn: st.maxCamTurn };
}

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
});

await mkdir(out, { recursive: true });

const boot = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await boot.goto(base + '/zoomies.html', { waitUntil: 'networkidle' });
await boot.waitForSelector('[role="dialog"]');
await boot.keyboard.press('Escape');
const dialogGone = await boot.evaluate(() => {
  const overlay = document.getElementById('zm-overlay');
  return overlay.hidden && !overlay.querySelector('[role="dialog"]');
});
if (!dialogGone) throw new Error('Escape did not close the first how-to dialog');
await boot.close();

const viewports = [
  { w: 1440, h: 900, mobile: false },
  { w: 1280, h: 720, mobile: false },
  { w: 390, h: 844, mobile: true },
  { w: 375, h: 667, mobile: true }
];

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.w, height: vp.h },
    hasTouch: vp.mobile,
    isMobile: vp.mobile
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await startGame(page);
  const start = await settledState(page);
  assertCam('start ' + vp.w, start);
  if (vp.w <= 480) {
    const hintPlace = await page.evaluate(() => {
      const hint = document.getElementById('zm-touch-hint').getBoundingClientRect();
      const room = document.getElementById('zm-room').getBoundingClientRect();
      const toys = document.getElementById('zm-score').getBoundingClientRect();
      const frame = document.getElementById('zm-frame').getBoundingClientRect();
      const st = window.Zoomies.state();
      const body = st.catScreen && st.catScreen.body;
      const catY = body ? frame.top + ((1 - body.y) / 2) * frame.height : 0;
      return {
        gone: st.hintGone,
        hintTop: hint.top,
        hintBottom: hint.bottom,
        pillsBottom: Math.max(room.bottom, toys.bottom),
        frameTop: frame.top,
        frameHeight: frame.height,
        catY: catY
      };
    });
    if (hintPlace.gone) fail('hint missing at start ' + vp.w, [JSON.stringify(hintPlace)]);
    if (hintPlace.hintTop < hintPlace.pillsBottom - 1) fail('hint not below pills ' + vp.w, [JSON.stringify(hintPlace)]);
    if (hintPlace.hintBottom > hintPlace.catY - 8) fail('hint covers cat ' + vp.w, [JSON.stringify(hintPlace)]);
    if (vp.w === 375) await shot(page, 'zoomies_hint_375x667.png');
  }
  if (Math.abs(start.yaw) > 0.01 || Math.abs(start.cat.face - Math.PI) > 0.01) {
    fail('spawn heading ' + vp.w, ['yaw ' + start.yaw + ' face ' + start.cat.face]);
  }
  const before = start.cat;
  await page.keyboard.down('w');
  await page.waitForTimeout(500);
  await page.keyboard.up('w');
  const afterW = await page.evaluate(() => window.Zoomies.state());
  if (!(afterW.cat.z < before.z - 0.4) || Math.abs(afterW.cat.x - before.x) > 0.15) {
    fail('W heading ' + vp.w, ['cat moved to ' + afterW.cat.x + ',' + afterW.cat.z]);
  }
  if (Math.abs(afterW.catScreen.body.x) > 0.2) fail('W screen ' + vp.w, ['cat x ' + afterW.catScreen.body.x]);
  for (let room = 0; room < 3; room++) {
    await page.evaluate((i) => {
      window.Zoomies.skipToRoom(i);
      window.Zoomies.holdSafe();
    }, room);
    await page.waitForTimeout(180);
    const roomStart = await page.evaluate(() => window.Zoomies.state());
    await page.keyboard.down('w');
    const clearUntil = Date.now() + 5000;
    let roomW = roomStart;
    let lastZ = roomStart.cat.z;
    let still = 0;
    while (Date.now() < clearUntil) {
      await page.waitForTimeout(80);
      roomW = await page.evaluate(() => window.Zoomies.state());
      if (roomW.cat.z < roomStart.cat.z - 4 && Math.abs(roomW.cat.x - roomStart.cat.x) <= 0.35) break;
      if (Math.abs(roomW.cat.z - lastZ) < 0.02) still += 1;
      else still = 0;
      lastZ = roomW.cat.z;
      if (still >= 10 && Date.now() > clearUntil - 4200) break;
    }
    await page.keyboard.up('w');
    if (!(roomW.cat.z < roomStart.cat.z - 4) || Math.abs(roomW.cat.x - roomStart.cat.x) > 0.35) {
      fail('W clear room ' + room + ' ' + vp.w, ['moved to ' + roomW.cat.x + ',' + roomW.cat.z]);
    }
  }
  await page.evaluate(() => window.Zoomies.skipToRoom(0));
  await page.waitForTimeout(180);

  if (vp.mobile) {
    const overlap = await page.evaluate(() => {
      const hint = document.getElementById('zm-touch-hint').getBoundingClientRect();
      const stick = document.getElementById('zm-stick').getBoundingClientRect();
      const jump = document.getElementById('zm-jump').getBoundingClientRect();
      const hits = (a, b) => !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
      return hits(hint, stick) || hits(hint, jump);
    });
    if (overlap) throw new Error('mobile hint overlaps the joystick or jump button at ' + vp.w);
  }

  await page.evaluate(() => {
    window.Zoomies.setCat(-6.9, 3);
    window.Zoomies.setYaw(Math.PI / 2);
    window.Zoomies.resetCamStats();
  });
  await page.waitForTimeout(450);
  const repro1 = await settledState(page);
  assertCam('repro1 ' + vp.w, repro1);
  await shot(page, 'zoomies_grass_repro1_' + vp.w + 'x' + vp.h + '.png');

  if (!vp.mobile) {
    const box = await page.locator('#zoomies-canvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 220, box.y + box.height / 2 + 80, { steps: 16 });
    await page.mouse.up();
    await page.waitForTimeout(450);
    const dragged = await settledState(page);
    assertCam('drag ' + vp.w, dragged);
    await page.evaluate(() => {
      window.Zoomies.setYaw(Math.PI / 2);
    });
    await page.waitForTimeout(400);
  }

  await page.evaluate(() => window.Zoomies.skipToRoom(1));
  await page.waitForTimeout(250);
  await page.keyboard.down('s');
  await page.waitForTimeout(1600);
  await page.keyboard.up('s');
  await page.waitForTimeout(350);
  const repro2 = await settledState(page);
  assertCam('repro2 ' + vp.w, repro2);
  await shot(page, 'zoomies_grass_repro2_' + vp.w + 'x' + vp.h + '.png');

  await page.evaluate(() => {
    window.Zoomies.setCat(6.15, 1.85);
    window.Zoomies.setYaw(0);
  });
  await page.waitForTimeout(500);
  const fridge = await settledState(page);
  assertCam('fridge ' + vp.w, fridge);
  if (!fridge.fridgeFade || !fridge.fridgeFade.together || fridge.fridgeFade.opacity > 0.28) {
    fail('fridge fade ' + vp.w, [JSON.stringify(fridge.fridgeFade)]);
  }
  await shot(page, 'zoomies_grass_fridge_' + vp.w + 'x' + vp.h + '.png');

  await page.click('#zm-view');
  await page.waitForTimeout(200);
  const fp = await page.evaluate(() => window.Zoomies.state());
  if (!fp.firstPerson) throw new Error('first-person toggle failed at ' + vp.w);
  await page.click('#zm-view');
  await page.waitForTimeout(200);
  const tp = await settledState(page);
  if (tp.firstPerson) throw new Error('third-person toggle failed at ' + vp.w);
  assertCam('after toggle ' + vp.w, tp);

  let maxDelta = 0;
  let maxTurn = 0;
  for (let room = 0; room < 3; room++) {
    await page.evaluate((i) => window.Zoomies.skipToRoom(i), room);
    await page.waitForTimeout(220);
    const walked = await walkRoom(page);
    if (!walked.ok) fail('wall walk room ' + room + ' ' + vp.w, [JSON.stringify({
      inFrame: walked.st.catInFrame,
      occ: walked.st.catOccluded,
      screen: walked.st.catScreen,
      cat: walked.st.cat
    })]);
    if (walked.maxCamDelta > DELTA_LIMIT) fail('camera jump room ' + room + ' ' + vp.w, ['delta ' + walked.maxCamDelta]);
    if (walked.maxCamTurn > TURN_LIMIT) fail('camera turn jump room ' + room + ' ' + vp.w, ['turn ' + walked.maxCamTurn]);
    maxDelta = Math.max(maxDelta, walked.maxCamDelta);
    maxTurn = Math.max(maxTurn, walked.maxCamTurn);
    assertCam('corner room ' + room + ' ' + vp.w, walked.st);
    if (vp.w === 1440 || vp.w === 375) {
      if (vp.mobile) {
        const hint = await page.evaluate(() => {
          const el = document.getElementById('zm-touch-hint');
          const style = getComputedStyle(el);
          return { gone: window.Zoomies.state().hintGone, opacity: Number(style.opacity) };
        });
        if (!hint.gone || hint.opacity > 0.05) fail('hint still visible room ' + room + ' ' + vp.w, [JSON.stringify(hint)]);
      }
      const settled = await settledState(page);
      assertCam('settled corner room ' + room + ' ' + vp.w, settled);
      await shot(page, 'zoomies_grass_corner_r' + room + '_' + vp.w + 'x' + vp.h + '.png');
      if (room === 0) await shot(page, 'zoomies_yard_fence_' + vp.w + 'x' + vp.h + '.png');
    }
  }

  if (errors.length) throw new Error('console errors at ' + vp.w + ': ' + errors.join(' | '));
  results.push({ viewport: vp.w + 'x' + vp.h, maxCamDelta: maxDelta, maxCamTurn: maxTurn });
  await context.close();
}

await browser.close();
console.log(JSON.stringify({ passed: true, results, shots }, null, 2));
