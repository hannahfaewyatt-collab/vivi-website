import * as THREE from "./vendor/three.module.js";
import { createHub } from "./hub.js";

const VOID = 0x050508;
const TEAL = 0x19e3d5;
const BLUE = 0x1a35c4;
const HELIO = 0x9b5cff;
const ICE = 0xe6fdfb;
const DEEP = 0x0b4f4d;
const MID = 0x0a1450;
const MAGENTA = 0xff4fd8;
const LIME = 0xc8ff3a;
const ACID = 0x7dff3a;
const COBALT = 0x0a1a6e;

const ROOM = { x: 17.2, z: 15.4 };
const keys = new Set();
const clock = new THREE.Clock();

const hub = createHub();
const canvas = document.getElementById("view");
const boot = document.getElementById("boot");
const nogl = document.getElementById("nogl");
const promptEl = document.getElementById("prompt");
const radar = document.getElementById("radar");
const rctx = radar.getContext("2d");

let renderer, scene, camera, player, floorMat, visorMats = [];
let npcs = [];
let stations = [];
let spots = [];
let visBars = [];
let lasers = [];
let tiles = null;
let tileCount = 0;
let platters = [];
let fangsSign = null;
let strobe = null;
let haze = null;
let magentaWall = null;
let wetTex = null;
let skyTex = null;
let flare = null;
let stageBloom = null;
let holoTex, holoCanvas, holoCtx;
let started = false;
let yaw = 0;
let vy = 0;
let grounded = true;
let emote = 0;
let emoteT = 0;
let dest = null;
let near = null;
let camShake = 0;

const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
const stick = { x: 0, y: 0, active: false };

function lambert(color, extras = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extras });
}
function glow(color, intensity = 1.4) {
  return new THREE.MeshLambertMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    flatShading: true,
  });
}

function makeTag(text, color = "#19e3d5") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const ctx = c.getContext("2d");
  const draw = () => {
    ctx.clearRect(0, 0, 256, 64);
    ctx.font = "700 26px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(5,5,8,0.55)";
    ctx.fillRect(16, 14, 224, 36);
    ctx.strokeStyle = color;
    ctx.strokeRect(16, 14, 224, 36);
    ctx.fillStyle = color;
    ctx.fillText(text.slice(0, 14), 128, 40);
  };
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  spr.scale.set(1.55, 0.38, 1);
  spr.position.y = 2.48;
  return spr;
}

function makeAvatar(opts) {
  const g = new THREE.Group();
  const skin = lambert(opts.skin || 0xc8b8d8);
  const cloth = lambert(opts.cloth || 0x12141c);
  const trim = glow(opts.trim || TEAL, 1.1);
  const hairM = lambert(opts.hair || 0x1a1a22);

  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.4), cloth);
  shorts.position.y = 0.98;
  const midriff = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.32), skin);
  midriff.position.y = 1.2;
  const crop = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.38), cloth);
  crop.position.y = 1.48;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.42), trim);
  chest.position.y = 1.62;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skin);
  head.position.y = 1.92;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.12), glow(opts.visor || TEAL, 1.8));
  visor.position.set(0, 1.94, 0.22);
  visorMats.push(visor.material);
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), hairM);
  hair.position.y = 2.18;
  const phones = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 12, Math.PI), lambert(0x1a1e28));
  band.rotation.z = Math.PI;
  band.position.y = 2.08;
  const cupL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.16), glow(opts.trim || TEAL, 0.9));
  const cupR = cupL.clone();
  cupL.position.set(-0.28, 1.94, 0);
  cupR.position.set(0.28, 1.94, 0);
  phones.add(band, cupL, cupR);

  const mkLimb = (w, h, d, mat) => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = -h / 2;
    pivot.add(mesh);
    return pivot;
  };
  const lArm = mkLimb(0.18, 0.62, 0.18, cloth);
  const rArm = mkLimb(0.18, 0.62, 0.18, cloth);
  lArm.position.set(-0.46, 1.62, 0);
  rArm.position.set(0.46, 1.62, 0);
  const lLeg = mkLimb(0.2, 0.62, 0.22, skin);
  const rLeg = mkLimb(0.2, 0.62, 0.22, skin);
  lLeg.position.set(-0.18, 0.86, 0);
  rLeg.position.set(0.18, 0.86, 0);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.4), lambert(0x0c0e14));
  const bootR = bootL.clone();
  bootL.position.set(0, -0.7, 0.06);
  bootR.position.set(0, -0.7, 0.06);
  const soleL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.44), glow(opts.trim || TEAL, 0.7));
  const soleR = soleL.clone();
  soleL.position.set(0, -0.84, 0.06);
  soleR.position.set(0, -0.84, 0.06);
  lLeg.add(bootL, soleL); rLeg.add(bootR, soleR);
  const lTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), trim);
  lTrim.position.y = -0.58;
  const rTrim = lTrim.clone();
  lArm.add(lTrim); rArm.add(rTrim);

  if (opts.pigtails) {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), hairM);
    const pR = pL.clone();
    pL.position.set(-0.32, 1.86, -0.04);
    pR.position.set(0.32, 1.86, -0.04);
    g.add(pL, pR);
  }
  if (opts.skirt) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.44), cloth);
    skirt.position.y = 0.86;
    g.add(skirt);
  }
  if (opts.shades) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.1), lambert(0x0a0a10));
    shades.position.set(0, 1.95, 0.26);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.04), glow(opts.shutter || TEAL, 1.6));
    slit.position.set(0, 1.95, 0.32);
    g.add(shades, slit);
  }
  if (opts.glowstick) {
    const stickL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 6), glow(opts.glowstick, 2.1));
    const stickR = stickL.clone();
    stickL.position.set(0, -0.62, 0.08);
    stickR.position.set(0, -0.62, 0.08);
    lArm.add(stickL); rArm.add(stickR);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 10),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;

  g.add(shorts, midriff, crop, chest, head, visor, hair, phones, lArm, rArm, lLeg, rLeg, shadow);
  g.userData = { lArm, rArm, lLeg, rLeg, head, torso: crop, phase: Math.random() * 6, tag: opts.tag };
  if (opts.tag) g.add(makeTag(opts.tag, opts.tagColor));
  g.position.copy(opts.pos);
  return g;
}

function makeHexTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#050508";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(25,227,213,0.28)";
  ctx.lineWidth = 2;
  const r = 18;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const cx = x * 32 + (y % 2) * 16;
      const cy = y * 28;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

function makeFloorTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#07070c";
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function makeFangsTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 256);
  ctx.strokeStyle = "#19e3d5";
  ctx.fillStyle = "#e6fdfb";
  ctx.shadowColor = "#19e3d5";
  ctx.shadowBlur = 18;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(150, 48);
  ctx.quadraticCurveTo(256, 18, 362, 48);
  ctx.quadraticCurveTo(340, 92, 256, 86);
  ctx.quadraticCurveTo(172, 92, 150, 48);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(188, 86);
  ctx.lineTo(176, 196);
  ctx.lineTo(214, 92);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(324, 86);
  ctx.lineTo(336, 196);
  ctx.lineTo(298, 92);
  ctx.closePath();
  ctx.fill();
  ctx.font = "700 28px Orbitron, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#9b5cff";
  ctx.shadowColor = "#9b5cff";
  ctx.fillText("FANGS", 256, 236);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function buildDanceTiles() {
  const cols = mobile ? 14 : 18;
  const rows = mobile ? 12 : 16;
  tileCount = cols * rows;
  const geo = new THREE.BoxGeometry(1.02, 0.07, 1.02);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  tiles = new THREE.InstancedMesh(geo, mat, tileCount);
  tiles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let i = 0;
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      dummy.position.set((x - (cols - 1) / 2) * 1.12, 0.04, (z - (rows - 1) / 2) * 1.12 + 1.2);
      dummy.updateMatrix();
      tiles.setMatrixAt(i, dummy.matrix);
      const palette = [MAGENTA, TEAL, BLUE, HELIO];
      color.setHex(palette[(x + z) % 4]);
      tiles.setColorAt(i, color);
      i++;
    }
  }
  tiles.instanceColor.needsUpdate = true;
  scene.add(tiles);
}

function buildLasers() {
  const colors = [TEAL, BLUE, HELIO, MAGENTA, LIME, TEAL, MAGENTA, BLUE];
  colors.forEach((col, i) => {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.07, 16, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.set(0, 3.1, -11.4);
    beam.userData.spin = (i / colors.length) * Math.PI * 2;
    beam.userData.tilt = 1.15 + (i % 3) * 0.08;
    scene.add(beam);
    lasers.push(beam);
  });
}

function makeSkylineTexture() {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 1024;
  const ctx = c.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, "#071033");
  sky.addColorStop(0.45, "#12308f");
  sky.addColorStop(1, "#0a1848");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 1024);
  ctx.fillStyle = "rgba(230,253,251,0.55)";
  for (let i = 0; i < 80; i++) {
    ctx.fillRect((i * 97) % 2048, (i * 53) % 420, 2, 2);
  }
  const towers = [
    [40, 280, 150, 744], [210, 180, 120, 844], [350, 320, 170, 704],
    [540, 140, 130, 884], [690, 250, 190, 774], [900, 90, 150, 934],
    [1070, 220, 160, 804], [1250, 160, 140, 864], [1410, 300, 180, 724],
    [1610, 120, 150, 904], [1780, 240, 200, 784],
  ];
  towers.forEach(([x, y, w, h], idx) => {
    ctx.fillStyle = idx % 2 ? "#0b1a44" : "#102258";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(90, 170, 255, 0.18)";
    ctx.fillRect(x, y, 4, h);
    for (let wy = y + 16; wy < 980; wy += 22) {
      for (let wx = x + 10; wx < x + w - 12; wx += 16) {
        const on = ((wx + wy + idx * 13) % 7) > 2;
        ctx.fillStyle = on ? "rgba(110,190,255,0.98)" : "rgba(30,60,130,0.85)";
        ctx.fillRect(wx, wy, 8, 10);
      }
    }
  });
  function palm(x, base, h) {
    ctx.fillStyle = "#01030a";
    ctx.fillRect(x, base - h, 12, h);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.85 + i * 0.28;
      ctx.moveTo(x + 5, base - h);
      ctx.quadraticCurveTo(x + 5 + Math.cos(a) * 70, base - h + Math.sin(a) * 28, x + 5 + Math.cos(a) * 110, base - h + 36 + Math.sin(a) * 18);
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#02040c";
    ctx.stroke();
  }
  palm(160, 1000, 260);
  palm(480, 1000, 300);
  palm(1180, 1000, 280);
  palm(1680, 1000, 320);
  palm(1920, 1000, 250);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWetTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.userData.canvas = c;
  return tex;
}

