/* Zoomies 3D game. Loaded only after Start. */
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  Fog,
  AmbientLight,
  HemisphereLight,
  DirectionalLight,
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
  Raycaster,
  LinearMipmapLinearFilter,
  LinearFilter
} from './vendor/three.module.min.js';

const BEST_KEY = 'cmcr-zoomies-best';
const ADOPT = '/#cats';
const CAT_R = 0.94;
const CAT_SCALE = 1.22;
const WALL_INSET = 0.11;
const GRAVITY = 22;
const JUMP_V = 7.4;
const ROOM_W = 16;
const ROOM_D = 14;
const WALL_H = 3.4;
const CAM_DIST = 4.6;
const CAM_PITCH = 25 * Math.PI / 180;
const CAM_PITCH_MIN = 20 * Math.PI / 180;
const CAM_PITCH_MAX = 30 * Math.PI / 180;
const FADE_OPACITY = 0.2;
const FADE_SEC = 0.2;
const FADE_HOLD = 0.2;

const LEVELS = [
  {
    name: 'Living room',
    photo: 'images/fold-kitten-7725961.webp',
    line: 'A warm nap is waiting after this room.',
    tip: 'Go around the vacuum, or jump onto the sofa. Touching the vacuum sends you back to the start.',
    wall: '#F3D7B0', trim: '#C9A27A', fog: '#E8C9A0', yard: '#D7B48A', floor: 'wood',
    start: { x: 0, z: 2.4 }, door: { x: 0, z: -6.45 },
    toys: [
      { x: -5.4, z: 2.4, y: 0.62, kind: 'yarn', label: 'Yarn' },
      { x: 5.3, z: 2.8, y: 0.62, kind: 'mouse', label: 'Mouse' },
      { x: 4.6, z: -4.6, y: 0.62, kind: 'fish', label: 'Fish treat' }
    ],
    furniture: [
      { kind: 'sofa', x: -3.6, z: 0.6, w: 3.4, d: 1.35, h: 0.78, color: '#B22222' },
      { kind: 'table', x: 2.8, z: -1.6, w: 1.8, d: 1.05, h: 0.52, color: '#8A5A32' },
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
    tip: 'The shiny patch is slippery and slows you down. Jump onto the counters, or cross slowly.',
    wall: '#D7E4DC', trim: '#8AA399', fog: '#C9D8D0', yard: '#B7CBBF', floor: 'tile',
    start: { x: 0, z: 2.2 }, door: { x: 0, z: -6.45 },
    toys: [
      { x: -4.4, z: 2.5, y: 0.62, kind: 'fish', label: 'Fish treat' },
      { x: 4.5, z: 2.6, y: 0.62, kind: 'yarn', label: 'Yarn' },
      { x: -3.4, z: -3.8, y: 0.62, kind: 'mouse', label: 'Mouse' }
    ],
    furniture: [
      { kind: 'counter', x: -6.15, z: -0.4, w: 1.5, d: 7.4, h: 0.92, color: '#C4B49A' },
      { kind: 'counter', x: 6.15, z: -1.6, w: 1.5, d: 5.2, h: 0.92, color: '#C4B49A' },
      { kind: 'fridge', x: 6.15, z: 3.5, w: 1.35, d: 1.2, h: 2.15, color: '#D9E2E6' },
      { kind: 'table', x: -2.6, z: -1.8, w: 2.1, d: 1.2, h: 0.78, color: '#6B8F71' },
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
    wall: '#E4D4E0', trim: '#8A6A7A', fog: '#D4C0CC', yard: '#CDB6C6', floor: 'carpet',
    start: { x: -0.7, z: 2.5 }, door: { x: 0, z: -6.45 },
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
const touch = document.getElementById('zm-touch');
const stick = document.getElementById('zm-stick');
const knob = document.getElementById('zm-knob');
const jumpBtn = document.getElementById('zm-jump');
const frame = document.getElementById('zm-frame');
const hintEl = document.getElementById('zm-touch-hint');
const testMode = /(?:\?|&)zoomiesTest=1(?:&|$)/.test(location.search);

const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const mobile = coarse || window.innerWidth <= 700;

let renderer, scene, camera, catGroup, catParts, roomRoot;
let doorMesh, doorGlow, vacuumMesh, dogMesh, laserMesh, slipMesh, blobShadow;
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
let pitch = 0;
let camShake = 0;
let jumpQueued = false;
let onGround = true;
let moveTarget = null;
let dragging = false;
let dragMoved = false;
let lastPointer = { x: 0, y: 0 };
let stickVec = { x: 0, y: 0 };
let stickId = null;
let bound = false;
let lastFocus = null;
let camYaw = 0;
let frameDt = 0.016;
let camSnapped = true;
let maxCamDelta = 0;
let maxCamTurn = 0;
let prevCam = null;
let occluders = [];
let occluderMeshes = [];
let fadeFrame = 0;
let fadeForce = true;
let fadeHit = {};
let hintMoves = 0;
let hintAge = 0;
let hintGone = false;
let hintMoving = false;
const fadePoints = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 }
];
const wishOut = { x: 0, z: 0, moving: false };
const chaseOut = { x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: 0 };

const keys = { f: false, b: false, l: false, r: false, turnL: false, turnR: false };
const cat = { x: 0, y: 0, z: 1.6, vx: 0, vy: 0, vz: 0, face: Math.PI };
const vacuum = { x: 0, z: 0, vx: 0, r: 0.55, minX: 0, maxX: 0 };
const laser = { x: 0, z: 0, tx: 0, tz: 0, wait: 0 };
const raycaster = new Raycaster();
const pointerNdc = new Vector2();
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

const lambertCache = Object.create(null);
let yardMaterial = null;
let yardMesh = null;

function lambert(color, extra) {
  if (extra) return new MeshLambertMaterial(Object.assign({ color: color }, extra));
  if (!lambertCache[color]) lambertCache[color] = new MeshLambertMaterial({ color: color });
  return lambertCache[color];
}

function yardKit() {
  const sample = new PlaneGeometry(1, 1);
  const BufferGeometry = Object.getPrototypeOf(Object.getPrototypeOf(sample)).constructor;
  const Attr = sample.getAttribute('position').constructor;
  sample.dispose();
  return { BufferGeometry: BufferGeometry, Attr: Attr };
}

function makeYardMesh() {
  const kit = yardKit();
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  function vertex(x, y, z, nx, ny, nz, r, g, b) {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(r, g, b);
    return (positions.length / 3) - 1;
  }

  function quad(a, b, c, d, n, colorAt) {
    const pts = [a, b, c, d];
    const ids = [];
    for (let i = 0; i < 4; i++) {
      const p = pts[i];
      const col = colorAt(p[0], p[2]);
      ids.push(vertex(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]));
    }
    indices.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
  }

  function grassColor(x, z) {
    const n = Math.sin(x * 1.7 + z * 0.9) * 0.5 + Math.sin(x * 0.35 - z * 1.3) * 0.5;
    const t = 0.5 + n * 0.18;
    return [0.30 + t * 0.12, 0.48 + t * 0.16, 0.22 + t * 0.08];
  }

  const x0 = -18;
  const x1 = 18;
  const z0 = -16;
  const z1 = 16;
  const cols = 6;
  const rows = 5;
  const roomX = ROOM_W / 2;
  const roomZ = ROOM_D / 2;
  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const xa = x0 + (x1 - x0) * (ix / cols);
      const xb = x0 + (x1 - x0) * ((ix + 1) / cols);
      const za = z0 + (z1 - z0) * (iz / rows);
      const zb = z0 + (z1 - z0) * ((iz + 1) / rows);
      if (xa >= -roomX && xb <= roomX && za >= -roomZ && zb <= roomZ) continue;
      quad(
        [xa, -0.03, za], [xb, -0.03, za], [xb, -0.03, zb], [xa, -0.03, zb],
        [0, 1, 0], grassColor
      );
    }
  }

  function fenceColor() {
    return [0.55, 0.38, 0.22];
  }

  function addBox(cx, cy, cz, w, h, d) {
    const xA = cx - w / 2;
    const xB = cx + w / 2;
    const yA = cy - h / 2;
    const yB = cy + h / 2;
    const zA = cz - d / 2;
    const zB = cz + d / 2;
    quad([xA, yA, zB], [xB, yA, zB], [xB, yB, zB], [xA, yB, zB], [0, 0, 1], fenceColor);
    quad([xB, yA, zA], [xA, yA, zA], [xA, yB, zA], [xB, yB, zA], [0, 0, -1], fenceColor);
    quad([xB, yA, zB], [xB, yA, zA], [xB, yB, zA], [xB, yB, zB], [1, 0, 0], fenceColor);
    quad([xA, yA, zA], [xA, yA, zB], [xA, yB, zB], [xA, yB, zA], [-1, 0, 0], fenceColor);
    quad([xA, yB, zB], [xB, yB, zB], [xB, yB, zA], [xA, yB, zA], [0, 1, 0], fenceColor);
  }

  const fx = 9.35;
  const fz = 8.25;
  for (let x = -fx; x <= fx + 0.01; x += 2.35) {
    addBox(x, 0.38, -fz, 0.12, 0.76, 0.12);
    addBox(x, 0.38, fz, 0.12, 0.76, 0.12);
  }
  for (let z = -fz + 2.35; z <= fz - 2.34; z += 2.35) {
    addBox(-fx, 0.38, z, 0.12, 0.76, 0.12);
    addBox(fx, 0.38, z, 0.12, 0.76, 0.12);
  }
  addBox(0, 0.58, -fz, fx * 2, 0.08, 0.07);
  addBox(0, 0.28, -fz, fx * 2, 0.08, 0.07);
  addBox(0, 0.58, fz, fx * 2, 0.08, 0.07);
  addBox(0, 0.28, fz, fx * 2, 0.08, 0.07);
  addBox(-fx, 0.58, 0, 0.07, 0.08, fz * 2);
  addBox(-fx, 0.28, 0, 0.07, 0.08, fz * 2);
  addBox(fx, 0.58, 0, 0.07, 0.08, fz * 2);
  addBox(fx, 0.28, 0, 0.07, 0.08, fz * 2);

  const geo = new kit.BufferGeometry();
  geo.setAttribute('position', new kit.Attr(new Float32Array(positions), 3));
  geo.setAttribute('normal', new kit.Attr(new Float32Array(normals), 3));
  geo.setAttribute('color', new kit.Attr(new Float32Array(colors), 3));
  geo.setIndex(indices);
  if (!yardMaterial) yardMaterial = new MeshBasicMaterial({ vertexColors: true, fog: true });
  return new Mesh(geo, yardMaterial);
}

