import * as THREE from 'three';

/* ----------------------------------------------------------------
   Texturas procedurais (canvas): nenhuma imagem externa é usada.
   Cada textura cobre "size" metros; a UV das formas já está em metros.
   ---------------------------------------------------------------- */

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvasTexture(px, draw, { size = 1, anisotropy = 8 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  const g = cv.getContext('2d');
  draw(g, px);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / size, 1 / size);
  tex.anisotropy = anisotropy;
  return tex;
}

function noise(g, px, amount, seed, alpha = 0.06) {
  const r = rng(seed);
  for (let i = 0; i < amount; i++) {
    const v = r() > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    g.fillRect(r() * px, r() * px, 1 + r() * 2, 1 + r() * 2);
  }
}

function woodPlanks(g, px, { base = [196, 158, 112], rows = 8, seed = 3 } = {}) {
  const r = rng(seed);
  const h = px / rows;
  for (let i = 0; i < rows; i++) {
    const offset = r() * px;
    let x = -offset;
    while (x < px) {
      const len = px * (0.45 + r() * 0.55);
      const k = 0.86 + r() * 0.22;
      g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`;
      g.fillRect(x, i * h, len, h);
      // veios
      g.strokeStyle = `rgba(90,60,30,${0.08 + r() * 0.08})`;
      g.lineWidth = 1;
      for (let j = 0; j < 6; j++) {
        const y = i * h + r() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 6, x + len * 0.6, y + (r() - 0.5) * 6, x + len, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(60,40,20,.35)';
      g.fillRect(x, i * h, 1.5, h);
      x += len;
    }
    g.fillStyle = 'rgba(60,40,20,.28)';
    g.fillRect(0, i * h, px, 1.5);
  }
  noise(g, px, 6000, seed + 1, 0.05);
}

function tiles(g, px, { base = '#eceeed', grout = '#cfd4d2', n = 2, vary = 6, seed = 5 } = {}) {
  const r = rng(seed);
  g.fillStyle = grout;
  g.fillRect(0, 0, px, px);
  const s = px / n;
  const gap = Math.max(2, px / 256);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      g.fillStyle = base;
      g.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap);
      g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${(r() * vary) / 255})`;
      g.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap);
    }
  }
  noise(g, px, 3000, seed + 2, 0.04);
}

function grass(g, px, seed = 9) {
  const r = rng(seed);
  g.fillStyle = '#6f8f4e';
  g.fillRect(0, 0, px, px);
  for (let i = 0; i < 9000; i++) {
    const k = r();
    g.fillStyle = k > 0.6 ? 'rgba(140,170,90,.35)' : k > 0.3 ? 'rgba(80,110,55,.35)' : 'rgba(160,180,110,.25)';
    g.fillRect(r() * px, r() * px, 1 + r() * 2.5, 2 + r() * 4);
  }
}

function concrete(g, px, base = '#c9c6bf', seed = 11) {
  g.fillStyle = base;
  g.fillRect(0, 0, px, px);
  noise(g, px, 14000, seed, 0.09);
}

/* ---------------------------------------------------------------- */