function drawWet(t) {
  if (!wetTex) return;
  const c = wetTex.userData.canvas;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#070910";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) {
    const x = (i * 73 + t * 18) % 512;
    const y = (i * 41 + Math.sin(t * 0.7 + i) * 30 + 256) % 512;
    const r = 18 + (i % 5) * 8;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? "rgba(25,227,213,0.28)" : "rgba(125,255,58,0.22)");
    g.addColorStop(1, "rgba(5,5,8,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r * 0.55, t * 0.2 + i, 0, Math.PI * 2);
    ctx.fill();
  }
  wetTex.needsUpdate = true;
}

function makeFlareTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 120);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.18, "rgba(230,253,251,0.55)");
  g.addColorStop(0.45, "rgba(25,227,213,0.18)");
  g.addColorStop(1, "rgba(5,5,8,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(125,255,58,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(8, 128); ctx.lineTo(248, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(128, 18); ctx.lineTo(128, 238); ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function buildSkyline() {
  skyTex = makeSkylineTexture();
  const windowPane = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 7.4),
    new THREE.MeshBasicMaterial({ map: skyTex })
  );
  windowPane.position.set(0, 4.3, -15.82);
  scene.add(windowPane);
  addBox(28.4, 0.12, 0.12, glow(TEAL, 0.8), 0, 8.05, -15.7);
  addBox(28.4, 0.12, 0.12, glow(ACID, 0.7), 0, 0.55, -15.7);
  addBox(0.12, 7.6, 0.12, glow(BLUE, 0.8), -14.1, 4.3, -15.7);
  addBox(0.12, 7.6, 0.12, glow(BLUE, 0.8), 14.1, 4.3, -15.7);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshBasicMaterial({ map: skyTex, transparent: true, opacity: 0.85 })
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.set(0, 8.28, -2);
  scene.add(sky);
}

function buildWetPerimeter() {
  wetTex = makeWetTexture();
  const wetMat = new THREE.MeshPhongMaterial({
    map: wetTex,
    color: 0x152433,
    specular: 0xb8f4ff,
    shininess: 110,
    transparent: true,
    opacity: 0.96,
  });
  const strips = [
    [36, 4.4, 0, 0.02, 13.6],
    [36, 3.6, 0, 0.02, -13.8],
    [4.2, 26, -15.6, 0.02, 0],
    [4.2, 26, 15.6, 0.02, 0],
  ];
  strips.forEach(([w, d, x, y, z]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), wetMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
  });
}

function buildBooth() {
  addBox(3.4, 0.85, 1.35, lambert(0x10131c), 0, 1.62, -12.35);
  addBox(3.5, 0.06, 1.42, glow(TEAL, 0.9), 0, 2.06, -12.35);
  [-0.95, 0.95].forEach((x) => {
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), lambert(0x1a1e28));
    platter.position.set(x, 2.12, -12.35);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), glow(HELIO, 1.2));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 2.16, -12.35);
    scene.add(platter, ring);
    platters.push(platter);
  });
  addBox(0.7, 0.12, 0.55, lambert(0x161a24), 0, 2.14, -12.35);
  for (let i = 0; i < 4; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8), glow(i % 2 ? MAGENTA : TEAL, 1.3));
    knob.position.set(-0.22 + i * 0.15, 2.22, -12.28);
    scene.add(knob);
  }
}

