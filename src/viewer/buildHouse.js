import * as THREE from 'three';
import { meterBoxUV, meterPlaneUV } from './uv.js';
import {
  walls, roomsInfo, roofs, columns, pool, deck, driveway, walkway, LOT, WALL_HEIGHT, furniture, furnDims,
} from '../plan/house.js';
import { wallPieces, along } from '../plan/geometry.js';

const FLOOR_Y = {
  wood: 0.03, tile: 0.03, porcelain: 0.03, stone: 0.025, concrete: 0.02, deck: 0.06, grass: 0.0,
};

/** Polígono (x, z) → ShapeGeometry deitada no plano XZ (UV em metros). */
export function shapeFromPoly(poly, holes = []) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const rectPoly = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];

function box(w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(meterBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function buildHouse(M) {
  const root = new THREE.Group();
  root.name = 'casa';
  const colliders = []; // AABBs {x0,z0,x1,z1}
  const floors = [];
  const glass = [];

  /* ---------------- Entorno ---------------- */
  const site = new THREE.Group();
  site.name = 'entorno';
  root.add(site);

  // Terreno do entorno (terra e olival) com recorte do lote: a piscina é rebaixada e não pode ficar coberta
  const big = [[-330, -330], [346, -330], [346, 334], [-330, 334]];
  const outer = new THREE.Mesh(shapeFromPoly(big, [rectPoly(LOT).reverse()]), M.ground);
  outer.position.y = -0.02;
  outer.receiveShadow = true;
  site.add(outer);

  // Gramado do lote, com recorte da piscina
  const poolHole = rectPoly(pool).reverse();
  const lawn = new THREE.Mesh(shapeFromPoly(rectPoly(LOT), [poolHole]), M.floor.grass);
  lawn.position.y = 0;
  lawn.receiveShadow = true;
  site.add(lawn);

  // Deck com recorte da piscina
  const deckMesh = new THREE.Mesh(shapeFromPoly(rectPoly(deck), [poolHole]), M.floor.deck);
  deckMesh.position.y = FLOOR_Y.deck;
  deckMesh.receiveShadow = true;
  site.add(deckMesh);
  // borda do deck
  site.add(box(deck.x1 - deck.x0, 0.06, 0.04, M.walnut, (deck.x0 + deck.x1) / 2, 0.03, deck.z0, { cast: false }));
  site.add(box(deck.x1 - deck.x0, 0.06, 0.04, M.walnut, (deck.x0 + deck.x1) / 2, 0.03, deck.z1, { cast: false }));

  // Piscina: paredes, fundo e água
  const pw = pool.x1 - pool.x0;
  const pd = pool.z1 - pool.z0;
  const pcx = (pool.x0 + pool.x1) / 2;
  const pcz = (pool.z0 + pool.z1) / 2;
  const poolGroup = new THREE.Group();
  poolGroup.add(box(pw, 0.05, pd, M.poolTile, pcx, -pool.depth, pcz, { cast: false }));
  const wallH = pool.depth + 0.06;
  poolGroup.add(box(pw, wallH, 0.05, M.poolTile, pcx, -pool.depth / 2 + 0.03, pool.z0, { cast: false }));
  poolGroup.add(box(pw, wallH, 0.05, M.poolTile, pcx, -pool.depth / 2 + 0.03, pool.z1, { cast: false }));
  poolGroup.add(box(0.05, wallH, pd, M.poolTile, pool.x0, -pool.depth / 2 + 0.03, pcz, { cast: false }));
  poolGroup.add(box(0.05, wallH, pd, M.poolTile, pool.x1, -pool.depth / 2 + 0.03, pcz, { cast: false }));
  // borda de pedra
  const edge = M.coping;
  poolGroup.add(box(pw + 0.6, 0.06, 0.3, edge, pcx, 0.08, pool.z0 - 0.15));
  poolGroup.add(box(pw + 0.6, 0.06, 0.3, edge, pcx, 0.08, pool.z1 + 0.15));
  poolGroup.add(box(0.3, 0.06, pd, edge, pool.x0 - 0.15, 0.08, pcz));
  poolGroup.add(box(0.3, 0.06, pd, edge, pool.x1 + 0.15, 0.08, pcz));
  // degraus da prainha
  for (let i = 0; i < 3; i++) {
    poolGroup.add(box(1.6, 0.04, 0.35, M.poolTile, pool.x0 + 0.85, -0.3 - i * 0.35, pool.z1 - 0.2 - i * 0.35, { cast: false }));
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), M.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(pcx, -0.12, pcz);
  water.name = 'agua';
  poolGroup.add(water);
  site.add(poolGroup);
  colliders.push({ x0: pool.x0 - 0.1, z0: pool.z0 - 0.1, x1: pool.x1 + 0.1, z1: pool.z1 + 0.1 });

  // Luz da piscina (noite)
  const poolLight = new THREE.PointLight(0x58c8ff, 0, 9, 2);
  poolLight.position.set(pcx, -0.6, pcz);

  // Pisos externos complementares
  const drive = new THREE.Mesh(shapeFromPoly(rectPoly(driveway)), M.floor.concrete);
  drive.position.y = 0.015;
  drive.receiveShadow = true;
  site.add(drive);
  const walk = new THREE.Mesh(shapeFromPoly(rectPoly(walkway)), M.floor.stone);
  walk.position.y = 0.02;
  walk.receiveShadow = true;
  site.add(walk);

  // Estrada rural em frente ao lote (o entorno completo está em surroundings.js)
  const shoulder = box(120, 0.06, 1.6, M.floor.stone, 8, 0.03, LOT.z1 + 0.8, { cast: false });
  site.add(shoulder);
  const street = new THREE.Mesh(meterPlaneUV(new THREE.PlaneGeometry(400, 7), 400, 7), M.road);
  street.rotation.x = -Math.PI / 2;
  street.position.set(8, 0.01, LOT.z1 + 1.6 + 3.5);
  street.receiveShadow = true;
  site.add(street);

  // Muros brancos nas divisas (como na vila do vídeo) e mureta frontal
  const wallH2 = 1.3;
  const sideLen = LOT.z1 - LOT.z0;
  site.add(box(0.25, wallH2, sideLen, M.neighborWall, LOT.x0 + 0.12, wallH2 / 2, (LOT.z0 + LOT.z1) / 2));
  site.add(box(0.25, wallH2, sideLen, M.neighborWall, LOT.x1 - 0.12, wallH2 / 2, (LOT.z0 + LOT.z1) / 2));
  site.add(box(LOT.x1 - LOT.x0, wallH2, 0.25, M.neighborWall, (LOT.x0 + LOT.x1) / 2, wallH2 / 2, LOT.z0 + 0.12));
  for (const x of [LOT.x0 + 0.12, LOT.x1 - 0.12]) site.add(box(0.34, 0.05, sideLen, M.coping, x, wallH2, (LOT.z0 + LOT.z1) / 2, { cast: false }));
  site.add(box(LOT.x1 - LOT.x0, 0.05, 0.34, M.coping, (LOT.x0 + LOT.x1) / 2, wallH2, LOT.z0 + 0.12, { cast: false }));
  colliders.push({ x0: LOT.x0 - 1, z0: LOT.z0 - 1, x1: LOT.x0 + 0.3, z1: LOT.z1 });
  colliders.push({ x0: LOT.x1 - 0.3, z0: LOT.z0 - 1, x1: LOT.x1 + 1, z1: LOT.z1 });
  colliders.push({ x0: LOT.x0, z0: LOT.z0 - 1, x1: LOT.x1, z1: LOT.z0 + 0.3 });
  const front = [[LOT.x0, driveway.x0], [driveway.x1, walkway.x0], [walkway.x1, LOT.x1]];
  for (const [a, b] of front) {
    if (b - a < 0.1) continue;
    site.add(box(b - a, 0.9, 0.25, M.drystone, (a + b) / 2, 0.45, LOT.z1 - 0.12));
    colliders.push({ x0: a, z0: LOT.z1 - 0.3, x1: b, z1: LOT.z1 + 0.05 });
  }
  // limites do passeio: dá para sair pelo portão e andar pela estrada
  colliders.push({ x0: -60, z0: LOT.z1 + 8.8, x1: 76, z1: LOT.z1 + 10 });
  colliders.push({ x0: -61, z0: LOT.z1, x1: -60, z1: LOT.z1 + 10 });
  colliders.push({ x0: 76, z0: LOT.z1, x1: 77, z1: LOT.z1 + 10 });
  colliders.push({ x0: -60, z0: LOT.z1 - 0.05, x1: LOT.x0, z1: LOT.z1 + 0.3 });
  colliders.push({ x0: LOT.x1, z0: LOT.z1 - 0.05, x1: 76, z1: LOT.z1 + 0.3 });

  /* ---------------- Pisos dos cômodos ---------------- */
  for (const r of roomsInfo) {
    if (r.id === 'jardim') continue;
    const mesh = new THREE.Mesh(shapeFromPoly(r.poly), M.floor[r.floor] || M.floor.wood);
    mesh.position.y = FLOOR_Y[r.floor] ?? 0.03;
    mesh.receiveShadow = true;
    mesh.userData.roomId = r.id;
    floors.push(mesh);
    root.add(mesh);
  }
  // Contrapiso sob a casa (evita frestas entre cômodos)
  const base = box(16.2, 0.05, 10.2, M.slab, 8, 0.0, 5, { cast: false });
  root.add(base);

  /* ---------------- Paredes, portas e janelas ---------------- */
  const wallGroup = new THREE.Group();
  wallGroup.name = 'paredes';
  root.add(wallGroup);

  for (const w of walls) {
    const { frame: f, pieces, openings } = wallPieces(w, WALL_HEIGHT);
    const rotY = -f.angle;
    for (const p of pieces) {
      const len = p.s1 - p.s0;
      if (len <= 0.001) continue;
      const h = p.y1 - p.y0;
      const [cx, cz] = along(f, (p.s0 + p.s1) / 2);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, h, w.t), M.wallFaces);
      mesh.position.set(cx, p.y0 + h / 2, cz);
      mesh.rotation.y = rotY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      wallGroup.add(mesh);
      if (p.kind === 'solid' || p.kind === 'sill') {
        const [ax, az] = along(f, p.s0);
        const [bx, bz] = along(f, p.s1);
        const ht = w.t / 2;
        colliders.push({
          x0: Math.min(ax, bx) - (f.nx ? ht : 0), x1: Math.max(ax, bx) + (f.nx ? ht : 0),
          z0: Math.min(az, bz) - (f.nz ? ht : 0), z1: Math.max(az, bz) + (f.nz ? ht : 0),
        });
      }
    }

    for (const op of openings) {
      const mid = op.at + op.w / 2;
      const [cx, cz] = along(f, mid);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      wallGroup.add(g);
      const fr = 0.05;

      if (op.type === 'window' || op.type === 'slider') {
        const y0 = op.sill;
        const h = op.h;
        // caixilho
        g.add(box(op.w, fr, w.t * 0.9, M.frame, 0, y0 + fr / 2, 0, { cast: false }));
        g.add(box(op.w, fr, w.t * 0.9, M.frame, 0, y0 + h - fr / 2, 0, { cast: false }));
        g.add(box(fr, h, w.t * 0.9, M.frame, -op.w / 2 + fr / 2, y0 + h / 2, 0, { cast: false }));
        g.add(box(fr, h, w.t * 0.9, M.frame, op.w / 2 - fr / 2, y0 + h / 2, 0, { cast: false }));
        if (op.type === 'slider') {
          // duas folhas de vidro deslizantes, uma meio aberta
          const leafW = op.w / 2 + 0.04;
          const leaf = (x, zOff) => {
            const lg = new THREE.Group();
            lg.position.set(x, 0, zOff);
            const gl = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.06, h - 0.1, 0.012), M.glass);
            gl.position.y = y0 + h / 2;
            glass.push(gl);
            lg.add(gl);
            lg.add(box(0.04, h - 0.06, 0.04, M.frame, -leafW / 2 + 0.02, y0 + h / 2, 0, { cast: false }));
            lg.add(box(0.04, h - 0.06, 0.04, M.frame, leafW / 2 - 0.02, y0 + h / 2, 0, { cast: false }));
            g.add(lg);
          };
          leaf(-op.w / 4 + 0.02, -0.035);
          leaf(op.w / 4 - 0.02 - op.w * 0.22, 0.035); // aberta ~45%
        } else {
          const gl = new THREE.Mesh(new THREE.BoxGeometry(op.w - fr * 2, h - fr * 2, 0.012), M.glass);
          gl.position.y = y0 + h / 2;
          glass.push(gl);
          g.add(gl);
          if (op.w > 1.4) g.add(box(0.035, h, 0.04, M.frame, 0, y0 + h / 2, 0, { cast: false }));
          // peitoril
          if (op.sill > 0) g.add(box(op.w + 0.06, 0.03, w.t + 0.08, M.stoneTop, 0, op.sill, 0, { cast: false }));
        }
      } else {
        // Porta (folha aberta a ~80°)
        const side = op.side || 1;
        const isPivot = op.type === 'pivot';
        const leafW = isPivot ? op.w - 0.02 : op.w - 0.04;
        const hingeS = isPivot ? 0.25 : 0.02;
        const hinge = new THREE.Group();
        // dobradiça no início da abertura, na face do lado para onde a porta abre
        // (no espaço local da parede, +z = normal esquerda do sentido a→b)
        hinge.position.set(-op.w / 2 + hingeS, 0, side * (w.t / 2));
        const leaf = box(leafW, op.h - 0.02, 0.045, isPivot ? M.pivotWood : M.doorWood,
          leafW / 2 - (isPivot ? 0.25 : 0), (op.h - 0.02) / 2, 0);
        hinge.add(leaf);
        // puxador
        const handle = box(0.03, isPivot ? 1.2 : 0.14, 0.06, M.steel, leafW - (isPivot ? 0.25 : 0) - 0.08, isPivot ? 1.1 : 1.0, 0.045, { cast: false });
        hinge.add(handle);
        hinge.rotation.y = -side * (80 * Math.PI) / 180;
        g.add(hinge);
        // batentes
        g.add(box(0.04, op.h, w.t + 0.02, M.lacquer, -op.w / 2 + 0.02, op.h / 2, 0, { cast: false }));
        g.add(box(0.04, op.h, w.t + 0.02, M.lacquer, op.w / 2 - 0.02, op.h / 2, 0, { cast: false }));
      }
    }
  }

  // Ripado de madeira na fachada (destaque da entrada)
  const slats = new THREE.Group();
  for (let x = 14.15; x < 15.95; x += 0.14) {
    slats.add(box(0.06, WALL_HEIGHT - 0.1, 0.06, M.walnut, x, (WALL_HEIGHT - 0.1) / 2, 10.14, { receive: false }));
  }
  wallGroup.add(slats);

  /* ---------------- Pilares, lajes e pergolado ---------------- */
  for (const [x, z] of columns) {
    const h = z > 15 ? 2.7 : WALL_HEIGHT;
    wallGroup.add(box(0.2, h, 0.2, z < 0 ? M.pergolaWhite : M.column, x, h / 2, z));
    colliders.push({ x0: x - 0.12, z0: z - 0.12, x1: x + 0.12, z1: z + 0.12 });
  }

  const roof = new THREE.Group();
  roof.name = 'telhado';
  for (const r of roofs) {
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    if (r.kind === 'pergola') {
      for (let x = r.x0 + 0.1; x <= r.x1; x += 0.45) wallGroup.add(box(0.08, 0.2, d, M.pergola, x, r.y, (r.z0 + r.z1) / 2));
      wallGroup.add(box(w, 0.25, 0.15, M.pergola, (r.x0 + r.x1) / 2, r.y - 0.15, r.z1 - 0.2));
    } else if (r.kind === 'pergola-white') {
      // pergolado branco de lâminas (sempre visível, como no vídeo)
      for (let z = r.z0 + 0.15; z <= r.z1 - 0.1; z += 0.32) wallGroup.add(box(w, 0.22, 0.07, M.pergolaWhite, (r.x0 + r.x1) / 2, r.y, z, { receive: false }));
      wallGroup.add(box(w, 0.3, 0.14, M.pergolaWhite, (r.x0 + r.x1) / 2, r.y - 0.1, r.z0));
      wallGroup.add(box(0.14, 0.3, d, M.pergolaWhite, r.x0, r.y - 0.1, (r.z0 + r.z1) / 2));
      wallGroup.add(box(0.14, 0.3, d, M.pergolaWhite, r.x1 - 0.1, r.y - 0.1, (r.z0 + r.z1) / 2));
    } else {
      const slab = box(w, r.t, d, [M.slabEdge, M.slabEdge, M.slab, M.slab, M.slabEdge, M.slabEdge], (r.x0 + r.x1) / 2, r.y + r.t / 2, (r.z0 + r.z1) / 2);
      roof.add(slab);
    }
  }
  // Placas solares sobre a laje principal
  const solar = new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.25, metalness: 0.6 });
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      const p = box(1.0, 0.04, 1.7, solar, 1.2 + i * 1.15, WALL_HEIGHT + 0.36, 1.3 + j * 1.85, { receive: false });
      p.rotation.x = -0.18;
      roof.add(p);
    }
  }
  root.add(roof);

  /* ---------------- Luzes noturnas ---------------- */
  const nightLights = new THREE.Group();
  nightLights.name = 'luzes';
  for (const r of roomsInfo) {
    if (r.id === 'jardim' || r.id === 'circulacao' || r.id === 'closet') continue;
    const [x, z] = r.center;
    const big = r.area > 15;
    const l = new THREE.PointLight(0xffc98f, big ? 9 : 5, big ? 9 : 6, 1.6);
    l.position.set(x, 2.55, z);
    nightLights.add(l);
  }
  nightLights.add(poolLight);
  // balizadores do jardim
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const bollards = [[12.2, 14], [13.8, 14], [12.2, 16.5], [13.8, 16.5], [7.2, -4.4], [16, -4.4], [7.2, -12.4], [16, -12.4]];
  for (const [x, z] of bollards) {
    const b = box(0.12, 0.5, 0.12, bollardMat, x, 0.25, z, { receive: false });
    site.add(b);
  }

  return {
    root, roof, floors, colliders, glass, nightLights, poolLight, water, bollardMat,
  };
}

/** Colisores de móveis grandes (AABB do retângulo girado). */
export function furnitureColliders() {
  const solid = new Set(['bed', 'sofa', 'dining', 'island', 'counter', 'wardrobe', 'car', 'tvpanel', 'dresser',
    'sideboard', 'fridge', 'washer', 'tank', 'grill', 'vanity', 'desk', 'console', 'bench', 'planter', 'lounger', 'shower', 'toilet', 'coffeetable', 'armchair']);
  const out = [];
  for (const f of furniture) {
    if (!solid.has(f.type)) continue;
    let [w, d] = furnDims(f);
    if (f.type === 'dining') d += 1.0; // cadeiras
    const a = ((f.rot || 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    const hw = (w * c + d * s) / 2;
    const hd = (w * s + d * c) / 2;
    out.push({ x0: f.x - hw, x1: f.x + hw, z0: f.z - hd, z1: f.z + hd });
  }
  return out;
}
