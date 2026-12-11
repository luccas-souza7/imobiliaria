import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOT } from '../plan/house.js';
import { meterBoxUV, meterPlaneUV } from './uv.js';

/*
 * Condomínio Vale das Oliveiras.
 *
 * Duas ruas paralelas ao eixo X (a da Casa Jardim em z = ROAD_A e outra atrás,
 * em z = ROAD_B) ligadas por duas transversais. Cerca de 40 lotes de 21 × 32 m
 * recebem casas geradas por semente, em três tipos: térrea moderna, sobrado e
 * casa de campo com telhado. Tudo que é estático é fundido por material para
 * manter poucas chamadas de desenho.
 */

export const ROAD_A = LOT.z1 + 5.1; // rua da Casa Jardim (eixo)
export const ROAD_B = LOT.z0 - 38.6; // rua de trás (eixo)
export const CONDO = { x0: -118, x1: 140, z0: ROAD_B - 40, z1: ROAD_A + 40 };
const ROAD_W = 7;
const LOT_W = 21;
const LOT_D = 32;
const CROSS_X = [-96, 116]; // ruas transversais

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Junta geometrias por material e cria uma malha por material. */
class Batch {
  constructor() { this.buckets = new Map(); }
  add(geo, mat, matrix) {
    const g = geo.clone();
    g.applyMatrix4(matrix);
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(g);
  }
  box(mat, w, h, d, matrix) { this.add(meterBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d), mat, matrix); }
  build({ cast = true, receive = true } = {}) {
    const group = new THREE.Group();
    for (const [mat, geos] of this.buckets) {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast && !mat.transparent;
      mesh.receiveShadow = receive;
      group.add(mesh);
    }
    return group;
  }
}

/** Matriz de um item local (x, y, z, rotY) dentro de um lote com origem e rotação. */
function makeLocal(origin) {
  const m = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  return (x, y, z, rot = 0, rx = 0) => {
    q.setFromAxisAngle(up, rot);
    tmp.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    if (rx) tmp.multiply(new THREE.Matrix4().makeRotationX(rx));
    return m.copy(origin).multiply(tmp).clone();
  };
}

/* ---------------- Casas ---------------- */
const WALLS = [0xf3f0ea, 0xeae4d8, 0xd9d4cb, 0xe6d3bb, 0xcfc8bc, 0xf1ece2, 0xc9b9a3];