function finishTexture(tex) {
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.anisotropy = renderer ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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
      g.fillStyle = (y / 32) % 2 === 0 ? '#C1844E' : '#D2A06C';
      g.fillRect(0, y, 256, 32);
      g.fillStyle = 'rgba(90, 52, 24, 0.16)';
      g.fillRect(((y / 32) % 2) * 96, y + 8, 48, 3);
    }
  } else if (kind === 'tile') {
    g.fillStyle = '#E4EBED';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#D5DEE1';
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        if (((x + y) / 64) % 2 === 0) g.fillRect(x + 2, y + 2, 60, 60);
      }
    }
  } else {
    g.fillStyle = '#C9A8B4';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(90, 52, 64, 0.10)';
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        g.beginPath();
        g.arc(x + 8, y + 8, 2.4, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const tex = finishTexture(new CanvasTexture(c));
  tex.repeat.set(kind === 'tile' ? 6 : 4, kind === 'tile' ? 5 : 3);
  return tex;
}

function makeTabbyTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#E08A2C';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#C45C26';
  g.lineWidth = 7;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(8, 14 + i * 20);
    g.quadraticCurveTo(64, 4 + i * 20, 120, 16 + i * 20);
    g.stroke();
  }
  const tex = finishTexture(new CanvasTexture(c));
  tex.repeat.set(1, 1);
  return tex;
}

function addBox(parent, w, h, d, color, x, y, z, track) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), lambert(color));
  mesh.position.set(x, y, z);
  mesh.userData.occluder = true;
  parent.add(mesh);
  if (track !== false && occluders) occluders.push(mesh);
  return mesh;
}

