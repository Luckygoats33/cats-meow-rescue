/* Zoomies — Road to a Forever Home, in 3D.
   Third-person chase camera, three furnished rooms, toys, hazards, and a door.
*/
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  Fog,
  AmbientLight,
  HemisphereLight,
  DirectionalLight,
  PointLight,
  Mesh,
  Group,
  MeshLambertMaterial,
  MeshBasicMaterial,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  ConeGeometry,
  PlaneGeometry,
  CircleGeometry,
  TorusGeometry,
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Raycaster
} from './vendor/three.module.min.js';

const BEST_KEY = 'cmcr-zoomies-best';
const ADOPT = '/#cats';
const CAT_R = 0.34;
const CAT_H = 0.72;
const GRAVITY = 22;
const JUMP_V = 7.4;
const ROOM_W = 16;
const ROOM_D = 14;
const WALL_H = 3.4;

const LEVELS = [
  {
    name: 'Living room',
    photo: 'images/fold-kitten-7725961.webp',
    line: 'A warm nap is waiting after this room.',
    tip: 'Go around the vacuum, or jump onto the sofa. Touching the vacuum sends you back to the start.',
    wall: '#F3D7B0',
    trim: '#C9A27A',
    fog: '#E8C9A0',
    floor: 'wood',
    start: { x: 0, z: 4.2 },
    door: { x: 0, z: -6.45 },
    toys: [
      { x: -5.4, z: 2.4, y: 0.62, kind: 'yarn', label: 'Yarn' },
      { x: 5.3, z: 2.8, y: 0.62, kind: 'mouse', label: 'Mouse' },
      { x: 4.6, z: -4.6, y: 0.62, kind: 'fish', label: 'Fish treat' }
    ],
    furniture: [
      { kind: 'sofa', x: -3.6, z: 0.6, w: 3.4, d: 1.25, h: 0.78, color: '#B22222' },
      { kind: 'table', x: 0.3, z: 0.5, w: 1.8, d: 1.05, h: 0.52, color: '#8A5A32' },
      { kind: 'box', x: 3.4, z: 1.6, w: 1.15, d: 1.05, h: 0.7, color: '#7A4318' },
      { kind: 'shelf', x: -6.3, z: -2.4, w: 1.3, d: 0.55, h: 1.35, color: '#6B4226' }
    ],
    vacuum: { x: -4.2, z: -1.35, r: 0.55, vx: 2.4, minX: -5.6, maxX: 5.6 },
    laser: { x: 1.4, z: 3.2 }
  },
  {
    name: 'Kitchen',
    photo: 'images/help-foster-tuxedo.webp',
    line: 'The kitchen is quieter with a full bowl.',
    tip: 'The shiny patch is slippery. Jump onto the counters, or cross slowly.',
    wall: '#D7E4DC',
    trim: '#8AA399',
    fog: '#C9D8D0',
    floor: 'tile',
    start: { x: 0, z: 4.2 },
    door: { x: 0, z: -6.45 },
    toys: [
      { x: -4.4, z: 2.5, y: 0.62, kind: 'fish', label: 'Fish treat' },
      { x: 4.5, z: 2.6, y: 0.62, kind: 'yarn', label: 'Yarn' },
      { x: -3.4, z: -3.8, y: 0.62, kind: 'mouse', label: 'Mouse' }
    ],
    furniture: [
      { kind: 'counter', x: -6.15, z: -0.4, w: 1.5, d: 7.4, h: 0.92, color: '#C4B49A' },
      { kind: 'counter', x: 6.15, z: -1.6, w: 1.5, d: 5.2, h: 0.92, color: '#C4B49A' },
      { kind: 'table', x: 0.2, z: 1.5, w: 2.1, d: 1.2, h: 0.78, color: '#6B8F71' },
      { kind: 'box', x: 2.8, z: 3.3, w: 0.9, d: 0.9, h: 0.62, color: '#2F6B4F' }
    ],
    slip: { x: 1.6, z: -1.5, w: 3.6, d: 2.8 },
    laser: { x: -1.2, z: 3.4 }
  },
  {
    name: 'Bedroom',
    photo: 'images/help-volunteer-gray.webp',
    line: 'The last door is the one that matters.',
    tip: 'Sneak around the sleeping dog. Getting too close wakes the dog and sends you back.',
    wall: '#E4D4E0',
    trim: '#8A6A7A',
    fog: '#D4C0CC',
    floor: 'carpet',
    start: { x: 0, z: 4.2 },
    door: { x: 0, z: -6.45 },
    toys: [
      { x: -5.1, z: 2.6, y: 0.62, kind: 'yarn', label: 'Yarn' },
      { x: 4.6, z: 2.8, y: 0.62, kind: 'fish', label: 'Fish treat' },
      { x: 3.6, z: -4.2, y: 0.62, kind: 'mouse', label: 'Mouse' }
    ],
    furniture: [
      { kind: 'bed', x: -3.8, z: -0.4, w: 3.3, d: 2.3, h: 0.62, color: '#5C4A78' },
      { kind: 'dresser', x: 5.9, z: 0.2, w: 1.5, d: 2.4, h: 1.05, color: '#6B4226' },
      { kind: 'box', x: 2.4, z: 3.2, w: 1.0, d: 0.9, h: 0.58, color: '#7A4318' }
    ],
    dog: { x: 1.5, z: -1.3, w: 2.3, d: 1.5, wake: 1.55 },
    laser: { x: -0.6, z: 3.3 }
  }
];