function house(b, M, mats, L, r) {
  const type = r() < 0.42 ? 'terrea' : r() < 0.6 ? 'sobrado' : 'campo';
  const wall = mats.wall(WALLS[Math.floor(r() * WALLS.length)]);
  const glass = M.neighborGlass;
  const hw = 11 + r() * 4; // largura
  const hd = 8.5 + r() * 2.5; // profundidade
  const hx = (r() - 0.5) * 3;
  const hz = 1.2 + (r() - 0.5) * 2; // centro (frente da casa voltada para +z = rua)

  const windowsOn = (w, h, y0, z, count, depth = 0.06) => {
    for (let i = 0; i < count; i++) {
      const bw = 1.4 + r() * 1.8;
      const x = hx - w / 2 + ((i + 0.5) * w) / count;
      b.box(glass, bw, h, depth, L(x, y0 + h / 2, z));
      b.box(M.frame, bw + 0.1, 0.08, depth + 0.04, L(x, y0, z));
    }
  };

  if (type === 'terrea' || type === 'sobrado') {
    const h1 = 3.1;
    b.box(wall, hw, h1, hd, L(hx, h1 / 2, hz));
    // ala lateral em L
    const wing = 4.5 + r() * 2.5;
    const side = r() > 0.5 ? 1 : -1;
    b.box(wall, wing, h1, wing, L(hx + side * (hw / 2 - wing / 2), h1 / 2, hz - hd / 2 - wing / 2 + 0.01));
    b.box(M.slabEdge, wing + 0.6, 0.26, wing + 0.6, L(hx + side * (hw / 2 - wing / 2), h1 + 0.13, hz - hd / 2 - wing / 2));
    windowsOn(hw - 2, 2.2, 0.15, hz + hd / 2 + 0.03, 2 + Math.floor(r() * 2));
    windowsOn(hw - 2, 2.4, 0.05, hz - hd / 2 - 0.03, 2);
    // ripado de madeira na fachada em parte das casas
    if (r() > 0.45) {
      const sx = hx - side * (hw / 2 - 1.2);
      for (let k = 0; k < 10; k++) b.box(M.walnut, 0.06, h1 - 0.2, 0.06, L(sx - 0.9 + k * 0.2, (h1 - 0.2) / 2, hz + hd / 2 + 0.06));
    }
    if (type === 'sobrado') {
      const h2 = 3;
      const w2 = hw * (0.6 + r() * 0.25);
      const off = (r() - 0.5) * 2;
      b.box(wall, w2, h2, hd + 0.4, L(hx + off, h1 + h2 / 2 + 0.26, hz + 0.6));
      b.box(M.slabEdge, w2 + 0.8, 0.28, hd + 1.4, L(hx + off, h1 + h2 + 0.4, hz + 0.6));
      windowsOn(w2 - 1.5, 1.9, h1 + 0.6, hz + hd / 2 + 0.83, 2);
      // guarda-corpo de vidro na varanda
      b.box(glass, hw - 0.4, 1.0, 0.04, L(hx, h1 + 0.8, hz + hd / 2 + 0.25));
    }
    b.box(M.slabEdge, hw + 0.9, 0.3, hd + 0.9, L(hx, h1 + 0.15, hz));
    // placas solares
    if (r() > 0.35) {
      const sy = type === 'sobrado' ? h1 + 3.6 : h1 + 0.4;
      for (let k = 0; k < 3; k++) b.box(M.solar, 1.0, 0.05, 1.6, L(hx - 2 + k * 1.15, sy, hz - 1.4, 0, -0.2));
    }
  } else {
    // casa de campo: telhado de duas águas em telha
    const h1 = 3.0;
    b.box(wall, hw, h1, hd, L(hx, h1 / 2, hz));
    const rise = 2.1;
    const slope = Math.atan2(rise, hd / 2);
    const len = Math.hypot(rise, hd / 2) + 0.6;
    for (const s of [1, -1]) {
      b.box(mats.roofTile, hw + 0.8, 0.16, len, L(hx, h1 + rise / 2, hz + (s * hd) / 4, 0, s * slope));
    }
    // empenas triangulares
    const tri = new THREE.Shape([new THREE.Vector2(-hd / 2, 0), new THREE.Vector2(hd / 2, 0), new THREE.Vector2(0, rise)]);
    const triGeo = new THREE.ShapeGeometry(tri);
    for (const s of [1, -1]) b.add(triGeo, wall, L(hx + (s * hw) / 2 + s * 0.001, h1, hz, s * Math.PI / 2));
    // varanda com pilares de madeira
    b.box(M.floor.stone, hw * 0.7, 0.1, 2.4, L(hx, 0.05, hz + hd / 2 + 1.2));
    for (const px of [-hw * 0.33, 0, hw * 0.33]) b.box(M.walnut, 0.2, 2.7, 0.2, L(hx + px, 1.35, hz + hd / 2 + 2.25));
    b.box(mats.roofTile, hw * 0.72, 0.14, 2.8, L(hx, 2.8, hz + hd / 2 + 1.25, 0, -0.12));
    windowsOn(hw - 2, 1.6, 0.9, hz + hd / 2 + 0.03, 3);
    windowsOn(hw - 2, 1.6, 0.9, hz - hd / 2 - 0.03, 2);
  }
  return { hx, hz, hw, hd };
}

