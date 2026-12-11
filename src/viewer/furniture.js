import * as THREE from 'three';
import { furniture, furnDims, trees, shrubs } from '../plan/house.js';
import { oliveGeometries } from './surroundings.js';

/* Peças low-poly montadas com primitivas. Origem no centro do piso da peça,
   frente voltada para +z, largura em x e profundidade em z. */

function B(w, h, d, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}
function C(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function S(r, mat, x, y, z, sx = 1, sy = 1, sz = 1, detail = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function legs(g, w, d, h, mat, inset = 0.05, r = 0.025) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(C(r, r, h, mat, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 8));
}

const builders = {
  bed(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.28, d, M.walnut, 0, 0.06, 0));
    g.add(B(w - 0.06, 0.22, d - 0.08, M.linen, 0, 0.34, 0.02));
    g.add(B(w + 0.1, 1.0, 0.08, M.fabricDark, 0, 0.06, -d / 2 + 0.02));
    // manta nos pés
    g.add(B(w - 0.02, 0.05, d * 0.32, M.fabricRust, 0, 0.55, d / 2 - d * 0.18));
    const pillows = w > 1.2 ? [-w / 4, w / 4] : [0];
    for (const x of pillows) g.add(B(Math.min(0.6, w / pillows.length - 0.1), 0.14, 0.38, M.lacquer, x, 0.56, -d / 2 + 0.3));
    return g;
  },
  nightstand(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.45, d, M.oak, 0, 0.05, 0));
    legs(g, w, d, 0.05, M.dark, 0.04, 0.015);
    g.add(C(0.07, 0.09, 0.28, M.lacquer, 0, 0.5, 0, 14));
    g.add(C(0.12, 0.15, 0.16, M.lampShade, 0, 0.78, 0, 18));
    return g;
  },
  dresser(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.7, d, M.oak, 0, 0.1, 0));
    legs(g, w, d, 0.1, M.dark, 0.05, 0.02);
    for (let i = 0; i < 3; i++) g.add(B(w / 3 - 0.02, 0.6, 0.01, M.walnut, -w / 3 + (i * w) / 3, 0.15, d / 2));
    g.add(B(0.9, 0.55, 0.04, M.screen, 0, 0.8, -d / 2 + 0.1));
    return g;
  },
  armchair(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.4, d, M.fabricRust, 0, 0.08, 0));
    g.add(B(w, 0.45, 0.16, M.fabricRust, 0, 0.45, -d / 2 + 0.08));
    g.add(B(0.12, 0.25, d, M.fabricRust, -w / 2 + 0.06, 0.45, 0));
    g.add(B(0.12, 0.25, d, M.fabricRust, w / 2 - 0.06, 0.45, 0));
    legs(g, w, d, 0.08, M.walnut, 0.06, 0.02);
    return g;
  },
  wardrobe(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 2.5, d, M.lacquer, 0, 0, 0));
    const n = Math.max(2, Math.round(w / 0.5));
    for (let i = 1; i < n; i++) g.add(B(0.01, 2.4, 0.01, M.fabric, -w / 2 + (i * w) / n, 0.05, d / 2 + 0.004, false));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n + (i % 2 ? -1 : 1) * (w / n) * 0.35;
      g.add(B(0.02, 0.4, 0.03, M.walnut, x, 1.0, d / 2 + 0.01, false));
    }
    return g;
  },
  vanity(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.45, d, M.walnut, 0, 0.4, 0));
    g.add(B(w + 0.02, 0.04, d + 0.02, M.stoneTop, 0, 0.85, 0));
    g.add(C(0.17, 0.13, 0.12, M.ceramic, 0, 0.89, 0.02, 20));
    g.add(B(0.03, 0.22, 0.03, M.steel, 0, 0.89, -d / 2 + 0.07));
    g.add(B(Math.min(w, 0.9), 0.75, 0.02, M.steel, 0, 1.25, -d / 2 + 0.01));
    return g;
  },
  shower(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.04, d, M.stoneTop, 0, 0, 0, false));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, 0.01), M.glass);
    glass.position.set(0, 1.04, d / 2);
    g.add(glass);
    g.add(B(0.25, 0.02, 0.25, M.steel, 0, 2.1, -d / 2 + 0.25));
    g.add(B(0.02, 0.6, 0.02, M.steel, 0, 1.5, -d / 2 + 0.03));
    return g;
  },
  toilet(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.35, 0.18, M.ceramic, 0, 0.35, -d / 2 + 0.09));
    g.add(C(0.19, 0.15, 0.4, M.ceramic, 0, 0, 0.06, 20));
    g.add(B(0.36, 0.03, 0.45, M.ceramic, 0, 0.4, 0.06));
    return g;
  },
  console(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.06, d, M.walnut, 0, 0.78, 0));
    legs(g, w, d, 0.78, M.dark, 0.05, 0.015);
    g.add(C(0.08, 0.06, 0.3, M.pot, -w / 4, 0.84, 0));
    g.add(S(0.12, M.plant, -w / 4, 1.22, 0, 1, 1.2, 1, 0));
    g.add(B(0.25, 0.04, 0.18, M.fabricRust, w / 5, 0.84, 0));
    return g;
  },
  plant(M, w) {
    const g = new THREE.Group();
    g.add(C(w * 0.36, w * 0.28, 0.45, M.pot, 0, 0, 0, 16));
    g.add(C(0.02, 0.025, 0.5, M.trunk, 0, 0.45, 0, 6));
    g.add(S(w * 0.45, M.plant, 0, 1.15, 0, 1, 1.3, 1, 1));
    g.add(S(w * 0.32, M.plantDark, w * 0.15, 0.95, w * 0.1, 1, 1, 1, 0));
    return g;
  },
  desk(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.04, d, M.oak, 0, 0.72, 0));
    g.add(B(0.04, 0.72, d, M.lacquer, -w / 2 + 0.02, 0, 0));
    g.add(B(0.04, 0.72, d, M.lacquer, w / 2 - 0.02, 0, 0));
    g.add(B(0.5, 0.32, 0.03, M.screen, 0, 0.8, -d / 2 + 0.12));
    g.add(C(0.06, 0.08, 0.3, M.dark, w / 2 - 0.2, 0.76, -d / 2 + 0.15, 10));
    return g;
  },
  chair(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.05, d, M.oak, 0, 0.44, 0));
    g.add(B(w, 0.4, 0.04, M.oak, 0, 0.49, -d / 2 + 0.02));
    legs(g, w, d, 0.44, M.oak, 0.04, 0.018);
    return g;
  },
  tvpanel(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 2.6, 0.04, M.walnut, 0, 0, -d / 2 + 0.02));
    g.add(B(w * 0.85, 0.38, d - 0.06, M.lacquer, 0, 0.22, 0.02));
    g.add(B(1.45, 0.82, 0.04, M.screen, 0, 1.05, -d / 2 + 0.08));
    return g;
  },
  sofa(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.22, d, M.fabric, 0, 0.12, 0));
    g.add(B(w - 0.3, 0.16, d - 0.25, M.fabric, 0, 0.34, 0.1));
    g.add(B(w, 0.48, 0.22, M.fabric, 0, 0.34, -d / 2 + 0.11));
    g.add(B(0.16, 0.3, d, M.fabric, -w / 2 + 0.08, 0.34, 0));
    g.add(B(0.16, 0.3, d, M.fabric, w / 2 - 0.08, 0.34, 0));
    legs(g, w, d, 0.12, M.dark, 0.08, 0.02);
    for (const x of [-w / 3, 0, w / 3]) g.add(B(0.42, 0.36, 0.12, x === 0 ? M.fabricDark : M.fabricRust, x, 0.5, -d / 2 + 0.3));
    return g;
  },
  coffeetable(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.05, d, M.walnut, 0, 0.36, 0));
    g.add(B(w - 0.1, 0.03, d - 0.1, M.oak, 0, 0.12, 0));
    legs(g, w, d, 0.36, M.dark, 0.05, 0.02);
    g.add(B(0.3, 0.06, 0.22, M.fabricRust, 0.2, 0.41, 0));
    g.add(C(0.06, 0.05, 0.14, M.ceramic, -0.25, 0.41, 0.05, 12));
    return g;
  },
  floorlamp(M) {
    const g = new THREE.Group();
    g.add(C(0.16, 0.16, 0.03, M.dark, 0, 0, 0, 16));
    g.add(C(0.015, 0.015, 1.45, M.dark, 0, 0.03, 0, 6));
    g.add(C(0.15, 0.22, 0.3, M.lampShade, 0, 1.45, 0, 18));
    return g;
  },
  dining(M, w, d, f) {
    const g = new THREE.Group();
    const top = f.outdoor ? M.walnut : M.oak;
    g.add(B(w, 0.05, d, top, 0, 0.72, 0));
    g.add(B(0.08, 0.72, d * 0.6, M.dark, -w / 2 + 0.35, 0, 0));
    g.add(B(0.08, 0.72, d * 0.6, M.dark, w / 2 - 0.35, 0, 0));
    const per = Math.floor((f.seats || 6) / 2);
    for (let i = 0; i < per; i++) {
      const x = -w / 2 + (w / per) * (i + 0.5);
      for (const sz of [-1, 1]) {
        const ch = builders.chair(M, 0.46, 0.46);
        ch.position.set(x, 0, sz * (d / 2 + 0.3));
        ch.rotation.y = sz > 0 ? Math.PI : 0;
        g.add(ch);
      }
    }
    g.add(C(0.07, 0.05, 0.26, M.ceramic, 0, 0.77, 0, 14));
    return g;
  },
  sideboard(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.6, d, M.walnut, 0, 0.18, 0));
    legs(g, w, d, 0.18, M.dark, 0.06, 0.02);
    g.add(B(0.9, 0.6, 0.03, M.fabric, 0, 1.25, -d / 2 + 0.03)); // quadro
    g.add(C(0.1, 0.07, 0.35, M.pot, w / 3, 0.78, 0, 14));
    return g;
  },
  pendant(M, w) {
    const g = new THREE.Group();
    const n = 3;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5);
      g.add(C(0.006, 0.006, 0.85, M.dark, x, 1.95, 0, 4));
      g.add(C(0.05, 0.17, 0.2, M.lampShade, x, 1.78, 0, 18));
    }
    g.userData.noShadow = true;
    return g;
  },
  counter(M, w, d, f) {
    const g = new THREE.Group();
    g.add(B(w, 0.86, d, M.lacquer, 0, 0.04, 0));
    g.add(B(w, 0.04, d + 0.02, M.stoneTop, 0, 0.9, 0.01));
    g.add(B(w, 0.04, d - 0.04, M.dark, 0, 0, 0)); // rodapé
    for (let i = 1; i < Math.round(w / 0.6); i++) g.add(B(0.01, 0.8, 0.01, M.fabric, -w / 2 + i * 0.6, 0.06, d / 2 + 0.003, false));
    if (f.sink) {
      g.add(B(0.6, 0.02, 0.4, M.steel, 0, 0.93, 0.05));
      g.add(C(0.015, 0.015, 0.3, M.steel, 0, 0.94, -d / 2 + 0.1, 8));
    }
    // armários superiores com nicho
    g.add(B(w * 0.42, 0.7, 0.35, M.oak, -w * 0.27, 1.55, -d / 2 + 0.175));
    g.add(B(w * 0.42, 0.7, 0.35, M.oak, w * 0.27, 1.55, -d / 2 + 0.175));
    return g;
  },
  fridge(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 1.9, d, M.steel, 0, 0, 0));
    g.add(B(0.02, 1.6, 0.03, M.dark, 0, 0.2, d / 2 + 0.01, false));
    g.add(B(0.03, 0.5, 0.04, M.dark, -0.05, 1.0, d / 2 + 0.03, false));
    g.add(B(0.03, 0.5, 0.04, M.dark, 0.05, 1.0, d / 2 + 0.03, false));
    return g;
  },
  island(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w - 0.3, 0.86, d - 0.3, M.walnut, 0, 0.04, -0.1));
    g.add(B(w, 0.05, d, M.stoneTop, 0, 0.9, 0));
    g.add(B(0.6, 0.012, 0.5, M.screen, 0, 0.95, -0.1)); // cooktop
    return g;
  },
  stool(M, w) {
    const g = new THREE.Group();
    g.add(C(w / 2, w / 2, 0.06, M.walnut, 0, 0.68, 0, 16));
    g.add(C(0.02, 0.02, 0.68, M.dark, 0, 0, 0, 6));
    g.add(C(0.18, 0.2, 0.02, M.dark, 0, 0, 0, 16));
    return g;
  },
  washer(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.85, d, M.lacquer, 0, 0, 0));
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), M.screen);
    door.rotation.x = Math.PI / 2;
    door.position.set(0, 0.45, d / 2 + 0.01);
    g.add(door);
    return g;
  },
  tank(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.3, d, M.ceramic, 0, 0.6, 0));
    g.add(B(0.1, 0.6, 0.1, M.ceramic, 0, 0, 0));
    g.add(B(w + 0.3, 0.6, 0.3, M.lacquer, 0, 1.4, -d / 2 + 0.15));
    return g;
  },
  grill(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.88, d, M.dark, 0, 0, 0));
    g.add(B(w, 0.05, d + 0.04, M.stoneTop, 0, 0.88, 0.02));
    g.add(B(0.9, 1.9, d, M.dark, -w / 2 + 0.45, 0.93, -0.05)); // churrasqueira
    g.add(B(0.6, 0.5, 0.05, M.screen, -w / 2 + 0.45, 1.05, d / 2 - 0.05));
    g.add(B(0.5, 0.02, 0.35, M.steel, w / 4, 0.93, 0.05));
    return g;
  },
  bench(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.06, d, M.walnut, 0, 0.42, 0));
    g.add(B(0.08, 0.42, d - 0.06, M.dark, -w / 2 + 0.15, 0, 0));
    g.add(B(0.08, 0.42, d - 0.06, M.dark, w / 2 - 0.15, 0, 0));
    return g;
  },
  planter(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.5, d, M.column, 0, 0, 0));
    for (let i = 0; i < 4; i++) g.add(S(0.28, i % 2 ? M.plantDark : M.plant, -w / 2 + 0.25 + i * (w - 0.5) / 3, 0.7, 0, 1, 1.1, 0.8, 0));
    return g;
  },
  car(M, w, d, f) {
    const g = new THREE.Group();
    const paint = M.car(f.color ?? 0x8899aa);
    g.add(B(w, 0.6, d, paint, 0, 0.3, 0));
    const cabin = B(w - 0.18, 0.5, d * 0.5, M.screen, 0, 0.9, -0.15);
    g.add(cabin);
    g.add(B(w - 0.12, 0.06, d * 0.48, paint, 0, 1.38, -0.15));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 18), M.tire);
        t.rotation.z = Math.PI / 2;
        t.position.set(sx * (w / 2 - 0.08), 0.33, sz * (d / 2 - 0.8));
        t.castShadow = true;
        g.add(t);
      }
    }
    g.add(B(w - 0.4, 0.1, 0.04, M.lampShade, 0, 0.62, d / 2));
    return g;
  },
  lounger(M, w, d) {
    const g = new THREE.Group();
    g.add(B(w, 0.08, d * 0.7, M.linen, 0, 0.3, d * 0.15));
    const back = B(w, 0.08, d * 0.35, M.linen, 0, 0, 0);
    back.position.set(0, 0.52, -d / 2 + 0.2);
    back.rotation.x = 0.7;
    g.add(back);
    g.add(B(w, 0.3, 0.05, M.walnut, 0, 0, d / 2 - 0.1));
    g.add(B(w, 0.3, 0.05, M.walnut, 0, 0, -d / 2 + 0.3));
    return g;
  },
  umbrella(M, w) {
    const g = new THREE.Group();
    g.add(C(0.25, 0.25, 0.06, M.dark, 0, 0, 0, 16));
    g.add(C(0.025, 0.025, 2.3, M.walnut, 0, 0, 0, 8));
    const top = new THREE.Mesh(new THREE.ConeGeometry(w / 2, 0.45, 10, 1, true), M.linen);
    top.position.y = 2.35;
    top.castShadow = true;
    g.add(top);
    return g;
  },
  art(M, w, d, f) {
    const g = new THREE.Group();
    const h = f.h || 0.8;
    g.add(B(w, h, 0.04, M.walnut, 0, f.y || 1.35, 0));
    const canvas = B(w - 0.08, h - 0.08, 0.02, M.rug(f.color ?? 0xb8a58a), 0, (f.y || 1.35) + 0.04, 0.02, false);
    g.add(canvas);
    return g;
  },
  curtain(M, w) {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) g.add(B(w / 4 + 0.02, 2.55, 0.06, M.linen, -w / 2 + w / 8 + (i * w) / 4, 0.03, (i % 2) * 0.05, false));
    g.add(B(w + 0.2, 0.03, 0.03, M.dark, 0, 2.62, 0, false));
    return g;
  },
  rug(M, w, d, f) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), M.rug(f.color ?? 0xd9cdb7));
    m.position.y = 0.04;
    m.receiveShadow = true;
    const g = new THREE.Group();
    g.add(m);
    return g;
  },
};

