/**
 * Repositório de leads (solicitações de contato e visitas).
 *
 * Este projeto é estático (GitHub Pages), então o "banco de dados" é o
 * IndexedDB do navegador. Toda a aplicação fala só com as funções
 * exportadas aqui; para usar um banco real (Supabase, Firebase, API
 * própria), basta reimplementar este arquivo mantendo as assinaturas.
 */
import { seedLeads } from './seed.js';

const DB_NAME = 'altojardim';
const DB_VERSION = 1;
const STORE = 'leads';
const META = 'meta';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('altojardim-leads') : null;

export const STATUSES = [
  { id: 'novo', label: 'Novo' },
  { id: 'contato', label: 'Em contato' },
  { id: 'visita', label: 'Visita agendada' },
  { id: 'proposta', label: 'Proposta' },
  { id: 'fechado', label: 'Fechado' },
  { id: 'perdido', label: 'Perdido' },
];

let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const s = db.createObjectStore(STORE, { keyPath: 'id' });
          s.createIndex('createdAt', 'createdAt');
          s.createIndex('status', 'status');
        }
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).then(async (db) => {
      await ensureSeed(db);
      return db;
    });
  }
  return dbPromise;
}

function tx(db, stores, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
    result = fn(t);
  });
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function ensureSeed(db) {
  const seeded = await tx(db, [META], 'readonly', (t) => reqP(t.objectStore(META).get('seeded')));
  if (await seeded) return;
  await writeSeed(db);
}

async function writeSeed(db) {
  const leads = seedLeads(new Date());
  await new Promise((resolve, reject) => {
    const t = db.transaction([STORE, META], 'readwrite');
    const s = t.objectStore(STORE);
    s.clear();
    leads.forEach((l) => s.put(l));
    t.objectStore(META).put(true, 'seeded');
    t.objectStore(META).put(leads.length + 30, 'counter');
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
}

function notify(type, lead) {
  channel?.postMessage({ type, id: lead?.id });
  window.dispatchEvent(new CustomEvent('leads:changed', { detail: { type, id: lead?.id } }));
}

export function onLeadsChanged(cb) {
  const handler = (e) => cb(e.data || e.detail);
  channel?.addEventListener('message', handler);
  window.addEventListener('leads:changed', (e) => cb(e.detail));
  window.addEventListener('storage', () => cb({ type: 'sync' }));
}

/* ---------------- API pública ---------------- */

export async function listLeads() {
  const db = await openDb();
  const all = await new Promise((resolve, reject) => {
    const r = db.transaction(STORE).objectStore(STORE).getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLead(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE).objectStore(STORE).get(id);
    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => reject(r.error);
  });
}

async function nextProtocol(db) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(META, 'readwrite');
    const s = t.objectStore(META);
    const g = s.get('counter');
    let n = 0;
    g.onsuccess = () => {
      n = (g.result || 40) + 1;
      s.put(n, 'counter');
    };
    t.oncomplete = () => resolve(`AJ-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`);
    t.onerror = () => reject(t.error);
  });
}

/** Cria uma solicitação vinda do site. Retorna o lead salvo. */
export async function createLead(input) {
  const db = await openDb();
  if (input.visit) {
    const free = await isSlotFree(input.visit.date, input.visit.time);
    if (!free) throw new Error('slot-taken');
  }
  const id = await nextProtocol(db);
  const now = new Date().toISOString();
  const lead = {
    id,
    createdAt: now,
    updatedAt: now,
    source: 'site',
    status: input.visit ? 'visita' : 'novo',
    broker: input.visit ? 'Marina Costa' : null,
    notes: [],
    history: [{ at: now, text: input.visit ? 'Visita solicitada pelo site' : 'Pedido de retorno pelo site' }],
    ...input,
  };
  await tx(db, [STORE], 'readwrite', (t) => t.objectStore(STORE).put(lead));
  notify('created', lead);
  return lead;
}

export async function updateLead(id, patch, historyText) {
  const db = await openDb();
  const lead = await getLead(id);
  if (!lead) throw new Error('not-found');
  const now = new Date().toISOString();
  const next = { ...lead, ...patch, updatedAt: now };
  if (historyText) next.history = [...(lead.history || []), { at: now, text: historyText }];
  await tx(db, [STORE], 'readwrite', (t) => t.objectStore(STORE).put(next));
  notify('updated', next);
  return next;
}

export async function addNote(id, text, author = 'Corretor') {
  const lead = await getLead(id);
  const note = { at: new Date().toISOString(), text, author };
  return updateLead(id, { notes: [...(lead.notes || []), note] }, 'Anotação adicionada');
}

export async function deleteLead(id) {
  const db = await openDb();
  await tx(db, [STORE], 'readwrite', (t) => t.objectStore(STORE).delete(id));
  notify('deleted', { id });
}

export async function resetDemoData() {
  const db = await openDb();
  await writeSeed(db);
  notify('reset');
}

/* ---------------- Agenda de visitas ---------------- */

export const VISIT_HOURS = {
  weekday: ['09:00', '10:00', '11:00', '13:30', '14:30', '15:30', '16:30', '17:30'],
  saturday: ['09:00', '10:00', '11:00', '12:00'],
};

export function hoursFor(date) {
  const d = date.getDay();
  if (d === 0) return [];
  return d === 6 ? VISIT_HOURS.saturday : VISIT_HOURS.weekday;
}

export const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Horários ocupados: { 'AAAA-MM-DD': Set(['10:00', ...]) } */
export async function takenSlots() {
  const leads = await listLeads();
  const map = {};
  for (const l of leads) {
    if (!l.visit || l.status === 'perdido') continue;
    (map[l.visit.date] ||= new Set()).add(l.visit.time);
  }
  return map;
}

export async function isSlotFree(date, time) {
  const taken = await takenSlots();
  return !taken[date]?.has(time);
}

/** Próximos N dias com horários livres. */
export async function listSlots(days = 30) {
  const taken = await takenSlots();
  const out = [];
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toISODate(d);
    const hours = hoursFor(d).map((h) => ({ time: h, free: !taken[key]?.has(h) }));
    out.push({ date: key, day: d, hours, closed: hours.length === 0 });
  }
  return out;
}