function lot(b, M, mats, origin, seed, opts = {}) {
  const r = rng(seed);
  const L = makeLocal(origin);
  // gramado e calçamento
  const lawnGeo = meterPlaneUV(new THREE.PlaneGeometry(LOT_W - 0.5, LOT_D - 0.5), LOT_W - 0.5, LOT_D - 0.5);
  b.add(lawnGeo, M.floor.grass, L(0, 0.01, 0, 0, -Math.PI / 2));
  // muros laterais e de fundo (brancos ou de pedra), frente com mureta e portão
  const wm = r() > 0.5 ? M.neighborWall : M.drystone;
  const wh = 1.4;
  b.box(wm, LOT_W, wh, 0.22, L(0, wh / 2, -LOT_D / 2));
  b.box(wm, 0.22, wh, LOT_D, L(-LOT_W / 2, wh / 2, 0));
  b.box(wm, 0.22, wh, LOT_D, L(LOT_W / 2, wh / 2, 0));
  b.box(M.drystone, LOT_W * 0.36, 0.9, 0.25, L(-LOT_W * 0.32, 0.45, LOT_D / 2));
  b.box(M.drystone, LOT_W * 0.22, 0.9, 0.25, L(LOT_W * 0.39, 0.45, LOT_D / 2));
  // entrada de carro
  b.add(meterPlaneUV(new THREE.PlaneGeometry(5, 9), 5, 9), M.floor.concrete, L(LOT_W * 0.18, 0.02, LOT_D / 2 - 4.5, 0, -Math.PI / 2));

  const h = house(b, M, mats, L, r);
  // piscina nos fundos
  if (opts.pool ?? r() > 0.45) {
    const px = (r() - 0.5) * 5;
    const pz = -LOT_D / 2 + 6.5;
    b.box(M.floor.deck, 9, 0.06, 5.6, L(px, 0.04, pz));
    b.box(M.coping, 6.6, 0.05, 3.6, L(px, 0.08, pz));
    b.box(M.water, 6, 0.04, 3, L(px, 0.11, pz));
    b.box(M.linen, 0.7, 0.3, 1.8, L(px - 2, 0.25, pz + 2.6, Math.PI / 2));
  }
  // carro na entrada
  if (r() > 0.35) {
    const cx = LOT_W * 0.18;
    const cz = LOT_D / 2 - 5;
    const paint = mats.car([0xd9dcdf, 0x3a4148, 0x8c2f2a, 0x1f3550, 0xbfc5c9, 0x222222][Math.floor(r() * 6)]);
    b.box(paint, 1.85, 0.62, 4.3, L(cx, 0.44, cz));
    b.box(M.screen, 1.66, 0.5, 2.1, L(cx, 0.98, cz - 0.2));
    b.box(paint, 1.7, 0.06, 2.0, L(cx, 1.26, cz - 0.2));
    for (const sx of [-0.86, 0.86]) for (const sz of [-1.35, 1.35]) b.box(M.tire, 0.22, 0.62, 0.62, L(cx + sx, 0.31, cz + sz));
  }
  // árvores do lote (pontos para o olival instanciado e ciprestes)
  const trees = [];
  for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
    const tx = (r() - 0.5) * (LOT_W - 3);
    const tz = r() > 0.5 ? LOT_D / 2 - 2 - r() * 3 : -LOT_D / 2 + 2 + r() * 3;
    if (Math.abs(tx - h.hx) < h.hw / 2 + 1 && Math.abs(tz - h.hz) < h.hd / 2 + 1) continue;
    trees.push(new THREE.Vector3(tx, 0, tz).applyMatrix4(origin));
  }
  const cypress = [];
  if (r() > 0.5) for (let i = 0; i < 4; i++) cypress.push(new THREE.Vector3(-LOT_W / 2 + 0.9, 0, -LOT_D / 2 + 4 + i * 3).applyMatrix4(origin));
  return { trees, cypress };
}

/* ---------------- Ruas ---------------- */
function street(b, M, x0, x1, z, { alongZ = false } = {}) {
  const len = x1 - x0;
  const mid = (x0 + x1) / 2;
  const m = new THREE.Matrix4();
  const place = (dx, y, dz, w, h, d, mat) => {
    if (alongZ) m.makeTranslation(z + dz, y, mid + dx);
    else m.makeTranslation(mid + dx, y, z + dz);
    if (alongZ) b.box(mat, d, h, w, m.clone());
    else b.box(mat, w, h, d, m.clone());
  };
  place(0, 0.01, 0, len, 0.02, ROAD_W, M.asphalt);
  // faixa central tracejada
  for (let k = -len / 2 + 2; k < len / 2 - 2; k += 6) place(k, 0.025, 0, 2.6, 0.01, 0.14, M.coping);
  for (const s of [1, -1]) {
    place(0, 0.08, s * (ROAD_W / 2 + 0.08), len, 0.16, 0.16, M.coping); // meio-fio
    place(0, 0.06, s * (ROAD_W / 2 + 1.0), len, 0.12, 1.7, M.sidewalk); // calçada
  }
}

