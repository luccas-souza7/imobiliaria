/**
 * Casa Jardim: fonte única da planta.
 *
 * Unidades em metros. Eixo X vai para a direita (leste) e Z para a frente
 * (rua). O fundo da casa (z = 0) abre para o jardim e a piscina (z < 0);
 * a fachada fica em z = 10 e a rua em z = 18.
 *
 * Este arquivo alimenta a planta 2D (SVG), o modelo 3D e a ficha técnica.
 */

export const WALL_HEIGHT = 3.0;
export const EXT = 0.2; // espessura de parede externa
export const INT = 0.12; // espessura de parede interna

export const LOT = { x0: -2, z0: -14, x1: 18, z1: 18 }; // 20 × 32 m

/* ------------------------------------------------------------------ */
/* Cômodos                                                            */
/* ------------------------------------------------------------------ */
// floor: wood | tile | porcelain | stone | deck | concrete | grass
export const rooms = [
  {
    id: 'suite', name: 'Suíte master', kind: 'Íntimo', floor: 'wood',
    poly: [[0, 0], [4.6, 0], [4.6, 4.6], [0, 4.6]],
    desc: 'Quarto principal com porta de correr de vidro para o jardim, cama king e acesso ao closet e ao banho.',
    tags: ['Porta de correr 2,6 m', 'Vista para o jardim', 'Cama king'],
  },
  {
    id: 'closet', name: 'Closet', kind: 'Íntimo', floor: 'wood',
    poly: [[4.6, 0], [7, 0], [7, 2.1], [4.6, 2.1]],
    desc: 'Closet da suíte com armários do piso ao teto e janela alta para ventilação.',
    tags: ['Armários sob medida', 'Ventilação natural'],
  },
  {
    id: 'banho-suite', name: 'Banho da suíte', kind: 'Íntimo', floor: 'tile',
    poly: [[4.6, 2.1], [7, 2.1], [7, 4.6], [4.6, 4.6]],
    desc: 'Banheiro da suíte com bancada, box de vidro amplo e revestimento em porcelanato.',
    tags: ['Box de vidro', 'Bancada em pedra'],
  },
  {
    id: 'circulacao', name: 'Circulação íntima', kind: 'Íntimo', floor: 'wood',
    poly: [[0, 4.6], [7, 4.6], [7, 5.8], [0, 5.8]],
    desc: 'Corredor de 1,2 m que separa a ala dos quartos da área social.',
    tags: ['1,20 m de largura'],
  },
  {
    id: 'quarto2', name: 'Quarto 2', kind: 'Íntimo', floor: 'wood',
    poly: [[0, 5.8], [3, 5.8], [3, 8.4], [4.6, 8.4], [4.6, 10], [0, 10]],
    desc: 'Quarto em L com janelas em duas faces. O nicho tem espaço para escrivaninha ou home office.',
    tags: ['Duas janelas', 'Nicho de estudos'],
  },
  {
    id: 'banho-social', name: 'Banheiro social', kind: 'Íntimo', floor: 'tile',
    poly: [[3, 5.8], [4.6, 5.8], [4.6, 8.4], [3, 8.4]],
    desc: 'Banheiro completo que atende os quartos 2 e 3 e as visitas.',
    tags: ['Box de vidro'],
  },
  {
    id: 'quarto3', name: 'Quarto 3', kind: 'Íntimo', floor: 'wood',
    poly: [[4.6, 5.8], [7, 5.8], [7, 10], [4.6, 10]],
    desc: 'Quarto com janela para a frente, armário embutido e bancada de estudos.',
    tags: ['Armário embutido'],
  },
  {
    id: 'estar', name: 'Estar', kind: 'Social', floor: 'wood',
    poly: [[7, 0], [12, 0], [12, 5.5], [7, 5.5]],
    desc: 'Sala de estar integrada à cozinha, com porta de correr de 3,8 m que abre a casa para a varanda gourmet e a piscina.',
    tags: ['Porta de correr 3,8 m', 'Integrado à cozinha'],
  },
  {
    id: 'jantar', name: 'Jantar', kind: 'Social', floor: 'wood',
    poly: [[7, 5.5], [12, 5.5], [12, 10], [7, 10]],
    desc: 'Sala de jantar para 6 lugares, com janela do piso quase até o teto voltada para a varanda de entrada.',
    tags: ['Mesa para 6', 'Janela de 3,2 m'],
  },
  {
    id: 'cozinha', name: 'Cozinha', kind: 'Social', floor: 'porcelain',
    poly: [[12, 0], [16, 0], [16, 5], [12, 5]],
    desc: 'Cozinha americana com ilha e cooktop, bancada sob a janela e saída direta para a churrasqueira.',
    tags: ['Ilha com cooktop', 'Saída para a varanda'],
  },
  {
    id: 'hall', name: 'Hall de entrada', kind: 'Social', floor: 'porcelain',
    poly: [[12, 5], [14, 5], [14, 10], [12, 10]],
    desc: 'Entrada com porta pivotante de madeira, aparador e acesso ao lavabo.',
    tags: ['Porta pivotante'],
  },
  {
    id: 'lavanderia', name: 'Lavanderia', kind: 'Serviço', floor: 'tile',
    poly: [[14, 5], [16, 5], [16, 7.5], [14, 7.5]],
    desc: 'Lavanderia ligada à cozinha, com tanque, máquina e janela.',
    tags: ['Acesso pela cozinha'],
  },
  {
    id: 'lavabo', name: 'Lavabo', kind: 'Social', floor: 'tile',
    poly: [[14, 7.5], [16, 7.5], [16, 10], [14, 10]],
    desc: 'Lavabo para visitas, com acesso pelo hall de entrada.',
    tags: ['Para visitas'],
  },
  {
    id: 'gourmet', name: 'Varanda gourmet', kind: 'Externo', floor: 'stone', outdoor: true, covered: true,
    poly: [[7, -3.5], [16, -3.5], [16, 0], [7, 0]],
    desc: 'Varanda coberta de 31 m² com churrasqueira, bancada e mesa para 8 pessoas, de frente para a piscina.',
    tags: ['Churrasqueira', 'Coberta', 'Mesa para 8'],
  },
  {
    id: 'varanda', name: 'Varanda de entrada', kind: 'Externo', floor: 'stone', outdoor: true, covered: true,
    poly: [[9, 10], [16, 10], [16, 12], [9, 12]],
    desc: 'Varanda coberta na fachada, com banco e floreiras.',
    tags: ['Coberta'],
  },
  {
    id: 'garagem', name: 'Garagem', kind: 'Externo', floor: 'concrete', outdoor: true, covered: true,
    poly: [[0, 10], [6, 10], [6, 15.5], [0, 15.5]],
    desc: 'Duas vagas cobertas por pergolado, com ponto de recarga para carro elétrico.',
    tags: ['2 vagas', 'Recarga elétrica'],
  },
  {
    id: 'jardim', name: 'Jardim e piscina', kind: 'Externo', floor: 'grass', outdoor: true,
    poly: [[-2, -14], [18, -14], [18, -3.5], [7, -3.5], [7, 0], [-2, 0]],
    desc: 'Jardim de cerca de 250 m² com piscina de 7 × 4 m, deck de madeira e espreguiçadeiras.',
    tags: ['Piscina 7 × 4 m', 'Deck', 'Paisagismo'],
    focus: [11.5, -8.5],
    label: [3, -8],
  },
];

