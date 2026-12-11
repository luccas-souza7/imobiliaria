// Exporta a planta 2D para public/planta-casa-jardim.svg (roda antes do build).
import { writeFileSync, mkdirSync } from 'node:fs';
import { renderPlanSvg } from '../src/plan/plan2d.js';
import { roomsInfo, totals, fmt } from '../src/plan/house.js';

mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
const svg = renderPlanSvg({ title: true });
writeFileSync(new URL('../public/planta-casa-jardim.svg', import.meta.url), svg);
console.log(`Planta exportada: ${roomsInfo.length} ambientes, ${fmt(totals.closed)} m² fechados, ${fmt(totals.covered)} m² cobertos.`);
