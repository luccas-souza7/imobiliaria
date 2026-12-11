import * as THREE from 'three';
import { meterBoxUV, meterPlaneUV } from './uv.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOT } from '../plan/house.js';

/*
 * Entorno da Casa Jardim, inspirado no vídeo aéreo do hero: estrada rural de
 * terra clara, muros de pedra seca, olival em solo avermelhado, casas
 * vizinhas brancas de laje plana (algumas com piscina e placas solares),
 * morros ao fundo, nuvens e o sol.
 */

const ROAD_Z = LOT.z1 + 5.1; // eixo da estrada

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function box(w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(meterBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/* ---------------- Oliveira (geometria única, reaproveitada) ---------------- */
let oliveGeo = null;
export function oliveGeometries() {
  if (oliveGeo) return oliveGeo;
  const t1 = new THREE.CylinderGeometry(0.12, 0.22, 1.5, 6);
  t1.translate(0, 0.75, 0);
  t1.rotateZ(0.18);
  const t2 = new THREE.CylinderGeometry(0.07, 0.12, 1.1, 5);
  t2.translate(0, 0.55, 0);
  t2.rotateZ(-0.5);
  t2.translate(0.2, 1.25, 0);
  const trunk = mergeGeometries([t1, t2]);
  const blobs = [
    [0, 2.1, 0, 1.25], [0.9, 1.85, 0.3, 0.9], [-0.8, 1.9, -0.2, 0.95], [0.2, 2.5, -0.6, 0.8], [-0.2, 2.35, 0.75, 0.75],
  ].map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1.15, 0.72, 1.1);
    g.translate(x, y, z);
    return g;
  });
  const crown = mergeGeometries(blobs);
  oliveGeo = { trunk, crown };
  return oliveGeo;
}

/** Olival instanciado: 2 draw calls para centenas de árvores. */
function oliveGrove(M, points, { shadows = false } = {}) {
  const { trunk, crown } = oliveGeometries();
  const n = points.length;
  const tMesh = new THREE.InstancedMesh(trunk, M.oliveTrunk, n);
  const cMesh = new THREE.InstancedMesh(crown, M.olive, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const col = new THREE.Color();
  const r = rng(7);
  points.forEach(([x, z, sc], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI * 2);
    s.setScalar(sc);
    p.set(x, 0, z);
    m.compose(p, q, s);
    tMesh.setMatrixAt(i, m);
    cMesh.setMatrixAt(i, m);
    col.setHSL(0.22 + r() * 0.04, 0.22 + r() * 0.1, 0.36 + r() * 0.08);
    cMesh.setColorAt(i, col);
  });
  tMesh.castShadow = cMesh.castShadow = shadows;
  cMesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(tMesh, cMesh);
  return g;
}