/* ------------------------------------------------------------------ */
/* Paredes e aberturas                                                */
/* ------------------------------------------------------------------ */
// openings: at = distância desde o ponto a (m), w = largura,
// type: door | slider | window | pivot, sill/h para janelas.
// side: +1 abre para a normal esquerda do sentido a→b; -1 para o outro lado.
const door = (at, w = 0.8, side = 1) => ({ type: 'door', at, w, sill: 0, h: 2.1, side });
const slider = (at, w) => ({ type: 'slider', at, w, sill: 0, h: 2.5 });
const pivot = (at, w) => ({ type: 'pivot', at, w, sill: 0, h: 2.5, side: 1 });
const win = (at, w, sill, h) => ({ type: 'window', at, w, sill, h });

export const walls = [
  // Externas
  { a: [0, 0], b: [7, 0], t: EXT, ext: true, openings: [slider(1.0, 2.6), win(5.3, 1.0, 1.6, 0.6)] },
  { a: [7, 0], b: [16, 0], t: EXT, ext: true, openings: [slider(1.0, 3.8), slider(5.6, 2.6)] },
  { a: [16, 0], b: [16, 10], t: EXT, ext: true, openings: [win(1.2, 1.6, 1.1, 1.0), win(5.8, 0.8, 1.5, 0.7), win(8.4, 0.6, 1.6, 0.6)] },
  { a: [16, 10], b: [7, 10], t: EXT, ext: true, openings: [pivot(2.4, 1.2), win(4.8, 3.2, 0.4, 2.0)] },
  { a: [7, 10], b: [0, 10], t: EXT, ext: true, openings: [win(0.4, 1.6, 1.0, 1.2), win(4.2, 1.8, 1.0, 1.2)] },
  { a: [0, 10], b: [0, 0], t: EXT, ext: true, openings: [win(1.7, 1.8, 1.0, 1.2)] },
  // Internas · ala íntima
  { a: [4.6, 0], b: [4.6, 4.6], t: INT, openings: [door(0.6, 0.8), door(3.5, 0.7)] },
  { a: [4.6, 2.1], b: [7, 2.1], t: INT, openings: [] },
  { a: [0, 4.6], b: [4.6, 4.6], t: INT, openings: [door(3.6, 0.8, -1)] },
  { a: [4.6, 4.6], b: [7, 4.6], t: INT, openings: [] },
  { a: [7, 0], b: [7, 4.6], t: INT, openings: [] },
  { a: [0, 5.8], b: [7, 5.8], t: INT, openings: [door(1.8, 0.8), door(3.3, 0.7), door(5.4, 0.8)] },
  { a: [3, 5.8], b: [3, 8.4], t: INT, openings: [] },
  { a: [3, 8.4], b: [4.6, 8.4], t: INT, openings: [] },
  { a: [4.6, 5.8], b: [4.6, 10], t: INT, openings: [] },
  { a: [7, 5.8], b: [7, 10], t: INT, openings: [] },
  // Internas · serviço
  { a: [14, 5], b: [16, 5], t: INT, openings: [door(0.6, 0.8)] },
  { a: [14, 5], b: [14, 10], t: INT, openings: [door(3.2, 0.7, -1)] },
  { a: [14, 7.5], b: [16, 7.5], t: INT, openings: [] },
  { a: [12, 7.2], b: [12, 10], t: INT, openings: [] },
];

