import * as THREE from 'three';
import { meterBoxUV, meterPlaneUV } from './uv.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCondo, ROAD_A } from './condo.js';

/*
 * Entorno da Casa Jardim, inspirado no vídeo aéreo do hero: estrada rural de
 * terra clara, muros de pedra seca, olival em solo avermelhado, casas
 * vizinhas brancas de laje plana (algumas com piscina e placas solares),
 * morros ao fundo, nuvens e o sol.
 */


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
  // colinas arredondadas: meia-esfera achatada com o topo deformado por ruído
  const g = new THREE.Group();
  const r = rng(99);
  const base = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = base.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
    const n = Math.sin(x * 5.1) * 0.06 + Math.cos(z * 4.3) * 0.05 + Math.sin((x + z) * 9) * 0.025;
    pos.setY(i, y * (1 + n));
  }
  base.computeVertexNormals();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + r() * 0.1;
    const far = i % 2 === 0;
    const dist = (far ? 1050 : 760) + r() * 120;
    const m = new THREE.Mesh(base, far ? M.hillFar : M.hill);
    m.scale.set(260 + r() * 220, (far ? 150 : 85) + r() * 90, 200 + r() * 160);
    m.position.set(8 + Math.cos(a) * dist, -10, 2 + Math.sin(a) * dist);
    m.rotation.y = r() * Math.PI;
    g.add(m);
  }
  return g;
}

function clouds(M) {
  const g = new THREE.Group();
  g.name = 'nuvens';
  const r = rng(123);
  const geo = new THREE.IcosahedronGeometry(1, 3);
  for (let c = 0; c < 26; c++) {
    const cl = new THREE.Group();
    const a = r() * Math.PI * 2;
    const dist = 260 + r() * 600;
    cl.position.set(8 + Math.cos(a) * dist, 120 + r() * 120, Math.sin(a) * dist);
    const n = 5 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, M.cloud);
      const s = 12 + r() * 16;
      m.scale.set(s * 1.5, s * 0.6, s);
      m.position.set((i - n / 2) * 13 + r() * 7, r() * 7, (r() - 0.5) * 18);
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

  // Condomínio Vale das Oliveiras: ruas, casas, praça, portaria
  const condo = buildCondo(M);
  group.add(condo.group);

  // Oliveiras dos lotes vizinhos (com sombra)
  const r = rng(2024);
  group.add(oliveGrove(M, condo.treePts.map((p) => [p.x, p.z, 0.8 + r() * 0.45]), { shadows: true }));

  // Olival em fileiras ao redor do condomínio
  const B = condo.bounds;
  const pts = [];
  const nearPts = [];
  for (let z = -230; z <= 230; z += 7) {
    for (let x = -240; x <= 260; x += 7) {
      const jx = x + (r() - 0.5) * 2.4;
      const jz = z + (r() - 0.5) * 2.4;
      if (jx > B.x0 && jx < B.x1 && jz > B.z0 && jz < B.z1) continue;
      if (Math.abs(jz - ROAD_A) < 6) continue; // estrada que sai da portaria
      if (r() < 0.1) continue;
      const d = Math.hypot(jx - 8, jz - 2);
      if (d > 250) continue;
      (d < 150 ? nearPts : pts).push([jx, jz, 0.75 + r() * 0.5]);
    }
  }
  group.add(oliveGrove(M, nearPts, { shadows: false }));
  group.add(oliveGrove(M, pts, { shadows: false }));
  // estrada de acesso fora do condomínio (terra)
  group.add(box(260, 0.02, 7, M.road, B.x0 - 130, 0.01, ROAD_A, { cast: false }));
  group.add(farmhouse(M, B.x0 - 60, ROAD_A + 24));

  group.add(hills(M));
  const cl = clouds(M);
  group.add(cl);

  return {
    group,
    clouds: cl,
    lampMat: condo.lampMat,
    update(dt) {
      for (const c of cl.children) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 900) c.position.x = -880;
      }
    },
  };
}