function addBox(w, h, d, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function buildClub() {
  scene.background = new THREE.Color(VOID);
  scene.fog = new THREE.FogExp2(VOID, 0.038);

  scene.add(new THREE.AmbientLight(0x4a5688, 0.62));
  const hemi = new THREE.HemisphereLight(0x6d86ff, 0x050508, 0.42);
  scene.add(hemi);

  const floorTex = makeFloorTexture();
  floorMat = new THREE.MeshLambertMaterial({
    map: floorTex,
    emissive: 0x0b4f4d,
    emissiveIntensity: 0.12,
    flatShading: true,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 32), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  buildDanceTiles();

  const wallMat = new THREE.MeshLambertMaterial({ map: makeHexTexture(), color: 0x8899aa, flatShading: true });
  const wallH = 8.5;
  addBox(4.2, wallH, 0.5, wallMat, -16.1, wallH / 2, -16.1);
  addBox(4.2, wallH, 0.5, wallMat, 16.1, wallH / 2, -16.1);
  addBox(36.4, wallH, 0.5, wallMat, 0, wallH / 2, 16.1);
  addBox(0.5, wallH, 32.4, wallMat, -18.1, wallH / 2, 0);
  addBox(0.5, wallH, 32.4, wallMat, 18.1, wallH / 2, 0);
  addBox(36.4, 0.4, 32.4, lambert(0x07070c), 0, wallH, 0);
  buildSkyline();
  buildWetPerimeter();

  const trim = glow(TEAL, 0.9);
  addBox(36, 0.08, 0.08, trim, 0, 0.08, -15.8);
  addBox(36, 0.08, 0.08, trim, 0, 0.08, 15.8);
  addBox(0.08, 0.08, 32, trim, -17.8, 0.08, 0);
  addBox(0.08, 0.08, 32, trim, 17.8, 0.08, 0);
  addBox(36, 0.06, 0.06, glow(HELIO, 0.8), 0, 4.2, -15.8);
  addBox(36, 0.06, 0.06, glow(BLUE, 0.8), 0, 4.2, 15.8);

  magentaWall = addBox(0.18, 4.6, 8.4, glow(MAGENTA, 0.55), -17.85, 3.1, -2.2);
  addBox(0.12, 4.8, 8.6, lambert(0x140814), -17.95, 3.1, -2.2);

  for (const x of [-12, -6, 6, 12]) {
    addBox(0.7, 8.2, 0.7, lambert(0x0c0e16), x, 4.1, -15.4);
    addBox(0.12, 8.2, 0.12, glow(x < 0 ? TEAL : HELIO, 1.2), x, 4.1, -15.05);
  }

  // stage
  addBox(13.5, 1.15, 5.2, lambert(0x0b0d16), 0, 0.58, -12.2);
  addBox(13.7, 0.08, 5.4, glow(TEAL, 0.7), 0, 1.18, -12.2);
  addBox(3.2, 0.35, 1.4, lambert(0x10131c), 0, 0.18, -9.2);
  buildBooth();
  fangsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.7),
    new THREE.MeshBasicMaterial({ map: makeFangsTexture(), transparent: true, depthWrite: false })
  );
  fangsSign.position.set(0, 5.55, -14.55);
  scene.add(fangsSign);

  // holographic backdrop
  holoCanvas = document.createElement("canvas");
  holoCanvas.width = 1024; holoCanvas.height = 512;
  holoCtx = holoCanvas.getContext("2d");
  holoTex = new THREE.CanvasTexture(holoCanvas);
  const holo = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 5.4),
    new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, opacity: 0.78 })
  );
  holo.position.set(0, 4.3, -15.7);
  scene.add(holo);

  const word = new Image();
  word.src = hub.asset("assets/logos/vivi-online-wordmark-chrome.svg");
  word.onload = () => { holoCanvas.dataset.ready = "1"; holoCanvas._word = word; };

  // visualizer bars
  for (let i = 0; i < 16; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1, 0.18), glow(i % 2 ? TEAL : HELIO, 1.3));
    bar.position.set(-4.5 + i * 0.6, 1.7, -14.6);
    scene.add(bar);
    visBars.push(bar);
  }

  // DJ ViVi
  const vivi = makeAvatar({
    tag: "ViVi_Online",
    tagColor: "#e6fdfb",
    cloth: 0x0c0c12,
    trim: TEAL,
    visor: TEAL,
    hair: 0xcfd6e6,
    skin: 0xd7c4c8,
    pigtails: true,
    skirt: true,
    pos: new THREE.Vector3(0, 1.18, -12.1),
  });
  vivi.userData.dj = true;
  scene.add(vivi);
  npcs.push(vivi);

  const crowd = [
    { tag: "XxFangsxX", cloth: 0x1a1020, trim: HELIO, visor: HELIO, hair: 0x2a2030, shades: true, shutter: HELIO, glowstick: MAGENTA, pos: [-3.2, 0, -2.4] },
    { tag: "HD", cloth: 0x101820, trim: TEAL, visor: TEAL, hair: 0x111111, glowstick: TEAL, pos: [3.4, 0, -1.6] },
    { tag: "BubbleGum", cloth: 0x201028, trim: 0xff7ad9, visor: HELIO, hair: 0x3a2048, pigtails: true, skirt: true, glowstick: MAGENTA, pos: [-5.5, 0, 1.2] },
    { tag: "NEONBYTE", cloth: 0x0c1420, trim: BLUE, visor: TEAL, hair: 0x1a2438, shades: true, shutter: TEAL, pos: [5.8, 0, 0.4] },
    { tag: "URL_ANGEL", cloth: 0x16101c, trim: ICE, visor: TEAL, hair: 0xd8dce8, pigtails: true, glowstick: ACID, pos: [-1.4, 0, 2.8] },
    { tag: "RAVEUNIT", cloth: 0x121018, trim: TEAL, visor: HELIO, hair: 0x222018, shades: true, shutter: ACID, glowstick: ACID, pos: [1.8, 0, 3.4] },
    { tag: "LOBBYCAT", cloth: 0x101418, trim: TEAL, visor: TEAL, hair: 0x2a2a22, pos: [7.2, 0, -3.8] },
    { tag: "PIXELFOX", cloth: 0x18101a, trim: HELIO, visor: BLUE, hair: 0x3a2030, skirt: true, glowstick: HELIO, pos: [-7.4, 0, -4.2] },
  ];
  crowd.forEach((c, i) => {
    const a = makeAvatar({ ...c, pos: new THREE.Vector3(...c.pos) });
    a.userData.home = a.position.clone();
    a.userData.npc = true;
    a.userData.emote = (i % 4) + 1;
    scene.add(a);
    npcs.push(a);
  });

  player = makeAvatar({
    tag: "GUEST_01",
    tagColor: "#9db4ff",
    cloth: 0x10141c,
    trim: TEAL,
    visor: TEAL,
    hair: 0x2a2430,
    pos: new THREE.Vector3(0, 0, 9.2),
  });
  player.rotation.y = Math.PI;
  yaw = Math.PI;
  scene.add(player);

  stations = [
    { id: "music", label: "STAGE PLAYER", pos: new THREE.Vector3(-7.6, 0, -8.4), color: TEAL },
    { id: "links", label: "LINKS TERMINAL", pos: new THREE.Vector3(-14.2, 0, 2.2), color: BLUE },
    { id: "bio", label: "PROFILE NODE", pos: new THREE.Vector3(14.2, 0, 2.2), color: HELIO },
    { id: "lobby", label: "LOBBY CHAT", pos: new THREE.Vector3(-8.4, 0, 13.2), color: TEAL },
  ];
  stations.forEach((s) => {
    const kiosk = new THREE.Group();
    addBox(1.3, 1.6, 0.7, lambert(0x0c1018), 0, 0.8, 0, kiosk);
    addBox(1.15, 0.7, 0.08, glow(s.color, 1.4), 0, 1.35, 0.38, kiosk);
    addBox(1.4, 0.08, 0.8, glow(s.color, 0.8), 0, 0.06, 0, kiosk);
    const tag = makeTag(s.label, "#19e3d5");
    tag.position.y = 2.05;
    tag.scale.set(1.7, 0.42, 1);
    kiosk.add(tag);
    kiosk.position.copy(s.pos);
    scene.add(kiosk);
    s.mesh = kiosk;
  });

  const colors = [TEAL, BLUE, HELIO, TEAL];
  for (let i = 0; i < 4; i++) {
    const spot = new THREE.SpotLight(colors[i], 18, 28, Math.PI / 7, 0.45, 1.1);
    spot.position.set(-9 + i * 6, 7.8, -4);
    spot.target.position.set(-6 + i * 4, 0, 0);
    scene.add(spot, spot.target);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 8.2, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: colors[i],
        transparent: true,
        opacity: 0.09,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    cone.position.set(0, -4.1, 0);
    spot.add(cone);
    spots.push(spot);
  }

  buildLasers();
  strobe = new THREE.PointLight(ICE, 0, 22);
  strobe.position.set(0, 6.4, -6);
  scene.add(strobe);

  const fill = new THREE.PointLight(TEAL, 6, 18);
  fill.position.set(0, 3.2, -10);
  scene.add(fill);

  stageBloom = new THREE.PointLight(ICE, 10, 16);
  stageBloom.position.set(0, 5.4, -11.2);
  scene.add(stageBloom);
  flare = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeFlareTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.55,
  }));
  flare.scale.set(4.8, 4.8, 1);
  flare.position.set(0, 5.6, -11.4);
  scene.add(flare);
  const magFill = new THREE.PointLight(MAGENTA, 4, 14);
  magFill.position.set(-12, 3.4, -2);
  scene.add(magFill);

  const hazeCount = mobile ? 80 : 160;
  const hazeGeo = new THREE.BufferGeometry();
  const hazePos = new Float32Array(hazeCount * 3);
  for (let i = 0; i < hazeCount; i++) {
    hazePos[i * 3] = (Math.random() - 0.5) * 28;
    hazePos[i * 3 + 1] = 0.6 + Math.random() * 5.5;
    hazePos[i * 3 + 2] = (Math.random() - 0.5) * 24;
  }
  hazeGeo.setAttribute("position", new THREE.BufferAttribute(hazePos, 3));
  haze = new THREE.Points(hazeGeo, new THREE.PointsMaterial({
    color: 0x9b5cff,
    size: 0.08,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  }));
  scene.add(haze);
}