/* ------------------------------------------------------------------ */
/* Áreas externas e coberturas                                        */
/* ------------------------------------------------------------------ */
export const pool = { x0: 8, z0: -10.5, x1: 15, z1: -6.5, depth: 1.4 };
// Deck de madeira escura ao redor da piscina, colado à varanda gourmet (como no vídeo)
export const deck = { x0: 6.4, z0: -12.6, x1: 16.6, z1: -3.5 };
export const driveway = { x0: 0, z0: 15.5, x1: 6, z1: LOT.z1 };
export const walkway = { x0: 12.2, z0: 12, x1: 13.8, z1: LOT.z1 };

// Lajes (vistas no modo "telhado" e no passeio)
export const roofs = [
  { x0: -0.45, z0: -0.45, x1: 16.45, z1: 10.45, y: WALL_HEIGHT, t: 0.3, kind: 'slab' },
  { x0: 7, z0: -3.9, x1: 16.45, z1: -0.45, y: WALL_HEIGHT, t: 0.3, kind: 'pergola-white' },
  { x0: 9, z0: 10.45, x1: 16.45, z1: 12.4, y: WALL_HEIGHT, t: 0.3, kind: 'slab' },
  { x0: -0.2, z0: 10.45, x1: 6.2, z1: 15.7, y: 2.7, t: 0.12, kind: 'pergola' },
];