const canvas = document.getElementById('zoomies-canvas');
const overlay = document.getElementById('zm-overlay');
const hud = document.getElementById('zm-hud');
const roomEl = document.getElementById('zm-room');
const scoreEl = document.getElementById('zm-score');
const helpBtn = document.getElementById('zm-help');
const viewBtn = document.getElementById('zm-view');
const liveEl = document.getElementById('zm-live');
const fallback = document.getElementById('zm-fallback');
const touch = document.getElementById('zm-touch');
const stick = document.getElementById('zm-stick');
const knob = document.getElementById('zm-knob');
const jumpBtn = document.getElementById('zm-jump');
const frame = document.getElementById('zm-frame');

const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

let renderer = null;
let scene = null;
let camera = null;
let catGroup = null;
let catParts = null;
let roomRoot = null;
let doorMesh = null;
let doorGlow = null;
let vacuumMesh = null;
let dogMesh = null;
let laserMesh = null;
let slipMesh = null;
let blobShadow = null;
let toyMeshes = [];
let solids = [];
let platforms = [];

let mode = 'howto';
let levelIndex = 0;
let best = 0;
let doorOpen = false;
let pausedHelp = false;
let roomIntro = false;
let hiddenPause = false;
let firstPerson = false;
let last = 0;
let animT = 0;
let safeT = 0;
let boostT = 0;
let yaw = 0;
let pitch = 0.18;
let camShake = 0;
let jumpQueued = false;
let onGround = true;
let moveTarget = null;
let dragging = false;
let dragMoved = false;
let lastPointer = { x: 0, y: 0 };
let stickVec = { x: 0, y: 0 };
let stickId = null;

const keys = { f: false, b: false, l: false, r: false, turnL: false, turnR: false };
const cat = { x: 0, y: 0, z: 4.2, vx: 0, vy: 0, vz: 0, face: 0 };
const vacuum = { x: 0, z: 0, vx: 0, r: 0.42, minX: 0, maxX: 0 };
const laser = { x: 0, z: 0, tx: 0, tz: 0, wait: 0 };
const raycaster = new Raycaster();
const pointerNdc = new Vector2();
const floorPlaneY = 0;
const tmpV = new Vector3();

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
function collected() { return toyMeshes.filter(function (t) { return t.got; }).length; }

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (err) {
    return false;
  }
}

function lambert(color, extra) {
  return new MeshLambertMaterial(Object.assign({ color: color }, extra || {}));
}

function makeFloorTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (kind === 'wood') {
    g.fillStyle = '#C99562';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 === 0 ? '#C1844E' : '#D2A06C';
      g.fillRect(0, y, 256, 30);
      g.strokeStyle = 'rgba(90, 52, 24, 0.35)';
      g.beginPath();
      g.moveTo(0, y + 30);
      g.lineTo(256, y + 30);
      g.stroke();
      g.fillStyle = 'rgba(90, 52, 24, 0.18)';
      g.fillRect(((y / 32) % 2) * 80, y, 3, 30);
    }
  } else if (kind === 'tile') {
    g.fillStyle = '#E7EEF0';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#9AADB4';
    g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(6, 6, 24, 10);
  } else {
    g.fillStyle = '#C9A8B4';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(90, 52, 64, 0.12)';
    for (let y = 8; y < 256; y += 16) {
      for (let x = 8; x < 256; x += 16) {
        g.beginPath();
        g.arc(x, y, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(90, 52, 64, 0.28)';
    g.lineWidth = 8;
    g.strokeRect(10, 10, 236, 236);
  }
  const tex = new CanvasTexture(c);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(kind === 'tile' ? 6 : 4, kind === 'tile' ? 5 : 3);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addBox(parent, w, h, d, color, x, y, z) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), lambert(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function makeCat() {
  const group = new Group();
  const orange = '#E08A2C';
  const stripe = '#C45C26';
  const cream = '#F6E7D4';
  const body = new Mesh(new SphereGeometry(0.32, 12, 10), lambert(orange));
  body.scale.set(1.15, 0.82, 1.45);
  body.position.y = 0.38;
  const belly = new Mesh(new SphereGeometry(0.22, 10, 8), lambert(cream));
  belly.scale.set(1.05, 0.7, 1.2);
  belly.position.set(0, 0.28, 0.04);
  const head = new Mesh(new SphereGeometry(0.24, 12, 10), lambert(orange));
  head.position.set(0, 0.62, 0.34);
  const earL = new Mesh(new ConeGeometry(0.09, 0.2, 6), lambert(stripe));
  earL.position.set(-0.12, 0.84, 0.32);
  const earR = earL.clone();
  earR.position.x = 0.12;
  const nose = new Mesh(new SphereGeometry(0.045, 8, 6), lambert('#E7B7B0'));
  nose.position.set(0, 0.58, 0.56);
  const eyeL = new Mesh(new SphereGeometry(0.035, 8, 6), lambert('#2D1810'));
  eyeL.position.set(-0.08, 0.66, 0.54);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  const tail = new Mesh(new CylinderGeometry(0.045, 0.07, 0.55, 8), lambert(stripe));
  tail.position.set(0, 0.5, -0.48);
  tail.rotation.x = 0.9;
  const legs = [];
  [[-0.14, 0.18], [0.14, 0.18], [-0.14, -0.18], [0.14, -0.18]].forEach(function (p) {
    const leg = new Mesh(new CylinderGeometry(0.055, 0.06, 0.28, 7), lambert(orange));
    leg.position.set(p[0], 0.14, p[1]);
    group.add(leg);
    legs.push(leg);
  });
  const stripeA = new Mesh(new TorusGeometry(0.2, 0.025, 6, 12), lambert(stripe));
  stripeA.rotation.x = Math.PI / 2;
  stripeA.position.set(0, 0.42, 0.02);
  group.add(body, belly, head, earL, earR, nose, eyeL, eyeR, tail, stripeA);
  catParts = { body: body, head: head, tail: tail, legs: legs };
  group.scale.setScalar(1.18);
  return group;
}

function makeToy(kind) {
  const g = new Group();
  if (kind === 'yarn') {
    const ball = new Mesh(new SphereGeometry(0.28, 12, 10), lambert('#C45C26', { emissive: '#5A2208' }));
    const wrap = new Mesh(new TorusGeometry(0.22, 0.03, 6, 14), lambert('#F3D48A'));
    wrap.rotation.x = 0.7;
    g.add(ball, wrap);
  } else if (kind === 'mouse') {
    const body = new Mesh(new SphereGeometry(0.22, 10, 8), lambert('#8A8178', { emissive: '#2A2622' }));
    body.scale.set(1.35, 0.78, 0.95);
    const earL = new Mesh(new SphereGeometry(0.08, 8, 6), lambert('#E7B7B0'));
    earL.position.set(-0.1, 0.14, 0.1);
    const earR = earL.clone();
    earR.position.x = 0.08;
    g.add(body, earL, earR);
  } else {
    const body = new Mesh(new SphereGeometry(0.22, 10, 8), lambert('#C47A2C', { emissive: '#4A2808' }));
    body.scale.set(1.45, 0.72, 0.82);
    const tail = new Mesh(new ConeGeometry(0.13, 0.24, 6), lambert('#C47A2C'));
    tail.rotation.z = Math.PI / 2;
    tail.position.x = 0.3;
    g.add(body, tail);
  }
  const glow = new Mesh(new SphereGeometry(0.4, 10, 8), new MeshBasicMaterial({
    color: '#F3D48A', transparent: true, opacity: 0.22
  }));
  g.add(glow);
  return g;
}

function makeVacuum() {
  const g = new Group();
  const body = new Mesh(new CylinderGeometry(0.52, 0.55, 0.22, 16), lambert('#2D1810'));
  body.position.y = 0.12;
  const top = new Mesh(new CylinderGeometry(0.22, 0.28, 0.12, 12), lambert('#B22222'));
  top.position.y = 0.28;
  g.add(body, top);
  return g;
}

function makeDog() {
  const g = new Group();
  const body = new Mesh(new SphereGeometry(0.42, 10, 8), lambert('#8B5A3C'));
  body.scale.set(1.5, 0.7, 0.9);
  body.position.y = 0.32;
  const head = new Mesh(new SphereGeometry(0.24, 10, 8), lambert('#8B5A3C'));
  head.position.set(0.55, 0.38, 0.1);
  const ear = new Mesh(new SphereGeometry(0.1, 8, 6), lambert('#6B4226'));
  ear.position.set(0.62, 0.52, 0.22);
  g.add(body, head, ear);
  return g;
}

function furnitureSolid(f) {
  return {
    minX: f.x - f.w / 2,
    maxX: f.x + f.w / 2,
    minZ: f.z - f.d / 2,
    maxZ: f.z + f.d / 2,
    top: f.h,
    label: f.kind
  };
}

function buildRoom() {
  if (roomRoot) scene.remove(roomRoot);
  roomRoot = new Group();
  scene.add(roomRoot);
  solids = [];
  platforms = [];
  toyMeshes = [];
  vacuumMesh = null;
  dogMesh = null;
  slipMesh = null;
  doorMesh = null;
  doorGlow = null;

  const lv = level();
  scene.background = new Color(lv.fog);
  scene.fog = new Fog(lv.fog, 14, 28);

  const floor = new Mesh(
    new PlaneGeometry(ROOM_W, ROOM_D),
    lambert('#ffffff', { map: makeFloorTexture(lv.floor) })
  );
  floor.rotation.x = -Math.PI / 2;
  roomRoot.add(floor);

  addBox(roomRoot, ROOM_W + 0.3, WALL_H, 0.22, lv.wall, 0, WALL_H / 2, -ROOM_D / 2);
  addBox(roomRoot, 0.22, WALL_H, ROOM_D, lv.wall, -ROOM_W / 2, WALL_H / 2, 0);
  addBox(roomRoot, 0.22, WALL_H, ROOM_D, lv.wall, ROOM_W / 2, WALL_H / 2, 0);
  addBox(roomRoot, ROOM_W, 0.12, 0.24, lv.trim, 0, 0.06, -ROOM_D / 2 + 0.12);
  addBox(roomRoot, 1.8, WALL_H, 0.22, lv.wall, -ROOM_W / 2 + 0.9, WALL_H / 2, ROOM_D / 2);
  addBox(roomRoot, 1.8, WALL_H, 0.22, lv.wall, ROOM_W / 2 - 0.9, WALL_H / 2, ROOM_D / 2);

  lv.furniture.forEach(function (f) {
    addBox(roomRoot, f.w, f.h, f.d, f.color, f.x, f.h / 2, f.z);
    if (f.kind === 'sofa') {
      addBox(roomRoot, f.w, 0.55, 0.22, '#8B1A1A', f.x, f.h + 0.22, f.z - f.d / 2 + 0.12);
    }
    if (f.kind === 'bed') {
      addBox(roomRoot, f.w * 0.92, 0.12, f.d * 0.88, '#F6E7D4', f.x, f.h + 0.06, f.z);
      addBox(roomRoot, 0.7, 0.16, 0.4, '#FFF9F2', f.x - 0.9, f.h + 0.18, f.z);
    }
    const solid = furnitureSolid(f);
    solids.push(solid);
    platforms.push(solid);
  });

  lv.toys.forEach(function (t) {
    const mesh = makeToy(t.kind);
    mesh.position.set(t.x, t.y, t.z);
    roomRoot.add(mesh);
    toyMeshes.push({ mesh: mesh, x: t.x, y: t.y, z: t.z, kind: t.kind, label: t.label, got: false });
  });

  addBox(roomRoot, 1.7, 2.45, 0.16, '#5A3018', lv.door.x, 1.22, lv.door.z - 0.02);
  doorMesh = addBox(roomRoot, 1.35, 2.2, 0.12, '#6E3B24', lv.door.x, 1.1, lv.door.z + 0.04);
  addBox(roomRoot, 0.1, 0.1, 0.08, '#D4A017', lv.door.x + 0.48, 1.05, lv.door.z + 0.12);
  doorGlow = new Mesh(new PlaneGeometry(1.7, 2.5), new MeshBasicMaterial({
    color: '#F3D48A', transparent: true, opacity: 0
  }));
  doorGlow.position.set(lv.door.x, 1.15, lv.door.z + 0.14);
  roomRoot.add(doorGlow);

  if (lv.vacuum) {
    vacuum.x = lv.vacuum.x;
    vacuum.z = lv.vacuum.z;
    vacuum.vx = lv.vacuum.vx;
    vacuum.r = lv.vacuum.r;
    vacuum.minX = lv.vacuum.minX;
    vacuum.maxX = lv.vacuum.maxX;
    vacuumMesh = makeVacuum();
    vacuumMesh.position.set(vacuum.x, 0, vacuum.z);
    roomRoot.add(vacuumMesh);
  }

  if (lv.slip) {
    slipMesh = new Mesh(new PlaneGeometry(lv.slip.w, lv.slip.d), new MeshBasicMaterial({
      color: '#78B0C4', transparent: true, opacity: 0.55
    }));
    slipMesh.rotation.x = -Math.PI / 2;
    slipMesh.position.set(lv.slip.x, 0.02, lv.slip.z);
    roomRoot.add(slipMesh);
  }

  if (lv.dog) {
    dogMesh = makeDog();
    dogMesh.position.set(lv.dog.x, 0, lv.dog.z);
    roomRoot.add(dogMesh);
  }

  laser.x = lv.laser.x;
  laser.z = lv.laser.z;
  laser.tx = lv.laser.x;
  laser.tz = lv.laser.z;
  laser.wait = 0;
  laserMesh = new Mesh(new SphereGeometry(0.09, 10, 8), new MeshBasicMaterial({ color: '#FF2A2A' }));
  laserMesh.position.set(laser.x, 0.08, laser.z);
  roomRoot.add(laserMesh);

  blobShadow = new Mesh(new CircleGeometry(0.32, 16), new MeshBasicMaterial({
    color: '#2D1810', transparent: true, opacity: 0.28
  }));
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.015;
  roomRoot.add(blobShadow);
}

function resetCat() {
  const s = level().start;
  cat.x = s.x;
  cat.y = 0;
  cat.z = s.z;
  cat.vx = 0;
  cat.vy = 0;
  cat.vz = 0;
  cat.face = Math.PI;
  yaw = 0;
  pitch = 0.18;
  onGround = true;
  moveTarget = null;
  jumpQueued = false;
  boostT = 0;
  safeT = 0.8;
}

function updateHud() {
  if (roomEl) roomEl.textContent = level().name;
  if (scoreEl) scoreEl.textContent = 'Toys ' + collected() + '/' + toyMeshes.length;
}

function howToHTML(startLabel) {
  return '<div class="zm-card">'
    + '<h2>How to play</h2>'
    + '<p class="zm-goal">Goal: collect all 3 toys, then go through the door to a forever home.</p>'
    + '<ul class="zm-rules">'
    + '<li>1. Collect the yarn, mouse, and fish treat. The door glows when it unlocks.</li>'
    + '<li>2. Avoid the vacuum, slippery floor, and sleeping dog. Jump onto furniture for a shortcut.</li>'
    + '<li>3. WASD or arrows to move, drag or left and right to look, Space to jump. Chase the laser for a zoomies boost.</li>'
    + '</ul>'
    + '<button type="button" class="btn btn--pri" data-act="start">' + startLabel + '</button>'
    + '</div>';
}

function levelCardHTML() {
  const lv = level();
  const lastLevel = levelIndex === LEVELS.length - 1;
  return '<div class="zm-card">'
    + '<img class="zm-photo" src="' + lv.photo + '" alt="A cat from Cat\'s Meow Cat Rescue">'
    + '<h2>' + (lastLevel ? 'Forever Home' : 'Room clear') + '</h2>'
    + '<p>' + lv.line + '</p>'
    + '<p class="fine">Cats like this are waiting at Cat\'s Meow.</p>'
    + '<a class="btn btn--outline" href="' + ADOPT + '">Adopt a Real Cat</a>'
    + '<button type="button" class="btn btn--pri" data-act="' + (lastLevel ? 'again' : 'next') + '">' + (lastLevel ? 'Play Again' : 'Next Level') + '</button>'
    + '</div>';
}

function roomIntroHTML() {
  const lv = level();
  return '<div class="zm-card zm-tip">'
    + '<h2>' + lv.name + '</h2>'
    + '<p class="zm-goal">' + lv.tip + '</p>'
    + '<p class="fine">Tap, click, or press a key to start.</p>'
    + '</div>';
}

function showOverlay(html) {
  overlay.hidden = false;
  overlay.innerHTML = html;
  const focus = overlay.querySelector('[data-act], a, button');
  if (focus) focus.focus({ preventScroll: true });
}

function hideOverlay() {
  overlay.hidden = true;
  overlay.innerHTML = '';
}

function startLevel(announceStart) {
  mode = 'play';
  pausedHelp = false;
  roomIntro = true;
  buildRoom();
  resetCat();
  doorOpen = false;
  updateHud();
  hud.hidden = false;
  if (camera) camera.position.set(cat.x, cat.y + 2.8, cat.z + 5.1);
  showOverlay(roomIntroHTML());
  if (announceStart) announce(level().name + '. ' + level().tip);
}

function beginRoom() {
  if (!roomIntro) return;
  roomIntro = false;
  hideOverlay();
  canvas.focus({ preventScroll: true });
  announce('Go. Collect all 3 toys, then reach the door.');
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

function bumpHome(reason) {
  resetCat();
  camShake = reduce ? 0 : 0.18;
  announce(reason || 'Back to the start of the room.');
}

function inSlip(x, z) {
  const slip = level().slip;
  if (!slip) return false;
  return Math.abs(x - slip.x) < slip.w / 2 && Math.abs(z - slip.z) < slip.d / 2;
}

function supportHeight(x, z, y) {
  let top = 0;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (x > p.minX - CAT_R * 0.35 && x < p.maxX + CAT_R * 0.35 && z > p.minZ - CAT_R * 0.35 && z < p.maxZ + CAT_R * 0.35) {
      if (y + 0.08 >= p.top && p.top > top) top = p.top;
    }
  }
  return top;
}

function resolveSolids() {
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    const feet = cat.y;
    if (feet >= s.top - 0.06) continue;
    if (cat.x + CAT_R < s.minX || cat.x - CAT_R > s.maxX || cat.z + CAT_R < s.minZ || cat.z - CAT_R > s.maxZ) continue;
    const dxL = (cat.x + CAT_R) - s.minX;
    const dxR = s.maxX - (cat.x - CAT_R);
    const dzL = (cat.z + CAT_R) - s.minZ;
    const dzR = s.maxZ - (cat.z - CAT_R);
    const m = Math.min(dxL, dxR, dzL, dzR);
    if (m === dxL) cat.x = s.minX - CAT_R;
    else if (m === dxR) cat.x = s.maxX + CAT_R;
    else if (m === dzL) cat.z = s.minZ - CAT_R;
    else cat.z = s.maxZ + CAT_R;
  }
  cat.x = clamp(cat.x, -ROOM_W / 2 + CAT_R + 0.2, ROOM_W / 2 - CAT_R - 0.2);
  cat.z = clamp(cat.z, -ROOM_D / 2 + CAT_R + 0.35, ROOM_D / 2 - CAT_R - 0.15);
}

function wishDir() {
  let ix = 0;
  let iz = 0;
  if (keys.f) iz -= 1;
  if (keys.b) iz += 1;
  if (keys.l) ix -= 1;
  if (keys.r) ix += 1;
  ix += stickVec.x;
  iz += stickVec.y;
  if (moveTarget && Math.abs(ix) < 0.08 && Math.abs(iz) < 0.08) {
    const dx = moveTarget.x - cat.x;
    const dz = moveTarget.z - cat.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.18) moveTarget = null;
    else {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const fx = dx / dist;
      const fz = dz / dist;
      ix = fx * cy + fz * sy;
      iz = -fx * sy + fz * cy;
    }
  }
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return {
    x: ix * cy + iz * sy,
    z: -ix * sy + iz * cy,
    moving: len > 0.08
  };
}

function tick(dt) {
  if (mode !== 'play' || pausedHelp || roomIntro || hiddenPause) return;
  animT += dt;
  if (safeT > 0) safeT -= dt;
  if (boostT > 0) boostT -= dt;
  if (camShake > 0) camShake = Math.max(0, camShake - dt);

  if (keys.turnL) yaw += 1.8 * dt;
  if (keys.turnR) yaw -= 1.8 * dt;

  const wish = wishDir();
  let speed = 4.3;
  if (boostT > 0) speed *= 1.55;
  if (inSlip(cat.x, cat.z) && cat.y < 0.12) speed *= 0.72;
  const accel = inSlip(cat.x, cat.z) && cat.y < 0.12 ? 4.5 : 14;
  cat.vx += (wish.x * speed - cat.vx) * Math.min(1, accel * dt);
  cat.vz += (wish.z * speed - cat.vz) * Math.min(1, accel * dt);
  if (wish.moving) cat.face = Math.atan2(wish.x, wish.z);

  if (jumpQueued && onGround) {
    cat.vy = JUMP_V;
    onGround = false;
  }
  jumpQueued = false;

  cat.vy -= GRAVITY * dt;
  cat.x += cat.vx * dt;
  cat.z += cat.vz * dt;
  cat.y += cat.vy * dt;
  resolveSolids();

  const ground = supportHeight(cat.x, cat.z, cat.y);
  if (cat.y <= ground) {
    cat.y = ground;
    cat.vy = 0;
    onGround = true;
  } else {
    onGround = false;
  }

  if (level().vacuum && vacuumMesh) {
    vacuum.x += vacuum.vx * dt;
    if (vacuum.x < vacuum.minX || vacuum.x > vacuum.maxX) vacuum.vx *= -1;
    vacuum.x = clamp(vacuum.x, vacuum.minX, vacuum.maxX);
    vacuumMesh.position.x = vacuum.x;
    const dx = cat.x - vacuum.x;
    const dz = cat.z - vacuum.z;
    if (safeT <= 0 && cat.y < 0.42 && dx * dx + dz * dz < (CAT_R + vacuum.r) * (CAT_R + vacuum.r)) {
      bumpHome('The vacuum sent you back to the start of the room.');
    }
  }

  if (level().dog && dogMesh) {
    const dx = cat.x - level().dog.x;
    const dz = cat.z - level().dog.z;
    if (safeT <= 0 && cat.y < 0.5 && dx * dx + dz * dz < level().dog.wake * level().dog.wake) {
      bumpHome('The dog woke up. Back to the start of the room.');
    }
  }

  laser.wait -= dt;
  if (laser.wait <= 0) {
    laser.tx = clamp(cat.x + (Math.sin(animT * 0.7) * 3.2), -6.5, 6.5);
    laser.tz = clamp(cat.z + (Math.cos(animT * 0.55) * 2.6), -5.6, 5.2);
    laser.wait = 1.4;
  }
  laser.x += (laser.tx - laser.x) * Math.min(1, 2.2 * dt);
  laser.z += (laser.tz - laser.z) * Math.min(1, 2.2 * dt);
  if (laserMesh) laserMesh.position.set(laser.x, 0.08 + (reduce ? 0 : Math.sin(animT * 8) * 0.02), laser.z);
  if (Math.hypot(cat.x - laser.x, cat.z - laser.z) < 0.55 && cat.y < 0.4) {
    if (boostT <= 0) announce('Zoomies! The laser gave you a speed boost.');
    boostT = 2.4;
  }

  toyMeshes.forEach(function (toy) {
    if (toy.got) return;
    const bob = reduce ? 0 : Math.sin(animT * 3 + toy.x) * 0.08;
    toy.mesh.position.y = toy.y + bob;
    toy.mesh.rotation.y += dt * 1.6;
    const dx = cat.x - toy.x;
    const dy = (cat.y + 0.35) - toy.mesh.position.y;
    const dz = cat.z - toy.z;
    if (dx * dx + dy * dy + dz * dz < 0.55 * 0.55) {
      toy.got = true;
      toy.mesh.visible = false;
      updateHud();
      announce('Collected ' + toy.label + '. Toys ' + collected() + ' of ' + toyMeshes.length + '.');
    }
  });

  doorOpen = collected() === toyMeshes.length;
  if (doorMesh) doorMesh.material.color.set(doorOpen ? '#B22222' : '#6E3B24');
  if (doorGlow) doorGlow.material.opacity = doorOpen ? (reduce ? 0.35 : 0.28 + Math.sin(animT * 4) * 0.12) : 0;
  if (doorOpen && Math.abs(cat.x - level().door.x) < 0.85 && cat.z < level().door.z + 0.7) finishLevel();
}

function updateCatMesh() {
  if (!catGroup) return;
  catGroup.position.set(cat.x, cat.y, cat.z);
  catGroup.rotation.y = cat.face;
  catGroup.visible = !firstPerson;
  const moving = Math.hypot(cat.vx, cat.vz) > 0.4;
  const bob = reduce ? 0 : (moving ? Math.sin(animT * 14) * 0.035 : Math.sin(animT * 2.2) * 0.012);
  if (catParts) {
    catParts.body.position.y = 0.38 + bob;
    catParts.head.position.y = 0.62 + bob;
    catParts.tail.rotation.z = Math.sin(animT * (moving ? 10 : 3)) * (reduce ? 0.08 : 0.28);
    catParts.legs.forEach(function (leg, i) {
      leg.rotation.x = moving && !reduce ? Math.sin(animT * 14 + i) * 0.45 : 0;
    });
  }
  if (blobShadow) {
    blobShadow.position.set(cat.x, 0.02, cat.z);
    blobShadow.scale.setScalar(clamp(1.05 - cat.y * 0.35, 0.55, 1.05));
    blobShadow.visible = !firstPerson;
  }
}

function updateCamera() {
  if (!camera) return;
  const shake = (!reduce && camShake > 0) ? (Math.sin(animT * 40) * camShake * 0.12) : 0;
  if (firstPerson) {
    camera.position.set(cat.x + shake, cat.y + 0.62, cat.z);
    tmpV.set(
      cat.x + Math.sin(yaw) * Math.cos(pitch),
      cat.y + 0.62 + Math.sin(pitch),
      cat.z - Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(tmpV);
  } else {
    const dist = 5.1;
    const height = 2.55 + pitch * 1.2;
    let cx = cat.x - Math.sin(yaw) * dist;
    let cz = cat.z + Math.cos(yaw) * dist;
    cx = clamp(cx, -ROOM_W / 2 - 1.2, ROOM_W / 2 + 1.2);
    cz = clamp(cz, -ROOM_D / 2 + 0.6, ROOM_D / 2 + 3.4);
    camera.position.x += (cx - camera.position.x) * 0.22;
    camera.position.y += ((cat.y + height + shake) - camera.position.y) * 0.22;
    camera.position.z += (cz - camera.position.z) * 0.22;
    camera.lookAt(cat.x, cat.y + 0.45, cat.z - 1.1);
  }
}

function resize() {
  if (!renderer || !camera) return;
  const rect = frame.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 68 : 58;
  camera.updateProjectionMatrix();
}

function draw() {
  if (!renderer) return;
  updateCatMesh();
  updateCamera();
  renderer.render(scene, camera);
}

function loop(now) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;
  if (!hiddenPause) {
    tick(dt);
    draw();
  }
  requestAnimationFrame(loop);
}

function canvasPointToFloor(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const origin = raycaster.ray.origin;
  const dir = raycaster.ray.direction;
  if (Math.abs(dir.y) < 0.0001) return null;
  const t = (floorPlaneY - origin.y) / dir.y;
  if (t < 0) return null;
  return {
    x: clamp(origin.x + dir.x * t, -7.2, 7.2),
    z: clamp(origin.z + dir.z * t, -6.2, 6.2)
  };
}

function focusIsInteractive() {
  const ae = document.activeElement;
  if (!ae || ae === document.body || ae === document.documentElement) return false;
  const tag = ae.tagName;
  if (tag === 'A' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  const role = ae.getAttribute('role');
  return role === 'button' || role === 'link';
}

function setStick(clientX, clientY) {
  const rect = stick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = (clientX - cx) / (rect.width / 2);
  let dy = (clientY - cy) / (rect.height / 2);
  const len = Math.hypot(dx, dy) || 1;
  if (len > 1) { dx /= len; dy /= len; }
  stickVec.x = dx;
  stickVec.y = dy;
  knob.style.transform = 'translate(' + (dx * 28) + 'px,' + (dy * 28) + 'px)';
}

function clearStick() {
  stickVec.x = 0;
  stickVec.y = 0;
  stickId = null;
  knob.style.transform = 'translate(0,0)';
}

function bind() {
  canvas.addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || pausedHelp) return;
    if (roomIntro) { beginRoom(); return; }
    dragging = true;
    dragMoved = false;
    lastPointer.x = e.clientX;
    lastPointer.y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging || mode !== 'play' || pausedHelp || roomIntro) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    if (dragMoved) {
      yaw -= dx * 0.005;
      pitch = clamp(pitch + dy * 0.003, -0.15, 0.55);
      lastPointer.x = e.clientX;
      lastPointer.y = e.clientY;
    }
  });
  canvas.addEventListener('pointerup', function (e) {
    if (mode === 'play' && !pausedHelp && !roomIntro && dragging && !dragMoved) {
      const hit = canvasPointToFloor(e.clientX, e.clientY);
      if (hit) moveTarget = hit;
    }
    dragging = false;
  });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  helpBtn.addEventListener('click', openHelp);
  viewBtn.addEventListener('click', function () {
    firstPerson = !firstPerson;
    viewBtn.setAttribute('aria-pressed', firstPerson ? 'true' : 'false');
    viewBtn.textContent = firstPerson ? 'Third person' : 'First person';
    announce(firstPerson ? 'First person view.' : 'Third person view.');
  });

  overlay.addEventListener('pointerdown', function () {
    if (!roomIntro || mode !== 'play') return;
    beginRoom();
  });
  overlay.addEventListener('click', function (e) {
    const act = e.target.closest('[data-act]');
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
      hud.hidden = true;
      showOverlay(howToHTML('Start'));
    }
  });

  window.addEventListener('keydown', function (e) {
    if (roomIntro && mode === 'play') beginRoom();
    if (e.key === 'Enter' && focusIsInteractive()) return;
    if (mode !== 'play' || pausedHelp || roomIntro) return;
    const k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') { keys.f = true; e.preventDefault(); }
    if (k === 's' || k === 'S' || k === 'ArrowDown') { keys.b = true; e.preventDefault(); }
    if (k === 'a' || k === 'A') { keys.l = true; e.preventDefault(); }
    if (k === 'd' || k === 'D') { keys.r = true; e.preventDefault(); }
    if (k === 'ArrowLeft') { keys.turnL = true; e.preventDefault(); }
    if (k === 'ArrowRight') { keys.turnR = true; e.preventDefault(); }
    if (k === ' ' || k === 'Spacebar') { jumpQueued = true; e.preventDefault(); }
    if (k === 'v' || k === 'V') viewBtn.click();
  });
  window.addEventListener('keyup', function (e) {
    const k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') keys.f = false;
    if (k === 's' || k === 'S' || k === 'ArrowDown') keys.b = false;
    if (k === 'a' || k === 'A') keys.l = false;
    if (k === 'd' || k === 'D') keys.r = false;
    if (k === 'ArrowLeft') keys.turnL = false;
    if (k === 'ArrowRight') keys.turnR = false;
  });

  stick.addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || pausedHelp) return;
    if (roomIntro) { beginRoom(); return; }
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    setStick(e.clientX, e.clientY);
    e.preventDefault();
  });
  stick.addEventListener('pointermove', function (e) {
    if (stickId !== e.pointerId) return;
    setStick(e.clientX, e.clientY);
  });
  stick.addEventListener('pointerup', clearStick);
  stick.addEventListener('pointercancel', clearStick);
  jumpBtn.addEventListener('pointerdown', function (e) {
    if (roomIntro && mode === 'play') beginRoom();
    else jumpQueued = true;
    e.preventDefault();
  });

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    hiddenPause = document.hidden;
    if (!hiddenPause) last = 0;
  });
}