function makeCat() {
  const group = new Group();
  const tabby = makeTabbyTexture();
  const orange = '#E08A2C';
  const cream = '#F6E7D4';
  const body = new Mesh(new SphereGeometry(0.28, 12, 10), lambert('#ffffff', { map: tabby }));
  body.scale.set(1.05, 0.78, 1.35);
  body.position.y = 0.36;
  const belly = new Mesh(new SphereGeometry(0.18, 10, 8), lambert(cream));
  belly.scale.set(1.0, 0.65, 1.15);
  belly.position.set(0, 0.26, 0.02);
  const head = new Mesh(new SphereGeometry(0.30, 12, 10), lambert('#ffffff', { map: tabby }));
  head.position.set(0, 0.70, 0.36);
  const earL = new Mesh(new ConeGeometry(0.11, 0.28, 6), lambert('#C45C26'));
  earL.position.set(-0.14, 0.98, 0.34);
  const earR = earL.clone();
  earR.position.x = 0.14;
  const innerL = new Mesh(new ConeGeometry(0.06, 0.16, 6), lambert('#E7B7B0'));
  innerL.position.set(-0.14, 0.96, 0.38);
  const innerR = innerL.clone();
  innerR.position.x = 0.14;
  const nose = new Mesh(new SphereGeometry(0.05, 8, 6), lambert('#E7B7B0'));
  nose.position.set(0, 0.64, 0.64);
  const eyeL = new Mesh(new SphereGeometry(0.045, 8, 6), lambert('#2D1810'));
  eyeL.position.set(-0.10, 0.74, 0.60);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.10;
  const tail = new Group();
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const seg = new Mesh(new SphereGeometry(0.055 - t * 0.012, 8, 6), lambert('#C45C26'));
    seg.position.set(0, 0.42 + Math.sin(t * 1.4) * 0.38, -0.42 - t * 0.28);
    tail.add(seg);
  }
  const legs = [];
  [[-0.13, 0.16], [0.13, 0.16], [-0.13, -0.16], [0.13, -0.16]].forEach(function (p) {
    const leg = new Mesh(new CylinderGeometry(0.05, 0.055, 0.30, 7), lambert(orange));
    leg.position.set(p[0], 0.15, p[1]);
    group.add(leg);
    legs.push(leg);
  });
  group.add(body, belly, head, earL, earR, innerL, innerR, nose, eyeL, eyeR, tail);
  catParts = { body: body, head: head, tail: tail, legs: legs };
  group.scale.setScalar(CAT_SCALE);
  return group;
}

function makeToy(kind) {
  const g = new Group();
  if (kind === 'yarn') {
    g.add(new Mesh(new SphereGeometry(0.28, 12, 10), lambert('#C45C26', { emissive: '#5A2208' })));
    const wrap = new Mesh(new TorusGeometry(0.22, 0.03, 6, 14), lambert('#F3D48A'));
    wrap.rotation.x = 0.7;
    g.add(wrap);
  } else if (kind === 'mouse') {
    const body = new Mesh(new SphereGeometry(0.22, 10, 8), lambert('#8A8178', { emissive: '#2A2622' }));
    body.scale.set(1.35, 0.78, 0.95);
    const earL = new Mesh(new SphereGeometry(0.08, 8, 6), lambert('#E7B7B0'));
    earL.position.set(-0.1, 0.14, 0.1);
    const earR = earL.clone();
    earR.position.x = 0.1;
    g.add(body, earL, earR);
  } else {
    const body = new Mesh(new SphereGeometry(0.22, 10, 8), lambert('#C47A2C', { emissive: '#4A2808' }));
    body.scale.set(1.45, 0.72, 0.82);
    const tail = new Mesh(new ConeGeometry(0.13, 0.24, 6), lambert('#C47A2C'));
    tail.rotation.z = Math.PI / 2;
    tail.position.x = 0.3;
    g.add(body, tail);
  }
  g.add(new Mesh(new SphereGeometry(0.4, 10, 8), new MeshBasicMaterial({
    color: '#F3D48A', transparent: true, opacity: 0.22
  })));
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
    minX: f.x - f.w / 2, maxX: f.x + f.w / 2,
    minZ: f.z - f.d / 2, maxZ: f.z + f.d / 2,
    top: f.h, label: f.kind
  };
}

function addFurniture(f) {
  const group = new Group();
  group.userData.fadeGroup = f.kind;
  group.userData.fadeOpacity = 1;
  group.userData.fadeHold = 0;
  roomRoot.add(group);
  if (occluders) occluders.push(group);
  if (f.kind === 'sofa') {
    addBox(group, f.w, 0.38, f.d, f.color, f.x, 0.28, f.z, false);
    addBox(group, f.w, 0.55, 0.22, '#8B1A1A', f.x, 0.72, f.z - f.d / 2 + 0.12, false);
    addBox(group, 0.22, 0.62, f.d, '#8B1A1A', f.x - f.w / 2 + 0.12, 0.48, f.z, false);
    addBox(group, 0.22, 0.62, f.d, '#8B1A1A', f.x + f.w / 2 - 0.12, 0.48, f.z, false);
    addBox(group, f.w * 0.42, 0.16, f.d * 0.62, '#D43030', f.x - 0.7, 0.54, f.z + 0.08, false);
    addBox(group, f.w * 0.42, 0.16, f.d * 0.62, '#D43030', f.x + 0.7, 0.54, f.z + 0.08, false);
  } else if (f.kind === 'table') {
    addBox(group, f.w, 0.08, f.d, f.color, f.x, f.h - 0.04, f.z, false);
    const lx = f.w / 2 - 0.12;
    const lz = f.d / 2 - 0.12;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(function (p) {
      addBox(group, 0.1, f.h - 0.08, 0.1, '#6B4226', f.x + p[0], (f.h - 0.08) / 2, f.z + p[1], false);
    });
  } else if (f.kind === 'bed') {
    addBox(group, f.w, 0.28, f.d, f.color, f.x, 0.2, f.z, false);
    addBox(group, f.w * 0.94, 0.12, f.d * 0.9, '#7A6494', f.x, 0.40, f.z, false);
    addBox(group, f.w * 0.9, 0.08, f.d * 0.55, '#F6E7D4', f.x, 0.50, f.z + 0.28, false);
    addBox(group, 0.7, 0.16, 0.4, '#FFF9F2', f.x - 0.9, 0.58, f.z - 0.7, false);
  } else if (f.kind === 'counter') {
    addBox(group, f.w, f.h - 0.08, f.d, '#8A7358', f.x, (f.h - 0.08) / 2, f.z, false);
    addBox(group, f.w + 0.06, 0.08, f.d + 0.06, '#E8DDD2', f.x, f.h - 0.04, f.z, false);
    addBox(group, f.w * 0.7, 0.28, 0.04, '#6B5640', f.x, 0.42, f.z + f.d / 2 - 0.02, false);
  } else if (f.kind === 'fridge') {
    addBox(group, f.w, f.h, f.d, f.color, f.x, f.h / 2, f.z, false);
    addBox(group, 0.06, 0.28, 0.06, '#8AA0A8', f.x - f.w / 2 + 0.12, 1.35, f.z + f.d / 2, false);
    addBox(group, f.w * 0.92, 0.04, f.d * 0.92, '#B7C4C8', f.x, 1.35, f.z, false);
  } else {
    addBox(group, f.w, f.h, f.d, f.color, f.x, f.h / 2, f.z, false);
  }
}