export const columns = [
  [7.15, -3.35], [11.5, -3.35], [15.85, -3.35],
  [9.15, 11.85], [15.85, 11.85],
  [0.1, 15.5], [5.9, 15.5],
];

/** Dimensões padrão (largura em x local, profundidade em z local). */
export const FURN = {
  bed: [1.6, 2.0], nightstand: [0.5, 0.42], dresser: [1.4, 0.45], armchair: [0.8, 0.8],
  wardrobe: [1.8, 0.6], vanity: [1.0, 0.5], shower: [1.0, 1.0], toilet: [0.4, 0.65],
  console: [1.0, 0.35], plant: [0.5, 0.5], desk: [1.2, 0.6], chair: [0.46, 0.46],
  tvpanel: [2.4, 0.42], sofa: [2.5, 0.95], coffeetable: [1.1, 0.6], floorlamp: [0.36, 0.36],
  dining: [2.0, 1.0], sideboard: [1.8, 0.45], pendant: [1.4, 0.2], counter: [3.0, 0.62],
  fridge: [0.8, 0.72], island: [2.2, 0.95], stool: [0.4, 0.4], washer: [0.62, 0.62],
  tank: [0.6, 0.55], grill: [2.8, 0.7], bench: [1.4, 0.45], planter: [1.6, 0.5],
  car: [1.85, 4.4], lounger: [0.7, 1.9], umbrella: [2.4, 2.4], rug: [2, 3], art: [1.2, 0.05], curtain: [0.6, 0.1],
};

export function furnDims(f) {
  const [w0, d0] = FURN[f.type] || [0.6, 0.6];
  const s = f.scale || 1;
  return [(f.w ?? w0) * s, (f.d ?? d0) * s];
}

