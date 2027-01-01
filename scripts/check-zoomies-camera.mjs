/* Playwright checks for the Zoomies wall-camera repros.
   Run from a folder that has playwright installed:
   node scripts/check-zoomies-camera.mjs
   Optional: BASE_URL=http://127.0.0.1:8765
*/
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const out = process.env.SHOT_DIR || '/opt/cursor/artifacts';
const shots = [];

function assertCam(label, st) {
  const problems = [];
  if (!st.camera) problems.push('missing camera');
  else {
    if (st.camera.y < 2.1 || st.camera.y > 3.6) problems.push('camera y ' + st.camera.y);
    if (st.camDist < 2.45) problems.push('distance ' + st.camDist);
  }
  if (!st.catInFrame) problems.push('cat not in frame');
  if (st.catOccluded) problems.push('cat occluded');
  if (problems.length) throw new Error(label + ': ' + problems.join(', '));
}

async function startGame(page) {
  await page.goto(base + '/zoomies.html', { waitUntil: 'networkidle' });
  await page.click('[data-act="start"]');
  await page.waitForFunction(() => window.Zoomies && window.Zoomies.ready && window.Zoomies.beginRoom);
  await page.evaluate(() => window.Zoomies.beginRoom());
  await page.waitForTimeout(250);
}

async function shot(page, name) {
  const path = out + '/' + name;
  await page.screenshot({ path });
  shots.push(path);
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

for (const vp of [
  { w: 1280, h: 720, mobile: false },
  { w: 390, h: 844, mobile: true }
]) {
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

  if (vp.mobile) {
    const overlap = await page.evaluate(() => {
      const hint = document.getElementById('zm-touch-hint').getBoundingClientRect();
      const stick = document.getElementById('zm-stick').getBoundingClientRect();
      const jump = document.getElementById('zm-jump').getBoundingClientRect();
      const hits = (a, b) => !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
      return hits(hint, stick) || hits(hint, jump);
    });
    if (overlap) throw new Error('mobile hint overlaps the joystick or jump button');
  }

  await page.evaluate(() => {
    window.Zoomies.setCat(-7.3, 3);
    window.Zoomies.setYaw(Math.PI / 2);
  });
  await page.waitForTimeout(1100);
  assertCam('repro1 ' + vp.w, await page.evaluate(() => window.Zoomies.state()));
  await shot(page, 'zoomies_repro1_' + vp.w + 'x' + vp.h + '.png');

  await page.evaluate(() => window.Zoomies.skipToRoom(1));
  await page.keyboard.down('s');
  await page.waitForTimeout(1800);
  await page.keyboard.up('s');
  await page.waitForTimeout(1100);
  assertCam('repro2 ' + vp.w, await page.evaluate(() => window.Zoomies.state()));
  await shot(page, 'zoomies_repro2_' + vp.w + 'x' + vp.h + '.png');

  await page.evaluate(() => {
    window.Zoomies.setCat(6.15, 2.3);
    window.Zoomies.setYaw(0);
  });
  await page.waitForTimeout(1100);
  assertCam('fridge ' + vp.w, await page.evaluate(() => window.Zoomies.state()));
  await shot(page, 'zoomies_fridge_' + vp.w + 'x' + vp.h + '.png');

  if (errors.length) throw new Error('console errors: ' + errors.join(' | '));
  await context.close();
}

await browser.close();
console.log('passed');
for (const path of shots) console.log(path);