function drawHolo(t) {
  const ctx = holoCtx;
  const w = holoCanvas.width, h = holoCanvas.height;
  ctx.fillStyle = "rgba(5,5,8,0.92)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(25,227,213,0.35)";
  ctx.strokeRect(18, 18, w - 36, h - 36);
  if (holoCanvas._word) {
    const img = holoCanvas._word;
    const iw = 720, ih = iw * (img.height / img.width);
    ctx.drawImage(img, (w - iw) / 2, 70, iw, ih);
  } else {
    ctx.fillStyle = "#e6fdfb";
    ctx.font = "900 64px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VIVI ONLINE", w / 2, 150);
  }
  ctx.fillStyle = "#19e3d5";
  ctx.font = "600 22px Chakra Petch, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("// SIGNAL: ONLINE    CLUB LOBBY    PRESS START", w / 2, 236);
  ctx.font = "16px 'Press Start 2P', monospace";
  ctx.fillStyle = "#c8ff3a";
  ctx.fillText("DANCE FLOOR", w / 2, 268);
  ctx.fillStyle = "#ff4fd8";
  ctx.fillText("STROBE", 220, 268);
  ctx.fillStyle = "#9b5cff";
  ctx.fillText("FANGS", 800, 268);
  const n = 28;
  for (let i = 0; i < n; i++) {
    const v = hub.state.freq[i] ? hub.state.freq[i] / 255 : 0.12 + Math.abs(Math.sin(t * 2 + i)) * 0.18;
    const bh = 20 + v * 180;
    ctx.fillStyle = i % 3 === 0 ? "#9b5cff" : i % 2 ? "#1a35c4" : "#19e3d5";
    ctx.fillRect(80 + i * 31, 470 - bh, 22, bh);
  }
  holoTex.needsUpdate = true;
}