/* ------------------------------------------------------------------ */
/* Mobiliário (x, z = centro; rot em graus; frente da peça aponta +z) */
/* ------------------------------------------------------------------ */
export const furniture = [
  // Suíte
  { type: 'bed', x: 1.15, z: 2.45, rot: 90, w: 1.9, d: 2.1 },
  { type: 'nightstand', x: 0.3, z: 1.15, rot: 90 },
  { type: 'nightstand', x: 0.3, z: 3.75, rot: 90 },
  { type: 'dresser', x: 4.32, z: 2.45, rot: -90, w: 1.6 },
  { type: 'armchair', x: 3.7, z: 0.95, rot: -135 },
  { type: 'rug', x: 1.9, z: 2.45, w: 2.6, d: 3.0, color: 0xd9cdb8 },
  { type: 'art', x: 0.13, z: 2.45, rot: 90, w: 1.5, h: 0.6, y: 1.25, color: 0x8fa39a },
  { type: 'curtain', x: 0.75, z: 0.17, rot: 0, w: 0.5 },
  { type: 'curtain', x: 3.85, z: 0.17, rot: 0, w: 0.5 },
  // Closet
  { type: 'wardrobe', x: 6.67, z: 1.05, rot: -90, w: 1.95 },
  { type: 'wardrobe', x: 5.45, z: 1.75, rot: 180, w: 1.4, d: 0.5 },
  // Banho suíte
  { type: 'vanity', x: 5.3, z: 2.42, rot: 0, w: 1.2 },
  { type: 'shower', x: 6.4, z: 2.75, w: 1.1, d: 1.1 },
  { type: 'toilet', x: 6.65, z: 4.0, rot: -90 },
  // Circulação
  { type: 'console', x: 0.25, z: 5.2, rot: 90, w: 0.9 },
  { type: 'plant', x: 6.6, z: 5.2, scale: 0.8 },
  // Quarto 2
  { type: 'bed', x: 2.0, z: 7.1, rot: -90, w: 1.4, d: 1.95 },
  { type: 'nightstand', x: 2.75, z: 6.15, rot: -90 },
  { type: 'desk', x: 3.8, z: 9.6, rot: 180, w: 1.3 },
  { type: 'chair', x: 3.8, z: 9.05, rot: 0 },
  { type: 'wardrobe', x: 0.32, z: 9.15, rot: 90, w: 1.5 },
  { type: 'art', x: 2.93, z: 7.1, rot: -90, w: 1.0, h: 0.7, y: 1.4, color: 0xc9a56c },
  { type: 'rug', x: 1.4, z: 7.1, w: 1.6, d: 2.2, color: 0xcfd6cc },
  // Banho social
  { type: 'vanity', x: 3.25, z: 6.6, rot: 90, w: 0.9 },
  { type: 'toilet', x: 4.35, z: 6.6, rot: -90 },
  { type: 'shower', x: 3.8, z: 7.85, w: 1.5, d: 1.0 },
  // Quarto 3
  { type: 'bed', x: 5.65, z: 7.55, rot: 90, w: 1.0, d: 1.95 },
  { type: 'art', x: 4.67, z: 7.55, rot: 90, w: 0.8, h: 0.6, y: 1.35, color: 0x6f8a74 },
  { type: 'wardrobe', x: 6.67, z: 6.5, rot: -90, w: 1.3 },
  { type: 'desk', x: 5.8, z: 9.6, rot: 180, w: 1.2 },
  { type: 'chair', x: 5.8, z: 9.05, rot: 0 },
  // Estar
  { type: 'tvpanel', x: 7.3, z: 2.6, rot: 90, w: 2.6 },
  { type: 'sofa', x: 10.3, z: 2.6, rot: -90, w: 2.7 },
  { type: 'coffeetable', x: 8.9, z: 2.6 },
  { type: 'armchair', x: 8.9, z: 0.85, rot: 0 },
  { type: 'rug', x: 9.4, z: 2.6, w: 3.4, d: 3.0, color: 0xcdbfa6 },
  { type: 'plant', x: 11.55, z: 4.9 },
  { type: 'curtain', x: 7.65, z: 0.17, rot: 0, w: 0.55 },
  { type: 'curtain', x: 12.15, z: 0.17, rot: 0, w: 0.4 },
  { type: 'floorlamp', x: 11.5, z: 1.0 },
  // Jantar
  { type: 'dining', x: 9.5, z: 7.7, rot: 90, w: 2.2, d: 1.0, seats: 6 },
  { type: 'sideboard', x: 7.25, z: 7.7, rot: 90, w: 2.0 },
  { type: 'pendant', x: 9.5, z: 7.7, rot: 90, w: 1.6 },
  { type: 'plant', x: 11.5, z: 9.4, scale: 0.9 },
  // Cozinha
  { type: 'counter', x: 15.7, z: 2.55, rot: -90, w: 3.3, sink: true },
  { type: 'fridge', x: 15.62, z: 0.5, rot: -90 },
  { type: 'island', x: 13.6, z: 2.6, rot: 90, w: 2.4, d: 0.95 },
  { type: 'stool', x: 12.85, z: 2.0, rot: 90 },
  { type: 'stool', x: 12.85, z: 2.6, rot: 90 },
  { type: 'stool', x: 12.85, z: 3.2, rot: 90 },
  { type: 'pendant', x: 13.6, z: 2.6, rot: 90, w: 1.8 },
  // Hall
  { type: 'console', x: 13.78, z: 6.3, rot: -90, w: 1.2 },
  { type: 'plant', x: 12.4, z: 9.5, scale: 0.85 },
  // Lavanderia
  { type: 'washer', x: 15.65, z: 5.55, rot: -90 },
  { type: 'tank', x: 15.7, z: 6.5, rot: -90 },
  // Lavabo
  { type: 'vanity', x: 15.75, z: 8.3, rot: -90, w: 0.8 },
  { type: 'toilet', x: 15.65, z: 9.45, rot: -90 },
  // Varanda gourmet
  { type: 'grill', x: 15.55, z: -1.9, rot: -90, w: 3.0 },
  { type: 'dining', x: 11.3, z: -1.75, rot: 0, w: 2.6, d: 1.0, seats: 8, outdoor: true },
  { type: 'plant', x: 7.5, z: -3.0, scale: 1.1 },
  // Varanda de entrada
  { type: 'bench', x: 15.2, z: 11.6, rot: 180, w: 1.4 },
  { type: 'planter', x: 10.0, z: 11.7, w: 1.6 },
  // Garagem
  { type: 'car', x: 1.5, z: 13.0, rot: 0, color: 0x9aa3a8 },
  { type: 'car', x: 4.5, z: 13.0, rot: 0, color: 0x2e3a42 },
  // Jardim
  { type: 'lounger', x: 8.7, z: -5.75, rot: 90 },
  { type: 'lounger', x: 10.5, z: -5.75, rot: 90 },
  { type: 'lounger', x: 12.3, z: -5.75, rot: 90 },
  { type: 'umbrella', x: 14.7, z: -5.75 },
];

