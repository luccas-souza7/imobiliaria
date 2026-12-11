/**
 * Geometria derivada das paredes: trechos cheios, aberturas e normais.
 * Usada tanto pela planta 2D quanto pelo modelo 3D.
 */

export function wallFrame(wall) {
  const [ax, az] = wall.a;
  const [bx, bz] = wall.b;
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  // normal "esquerda" (+1): (-uz, ux)
  return { ax, az, bx, bz, len, ux, uz, nx: -uz, nz: ux, angle: Math.atan2(dz, dx) };
}

/** Ponto ao longo da parede (s) com deslocamento lateral (o). */
export function along(f, s, o = 0) {
  return [f.ax + f.ux * s + f.nx * o, f.az + f.uz * s + f.nz * o];
}

/**
 * Divide a parede em trechos. Cada trecho tem s0..s1 e a faixa vertical
 * ocupada (y0..y1). Paredes com aberturas viram: trechos cheios, peitoris
 * abaixo das janelas e vergas acima de portas e janelas.
 */
export function wallPieces(wall, height) {
  const f = wallFrame(wall);
  const ext = wall.t / 2; // estende as pontas para fechar as quinas
  const ops = [...(wall.openings || [])].sort((a, b) => a.at - b.at);
  const pieces = [];
  let cursor = -ext;
  for (const op of ops) {
    const s0 = op.at;
    const s1 = op.at + op.w;
    if (s0 > cursor) pieces.push({ s0: cursor, s1: s0, y0: 0, y1: height, kind: 'solid' });
    if (op.sill > 0) pieces.push({ s0, s1, y0: 0, y1: op.sill, kind: 'sill' });
    const top = op.sill + op.h;
    if (top < height) pieces.push({ s0, s1, y0: top, y1: height, kind: 'lintel' });
    cursor = s1;
  }
  if (cursor < f.len + ext) pieces.push({ s0: cursor, s1: f.len + ext, y0: 0, y1: height, kind: 'solid' });
  return { frame: f, pieces, openings: ops };
}