function poseAvatar(av, t, moving, jump, dance) {
  const u = av.userData;
  const p = t * (dance ? 8 : moving ? 10 : 3) + u.phase;
  const swing = moving ? Math.sin(p) * 0.7 : Math.sin(p) * 0.08;
  u.lLeg.rotation.x = swing;
  u.rLeg.rotation.x = -swing;
  u.lArm.rotation.x = -swing * 0.8;
  u.rArm.rotation.x = swing * 0.8;
  u.lArm.rotation.z = 0.08;
  u.rArm.rotation.z = -0.08;
  u.head.rotation.x = 0;
  u.torso.position.y = 1.48;
  av.position.y = (av.userData.dj ? 1.18 : 0) + (jump || 0);

  if (dance === 1) {
    av.position.y += Math.abs(Math.sin(t * 8 + u.phase)) * 0.18;
    u.lArm.rotation.x = -2.2 + Math.sin(t * 8) * 0.3;
    u.rArm.rotation.x = -2.2 + Math.cos(t * 8) * 0.3;
  } else if (dance === 2) {
    u.torso.rotation.y = Math.sin(t * 6) * 0.35;
    av.position.x += 0; // keep
    u.lArm.rotation.z = 0.8;
    u.rArm.rotation.z = -0.8;
    u.lLeg.rotation.x = Math.sin(t * 10) * 0.4;
    u.rLeg.rotation.x = Math.sin(t * 10 + 1) * 0.4;
  } else if (dance === 3) {
    u.head.rotation.x = Math.sin(t * 12) * 0.55;
    u.lArm.rotation.x = -0.4;
    u.rArm.rotation.x = -0.4;
  } else if (dance === 4) {
    u.lArm.rotation.x = -2.7;
    u.rArm.rotation.x = -2.7;
    u.lArm.rotation.z = 0.4;
    u.rArm.rotation.z = -0.4;
    av.position.y += Math.abs(Math.sin(t * 6)) * 0.1;
  } else {
    u.torso.rotation.y = 0;
  }
}

function collide(pos) {
  pos.x = THREE.MathUtils.clamp(pos.x, -ROOM.x, ROOM.x);
  pos.z = THREE.MathUtils.clamp(pos.z, -ROOM.z, ROOM.z);
  if (pos.z < -9.4 && Math.abs(pos.x) > 1.8) pos.z = -9.4;
  stations.forEach((s) => {
    const dx = pos.x - s.pos.x, dz = pos.z - s.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.15) {
      pos.x = s.pos.x + (dx / d) * 1.15;
      pos.z = s.pos.z + (dz / d) * 1.15;
    }
  });
}

function updatePlayer(dt, t) {
  let ix = 0, iz = 0;
  if (!hub.isOpen()) {
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iz -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iz += 1;
    ix += stick.x;
    iz += stick.y;
  }
  const movingInput = Math.hypot(ix, iz) > 0.12;
  if (movingInput) dest = null;
  if (dest && !hub.isOpen()) {
    const dx = dest.x - player.position.x;
    const dz = dest.z - player.position.z;
    if (Math.hypot(dx, dz) < 0.25) dest = null;
    else { ix = dx; iz = dz; }
  }
  const moving = Math.hypot(ix, iz) > 0.12;
  if (moving) {
    const len = Math.hypot(ix, iz);
    const sp = 5.2 * dt;
    player.position.x += (ix / len) * sp;
    player.position.z += (iz / len) * sp;
    yaw = Math.atan2(ix, iz);
    player.rotation.y = yaw;
  }

  if (!grounded || vy > 0) {
    vy -= 18 * dt;
    player.position.y += vy * dt;
    if (player.position.y <= 0) {
      player.position.y = 0;
      vy = 0;
      grounded = true;
    } else grounded = false;
  }

  collide(player.position);
  if (emoteT > 0) emoteT -= dt; else emote = 0;
  poseAvatar(player, t, moving, grounded ? 0 : player.position.y, emote);

  near = null;
  let best = 2.3;
  stations.forEach((s) => {
    const d = player.position.distanceTo(s.pos);
    if (d < best) { best = d; near = s; }
  });
  if (near && !hub.isOpen()) {
    promptEl.hidden = false;
    promptEl.textContent = (mobile ? "TAP  ·  " : "E  ·  ") + near.label;
  } else promptEl.hidden = true;
}