// Árvores e arbustos do paisagismo (x, z, escala)
export const trees = [
  [-0.8, -12.5, 1.2], [2.5, -11.8, 1.0], [5.2, -12.8, 1.35], [17, -12.8, 1.1],
  [-1, -6.5, 1.15], [1.8, -4.5, 0.85], [17.2, -6, 1.0], [17.1, -2.5, 0.8],
  [-1.2, 16.6, 0.9], [16.8, 16.6, 1.05], [8.2, 16.8, 0.8],
];
export const shrubs = [
  [0.5, -1.2], [2.2, -1.0], [3.9, -1.3], [5.6, -1.1],
  [7.8, 12.6], [9.3, 13.4], [10.8, 12.7], [14.8, 13.2], [16.4, 12.8],
  [-1.2, 2], [-1.3, 5], [-1.2, 8], [17.3, 2.5], [17.3, 6], [17.3, 9],
];

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */
export function polygonArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    s += x1 * z2 - x2 * z1;
  }
  return Math.abs(s) / 2;
}

export function polygonCentroid(poly) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    const f = x1 * z2 - x2 * z1;
    a += f; cx += (x1 + x2) * f; cz += (z1 + z2) * f;
  }
  a *= 0.5;
  return [cx / (6 * a), cz / (6 * a)];
}

export function polygonBounds(poly) {
  const xs = poly.map((p) => p[0]);
  const zs = poly.map((p) => p[1]);
  return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs) };
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Cômodos com área, centro e dimensões calculados. */
export const roomsInfo = rooms.map((r) => {
  const b = polygonBounds(r.poly);
  const center = r.focus || polygonCentroid(r.poly);
  return {
    ...r,
    area: Math.round(polygonArea(r.poly) * 100) / 100,
    center,
    labelAt: r.label || center,
    bounds: b,
    dims: r.poly.length === 4 ? [b.x1 - b.x0, b.z1 - b.z0] : null,
  };
});

export const totals = (() => {
  const closed = roomsInfo.filter((r) => !r.outdoor).reduce((s, r) => s + r.area, 0);
  const covered = roomsInfo.filter((r) => r.covered).reduce((s, r) => s + r.area, 0);
  return { closed, covered, lot: (LOT.x1 - LOT.x0) * (LOT.z1 - LOT.z0) };
})();

export const fmt = (n, d = 2) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