function buildRoom() {
  if (roomRoot) scene.remove(roomRoot);
  roomRoot = new Group();
  scene.add(roomRoot);
  occluders = [];
  solids = [];
  platforms = [];
  toyMeshes = [];
  vacuumMesh = dogMesh = slipMesh = doorMesh = doorGlow = null;

  const lv = level();
  scene.background = new Color(lv.fog);
  scene.fog = new Fog(lv.fog, 18, 38);
  if (renderer) renderer.setClearColor(lv.fog, 1);

  yardMesh = makeYardMesh();
  roomRoot.add(yardMesh);

  const floor = new Mesh(new PlaneGeometry(ROOM_W, ROOM_D), lambert('#ffffff', { map: makeFloorTexture(lv.floor) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  roomRoot.add(floor);

  addBox(roomRoot, ROOM_W + 0.3, WALL_H, 0.22, lv.wall, 0, WALL_H / 2, -ROOM_D / 2);
  addBox(roomRoot, 0.22, WALL_H, ROOM_D, lv.wall, -ROOM_W / 2, WALL_H / 2, 0);
  addBox(roomRoot, 0.22, WALL_H, ROOM_D, lv.wall, ROOM_W / 2, WALL_H / 2, 0);
  addBox(roomRoot, ROOM_W, 0.12, 0.24, lv.trim, 0, 0.06, -ROOM_D / 2 + 0.12);
  addBox(roomRoot, ROOM_W, WALL_H, 0.22, lv.wall, 0, WALL_H / 2, ROOM_D / 2);

  lv.furniture.forEach(function (f) {
    addFurniture(f);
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

  const doorGroup = new Group();
  doorGroup.userData.fadeGroup = 'door';
  doorGroup.userData.fadeOpacity = 1;
  doorGroup.userData.fadeHold = 0;
  roomRoot.add(doorGroup);
  if (occluders) occluders.push(doorGroup);
  addBox(doorGroup, 1.7, 2.45, 0.16, '#5A3018', lv.door.x, 1.22, lv.door.z - 0.02, false);
  doorMesh = addBox(doorGroup, 1.35, 2.2, 0.12, '#6E3B24', lv.door.x, 1.1, lv.door.z + 0.04, false);
  addBox(doorGroup, 0.1, 0.1, 0.08, '#D4A017', lv.door.x + 0.48, 1.05, lv.door.z + 0.12, false);
  doorGlow = new Mesh(new PlaneGeometry(1.7, 2.5), new MeshBasicMaterial({
    color: '#F3D48A', transparent: true, opacity: 0
  }));
  doorGlow.position.set(lv.door.x, 1.15, lv.door.z + 0.14);
  roomRoot.add(doorGlow);

  if (lv.vacuum) {
    vacuum.x = lv.vacuum.x; vacuum.z = lv.vacuum.z; vacuum.vx = lv.vacuum.vx;
    vacuum.r = lv.vacuum.r; vacuum.minX = lv.vacuum.minX; vacuum.maxX = lv.vacuum.maxX;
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

  laser.x = lv.laser.x; laser.z = lv.laser.z; laser.tx = lv.laser.x; laser.tz = lv.laser.z; laser.wait = 0;
  laserMesh = new Mesh(new SphereGeometry(0.09, 10, 8), new MeshBasicMaterial({ color: '#FF2A2A' }));
  laserMesh.position.set(laser.x, 0.08, laser.z);
  roomRoot.add(laserMesh);

  blobShadow = new Mesh(new CircleGeometry(0.32, 16), new MeshBasicMaterial({
    color: '#2D1810', transparent: true, opacity: 0.28
  }));
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.015;
  roomRoot.add(blobShadow);
  cacheOccluders();
}

function cacheOccluders() {
  occluderMeshes = [];
  occluders.forEach(function (unit) {
    const meshes = fadeMeshes(unit);
    unit.userData.fadeMeshes = meshes;
    meshes.forEach(function (mesh) {
      mesh.userData.fadeUnit = unit;
      occluderMeshes.push(mesh);
    });
  });
}

function resetHint() {
  hintMoves = 0;
  hintAge = 0;
  hintGone = false;
  hintMoving = false;
  if (hintEl) hintEl.classList.remove('is-gone');
}

function noteHintMove(moving) {
  if (hintGone) return;
  if (moving && !hintMoving) {
    hintMoves += 1;
    if (hintMoves >= 3) hideHint();
  }
  hintMoving = moving;
}

function hideHint() {
  hintGone = true;
  if (hintEl) hintEl.classList.add('is-gone');
}

function resetCat() {
  const s = level().start;
  cat.x = s.x; cat.y = 0; cat.z = s.z;
  cat.vx = 0; cat.vy = 0; cat.vz = 0;
  cat.face = Math.PI;
  yaw = 0;
  camYaw = 0;
  pitch = firstPerson ? 0 : CAM_PITCH;
  camSnapped = true;
  fadeForce = true;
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
  const touchLine = coarse
    ? '3. Use the left stick to move and the Jump button to hop. Drag to turn. Chase the laser for a zoomies boost.'
    : '3. WASD or arrows move, drag or Q and E turn, Space jumps. Chase the laser for a zoomies boost.';
  return '<div class="zm-card" role="dialog" aria-modal="true" aria-labelledby="zm-howto-title">'
    + '<h2 id="zm-howto-title">How to play</h2>'
    + '<p class="zm-goal">Goal: collect all 3 toys, then go through the door to a forever home.</p>'
    + '<ul class="zm-rules">'
    + '<li>1. Collect the yarn, mouse, and fish treat. The door glows when it unlocks.</li>'
    + '<li>2. The vacuum and sleeping dog send you back to the start. The shiny kitchen floor is slippery and slows you down. Jump onto furniture for a shortcut.</li>'
    + '<li>' + touchLine + '</li>'
    + '</ul>'
    + '<button type="button" class="btn btn--pri" data-act="start">' + startLabel + '</button>'
    + '</div>';
}

function levelCardHTML() {
  const lv = level();
  const lastLevel = levelIndex === LEVELS.length - 1;
  return '<div class="zm-card" role="dialog" aria-modal="true" aria-labelledby="zm-clear-title">'
    + '<img class="zm-photo" src="' + lv.photo + '" alt="A cat from Cat\'s Meow Cat Rescue" loading="lazy" decoding="async">'
    + '<h2 id="zm-clear-title">' + (lastLevel ? 'Forever Home' : 'Room clear') + '</h2>'
    + '<p>' + lv.line + '</p>'
    + '<p class="fine">Cats like this are waiting at Cat\'s Meow.</p>'
    + '<button type="button" class="btn btn--pri" data-act="' + (lastLevel ? 'again' : 'next') + '">' + (lastLevel ? 'Play Again' : 'Next Level') + '</button>'
    + '<a class="btn btn--outline" href="' + ADOPT + '">Adopt a Real Cat</a>'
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

function dialogFocusables() {
  return Array.prototype.slice.call(overlay.querySelectorAll('button, a, [tabindex]:not([tabindex="-1"])'));
}

function showOverlay(html, focusSelector) {
  overlay.hidden = false;
  overlay.innerHTML = html;
  const focus = (focusSelector && overlay.querySelector(focusSelector)) || overlay.querySelector('[data-act], button, a');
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
  if (camera) snapChaseCamera();
  resetHint();
  showOverlay(roomIntroHTML());
  canvas.focus({ preventScroll: true });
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
  lastFocus = document.activeElement;
  showOverlay(howToHTML('Keep playing'), '[data-act="start"]');
  announce('How to play. The game is paused.');
}

function closeHelp() {
  if (!pausedHelp) return;
  pausedHelp = false;
  hideOverlay();
  canvas.focus({ preventScroll: true });
  announce('Back to the game.');
}

function finishLevel() {
  mode = 'level';
  hud.hidden = true;
  if (levelIndex + 1 > best) {
    best = levelIndex + 1;
    saveBest(best);
  }
  showOverlay(levelCardHTML(), '[data-act="next"], [data-act="again"]');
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
    if (cat.y >= s.top - 0.06) continue;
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
  cat.x = clamp(cat.x, -ROOM_W / 2 + WALL_INSET + CAT_R, ROOM_W / 2 - WALL_INSET - CAT_R);
  cat.z = clamp(cat.z, -ROOM_D / 2 + WALL_INSET + CAT_R, ROOM_D / 2 - WALL_INSET - CAT_R);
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
      ix = (dx / dist) * cy + (dz / dist) * sy;
      iz = -(dx / dist) * sy + (dz / dist) * cy;
    }
  }
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  wishOut.x = ix * cy + iz * sy;
  wishOut.z = -ix * sy + iz * cy;
  wishOut.moving = len > 0.08;
  return wishOut;
}

function tick(dt) {
  if (mode !== 'play' || pausedHelp || roomIntro || hiddenPause) return;
  animT += dt;
  if (safeT > 0) safeT -= dt;
  if (boostT > 0) boostT -= dt;
  if (camShake > 0) camShake = Math.max(0, camShake - dt);
  if (!hintGone) {
    hintAge += dt;
    if (hintAge >= 5) hideHint();
  }
  if (keys.turnL) yaw += 1.8 * dt;
  if (keys.turnR) yaw -= 1.8 * dt;

  const wish = wishDir();
  noteHintMove(wish.moving);
  let speed = 4.3;
  if (boostT > 0) speed *= 1.55;
  if (inSlip(cat.x, cat.z) && cat.y < 0.12) speed *= 0.72;
  const accel = inSlip(cat.x, cat.z) && cat.y < 0.12 ? 4.5 : 14;
  cat.vx += (wish.x * speed - cat.vx) * Math.min(1, accel * dt);
  cat.vz += (wish.z * speed - cat.vz) * Math.min(1, accel * dt);
  if (wish.moving) cat.face = Math.atan2(wish.x, wish.z);

  if (jumpQueued && onGround) { cat.vy = JUMP_V; onGround = false; }
  jumpQueued = false;

  cat.vy -= GRAVITY * dt;
  cat.x += cat.vx * dt;
  cat.z += cat.vz * dt;
  cat.y += cat.vy * dt;
  resolveSolids();

  const ground = supportHeight(cat.x, cat.z, cat.y);
  if (cat.y <= ground) { cat.y = ground; cat.vy = 0; onGround = true; }
  else onGround = false;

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
    toy.mesh.position.y = toy.y + (reduce ? 0 : Math.sin(animT * 3 + toy.x) * 0.08);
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
    catParts.body.position.y = 0.36 + bob;
    catParts.head.position.y = 0.70 + bob;
    catParts.tail.rotation.y = Math.sin(animT * (moving ? 10 : 3)) * (reduce ? 0.08 : 0.28);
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

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function catFadePoints() {
  const fx = Math.sin(cat.face);
  const fz = Math.cos(cat.face);
  const rx = Math.cos(cat.face);
  const rz = -Math.sin(cat.face);
  const s = CAT_SCALE;
  fadePoints[0].x = cat.x;
  fadePoints[0].y = cat.y + 0.48;
  fadePoints[0].z = cat.z;
  fadePoints[1].x = cat.x + fx * 0.42 * s;
  fadePoints[1].y = cat.y + 0.70 * s;
  fadePoints[1].z = cat.z + fz * 0.42 * s;
  fadePoints[2].x = cat.x + fx * 0.34 * s + rx * 0.16 * s;
  fadePoints[2].y = cat.y + 1.02 * s;
  fadePoints[2].z = cat.z + fz * 0.34 * s + rz * 0.16 * s;
  fadePoints[3].x = cat.x + fx * 0.34 * s - rx * 0.16 * s;
  fadePoints[3].y = cat.y + 1.02 * s;
  fadePoints[3].z = cat.z + fz * 0.34 * s - rz * 0.16 * s;
  return fadePoints;
}

function fadeUnitOf(obj) {
  return (obj.userData && obj.userData.fadeUnit) || obj;
}

function fadeMeshes(unit) {
  if (unit.userData && unit.userData.fadeMeshes) return unit.userData.fadeMeshes;
  if (unit.isMesh) return [unit];
  const meshes = [];
  unit.traverse(function (child) {
    if (child.isMesh) meshes.push(child);
  });
  return meshes;
}

function hitsToward(point) {
  const origin = camera.position;
  tmpV.set(point.x, point.y, point.z).sub(origin);
  const dist = tmpV.length() || 1;
  tmpV.multiplyScalar(1 / dist);
  raycaster.set(origin, tmpV);
  raycaster.far = Math.max(0.1, dist - 0.08);
  return raycaster.intersectObjects(occluderMeshes, false);
}

function fadeMaterial(mesh) {
  if (!mesh.userData.baseMaterial) mesh.userData.baseMaterial = mesh.material;
  if (!mesh.userData.fadeMaterial) {
    const fade = mesh.userData.baseMaterial.clone();
    fade.transparent = true;
    fade.opacity = 1;
    fade.depthWrite = false;
    mesh.userData.fadeMaterial = fade;
    mesh.userData.fadeOpacity = 1;
    mesh.userData.fadeHold = 0;
  }
  return mesh.userData.fadeMaterial;
}

function applyFade(mesh, opacity) {
  if (opacity >= 0.995) {
    if (mesh.userData.baseMaterial && mesh.material === mesh.userData.baseMaterial) return;
  } else if (mesh.userData.fadeMaterial && mesh.material === mesh.userData.fadeMaterial && Math.abs(mesh.userData.fadeMaterial.opacity - opacity) < 0.001) {
    mesh.userData.fadeOpacity = opacity;
    return;
  }
  const fade = fadeMaterial(mesh);
  mesh.userData.fadeOpacity = opacity;
  if (opacity >= 0.995) {
    mesh.material = mesh.userData.baseMaterial;
    mesh.userData.faded = false;
  } else {
    fade.opacity = opacity;
    fade.transparent = true;
    fade.depthWrite = false;
    mesh.material = fade;
    mesh.userData.faded = opacity <= 0.4;
  }
}

function fadeOccluders() {
  if (!camera || !catGroup) return;
  fadeFrame += 1;
  if (fadeForce || fadeFrame % 2 === 0) {
    fadeForce = false;
    fadeHit = {};
    const points = catFadePoints();
    for (let p = 0; p < points.length; p++) {
      const hits = hitsToward(points[p]);
      for (let h = 0; h < hits.length; h++) fadeHit[fadeUnitOf(hits[h].object).uuid] = true;
    }
  }
  const hit = fadeHit;
  const step = frameDt / FADE_SEC;
  for (let i = 0; i < occluders.length; i++) {
    const unit = occluders[i];
    if (hit[unit.uuid]) unit.userData.fadeHold = FADE_HOLD;
    else unit.userData.fadeHold = Math.max(0, (unit.userData.fadeHold || 0) - frameDt);
    const target = (hit[unit.uuid] || unit.userData.fadeHold > 0) ? FADE_OPACITY : 1;
    let opacity = unit.userData.fadeOpacity == null ? 1 : unit.userData.fadeOpacity;
    if (opacity < target) opacity = Math.min(target, opacity + step * (1 - FADE_OPACITY));
    else if (opacity > target) opacity = Math.max(target, opacity - step * (1 - FADE_OPACITY));
    const prev = unit.userData.fadeOpacity;
    unit.userData.fadeOpacity = opacity;
    const settledOpaque = opacity >= 0.995 && (prev == null || prev >= 0.995);
    const settledFaded = opacity <= FADE_OPACITY + 0.001 && prev != null && Math.abs(prev - opacity) < 0.001;
    if (settledOpaque || settledFaded) continue;
    const meshes = fadeMeshes(unit);
    for (let m = 0; m < meshes.length; m++) applyFade(meshes[m], opacity);
  }
}

function meshIsCutAway(mesh) {
  const unit = fadeUnitOf(mesh);
  const opacity = unit.userData && unit.userData.fadeOpacity != null
    ? unit.userData.fadeOpacity
    : mesh.userData && mesh.userData.fadeOpacity;
  return opacity != null && opacity <= 0.35;
}

function catOccluded() {
  if (!camera) return true;
  const points = catFadePoints();
  for (let p = 0; p < points.length; p++) {
    const hits = hitsToward(points[p]);
    for (let h = 0; h < hits.length; h++) {
      if (!meshIsCutAway(hits[h].object)) return true;
    }
  }
  return false;
}

function catWallClearance() {
  const limitX = ROOM_W / 2 - WALL_INSET;
  const limitZ = ROOM_D / 2 - WALL_INSET;
  let worst = Infinity;
  const points = catFadePoints();
  for (let p = 0; p < points.length; p++) {
    worst = Math.min(worst, limitX - Math.abs(points[p].x), limitZ - Math.abs(points[p].z));
  }
  return worst;
}

function fridgeFade() {
  const fridge = occluders.find(function (unit) { return unit.userData && unit.userData.fadeGroup === 'fridge'; });
  if (!fridge) return null;
  const parts = fadeMeshes(fridge).map(function (mesh) {
    return mesh.userData.fadeOpacity == null ? 1 : mesh.userData.fadeOpacity;
  });
  return {
    opacity: fridge.userData.fadeOpacity == null ? 1 : fridge.userData.fadeOpacity,
    parts: parts,
    together: parts.every(function (opacity) { return Math.abs(opacity - parts[0]) < 0.02; })
  };
}

function emptyBackgroundShare() {
  if (!renderer || !scene || !scene.background) return 1;
  const gl = renderer.getContext();
  const w = renderer.domElement.width;
  const h = renderer.domElement.height;
  if (!w || !h) return 1;
  const pixels = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const bg = scene.background;
  const br = Math.round(bg.r * 255);
  const bgc = Math.round(bg.g * 255);
  const bb = Math.round(bg.b * 255);
  let empty = 0;
  const step = 4;
  let samples = 0;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      samples += 1;
      if (Math.abs(pixels[i] - br) <= 10 && Math.abs(pixels[i + 1] - bgc) <= 10 && Math.abs(pixels[i + 2] - bb) <= 10) empty += 1;
    }
  }
  return samples ? empty / samples : 1;
}

function syncCameraMatrices() {
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
}

function projectPoint(x, y, z) {
  tmpV.set(x, y, z).project(camera);
  return { x: tmpV.x, y: tmpV.y, z: tmpV.z };
}

function catScreen() {
  if (!camera) return null;
  syncCameraMatrices();
  const fx = Math.sin(cat.face);
  const fz = Math.cos(cat.face);
  const s = CAT_SCALE;
  const body = projectPoint(cat.x, cat.y + 0.46 * s, cat.z);
  const face = projectPoint(cat.x + fx * 0.64 * s, cat.y + 0.64 * s, cat.z + fz * 0.64 * s);
  const ears = projectPoint(cat.x, cat.y + 1.08 * s, cat.z + fz * 0.34 * s);
  const tail = projectPoint(cat.x - fx * 0.72 * s, cat.y + 0.52 * s, cat.z - fz * 0.72 * s);
  return { body: body, face: face, ears: ears, tail: tail };
}

function pointInFrame(p) {
  return p && p.x > -0.92 && p.x < 0.92 && p.y > -0.92 && p.y < 0.92 && p.z < 1;
}

function catInFrame() {
  const screen = catScreen();
  if (!screen) return false;
  return pointInFrame(screen.body) && pointInFrame(screen.face) && pointInFrame(screen.ears) && pointInFrame(screen.tail);
}

function chasePose() {
  pitch = clamp(firstPerson ? pitch : CAM_PITCH, firstPerson ? -0.35 : CAM_PITCH_MIN, firstPerson ? 0.35 : CAM_PITCH_MAX);
  const fx = Math.sin(camYaw);
  const fz = -Math.cos(camYaw);
  const horiz = CAM_DIST * Math.cos(CAM_PITCH);
  const lift = CAM_DIST * Math.sin(CAM_PITCH);
  chaseOut.x = cat.x - fx * horiz;
  chaseOut.y = cat.y + 0.55 + lift;
  chaseOut.z = cat.z - fz * horiz;
  chaseOut.lookX = cat.x + fx * 0.35;
  chaseOut.lookY = cat.y + (camera.aspect < 1 ? 1.28 : 1.12);
  chaseOut.lookZ = cat.z + fz * 0.35;
  return chaseOut;
}

function snapChaseCamera() {
  if (!camera || firstPerson) return;
  camYaw = yaw;
  const pose = chasePose();
  camera.position.set(pose.x, pose.y, pose.z);
  camera.lookAt(pose.lookX, pose.lookY, pose.lookZ);
  camSnapped = true;
  fadeForce = true;
  prevCam = null;
}

function noteCameraMotion() {
  if (!prevCam || camSnapped) {
    prevCam = { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: camYaw };
    camSnapped = false;
    return;
  }
  const delta = Math.hypot(
    camera.position.x - prevCam.x,
    camera.position.y - prevCam.y,
    camera.position.z - prevCam.z
  );
  const turn = Math.abs(wrapAngle(camYaw - prevCam.yaw));
  if (delta > maxCamDelta) maxCamDelta = delta;
  if (turn > maxCamTurn) maxCamTurn = turn;
  prevCam.x = camera.position.x;
  prevCam.y = camera.position.y;
  prevCam.z = camera.position.z;
  prevCam.yaw = camYaw;
}

function updateCamera() {
  if (!camera) return;
  const shake = (!reduce && camShake > 0) ? (Math.sin(animT * 40) * camShake * 0.12) : 0;
  const fx = Math.sin(yaw);
  const fz = -Math.cos(yaw);
  if (firstPerson) {
    pitch = clamp(pitch, -0.35, 0.35);
    camera.position.set(cat.x + shake, cat.y + 0.78, cat.z);
    tmpV.set(
      cat.x + fx * Math.cos(pitch),
      cat.y + 0.78 + Math.sin(pitch),
      cat.z + fz * Math.cos(pitch)
    );
    camera.lookAt(tmpV);
    if (yardMesh) yardMesh.visible = false;
    fadeOccluders();
    return;
  }
  const follow = 1 - Math.exp(-frameDt * 8);
  camYaw = wrapAngle(camYaw + wrapAngle(yaw - camYaw) * follow);
  const pose = chasePose();
  if (camSnapped || !prevCam) {
    camera.position.set(pose.x, pose.y + shake, pose.z);
  } else {
    camera.position.x += (pose.x - camera.position.x) * follow;
    camera.position.y += (pose.y + shake - camera.position.y) * follow;
    camera.position.z += (pose.z - camera.position.z) * follow;
  }
  camera.lookAt(pose.lookX, pose.lookY, pose.lookZ);
  noteCameraMotion();
  if (yardMesh) {
    yardMesh.visible = Math.abs(camera.position.x) > ROOM_W / 2 - 0.05 || Math.abs(camera.position.z) > ROOM_D / 2 - 0.05;
  }
  fadeOccluders();
}

function resize() {
  if (!renderer || !camera) return;
  const rect = frame.getBoundingClientRect();
  const cap = mobile ? 1.5 : 2;
  const dpr = Math.min(window.devicePixelRatio || 1, cap);
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 70 : 58;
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
  frameDt = dt;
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
  const t = (0 - origin.y) / dir.y;
  if (t < 0) return null;
  return {
    x: clamp(origin.x + dir.x * t, -7.2, 7.2),
    z: clamp(origin.z + dir.z * t, -6.2, 6.2)
  };
}

function setStick(clientX, clientY) {
  const rect = stick.getBoundingClientRect();
  let dx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
  let dy = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
  const len = Math.hypot(dx, dy) || 1;
  if (len > 1) { dx /= len; dy /= len; }
  stickVec.x = dx;
  stickVec.y = dy;
  knob.style.transform = 'translate(' + (dx * 28) + 'px,' + (dy * 28) + 'px)';
}

function clearStick() {
  stickVec.x = 0; stickVec.y = 0; stickId = null;
  knob.style.transform = 'translate(0,0)';
}

function bind() {
  if (bound) return;
  bound = true;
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
      if (firstPerson) pitch = clamp(pitch + dy * 0.003, -0.35, 0.35);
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
    pitch = firstPerson ? 0 : CAM_PITCH;
    camSnapped = true;
    fadeForce = true;
    viewBtn.setAttribute('aria-pressed', firstPerson ? 'true' : 'false');
    viewBtn.textContent = firstPerson ? 'Third person' : 'First person';
    announce(firstPerson ? 'First person view.' : 'Third person view.');
    canvas.focus({ preventScroll: true });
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
      if (pausedHelp) closeHelp();
      else { levelIndex = 0; startLevel(true); }
    } else if (act.getAttribute('data-act') === 'next') {
      levelIndex += 1;
      startLevel(true);
    } else if (act.getAttribute('data-act') === 'again') {
      levelIndex = 0;
      mode = 'howto';
      hud.hidden = true;
      showOverlay(howToHTML('Start'), '[data-act="start"]');
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pausedHelp) {
      closeHelp();
      e.preventDefault();
      return;
    }
    if (e.key === 'Tab' && !overlay.hidden && overlay.querySelector('[role="dialog"]')) {
      const nodes = dialogFocusables();
      if (nodes.length) {
        const first = nodes[0];
        const lastNode = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { lastNode.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === lastNode) { first.focus(); e.preventDefault(); }
      }
    }
    if (roomIntro && mode === 'play') {
      beginRoom();
      return;
    }
    if (mode !== 'play' || pausedHelp || roomIntro) return;
    const k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') { keys.f = true; e.preventDefault(); }
    if (k === 's' || k === 'S' || k === 'ArrowDown') { keys.b = true; e.preventDefault(); }
    if (k === 'a' || k === 'A' || k === 'ArrowLeft') { keys.l = true; e.preventDefault(); }
    if (k === 'd' || k === 'D' || k === 'ArrowRight') { keys.r = true; e.preventDefault(); }
    if (k === 'q' || k === 'Q') { keys.turnL = true; e.preventDefault(); }
    if (k === 'e' || k === 'E') { keys.turnR = true; e.preventDefault(); }
    if (k === ' ' || k === 'Spacebar') { jumpQueued = true; e.preventDefault(); }
    if (k === 'v' || k === 'V') viewBtn.click();
  });
  window.addEventListener('keyup', function (e) {
    const k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') keys.f = false;
    if (k === 's' || k === 'S' || k === 'ArrowDown') keys.b = false;
    if (k === 'a' || k === 'A' || k === 'ArrowLeft') keys.l = false;
    if (k === 'd' || k === 'D' || k === 'ArrowRight') keys.r = false;
    if (k === 'q' || k === 'Q') keys.turnL = false;
    if (k === 'e' || k === 'E') keys.turnR = false;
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

function bootRenderer() {
  renderer = new WebGLRenderer({
    canvas: canvas,
    antialias: !mobile,
    alpha: false,
    preserveDrawingBuffer: testMode,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor('#C99562', 1);
  scene = new Scene();
  camera = new PerspectiveCamera(58, 16 / 9, 0.1, 42);
  camera.position.set(0, 3.0, 9.2);
  scene.add(new AmbientLight('#FFF4E4', 0.78));
  scene.add(new HemisphereLight('#FFF9F2', '#8A6A4A', 0.5));
  const sun = new DirectionalLight('#FFF6E8', 0.8);
  sun.position.set(4, 8, 3);
  scene.add(sun);
  catGroup = makeCat();
  scene.add(catGroup);
}

function exposeApi() {
  window.Zoomies = {
    webgl: true,
    ready: true,
    state: function () {
      return {
        mode: mode,
        level: levelIndex,
        room: level().name,
        toys: collected(),
        doorOpen: doorOpen,
        roomIntro: roomIntro,
        firstPerson: firstPerson,
        pitch: pitch,
        yaw: yaw,
        camYaw: camYaw,
        camera: camera ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null,
        camDist: camera ? Math.hypot(camera.position.x - cat.x, camera.position.y - (cat.y + 0.55), camera.position.z - cat.z) : 0,
        camPitchDeg: camera ? Math.atan2(camera.position.y - (cat.y + 0.55), Math.hypot(camera.position.x - cat.x, camera.position.z - cat.z)) * 180 / Math.PI : 0,
        maxCamDelta: maxCamDelta,
        maxCamTurn: maxCamTurn,
        catScreen: catScreen(),
        catInFrame: catInFrame(),
        catOccluded: catOccluded(),
        catClearance: catWallClearance(),
        emptyBackground: testMode ? emptyBackgroundShare() : null,
        fridgeFade: fridgeFade(),
        hintGone: hintGone,
        cat: { x: cat.x, y: cat.y, z: cat.z, face: cat.face },
        toysLeft: toyMeshes.filter(function (t) { return !t.got; }).map(function (t) {
          return { x: t.x, z: t.z, label: t.label };
        }),
        vacuum: level().vacuum ? { x: vacuum.x, z: vacuum.z } : null,
        door: level().door,
        best: best
      };
    },
    start: function () { levelIndex = 0; startLevel(true); },
    beginRoom: beginRoom,
    goto: function (x, z) { moveTarget = { x: x, z: z }; },
    jump: function () { jumpQueued = true; },
    setYaw: function (v) { yaw = v; camYaw = v; camSnapped = true; },
    setCat: function (x, z) {
      if (Math.hypot(x - cat.x, z - cat.z) > 1.2) {
        camSnapped = true;
        fadeForce = true;
      }
      cat.x = x; cat.z = z; cat.vx = 0; cat.vz = 0;
      resolveSolids();
    },
    holdSafe: function () { safeT = 999; },
    resetCamStats: function () { maxCamDelta = 0; maxCamTurn = 0; prevCam = null; },
    skipToRoom: function (i) {
      levelIndex = clamp(i, 0, LEVELS.length - 1);
      startLevel(false);
      beginRoom();
    }
  };
}

export function startFromHowTo() {
  best = loadBest();
  if (coarse) {
    frame.classList.add('is-touch');
    touch.hidden = false;
    touch.classList.add('is-on');
  }
  bootRenderer();
  bind();
  resize();
  buildRoom();
  resetCat();
  requestAnimationFrame(loop);
  exposeApi();
  levelIndex = 0;
  startLevel(true);
}

export function state() {
  return window.Zoomies && window.Zoomies.state ? window.Zoomies.state() : { mode: mode };
}