function updateNpcs(t) {
  npcs.forEach((n) => {
    if (n.userData.dj) {
      poseAvatar(n, t, false, 0, 1 + (Math.floor(t / 4) % 4));
      n.rotation.y = Math.sin(t * 0.4) * 0.25;
      return;
    }
    const home = n.userData.home;
    n.position.x = home.x + Math.sin(t * 0.35 + n.userData.phase) * 0.55;
    n.position.z = home.z + Math.cos(t * 0.28 + n.userData.phase) * 0.45;
    n.rotation.y = Math.sin(t * 0.5 + n.userData.phase) * 0.6;
    const dance = hub.state.playing ? n.userData.emote : (Math.sin(t + n.userData.phase) > 0.2 ? n.userData.emote : 0);
    poseAvatar(n, t, false, 0, dance);
  });
}

function updateCamera(dt) {
  const dist = mobile ? 7.1 : 6.4;
  const back = new THREE.Vector3(Math.sin(yaw) * -dist, mobile ? 3.05 : 3.15, Math.cos(yaw) * -dist);
  const target = player.position.clone().add(back);
  target.x = THREE.MathUtils.clamp(target.x, -16.5, 16.5);
  target.z = THREE.MathUtils.clamp(target.z, -14.8, 15.2);
  camera.position.lerp(target, 1 - Math.pow(0.001, dt));
  const look = player.position.clone();
  look.y += 1.45;
  camera.lookAt(look);
}

function updateLights(t) {
  const bass = hub.state.bass;
  const level = hub.state.level;
  floorMat.emissiveIntensity = 0.1 + bass * 0.45;
  spots.forEach((s, i) => {
    const a = t * (0.35 + i * 0.07) + i;
    s.target.position.set(Math.sin(a) * 8, 0, Math.cos(a * 0.8) * 6 - 1);
    s.intensity = 12 + level * 22 + Math.sin(t * 3 + i) * 3;
    s.children[0].material.opacity = 0.07 + level * 0.12;
  });
  visBars.forEach((b, i) => {
    const v = hub.state.freq[i] ? hub.state.freq[i] / 255 : 0.15 + Math.abs(Math.sin(t * 2 + i)) * 0.2;
    b.scale.y = 0.3 + v * 2.4;
    b.position.y = 1.25 + b.scale.y * 0.5;
  });
  visorMats.forEach((m) => { m.emissiveIntensity = 1.4 + bass * 1.2; });

  if (tiles) {
    const color = new THREE.Color();
    const palette = [MAGENTA, TEAL, BLUE, HELIO];
    for (let i = 0; i < tileCount; i++) {
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.2 + i * 0.37));
      const pulse = 0.16 + wave * 0.28 + bass * 0.5;
      color.setHex(palette[i % 4]);
      color.multiplyScalar(Math.min(0.95, pulse));
      tiles.setColorAt(i, color);
    }
    tiles.instanceColor.needsUpdate = true;
  }

  lasers.forEach((beam, i) => {
    const a = t * (0.7 + i * 0.05) + beam.userData.spin;
    beam.rotation.z = Math.sin(a) * 1.05;
    beam.rotation.x = beam.userData.tilt + Math.cos(a * 0.8) * 0.28;
    beam.material.opacity = 0.16 + level * 0.28 + bass * 0.2;
  });

  platters.forEach((p) => { if (hub.state.playing) p.rotation.y += 0.18; });
  if (fangsSign) fangsSign.position.y = 5.55 + Math.sin(t * 1.6) * 0.08;
  if (magentaWall) magentaWall.material.emissiveIntensity = 0.4 + bass * 0.8;
  if (strobe) {
    const flash = hub.state.playing && bass > 0.55 && Math.sin(t * 18) > 0.72;
    strobe.intensity = flash ? 18 : 0;
  }
  if (haze) haze.rotation.y = t * 0.03;
  drawWet(t);
  if (wetTex) {
    wetTex.offset.x = t * 0.02;
    wetTex.offset.y = Math.sin(t * 0.35) * 0.03;
  }
  if (stageBloom) stageBloom.intensity = 8 + bass * 16 + (hub.state.playing ? 4 : 0);
  if (flare) {
    const bloom = 0.4 + bass * 0.55 + (hub.state.playing ? 0.15 : 0);
    flare.material.opacity = Math.min(0.95, bloom);
    const s = 4.2 + bass * 2.4;
    flare.scale.set(s, s, 1);
  }
}