export function createMaterials(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const opt = (size) => ({ size, anisotropy: aniso });

  const tex = {
    wood: canvasTexture(512, (g, px) => woodPlanks(g, px), opt(2.4)),
    deck: canvasTexture(512, (g, px) => woodPlanks(g, px, { base: [118, 70, 48], rows: 10, seed: 21 }), opt(2.2)),
    tile: canvasTexture(256, (g, px) => tiles(g, px, { base: '#e9eceb', grout: '#c4cac7', n: 4 }), opt(1.2)),
    porcelain: canvasTexture(256, (g, px) => tiles(g, px, { base: '#e6e1d8', grout: '#d6d0c4', n: 2, vary: 10, seed: 8 }), opt(1.2)),
    stone: canvasTexture(256, (g, px) => tiles(g, px, { base: '#bdb8ad', grout: '#9b968b', n: 3, vary: 34, seed: 14 }), opt(1.4)),
    soil: canvasTexture(512, (g, px) => {
      concrete(g, px, '#8a6b52', 41);
      const r = rng(42);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = r() > 0.4 ? 'rgba(118,128,72,.42)' : 'rgba(60,40,25,.22)';
        g.fillRect(r() * px, r() * px, 1 + r() * 4, 1 + r() * 3);
      }
    }, opt(6)),
    road: canvasTexture(256, (g, px) => concrete(g, px, '#cbbd9f', 51), opt(4)),
    asphalt: canvasTexture(256, (g, px) => concrete(g, px, '#55565a', 71), opt(3)),
    drystone: canvasTexture(256, (g, px) => {
      g.fillStyle = '#8f877a';
      g.fillRect(0, 0, px, px);
      const r = rng(61);
      for (let i = 0; i < 260; i++) {
        const v = 150 + r() * 70;
        g.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
        g.beginPath();
        g.ellipse(r() * px, r() * px, 8 + r() * 16, 5 + r() * 9, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }, opt(1.6)),
    grass: canvasTexture(512, (g, px) => grass(g, px), opt(4)),
    concrete: canvasTexture(256, (g, px) => concrete(g, px), opt(3)),
    poolTile: canvasTexture(128, (g, px) => tiles(g, px, { base: '#7fc4d8', grout: '#e8f4f7', n: 4, vary: 14, seed: 30 }), opt(0.6)),
    water: canvasTexture(256, (g, px) => {
      g.fillStyle = '#2f8fb8';
      g.fillRect(0, 0, px, px);
      const r = rng(77);
      g.strokeStyle = 'rgba(210,240,255,.22)';
      for (let i = 0; i < 70; i++) {
        g.lineWidth = 1 + r() * 2;
        g.beginPath();
        const x = r() * px;
        const y = r() * px;
        g.ellipse(x, y, 8 + r() * 26, 4 + r() * 12, r() * Math.PI, 0, Math.PI * 2);
        g.stroke();
      }
    }, opt(2.5)),
  };

  const std = (o) => new THREE.MeshStandardMaterial(o);

  const m = {
    floor: {
      wood: std({ map: tex.wood, roughness: 0.62 }),
      deck: std({ map: tex.deck, roughness: 0.8 }),
      tile: std({ map: tex.tile, roughness: 0.35 }),
      porcelain: std({ map: tex.porcelain, roughness: 0.3 }),
      stone: std({ map: tex.stone, roughness: 0.85 }),
      concrete: std({ map: tex.concrete, roughness: 0.9 }),
      grass: std({ map: tex.grass, roughness: 1 }),
    },
    wall: std({ color: 0xf3efe7, roughness: 0.92, envMapIntensity: 0.35 }),
    wallCap: std({ color: 0x2b322d, roughness: 0.8 }),
    wallAccent: std({ map: tex.wood, color: 0xb89a74, roughness: 0.7 }),
    slab: std({ color: 0xf1ede6, roughness: 0.9, emissive: 0x3b3934, emissiveIntensity: 0.6 }),
    slabEdge: std({ color: 0x3a3f3b, roughness: 0.7 }),
    ceiling: std({ color: 0xf4f1ea, roughness: 1, emissive: 0xe9e5dc, emissiveIntensity: 0.32, envMapIntensity: 0.15 }),
    frame: std({ color: 0x2a2e2d, roughness: 0.45, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xa8c7d6, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.22, depthWrite: false,
      emissive: 0x000000,
    }),
    doorWood: std({ map: tex.wood, color: 0x9c7450, roughness: 0.6 }),
    pivotWood: std({ map: tex.wood, color: 0x6e4b30, roughness: 0.55 }),
    pergola: std({ color: 0x6b513a, roughness: 0.7 }),
    column: std({ color: 0x2b302d, roughness: 0.6 }),
    ground: std({ map: tex.soil, roughness: 1 }),
    soil: std({ map: tex.soil, roughness: 1 }),
    road: std({ map: tex.road, roughness: 1 }),
    asphalt: std({ map: tex.asphalt, roughness: 0.92 }),
    drystone: std({ map: tex.drystone, roughness: 1 }),
    coping: std({ color: 0xeeebe4, roughness: 0.7 }),
    pergolaWhite: std({ color: 0xf4f2ee, roughness: 0.6 }),
    olive: std({ color: 0x77885a, roughness: 1, flatShading: true }),
    oliveDark: std({ color: 0x5c6e45, roughness: 1, flatShading: true }),
    oliveTrunk: std({ color: 0x5a4a3c, roughness: 1 }),
    neighborWall: std({ color: 0xf2efe8, roughness: 0.95 }),
    neighborGlass: std({ color: 0x3a4a52, roughness: 0.08, metalness: 0.65 }),
    hill: std({ color: 0x6f8257, roughness: 1 }),
    hillFar: std({ color: 0x7d8f86, roughness: 1 }),
    cloud: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xf4f7fb, emissiveIntensity: 0.5, fog: false, transparent: true, opacity: 0.94, depthWrite: false }),
    street: std({ map: tex.concrete, color: 0x6a6a66, roughness: 0.95 }),
    sidewalk: std({ map: tex.concrete, color: 0xd7d3cb, roughness: 0.95 }),
    hedge: std({ color: 0x4f6b3c, roughness: 1 }),
    poolTile: std({ map: tex.poolTile, roughness: 0.3 }),
    water: new THREE.MeshStandardMaterial({
      map: tex.water, color: 0x9fdcf0, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86,
      emissive: 0x0a3d52, emissiveIntensity: 0.25,
    }),
    // mobiliário
    fabric: std({ color: 0xd9cdb7, roughness: 0.95 }),
    fabricDark: std({ color: 0x5d6a5f, roughness: 0.95 }),
    fabricRust: std({ color: 0xb2704f, roughness: 0.95 }),
    linen: std({ color: 0xf4f1ea, roughness: 0.95 }),
    oak: std({ map: tex.wood, color: 0xd9b48a, roughness: 0.6 }),
    walnut: std({ map: tex.wood, color: 0x8a5d3d, roughness: 0.55 }),
    lacquer: std({ color: 0xf2efe9, roughness: 0.4 }),
    dark: std({ color: 0x2f3431, roughness: 0.5 }),
    metal: std({ color: 0xb8bcbd, roughness: 0.3, metalness: 0.85 }),
    steel: std({ color: 0xd9dcdd, roughness: 0.25, metalness: 0.9 }),
    stoneTop: std({ color: 0xe8e4dc, roughness: 0.25 }),
    ceramic: std({ color: 0xffffff, roughness: 0.15 }),
    plant: std({ color: 0x5a7d4a, roughness: 0.9 }),
    plantDark: std({ color: 0x3f5f36, roughness: 0.9 }),
    trunk: std({ color: 0x6b5139, roughness: 1 }),
    pot: std({ color: 0xb87a57, roughness: 0.85 }),
    screen: std({ color: 0x111414, roughness: 0.2, metalness: 0.3 }),
    lampShade: std({ color: 0xf6e7c8, roughness: 0.8, emissive: 0xffc77a, emissiveIntensity: 0 }),
    rugs: new Map(),
    cars: new Map(),
    tire: std({ color: 0x1b1c1d, roughness: 0.9 }),
    highlight: new THREE.MeshBasicMaterial({ color: 0xc9a56c, transparent: true, opacity: 0.32, depthWrite: false }),
    hover: new THREE.MeshBasicMaterial({ color: 0xc9a56c, transparent: true, opacity: 0.16, depthWrite: false }),
    outline: new THREE.LineBasicMaterial({ color: 0xb08d57 }),
    textures: tex,
  };

  m.rug = (color) => {
    if (!m.rugs.has(color)) m.rugs.set(color, std({ color, roughness: 1 }));
    return m.rugs.get(color);
  };
  m.car = (color) => {
    if (!m.cars.has(color)) m.cars.set(color, std({ color, roughness: 0.25, metalness: 0.6 }));
    return m.cars.get(color);
  };
  // Material de parede com topo escuro (leitura de planta na vista de cima)
  m.wallFaces = [m.wall, m.wall, m.wallCap, m.wall, m.wall, m.wall];
  return m;
}