/* ---------------- Casa vizinha ---------------- */
function neighborHouse(M, { x, z, w = 21, d = 30, seed = 1, pool = true, facing = 1 }) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (facing < 0) g.rotation.y = Math.PI;

  // gramado e muros
  const lawn = new THREE.Mesh(meterPlaneUV(new THREE.PlaneGeometry(w - 0.6, d - 0.6), w - 0.6, d - 0.6), M.floor.grass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.005;
  lawn.receiveShadow = true;
  g.add(lawn);
  const wh = 1.3;
  g.add(box(w, wh, 0.25, M.neighborWall, 0, wh / 2, -d / 2));
  g.add(box(0.25, wh, d, M.neighborWall, -w / 2, wh / 2, 0));
  g.add(box(0.25, wh, d, M.neighborWall, w / 2, wh / 2, 0));
  g.add(box(w * 0.38, 0.9, 0.25, M.drystone, -w * 0.31, 0.45, d / 2));
  g.add(box(w * 0.38, 0.9, 0.25, M.drystone, w * 0.31, 0.45, d / 2));

  // volumes da casa (L), laje plana com beiral escuro
  const hw = 11 + r() * 4;
  const hd = 8 + r() * 2.5;
  const h = 3.1 + (r() > 0.75 ? 3 : 0); // algumas com 2 pavimentos
  const hx = (r() - 0.5) * 3;
  const hz = 1.5 + (r() - 0.5) * 2;
  g.add(box(hw, h, hd, M.neighborWall, hx, h / 2, hz));
  g.add(box(hw + 0.8, 0.28, hd + 0.8, M.slabEdge, hx, h + 0.14, hz));
  const wing = 5 + r() * 2;
  g.add(box(wing, 3.1, wing, M.neighborWall, hx + hw / 2 - wing / 2, 1.55, hz - hd / 2 - wing / 2 + 0.01));
  g.add(box(wing + 0.6, 0.25, wing + 0.6, M.slabEdge, hx + hw / 2 - wing / 2, 3.22, hz - hd / 2 - wing / 2));
  // faixas de vidro nas fachadas (frente e fundos)
  const bands = 2 + Math.floor(r() * 2);
  for (let i = 0; i < bands; i++) {
    const bw = 1.6 + r() * 2.4;
    const bx = hx - hw / 2 + 1 + (i + 0.5) * ((hw - 2) / bands) - bw / 2 + bw / 2;
    g.add(box(bw, 2.2, 0.06, M.neighborGlass, bx, 1.2, hz + hd / 2 + 0.02, { cast: false }));
    g.add(box(bw, 2.2, 0.06, M.neighborGlass, bx, 1.2, hz - hd / 2 - 0.02, { cast: false }));
    if (h > 4) g.add(box(bw, 1.6, 0.06, M.neighborGlass, bx, 4.3, hz + hd / 2 + 0.02, { cast: false }));
  }
  // placas solares
  const solarMat = M.solar;
  for (let i = 0; i < 3; i++) {
    const p = box(1.0, 0.04, 1.6, solarMat, hx - hw / 2 + 1.4 + i * 1.15, h + 0.38, hz - 1, { receive: false });
    p.rotation.x = -0.2;
    g.add(p);
  }
  // piscina com deck
  if (pool) {
    const px = (r() - 0.5) * 4;
    const pz = -d / 2 + 6;
    g.add(box(8.5, 0.05, 5.2, M.floor.deck, px, 0.03, pz, { cast: false }));
    const water = box(6, 0.02, 3, M.water, px, 0.07, pz, { cast: false });
    g.add(water);
  }
  // carro e árvores do lote
  if (r() > 0.4) {
    const car = new THREE.Group();
    car.add(box(1.8, 0.6, 4.2, M.car(r() > 0.5 ? 0xd9dcdf : 0x3a4148), 0, 0.42, 0));
    car.add(box(1.6, 0.5, 2.1, M.screen, 0, 0.97, -0.2));
    car.position.set(hx + hw / 2 + 2.2 > w / 2 - 1.5 ? hx - hw / 2 - 2 : hx + hw / 2 + 2.2, 0, d / 2 - 4);
    g.add(car);
  }
  const trees = [];
  for (let i = 0; i < 5; i++) trees.push([(r() - 0.5) * (w - 3), (r() > 0.5 ? 1 : -1) * (d / 2 - 2 - r() * 3), 0.8 + r() * 0.4]);
  g.add(oliveGrove(M, trees, { shadows: true }));
  return g;
}

/* ---------------- Fazendinha (casa de pedra com telhado) ---------------- */
function farmhouse(M, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(box(10, 3.4, 7, M.drystone, 0, 1.7, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.6, 4, 1), M.tileRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.72);
  roof.position.set(0, 4.7, 0);
  roof.castShadow = true;
  g.add(roof);
  g.add(box(5, 2.8, 5, M.neighborWall, 7, 1.4, 1));
  g.add(box(5.4, 0.2, 5.4, M.slabEdge, 7, 2.9, 1));
  return g;
}

/* ---------------- Morros, nuvens e sol ---------------- */
function hills(M) {
  const g = new THREE.Group();
  const r = rng(99);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + r() * 0.08;
    const far = i % 2 === 0;
    const dist = (far ? 290 : 210) + r() * 50;
    const rad = 55 + r() * 70;
    const h = 22 + r() * (far ? 70 : 40);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7, 2), far ? M.hillFar : M.hill);
    cone.position.set(8 + Math.cos(a) * dist, h / 2 - 4, 2 + Math.sin(a) * dist);
    cone.rotation.y = r() * Math.PI;
    cone.scale.z = 0.7 + r() * 0.6;
    g.add(cone);
  }
  return g;
}