function drawRadar() {
  const w = radar.width = 118, h = radar.height = 118;
  rctx.clearRect(0, 0, w, h);
  rctx.save();
  rctx.translate(59, 59);
  rctx.strokeStyle = "rgba(25,227,213,0.45)";
  rctx.beginPath(); rctx.arc(0, 0, 52, 0, Math.PI * 2); rctx.stroke();
  rctx.beginPath(); rctx.arc(0, 0, 28, 0, Math.PI * 2); rctx.stroke();
  rctx.strokeStyle = "rgba(25,227,213,0.2)";
  rctx.beginPath(); rctx.moveTo(-52, 0); rctx.lineTo(52, 0); rctx.moveTo(0, -52); rctx.lineTo(0, 52); rctx.stroke();
  const sweep = (performance.now() / 900) % (Math.PI * 2);
  rctx.strokeStyle = "rgba(25,227,213,0.7)";
  rctx.beginPath(); rctx.moveTo(0, 0); rctx.lineTo(Math.cos(sweep) * 52, Math.sin(sweep) * 52); rctx.stroke();

  const plot = (x, z, color, size) => {
    const dx = (x - player.position.x) / 18 * 50;
    const dz = (z - player.position.z) / 18 * 50;
    rctx.fillStyle = color;
    rctx.beginPath(); rctx.arc(dx, dz, size, 0, Math.PI * 2); rctx.fill();
  };
  npcs.forEach((n) => plot(n.position.x, n.position.z, n.userData.dj ? "#e6fdfb" : "#9b5cff", n.userData.dj ? 3.2 : 2.2));
  stations.forEach((s) => plot(s.pos.x, s.pos.z, "#19e3d5", 2.6));
  rctx.fillStyle = "#19e3d5";
  rctx.beginPath(); rctx.arc(0, 0, 3, 0, Math.PI * 2); rctx.fill();
  rctx.restore();
}

function tryJump() {
  if (!started || hub.isOpen() || !grounded) return;
  vy = 6.4;
  grounded = false;
}

function tryEmote(n) {
  if (!started || hub.isOpen()) return;
  emote = n;
  emoteT = 3.2;
}

function tryInteract() {
  if (near) hub.open(near.id);
}

function onResize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  hub.sample();
  if (started) {
    updatePlayer(dt, t);
    updateNpcs(t);
    updateCamera(dt);
  } else {
    camera.position.set(Math.sin(t * 0.12) * 8, 4.2, 12);
    camera.lookAt(0, 1.6, -8);
    updateNpcs(t);
  }
  updateLights(t);
  drawHolo(t);
  drawRadar();
  renderer.render(scene, camera);
}

function bindInput() {
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.code === "Space") tryJump();
    if (e.code === "Digit1") tryEmote(1);
    if (e.code === "Digit2") tryEmote(2);
    if (e.code === "Digit3") tryEmote(3);
    if (e.code === "Digit4") tryEmote(4);
    if (e.code === "KeyE") tryInteract();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  canvas.addEventListener("pointerdown", (e) => {
    if (!started || hub.isOpen() || e.target !== canvas) return;
    if (mobile && e.clientX < 150 && e.clientY > innerHeight - 280) return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, hit)) {
      dest = hit;
      if (near && player.position.distanceTo(near.pos) < 2.3) tryInteract();
    }
  });
  promptEl.addEventListener("click", tryInteract);

  const stickEl = document.getElementById("stick");
  const knob = document.getElementById("knob");
  const setStick = (e) => {
    const r = stickEl.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const m = Math.hypot(dx, dy) || 1;
    const max = 36;
    if (m > max) { dx = dx / m * max; dy = dy / m * max; }
    knob.style.left = 36 + dx + "px";
    knob.style.top = 36 + dy + "px";
    stick.x = dx / max;
    stick.y = dy / max;
  };
  stickEl.addEventListener("pointerdown", (e) => { stick.active = true; stickEl.setPointerCapture(e.pointerId); setStick(e); });
  stickEl.addEventListener("pointermove", (e) => { if (stick.active) setStick(e); });
  const endStick = () => {
    stick.active = false; stick.x = 0; stick.y = 0;
    knob.style.left = "36px"; knob.style.top = "36px";
  };
  stickEl.addEventListener("pointerup", endStick);
  stickEl.addEventListener("pointercancel", endStick);
  document.getElementById("jumpBtn").addEventListener("click", tryJump);
  document.querySelectorAll("[data-emote]").forEach((b) => b.addEventListener("click", () => tryEmote(+b.dataset.emote)));
}

function startGame() {
  if (started) return;
  started = true;
  boot.hidden = true;
  document.getElementById("hud").hidden = false;
  if (mobile) document.getElementById("touch").hidden = false;
  hub.unlock();
  yaw = Math.PI;
  if (player) player.rotation.y = Math.PI;
  if (camera && player) camera.position.set(player.position.x, 3.3, player.position.z + 6.4);
  clock.getDelta();
}

function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: "high-performance" });
  } catch (err) {
    nogl.hidden = false;
    boot.hidden = true;
    document.getElementById("hud").hidden = false;
    return;
  }
  if (!renderer.getContext()) {
    nogl.hidden = false;
    boot.hidden = true;
    document.getElementById("hud").hidden = false;
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.7));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 80);
  camera.position.set(0, 4.2, 14);

  buildClub();
  bindInput();
  window.addEventListener("resize", onResize);
  document.getElementById("startBtn").addEventListener("click", startGame);
  window.addEventListener("keydown", (e) => {
    if (!started && (e.code === "Enter" || e.code === "Space")) startGame();
  });

  window.__vivi = {
    start: startGame,
    open: (n) => hub.open(n),
    player: () => player && player.position.toArray(),
    started: () => started,
  };

  tick();
}

init();