function showFallback() {
  fallback.classList.add('is-on');
  canvas.hidden = true;
  hud.hidden = true;
  overlay.hidden = true;
  touch.classList.remove('is-on');
}

function init() {
  best = loadBest();
  if (coarse || navigator.maxTouchPoints > 0 || window.innerWidth <= 600) touch.classList.add('is-on');
  if (!webglAvailable()) {
    showFallback();
    announce('This browser cannot show the 3D rooms.');
    window.Zoomies = { webgl: false, state: function () { return { mode: 'fallback' }; } };
    return;
  }
  try {
    renderer = new WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    showFallback();
    return;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor('#2A1A12', 1);
  scene = new Scene();
  camera = new PerspectiveCamera(58, 16 / 9, 0.1, 60);
  camera.position.set(0, 3.2, 10.2);
  scene.add(new AmbientLight('#FFF4E4', 0.72));
  scene.add(new HemisphereLight('#FFF9F2', '#8A6A4A', 0.55));
  const sun = new DirectionalLight('#FFF6E8', 0.85);
  sun.position.set(4, 8, 3);
  scene.add(sun);
  scene.add(new PointLight('#F3D48A', 0.35, 18));
  catGroup = makeCat();
  scene.add(catGroup);
  bind();
  resize();
  buildRoom();
  resetCat();
  showOverlay(howToHTML('Start'));
  announce('Zoomies. Road to a Forever Home.');
  requestAnimationFrame(loop);

  window.Zoomies = {
    webgl: true,
    state: function () {
      return {
        mode: mode,
        level: levelIndex,
        room: level().name,
        toys: collected(),
        doorOpen: doorOpen,
        roomIntro: roomIntro,
        firstPerson: firstPerson,
        cat: { x: cat.x, y: cat.y, z: cat.z },
        toysLeft: toyMeshes.filter(function (t) { return !t.got; }).map(function (t) {
          return { x: t.x, z: t.z, label: t.label };
        }),
        vacuum: level().vacuum ? { x: vacuum.x, z: vacuum.z } : null,
        door: level().door,
        best: best
      };
    },
    start: function () {
      levelIndex = 0;
      startLevel(true);
    },
    beginRoom: beginRoom,
    goto: function (x, z) { moveTarget = { x: x, z: z }; },
    jump: function () { jumpQueued = true; },
    setYaw: function (v) { yaw = v; },
    skipToRoom: function (i) {
      levelIndex = clamp(i, 0, LEVELS.length - 1);
      startLevel(false);
      beginRoom();
    }
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
