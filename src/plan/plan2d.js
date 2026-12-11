/**
 * Gera a planta baixa 2D (SVG) a partir de house.js.
 * Função pura, sem DOM: roda no navegador e no Node (script de exportação).
 */
import {
  walls, roomsInfo, furniture, furnDims, pool, deck, driveway, walkway, columns,
  LOT, WALL_HEIGHT, fmt, totals,
} from './house.js';
import { wallPieces, along } from './geometry.js';

const S = 100; // 1 m = 100 unidades (cm)
const c = (v) => Math.round(v * S * 10) / 10;

const FLOOR_FILL = {
  wood: 'url(#p-wood)', tile: 'url(#p-tile)', porcelain: 'url(#p-porcelain)',
  stone: 'url(#p-stone)', concrete: '#e6e5e0', grass: 'url(#p-grass)', deck: 'url(#p-deck)',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function rect(x0, z0, x1, z1, attrs = '') {
  return `<rect x="${c(x0)}" y="${c(z0)}" width="${c(x1 - x0)}" height="${c(z1 - z0)}" ${attrs}/>`;
}

function poly(points, attrs = '') {
  return `<polygon points="${points.map(([x, z]) => `${c(x)},${c(z)}`).join(' ')}" ${attrs}/>`;
}

/* ---------------- Mobiliário ---------------- */
function furnitureSvg(f) {
  const [w, d] = furnDims(f);
  const hw = c(w / 2);
  const hd = c(d / 2);
  const W = c(w);
  const D = c(d);
  const base = `x="${-hw}" y="${-hd}" width="${W}" height="${D}"`;
  let g = '';
  switch (f.type) {
    case 'rug':
      g = `<rect ${base} rx="6" class="f-rug"/>`;
      break;
    case 'bed':
      g = `<rect ${base} rx="6" class="f"/>`
        + `<rect x="${-hw}" y="${-hd}" width="${W}" height="${c(0.08)}" class="f-dark"/>`;
      if (w > 1.2) {
        g += `<rect x="${-hw + 8}" y="${-hd + 14}" width="${W / 2 - 12}" height="${c(0.35)}" rx="8" class="f"/>`
          + `<rect x="${4}" y="${-hd + 14}" width="${W / 2 - 12}" height="${c(0.35)}" rx="8" class="f"/>`;
      } else {
        g += `<rect x="${-hw + 10}" y="${-hd + 14}" width="${W - 20}" height="${c(0.35)}" rx="8" class="f"/>`;
      }
      g += `<path d="M${-hw} ${-hd + c(0.62)} H${hw}" class="f-line"/>`;
      break;
    case 'toilet':
      g = `<rect x="${-hw}" y="${-hd}" width="${W}" height="${c(0.18)}" rx="4" class="f"/>`
        + `<ellipse cx="0" cy="${c(0.12)}" rx="${hw - 2}" ry="${c(0.26)}" class="f"/>`;
      break;
    case 'plant':
      g = `<circle r="${hw}" class="f-plant"/><circle r="${hw * 0.45}" class="f-plant-in"/>`;
      break;
    case 'floorlamp':
      g = `<circle r="${hw}" class="f"/><circle r="4" class="f-dark"/>`;
      break;
    case 'umbrella':
      g = `<circle r="${hw}" class="f-rug"/><circle r="6" class="f-dark"/>`;
      break;
    case 'shower':
      g = `<rect ${base} class="f-wet"/><path d="M${-hw} ${-hd} L${hw} ${hd} M${hw} ${-hd} L${-hw} ${hd}" class="f-line"/>`;
      break;
    case 'sofa':
      g = `<rect ${base} rx="10" class="f"/><rect x="${-hw}" y="${-hd}" width="${W}" height="${c(0.22)}" rx="8" class="f-dark-soft"/>`
        + `<path d="M${-hw / 3} ${-hd + c(0.22)} V${hd} M${hw / 3} ${-hd + c(0.22)} V${hd}" class="f-line"/>`;
      break;
    case 'armchair':
      g = `<rect ${base} rx="12" class="f"/><rect x="${-hw}" y="${-hd}" width="${W}" height="${c(0.2)}" rx="8" class="f-dark-soft"/>`;
      break;
    case 'dining': {
      g = `<rect ${base} rx="4" class="f"/>`;
      const seats = f.seats || 6;
      const perSide = Math.floor(seats / 2);
      for (let i = 0; i < perSide; i++) {
        const x = -hw + (W / perSide) * (i + 0.5);
        g += `<rect x="${x - 21}" y="${-hd - 52}" width="42" height="40" rx="6" class="f"/>`;
        g += `<rect x="${x - 21}" y="${hd + 12}" width="42" height="40" rx="6" class="f"/>`;
      }
      break;
    }
    case 'island':
    case 'counter':
      g = `<rect ${base} class="f-stone"/>`;
      if (f.sink) g += `<rect x="${-30}" y="${-hd + 10}" width="60" height="${D - 22}" rx="6" class="f"/>`;
      if (f.type === 'island') g += `<rect x="${-hw / 2}" y="${-hd + 18}" width="${W / 3}" height="${D - 36}" rx="4" class="f-dark-soft"/>`;
      break;
    case 'car':
      g = `<rect ${base} rx="40" class="f-car"/><rect x="${-hw + 16}" y="${-hd + c(1.2)}" width="${W - 32}" height="${c(1.9)}" rx="22" class="f"/>`;
      break;
    case 'pendant':
    case 'art':
    case 'curtain':
      return '';
    case 'wardrobe':
      g = `<rect ${base} class="f"/><path d="M${-hw} ${-hd} L${hw} ${hd}" class="f-line"/>`;
      break;
    default:
      g = `<rect ${base} rx="4" class="f"/>`;
  }
  const rot = -(f.rot || 0);
  return `<g transform="translate(${c(f.x)} ${c(f.z)}) rotate(${rot})">${g}</g>`;
}

/* ---------------- Paredes e aberturas ---------------- */
function wallSvg(wall) {
  const { frame: f, pieces, openings } = wallPieces(wall, WALL_HEIGHT);
  const ht = wall.t / 2;
  let out = '';
  // trechos que chegam ao piso (planta corta a 1,20 m: peitoris aparecem abertos)
  for (const p of pieces) {
    if (p.kind !== 'solid') continue;
    const pts = [along(f, p.s0, -ht), along(f, p.s1, -ht), along(f, p.s1, ht), along(f, p.s0, ht)];
    out += poly(pts, `class="${wall.ext ? 'wall-ext' : 'wall'}"`);
  }
  for (const op of openings) {
    const s0 = op.at;
    const s1 = op.at + op.w;
    if (op.type === 'window') {
      out += poly([along(f, s0, -ht), along(f, s1, -ht), along(f, s1, ht), along(f, s0, ht)], 'class="win-bg"');
      for (const o of [-ht, -ht / 3, ht / 3, ht]) {
        const [x0, z0] = along(f, s0, o);
        const [x1, z1] = along(f, s1, o);
        out += `<line x1="${c(x0)}" y1="${c(z0)}" x2="${c(x1)}" y2="${c(z1)}" class="win"/>`;
      }
    } else if (op.type === 'slider') {
      const mid = s0 + op.w / 2;
      for (const [a, b, o] of [[s0, mid + 0.1, -ht / 2.5], [mid - 0.1, s1, ht / 2.5]]) {
        const [x0, z0] = along(f, a, o);
        const [x1, z1] = along(f, b, o);
        out += `<line x1="${c(x0)}" y1="${c(z0)}" x2="${c(x1)}" y2="${c(z1)}" class="slide"/>`;
      }
      for (const s of [s0, s1]) {
        const [x0, z0] = along(f, s, -ht);
        const [x1, z1] = along(f, s, ht);
        out += `<line x1="${c(x0)}" y1="${c(z0)}" x2="${c(x1)}" y2="${c(z1)}" class="win"/>`;
      }
    } else {
      // porta de giro ou pivotante: folha + arco
      const side = op.side || 1;
      const hinge = op.type === 'pivot' ? along(f, s0 + 0.25, side * ht) : along(f, s0, side * ht);
      const r = op.type === 'pivot' ? op.w - 0.25 : op.w;
      const closed = [hinge[0] + f.ux * r, hinge[1] + f.uz * r];
      const open = [hinge[0] + f.nx * side * r, hinge[1] + f.nz * side * r];
      const v1 = [open[0] - hinge[0], open[1] - hinge[1]];
      const v2 = [closed[0] - hinge[0], closed[1] - hinge[1]];
      const sweep = v1[0] * v2[1] - v1[1] * v2[0] > 0 ? 1 : 0;
      out += `<line x1="${c(hinge[0])}" y1="${c(hinge[1])}" x2="${c(open[0])}" y2="${c(open[1])}" class="door-leaf"/>`;
      out += `<path d="M${c(open[0])} ${c(open[1])} A${c(r)} ${c(r)} 0 0 ${sweep} ${c(closed[0])} ${c(closed[1])}" class="door-arc"/>`;
    }
  }
  return out;
}

/* ---------------- Cotas ---------------- */
function dimH(x0, x1, z, label, tick = 0.12) {
  return `<g class="dim">
    <line x1="${c(x0)}" y1="${c(z)}" x2="${c(x1)}" y2="${c(z)}"/>
    <line x1="${c(x0)}" y1="${c(z - tick)}" x2="${c(x0)}" y2="${c(z + tick)}"/>
    <line x1="${c(x1)}" y1="${c(z - tick)}" x2="${c(x1)}" y2="${c(z + tick)}"/>
    <text x="${c((x0 + x1) / 2)}" y="${c(z) - 10}" text-anchor="middle">${label}</text></g>`;
}
function dimV(z0, z1, x, label, tick = 0.12) {
  const cx = c(x);
  const cy = c((z0 + z1) / 2);
  return `<g class="dim">
    <line x1="${cx}" y1="${c(z0)}" x2="${cx}" y2="${c(z1)}"/>
    <line x1="${c(x - tick)}" y1="${c(z0)}" x2="${c(x + tick)}" y2="${c(z0)}"/>
    <line x1="${c(x - tick)}" y1="${c(z1)}" x2="${c(x + tick)}" y2="${c(z1)}"/>
    <text x="${cx - 10}" y="${cy}" text-anchor="middle" transform="rotate(-90 ${cx - 10} ${cy})">${label}</text></g>`;
}

const STYLE = `
  .bg{fill:#fbf9f4}
  .lot{fill:none;stroke:#b9b3a6;stroke-width:3;stroke-dasharray:24 10}
  .room{stroke:none}
  .wall{fill:#3a413c}
  .wall-ext{fill:#232a25}
  .win-bg{fill:#fbf9f4}
  .win{stroke:#4c6b8a;stroke-width:2.4}
  .slide{stroke:#4c6b8a;stroke-width:4}
  .door-leaf{stroke:#232a25;stroke-width:3.5}
  .door-arc{fill:none;stroke:#6f766f;stroke-width:1.6;stroke-dasharray:6 5}
  .f{fill:#fffdf8;stroke:#8f877a;stroke-width:1.8}
  .f-dark{fill:#8f877a}
  .f-dark-soft{fill:#e7dfd1;stroke:#8f877a;stroke-width:1.4}
  .f-line{stroke:#a39a8c;stroke-width:1.4;fill:none}
  .f-rug{fill:none;stroke:#bdb3a2;stroke-width:1.6;stroke-dasharray:8 6}
  .f-wet{fill:#e3edf2;stroke:#7f9aab;stroke-width:1.8}
  .f-stone{fill:#ece8e1;stroke:#8f877a;stroke-width:1.8}
  .f-car{fill:#e9ebec;stroke:#7d858a;stroke-width:2}
  .f-plant{fill:#cfdcc6;stroke:#6f8a74;stroke-width:1.6}
  .f-plant-in{fill:#9fb796}
  .pool{fill:url(#p-water);stroke:#5e8ca6;stroke-width:4}
  .col{fill:#232a25}
  .pergola{fill:none;stroke:#8b7458;stroke-width:2;stroke-dasharray:4 14}
  .label{font-family:Manrope,Arial,sans-serif;fill:#1d2420;font-weight:700;letter-spacing:.5px}
  .label-area{font-family:Manrope,Arial,sans-serif;fill:#6b746d;font-weight:500}
  .dim line{stroke:#9a937f;stroke-width:1.6}
  .dim text{font-family:Manrope,Arial,sans-serif;font-size:22px;fill:#6b746d}
  .street{fill:#d9d6cf}
  .street-text{font-family:Manrope,Arial,sans-serif;font-size:26px;letter-spacing:8px;fill:#8a857a;font-weight:600}
  .title{font-family:'Cormorant Garamond',Georgia,serif;font-size:64px;fill:#1d2420}
  .subtitle{font-family:Manrope,Arial,sans-serif;font-size:20px;fill:#6b746d;letter-spacing:2px}
  .room-hit{fill:transparent;cursor:pointer;transition:fill .2s}
  .room-hit:hover,.room-hit.is-active{fill:rgba(176,141,87,.18)}
`;

const DEFS = `
  <pattern id="p-wood" width="120" height="16" patternUnits="userSpaceOnUse">
    <rect width="120" height="16" fill="#f1e6d3"/><path d="M0 15.5H120 M60 0V16" stroke="#e2d3b8" stroke-width="1.2"/>
  </pattern>
  <pattern id="p-tile" width="30" height="30" patternUnits="userSpaceOnUse">
    <rect width="30" height="30" fill="#eef1f0"/><path d="M0 29.5H30 M29.5 0V30" stroke="#d7dcda" stroke-width="1"/>
  </pattern>
  <pattern id="p-porcelain" width="60" height="60" patternUnits="userSpaceOnUse">
    <rect width="60" height="60" fill="#f2efe9"/><path d="M0 59.5H60 M59.5 0V60" stroke="#e0dbd1" stroke-width="1"/>
  </pattern>
  <pattern id="p-stone" width="50" height="50" patternUnits="userSpaceOnUse">
    <rect width="50" height="50" fill="#e9e4da"/><path d="M0 49.5H50 M49.5 0V50" stroke="#d8d1c3" stroke-width="1.4"/>
  </pattern>
  <pattern id="p-deck" width="200" height="14" patternUnits="userSpaceOnUse">
    <rect width="200" height="14" fill="#e3cfae"/><path d="M0 13.5H200" stroke="#cdb58f" stroke-width="1.4"/>
  </pattern>
  <pattern id="p-grass" width="40" height="40" patternUnits="userSpaceOnUse">
    <rect width="40" height="40" fill="#e3ebd9"/><circle cx="10" cy="12" r="1.6" fill="#c8d6b8"/><circle cx="30" cy="30" r="1.6" fill="#c8d6b8"/>
  </pattern>
  <linearGradient id="p-water" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#bfe0ee"/><stop offset="1" stop-color="#8cc3db"/>
  </linearGradient>
`;

/**
 * @param {object} opts
 * @param {boolean} [opts.interactive] adiciona áreas clicáveis por cômodo (data-room)
 * @param {boolean} [opts.title] inclui carimbo e nome da rua
 */
export function renderPlanSvg({ interactive = false, title = true } = {}) {
  const vx0 = LOT.x0 - 1.2;
  const vz0 = LOT.z0 - 0.5;
  const vx1 = LOT.x1 + 0.6;
  const vz1 = LOT.z1 + (title ? 2.6 : 0.4);

  let s = '';
  s += rect(vx0, vz0, vx1, vz1, 'class="bg"');

  // Gramado em todo o lote, depois pisos dos cômodos
  s += rect(LOT.x0, LOT.z0, LOT.x1, LOT.z1, `fill="${FLOOR_FILL.grass}"`);
  for (const r of roomsInfo) {
    if (r.id === 'jardim') continue;
    s += poly(r.poly, `class="room" fill="${FLOOR_FILL[r.floor] || '#eee'}"`);
  }
  s += rect(driveway.x0, driveway.z0, driveway.x1, driveway.z1, 'fill="#e6e5e0"');
  s += rect(walkway.x0, walkway.z0, walkway.x1, walkway.z1, `fill="${FLOOR_FILL.stone}"`);
  s += rect(deck.x0, deck.z0, deck.x1, deck.z1, `fill="${FLOOR_FILL.deck}"`);
  s += rect(pool.x0, pool.z0, pool.x1, pool.z1, 'class="pool" rx="10"');
  s += rect(LOT.x0, LOT.z0, LOT.x1, LOT.z1, 'class="lot"');

  // Pergolado da garagem
  for (let x = 0.2; x < 6; x += 0.5) s += `<line x1="${c(x)}" y1="${c(10.2)}" x2="${c(x)}" y2="${c(15.5)}" class="pergola"/>`;

  // Móveis
  s += '<g class="furniture">';
  for (const f of furniture) s += furnitureSvg(f);
  s += '</g>';

  // Paredes
  s += '<g class="walls">';
  for (const w of walls) s += wallSvg(w);
  for (const [x, z] of columns) s += rect(x - 0.12, z - 0.12, x + 0.12, z + 0.12, 'class="col"');
  s += '</g>';

  // Rótulos
  s += '<g class="labels">';
  for (const r of roomsInfo) {
    const [lx, lz] = r.labelAt;
    const small = r.area < 6;
    const fs = small ? 19 : 25;
    s += `<text x="${c(lx)}" y="${c(lz) - 4}" text-anchor="middle" class="label" font-size="${fs}">${esc(r.name.toUpperCase())}</text>`;
    s += `<text x="${c(lx)}" y="${c(lz) + fs - 2}" text-anchor="middle" class="label-area" font-size="${fs - 3}">${fmt(r.area)} m²</text>`;
  }
  s += '</g>';

  // Áreas clicáveis
  if (interactive) {
    s += '<g class="hits">';
    for (const r of roomsInfo) s += poly(r.poly, `class="room-hit" data-room="${r.id}"`);
    s += '</g>';
  }

  // Cotas
  s += dimH(0, 16, -4.55, '16,00');
  s += dimH(0, 7, -4.05, '7,00');
  s += dimH(7, 16, -4.05, '9,00');
  s += dimV(0, 10, -1.15, '10,00');
  s += dimV(0, 4.6, -0.6, '4,60');
  s += dimV(5.8, 10, -0.6, '4,20');

  if (title) {
    s += rect(vx0, LOT.z1, vx1, LOT.z1 + 0.8, 'class="street"');
    s += `<text x="${c((LOT.x0 + LOT.x1) / 2)}" y="${c(LOT.z1 + 0.5)}" text-anchor="middle" class="street-text">ESTRADA DAS OLIVEIRAS</text>`;
    s += `<text x="${c(LOT.x0)}" y="${c(LOT.z1 + 1.7)}" class="title">Casa Jardim · Planta baixa</text>`;
    s += `<text x="${c(LOT.x0)}" y="${c(LOT.z1 + 2.2)}" class="subtitle">ÁREA FECHADA ${fmt(totals.closed)} M² · COBERTA ${fmt(totals.covered)} M² · TERRENO ${fmt(totals.lot, 0)} M² · MEDIDAS EM METROS</text>`;
    // Norte
    const nx = c(LOT.x1 - 1);
    const nz = c(LOT.z1 + 1.5);
    s += `<g transform="translate(${nx} ${nz})"><circle r="44" fill="none" stroke="#1d2420" stroke-width="2"/><path d="M0 -38 L14 18 L0 8 L-14 18 Z" fill="#1d2420"/><text y="-50" text-anchor="middle" class="subtitle" font-weight="700">N</text></g>`;
    // Escala gráfica de 5 m
    const sx = c(LOT.x1 - 7.5);
    const sz = c(LOT.z1 + 1.9);
    s += `<g transform="translate(${sx} ${sz})">`;
    for (let i = 0; i < 5; i++) s += `<rect x="${i * 100}" y="0" width="100" height="14" fill="${i % 2 ? '#fbf9f4' : '#1d2420'}" stroke="#1d2420" stroke-width="2"/>`;
    s += '<text x="0" y="-10" class="subtitle">0</text><text x="500" y="-10" text-anchor="end" class="subtitle">5 m</text></g>';
  }

  const vb = `${c(vx0)} ${c(vz0)} ${c(vx1 - vx0)} ${c(vz1 - vz0)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Planta baixa da Casa Jardim"><defs><style>${STYLE}</style>${DEFS}</defs>${s}</svg>`;
}