function clouds(M) {
  const g = new THREE.Group();
  g.name = 'nuvens';
  const r = rng(123);
  const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let c = 0; c < 16; c++) {
    const cl = new THREE.Group();
    const a = r() * Math.PI * 2;
    const dist = 110 + r() * 200;
    cl.position.set(8 + Math.cos(a) * dist, 70 + r() * 50, Math.sin(a) * dist);
    const n = 5 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, M.cloud);
      const s = 6 + r() * 9;
      m.scale.set(s * 1.5, s * 0.6, s);
      m.position.set((i - n / 2) * 7 + r() * 4, r() * 4, (r() - 0.5) * 10);
      cl.add(m);
    }
    cl.userData.speed = 0.4 + r() * 0.6;
    g.add(cl);
  }
  return g;
}

function sunSprite() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  const grd = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,253,240,1)');
  grd.addColorStop(0.18, 'rgba(255,246,214,.95)');
  grd.addColorStop(0.4, 'rgba(255,232,180,.3)');
  grd.addColorStop(1, 'rgba(255,232,180,0)');
  c.fillStyle = grd;
  c.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false, transparent: true }));
  sp.scale.set(90, 90, 1);
  return sp;
}

/* ---------------- Montagem ---------------- */
export function buildSurroundings(M, sunDir) {
  M.solar ||= new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.25, metalness: 0.6 });
  M.tileRoof ||= new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.9, flatShading: true });
  const group = new THREE.Group();
  group.name = 'vizinhanca';

  // Muro de pedra seca do outro lado da estrada e postes
  group.add(box(260, 0.9, 0.6, M.drystone, 8, 0.45, ROAD_Z + 4.3));
  for (let x = -100; x <= 116; x += 26) {
    group.add(box(0.16, 6.5, 0.16, M.oliveTrunk, x, 3.25, ROAD_Z - 3.9));
    group.add(box(1.4, 0.1, 0.1, M.oliveTrunk, x + 0.6, 6.3, ROAD_Z - 3.9));
  }

  // Vizinhos do mesmo lado da estrada (lotes de 21 × 32 m)
  const lotZ = (LOT.z0 + LOT.z1) / 2;
  const neighbors = [
    { x: -13.5, z: lotZ, seed: 3, pool: true },
    { x: 29.5, z: lotZ, seed: 5, pool: false },
    { x: -36, z: lotZ, seed: 8, pool: true },
    { x: 52, z: lotZ, seed: 13, pool: true },
    // do outro lado da estrada, voltadas para ela
    { x: 34, z: ROAD_Z + 21, seed: 21, pool: true, facing: -1 },
    { x: -40, z: ROAD_Z + 21, seed: 34, pool: false, facing: -1 },
  ];
  for (const n of neighbors) group.add(neighborHouse(M, { ...n, d: 32 }));
  group.add(farmhouse(M, -2, ROAD_Z + 24));

  // Olival em fileiras: atrás dos lotes e do outro lado da estrada
  const r = rng(2024);
  const pts = [];
  const nearPts = [];
  const blocked = (x, z) => {
    if (z > LOT.z0 - 1 && z < ROAD_Z + 5 && x > -48 && x < 64) return true; // lotes vizinhos
    if (z > ROAD_Z - 4.5 && z < ROAD_Z + 5) return true; // estrada
    for (const n of neighbors) if (n.facing < 0 && Math.abs(x - n.x) < 12 && Math.abs(z - n.z) < 17) return true;
    if (Math.abs(x + 2) < 16 && Math.abs(z - (ROAD_Z + 24)) < 9) return true; // fazendinha
    return false;
  };
  for (let z = -150; z <= 150; z += 6.5) {
    for (let x = -150; x <= 170; x += 6.5) {
      const jx = x + (r() - 0.5) * 2.2;
      const jz = z + (r() - 0.5) * 2.2;
      if (blocked(jx, jz) || r() < 0.08) continue;
      const d = Math.hypot(jx - 8, jz - 2);
      if (d > 165) continue;
      (d < 45 ? nearPts : pts).push([jx, jz, 0.75 + r() * 0.5]);
    }
  }
  group.add(oliveGrove(M, nearPts, { shadows: true }));
  group.add(oliveGrove(M, pts, { shadows: false }));

  group.add(hills(M));
  const cl = clouds(M);
  group.add(cl);
  const sun = sunSprite();
  sun.position.copy(sunDir).normalize().multiplyScalar(380);
  group.add(sun);

  return {
    group,
    clouds: cl,
    sun,
    update(dt) {
      for (const c of cl.children) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 330) c.position.x = -310;
      }
    },
  };
}