export function buildFurniture(M) {
  const group = new THREE.Group();
  group.name = 'moveis';
  for (const f of furniture) {
    const fn = builders[f.type];
    if (!fn) continue;
    const [w, d] = furnDims(f);
    const piece = fn(M, w, d, f);
    piece.position.set(f.x, f.type === 'rug' ? 0 : 0.03, f.z);
    piece.rotation.y = ((f.rot || 0) * Math.PI) / 180;
    if (piece.userData.noShadow) piece.traverse((o) => { o.castShadow = false; });
    group.add(piece);
  }
  return group;
}

/** Paisagismo do lote: oliveiras (como no vídeo) e arbustos. */
export function buildLandscape(M) {
  const group = new THREE.Group();
  group.name = 'paisagismo';
  const { trunk, crown } = oliveGeometries();
  for (const [x, z, s] of trees) {
    const t = new THREE.Mesh(trunk, M.oliveTrunk);
    const c = new THREE.Mesh(crown, Math.abs(x * 3 + z) % 2 > 1 ? M.olive : M.oliveDark);
    for (const m of [t, c]) {
      m.position.set(x, 0, z);
      m.scale.setScalar(s * 1.1);
      m.rotation.y = x * 1.7 + z;
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }
  const shrubGeo = new THREE.IcosahedronGeometry(0.55, 1);
  for (const [x, z] of shrubs) {
    const m = new THREE.Mesh(shrubGeo, Math.abs(x * 7 + z) % 2 > 1 ? M.plant : M.plantDark);
    m.position.set(x, 0.4, z);
    m.scale.set(1, 0.8, 1);
    m.castShadow = true;
    group.add(m);
  }
  return group;
}