function lamps(b, M, mats, pts) {
  const m = new THREE.Matrix4();
  for (const [x, z, rot] of pts) {
    m.makeTranslation(x, 2.6, z);
    b.box(M.column, 0.12, 5.2, 0.12, m.clone());
    const head = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 5.15, z);
    b.box(M.column, 0.9, 0.08, 0.12, head.clone().multiply(new THREE.Matrix4().makeTranslation(0.4, 0, 0)));
    b.box(mats.lamp, 0.42, 0.08, 0.24, head.clone().multiply(new THREE.Matrix4().makeTranslation(0.8, -0.06, 0)));
  }
}

/* ---------------- Montagem ---------------- */
export function buildCondo(M) {
  const wallCache = new Map();
  const mats = {
    wall: (hex) => {
      if (!wallCache.has(hex)) wallCache.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92 }));
      return wallCache.get(hex);
    },
    roofTile: new THREE.MeshStandardMaterial({ color: 0x9a5a3e, roughness: 0.85 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xf4efe2, emissive: 0xffd9a0, emissiveIntensity: 0 }),
    car: (hex) => M.car(hex),
  };
  M.solar ||= new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.25, metalness: 0.6 });

  const b = new Batch();
  const treePts = [];
  const cypressPts = [];
  const addLot = (cx, cz, facing, seed, opts) => {
    // facing = 1: frente para +z (rua ao sul); -1: frente para -z
    const origin = new THREE.Matrix4().makeRotationY(facing > 0 ? 0 : Math.PI).setPosition(cx, 0, cz);
    const { trees, cypress } = lot(b, M, mats, origin, seed, opts);
    treePts.push(...trees);
    cypressPts.push(...cypress);
  };

  // Rua A: lotes ao norte (mesma fileira da Casa Jardim) e ao sul
  const ourX0 = LOT.x0;
  const ourX1 = LOT.x1;
  let seed = 11;
  for (let x = ourX0 - LOT_W / 2 - 0.5; x > CROSS_X[0] + 12; x -= LOT_W) addLot(x, (LOT.z0 + LOT.z1) / 2, 1, seed++);
  for (let x = ourX1 + LOT_W / 2 + 0.5; x < CROSS_X[1] - 12; x += LOT_W) addLot(x, (LOT.z0 + LOT.z1) / 2, 1, seed++);
  const southZ = ROAD_A + ROAD_W / 2 + 2.2 + LOT_D / 2;
  const firstX = CROSS_X[0] + 16.5;
  let parkX = 0;
  for (let x = firstX; x < CROSS_X[1] - 12; x += LOT_W) {
    if (x > -8 && x < 10) { parkX = x; continue; } // área verde em frente à Casa Jardim
    addLot(x, southZ, -1, seed++);
  }
  // Rua B: lotes dos dois lados
  const bNorth = ROAD_B - ROAD_W / 2 - 2.2 - LOT_D / 2;
  const bSouth = ROAD_B + ROAD_W / 2 + 2.2 + LOT_D / 2;
  for (let x = firstX; x < CROSS_X[1] - 12; x += LOT_W) {
    addLot(x, bNorth, 1, seed++);
    if (bSouth + LOT_D / 2 < LOT.z0 - 0.5) addLot(x, bSouth, -1, seed++);
  }

  // Ruas e calçadas
  street(b, M, CROSS_X[0] - 30, CROSS_X[1] + 4, ROAD_A);
  street(b, M, CROSS_X[0] - 4, CROSS_X[1] + 4, ROAD_B);
  for (const cx of CROSS_X) street(b, M, ROAD_B - 4, ROAD_A + 4, cx, { alongZ: true });

  // Área verde com lago em frente à Casa Jardim
  const park = new THREE.Matrix4().makeTranslation(parkX, 0.012, southZ);
  b.add(meterPlaneUV(new THREE.PlaneGeometry(LOT_W - 0.5, LOT_D), LOT_W - 0.5, LOT_D).rotateX(-Math.PI / 2), M.floor.grass, park);
  const lake = new THREE.Shape();
  lake.absellipse(0, 0, 5.6, 8, 0, Math.PI * 2);
  b.add(new THREE.ShapeGeometry(lake, 32).rotateX(-Math.PI / 2), M.water, new THREE.Matrix4().makeTranslation(parkX, 0.05, southZ + 2));
  b.add(new THREE.RingGeometry(5.6, 6.1, 32).scale(1, 8 / 5.6, 1).rotateX(-Math.PI / 2), M.coping, new THREE.Matrix4().makeTranslation(parkX, 0.04, southZ + 2));
  for (const [x, z] of [[parkX - 6.5, southZ - 11], [parkX + 6.5, southZ - 11], [parkX - 6.5, southZ + 13], [parkX + 6.5, southZ + 13]]) {
    b.box(M.walnut, 1.6, 0.08, 0.5, new THREE.Matrix4().makeTranslation(x, 0.45, z));
    b.box(M.column, 0.1, 0.42, 0.4, new THREE.Matrix4().makeTranslation(x - 0.6, 0.21, z));
    b.box(M.column, 0.1, 0.42, 0.4, new THREE.Matrix4().makeTranslation(x + 0.6, 0.21, z));
  }

  // Portaria e cancela na entrada (fim oeste da rua A)
  const gx = CROSS_X[0] - 22;
  b.box(M.neighborWall, 5, 3, 4, new THREE.Matrix4().makeTranslation(gx, 1.5, ROAD_A - 7));
  b.box(M.slabEdge, 6.4, 0.3, 5.4, new THREE.Matrix4().makeTranslation(gx, 3.15, ROAD_A - 7));
  b.box(M.neighborGlass, 3.6, 1.4, 0.05, new THREE.Matrix4().makeTranslation(gx, 1.7, ROAD_A - 4.97));
  b.box(M.drystone, 0.8, 2.6, 0.8, new THREE.Matrix4().makeTranslation(gx + 3, 1.3, ROAD_A + 4.2));
  b.box(M.drystone, 0.8, 2.6, 0.8, new THREE.Matrix4().makeTranslation(gx + 3, 1.3, ROAD_A - 4.2));
  b.box(mats.roofTile, 0.12, 0.12, 6.6, new THREE.Matrix4().makeTranslation(gx + 3, 1.1, ROAD_A));
  // muro do condomínio
  const southEdge = southZ + LOT_D / 2 + 1.5;
  for (const [x0, x1, z] of [[CROSS_X[0] - 4.5, CROSS_X[1] + 4.5, CONDO.z0], [CROSS_X[0] - 4.5, CROSS_X[1] + 4.5, southEdge]]) {
    b.box(M.drystone, x1 - x0, 1.8, 0.5, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0.9, z));
  }
  b.box(M.drystone, 0.5, 1.8, southEdge - CONDO.z0, new THREE.Matrix4().makeTranslation(CROSS_X[1] + 4.5, 0.9, (southEdge + CONDO.z0) / 2));

  // Postes nas duas ruas
  const lampPts = [];
  for (let x = CROSS_X[0] - 20; x < CROSS_X[1]; x += 24) {
    lampPts.push([x, ROAD_A - ROAD_W / 2 - 1.3, -Math.PI / 2]);
    lampPts.push([x + 12, ROAD_B + ROAD_W / 2 + 1.3, Math.PI / 2]);
  }
  lamps(b, M, mats, lampPts);

  const group = b.build();
  group.name = 'condominio';

  // Ciprestes (instanciados)
  const cyGeo = new THREE.ConeGeometry(0.9, 7, 7);
  cyGeo.translate(0, 3.6, 0);
  const cyMat = new THREE.MeshStandardMaterial({ color: 0x3e5634, roughness: 1, flatShading: true });
  const cy = new THREE.InstancedMesh(cyGeo, cyMat, Math.max(1, cypressPts.length));
  const m = new THREE.Matrix4();
  cypressPts.forEach((p, i) => {
    const s = 0.8 + ((i * 37) % 10) / 25;
    m.makeScale(s, s, s).setPosition(p.x, 0, p.z);
    cy.setMatrixAt(i, m);
  });
  cy.count = cypressPts.length;
  cy.castShadow = true;
  group.add(cy);

  return { group, treePts, lampMat: mats.lamp, bounds: { x0: CROSS_X[0] - 30, x1: CROSS_X[1] + 6, z0: CONDO.z0 - 1, z1: southEdge + 1 } };
}
