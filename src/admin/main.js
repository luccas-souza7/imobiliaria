import {
  listLeads, getLead, updateLead, addNote, deleteLead, resetDemoData, onLeadsChanged, STATUSES, toISODate,
} from '../data/leadsRepository.js';

const SESSION_KEY = 'aj-broker-demo';
const BROKERS = ['Marina Costa', 'André Vilela'];
const WEEK = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const PREF = { whatsapp: 'WhatsApp', ligacao: 'Ligação', email: 'E-mail' };
const TIME = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
const statusLabel = Object.fromEntries(STATUSES.map((s) => [s.id, s.label]));

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const state = { leads: [], tab: 'funil', weekOffset: 0, openId: null, q: '', fStatus: '', fType: '' };

/* ---------------- Utilidades de data ---------------- */
const parseDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
function fmtVisit(v) {
  const d = parseDate(v.date);
  return `${WEEK[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} · ${v.time}`;
}
function ago(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  if (diff < 1) return 'agora';
  if (diff < 60) return `há ${Math.round(diff)} min`;
  if (diff < 60 * 24) return `há ${Math.round(diff / 60)} h`;
  const days = Math.round(diff / 1440);
  return days === 1 ? 'ontem' : `há ${days} dias`;
}
const fmtDateTime = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const digits = (p) => p.replace(/\D/g, '');

/* ---------------- Entrada ---------------- */
function enter() {
  sessionStorage.setItem(SESSION_KEY, '1');
  $('#gate').hidden = true;
  $('#app').hidden = false;
  refresh().then(() => {
    const id = new URLSearchParams(location.search).get('lead');
    if (id) openDetail(id);
  });
}
$('#enter-demo').addEventListener('click', enter);
$('[data-logout]').addEventListener('click', () => {
  sessionStorage.removeItem(SESSION_KEY);
  location.href = location.pathname;
});
if (sessionStorage.getItem(SESSION_KEY) || new URLSearchParams(location.search).get('lead')) enter();

/* ---------------- Render geral ---------------- */
async function refresh() {
  state.leads = await listLeads();
  renderKpis();
  if (state.tab === 'funil') renderKanban();
  if (state.tab === 'lista') renderList();
  if (state.tab === 'agenda') renderAgenda();
  if (state.openId) renderDetail(await getLead(state.openId));
}

function renderKpis() {
  const L = state.leads;
  const today = new Date();
  const in7 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const todayKey = toISODate(today);
  const weekVisits = L.filter((l) => l.visit && l.status !== 'perdido' && l.visit.date >= todayKey && parseDate(l.visit.date) < in7).length;
  const closed = L.filter((l) => l.status === 'fechado').length;
  const decided = L.filter((l) => ['fechado', 'perdido', 'proposta'].includes(l.status)).length;
  const kpis = [
    { label: 'Leads novos', value: L.filter((l) => l.status === 'novo').length, hint: 'aguardando primeiro contato', tone: 'gold' },
    { label: 'Visitas nos próximos 7 dias', value: weekVisits, hint: 'presenciais e por vídeo' },
    { label: 'Em negociação', value: L.filter((l) => l.status === 'proposta').length, hint: 'com proposta enviada' },
    { label: 'Conversão', value: `${decided ? Math.round((closed / decided) * 100) : 0}%`, hint: `${closed} fechado(s) de ${decided} decididos` },
    { label: 'Total no funil', value: L.length, hint: `${L.filter((l) => l.source === 'site').length} vindo(s) do site agora` },
  ];
  $('#kpis').innerHTML = kpis.map((k) => `<div class="kpi ${k.tone || ''}"><span>${k.label}</span><strong>${k.value}</strong><small>${k.hint}</small></div>`).join('');
}

function leadCard(l) {
  return `<article class="card" draggable="true" data-id="${l.id}" tabindex="0">
    <header><span class="avatar sm">${esc(initials(l.name))}</span><div><strong>${esc(l.name)}</strong><small>${l.id}</small></div></header>
    ${l.visit ? `<p class="chip ${l.visit.type === 'video' ? 'video' : ''}">${l.visit.type === 'video' ? 'Vídeo' : 'Visita'} · ${fmtVisit(l.visit)}</p>` : '<p class="chip muted">Pedido de retorno</p>'}
    ${l.room ? `<p class="card-room">Gostou de: ${esc(l.room)}</p>` : ''}
    <footer><span>${esc(l.budget || '')}</span><span>${ago(l.createdAt)}</span></footer>
  </article>`;
}

function renderKanban() {
  const host = $('#kanban');
  host.innerHTML = STATUSES.map((s) => {
    const items = state.leads.filter((l) => l.status === s.id);
    return `<div class="col" data-status="${s.id}">
      <h3><span class="dot ${s.id}"></span>${s.label}<em>${items.length}</em></h3>
      <div class="col-body">${items.map(leadCard).join('') || '<p class="empty">Nenhum cliente aqui</p>'}</div>
    </div>`;
  }).join('');
}

function filtered() {
  const q = state.q.toLowerCase();
  return state.leads.filter((l) => {
    if (state.fStatus && l.status !== state.fStatus) return false;
    if (state.fType === 'visita' && !l.visit) return false;
    if (state.fType === 'retorno' && l.visit) return false;
    if (!q) return true;
    return [l.name, l.id, l.email, l.phone, digits(l.phone)].some((v) => String(v).toLowerCase().includes(q));
  });
}

function renderList() {
  const rows = filtered();
  $('#rows').innerHTML = rows.length
    ? rows.map((l) => `<tr data-id="${l.id}" tabindex="0">
      <td class="mono">${l.id}</td>
      <td><strong>${esc(l.name)}</strong><small>${l.goal === 'investir' ? 'Investir' : 'Morar'} · ${esc(l.budget || '')}</small></td>
      <td>${esc(l.phone)}<small>${esc(l.email)}</small></td>
      <td>${esc(l.room || '—')}</td>
      <td>${l.visit ? `${fmtVisit(l.visit)}<small>${l.visit.type === 'video' ? 'Por vídeo' : 'Presencial'}</small>` : '<span class="muted">Retorno</span>'}</td>
      <td><span class="badge ${l.status}">${statusLabel[l.status]}</span></td>
      <td>${ago(l.createdAt)}</td></tr>`).join('')
    : '<tr><td colspan="7" class="empty">Nenhum cliente encontrado.</td></tr>';
}

function weekStart(offset) {
  const t = new Date();
  const monday = new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7) + offset * 7);
  return monday;
}

function renderAgenda() {
  const start = weekStart(state.weekOffset);
  const days = Array.from({ length: 6 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const end = days[5];
  $('#week-label').textContent = `${days[0].getDate()} ${MONTHS[days[0].getMonth()]} a ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  const todayKey = toISODate(new Date());
  $('#agenda').innerHTML = days.map((d) => {
    const key = toISODate(d);
    const visits = state.leads.filter((l) => l.visit?.date === key && l.status !== 'perdido').sort((a, b) => a.visit.time.localeCompare(b.visit.time));
    return `<div class="day ${key === todayKey ? 'today' : ''}">
      <h3>${WEEK[d.getDay()]}<strong>${d.getDate()}</strong></h3>
      ${visits.map((l) => `<button class="slot ${l.visit.type}" data-id="${l.id}"><b>${l.visit.time}</b>${esc(l.name)}<small>${l.visit.type === 'video' ? 'Por vídeo' : 'Presencial'} · ${esc(l.broker || 'Sem corretor')}</small></button>`).join('') || '<p class="empty">Sem visitas</p>'}
    </div>`;
  }).join('');
}

/* ---------------- Detalhe ---------------- */
async function openDetail(id) {
  const lead = await getLead(id);
  if (!lead) { toast('Cliente não encontrado'); return; }
  state.openId = id;
  renderDetail(lead);
  $('#drawer').hidden = false;
  requestAnimationFrame(() => $('#drawer').classList.add('is-open'));
}
function closeDetail() {
  state.openId = null;
  $('#drawer').classList.remove('is-open');
  setTimeout(() => { $('#drawer').hidden = true; }, 250);
}

function renderDetail(l) {
  if (!l) { closeDetail(); return; }
  const wa = `https://wa.me/55${digits(l.phone)}?text=${encodeURIComponent(`Olá, ${l.name.split(' ')[0]}! Aqui é da Alto Jardim Imóveis, sobre a Casa Jardim (protocolo ${l.id}).`)}`;
  $('#detail').innerHTML = `
    <div class="d-head">
      <span class="avatar lg">${esc(initials(l.name))}</span>
      <div><p class="mono">${l.id}${l.source === 'site' ? ' · <span class="new-tag">via site</span>' : ''}</p><h2>${esc(l.name)}</h2>
      <p class="muted">Recebido ${fmtDateTime(l.createdAt)}</p></div>
    </div>
    <div class="d-actions">
      <a class="btn btn-sm btn-gold" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="btn btn-sm btn-outline" href="tel:+55${digits(l.phone)}">Ligar</a>
      <a class="btn btn-sm btn-outline" href="mailto:${esc(l.email)}?subject=${encodeURIComponent(`Casa Jardim · ${l.id}`)}">E-mail</a>
    </div>
    <div class="d-grid">
      <label>Status<select data-field="status">${STATUSES.map((s) => `<option value="${s.id}" ${s.id === l.status ? 'selected' : ''}>${s.label}</option>`).join('')}</select></label>
      <label>Corretor<select data-field="broker"><option value="">Sem corretor</option>${BROKERS.map((b) => `<option ${b === l.broker ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
    </div>
    <dl class="d-info">
      <div><dt>Telefone</dt><dd>${esc(l.phone)}</dd></div>
      <div><dt>E-mail</dt><dd>${esc(l.email)}</dd></div>
      <div><dt>Prefere</dt><dd>${PREF[l.contactPref] || '—'} · ${TIME[l.bestTime] || '—'}</dd></div>
      <div><dt>Objetivo</dt><dd>${l.goal === 'investir' ? 'Investir' : 'Morar'}</dd></div>
      <div><dt>Faixa</dt><dd>${esc(l.budget || '—')}</dd></div>
      <div><dt>Financiamento</dt><dd>${{ sim: 'Sim, parte do valor', nao: 'Não, à vista', avaliar: 'Quer avaliar' }[l.financing] || '—'}</dd></div>
      <div><dt>Visita</dt><dd>${l.visit ? `${fmtVisit(l.visit)} · ${l.visit.type === 'video' ? 'Por vídeo' : 'Presencial'}` : 'Pediu retorno'}</dd></div>
      <div><dt>Cômodo de interesse</dt><dd>${esc(l.room || '—')}</dd></div>
    </dl>
    ${l.message ? `<blockquote class="d-msg">“${esc(l.message)}”</blockquote>` : ''}
    <h3>Anotações</h3>
    <form class="d-note" data-note><textarea name="note" rows="2" placeholder="Ex.: ligar quinta à tarde, quer ver com o arquiteto" required></textarea><button class="btn btn-sm btn-gold">Salvar</button></form>
    <ul class="notes">${(l.notes || []).slice().reverse().map((n) => `<li><p>${esc(n.text)}</p><small>${esc(n.author)} · ${fmtDateTime(n.at)}</small></li>`).join('') || '<li class="muted">Nenhuma anotação ainda.</li>'}</ul>
    <h3>Histórico</h3>
    <ol class="timeline">${(l.history || []).slice().reverse().map((h) => `<li><span>${esc(h.text)}</span><small>${fmtDateTime(h.at)}</small></li>`).join('')}</ol>
    <button class="link-danger" data-delete>Excluir este cliente</button>`;
}

$('#drawer').addEventListener('click', async (e) => {
  if (e.target.id === 'drawer' || e.target.closest('[data-close]')) closeDetail();
  if (e.target.closest('[data-delete]') && state.openId) {
    if (!confirm('Excluir este cliente do painel? Esta ação não pode ser desfeita.')) return;
    await deleteLead(state.openId);
    closeDetail();
    toast('Cliente excluído');
  }
});
$('#drawer').addEventListener('change', async (e) => {
  const field = e.target.dataset.field;
  if (!field || !state.openId) return;
  const value = e.target.value || null;
  const text = field === 'status' ? `Status alterado para “${statusLabel[value]}”` : value ? `Atribuído a ${value}` : 'Corretor removido';
  await updateLead(state.openId, { [field]: value }, text);
  toast(text);
});
$('#drawer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const ta = e.target.querySelector('textarea');
  const text = ta.value.trim();
  if (!text || !state.openId) return;
  await addNote(state.openId, text, 'Marina Costa');
  toast('Anotação salva');
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.openId) closeDetail(); });

/* ---------------- Interações ---------------- */
document.addEventListener('click', (e) => {
  const open = e.target.closest('.card[data-id], tr[data-id], .slot[data-id]');
  if (open && !e.target.closest('#drawer')) openDetail(open.dataset.id);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const open = e.target.closest?.('.card[data-id], tr[data-id]');
    if (open) openDetail(open.dataset.id);
  }
});

$$('[data-tab]').forEach((b) => b.addEventListener('click', () => {
  state.tab = b.dataset.tab;
  $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  $$('.view').forEach((v) => { v.hidden = v.id !== `view-${state.tab}`; });
  refresh();
}));

$('#f-status').innerHTML += STATUSES.map((s) => `<option value="${s.id}">${s.label}</option>`).join('');
$('#q').addEventListener('input', (e) => { state.q = e.target.value; renderList(); });
$('#f-status').addEventListener('change', (e) => { state.fStatus = e.target.value; renderList(); });
$('#f-type').addEventListener('change', (e) => { state.fType = e.target.value; renderList(); });
$$('[data-week]').forEach((b) => b.addEventListener('click', () => {
  const v = Number(b.dataset.week);
  state.weekOffset = v === 0 ? 0 : state.weekOffset + v;
  renderAgenda();
}));

// Arrastar e soltar no funil
let dragId = null;
document.addEventListener('dragstart', (e) => {
  const card = e.target.closest?.('.card');
  if (!card) return;
  dragId = card.dataset.id;
  card.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragId);
});
document.addEventListener('dragend', (e) => { e.target.closest?.('.card')?.classList.remove('dragging'); $$('.col').forEach((c) => c.classList.remove('over')); });
document.addEventListener('dragover', (e) => {
  const col = e.target.closest?.('.col');
  if (!col || !dragId) return;
  e.preventDefault();
  $$('.col').forEach((c) => c.classList.toggle('over', c === col));
});
document.addEventListener('drop', async (e) => {
  const col = e.target.closest?.('.col');
  if (!col || !dragId) return;
  e.preventDefault();
  const status = col.dataset.status;
  const lead = state.leads.find((l) => l.id === dragId);
  dragId = null;
  if (!lead || lead.status === status) return;
  await updateLead(lead.id, { status }, `Status alterado para “${statusLabel[status]}”`);
  toast(`${lead.name.split(' ')[0]} → ${statusLabel[status]}`);
});

$('[data-export]').addEventListener('click', () => {
  const cols = ['id', 'createdAt', 'status', 'broker', 'name', 'phone', 'email', 'contactPref', 'bestTime', 'goal', 'budget', 'financing', 'room', 'visitDate', 'visitTime', 'visitType', 'message'];
  const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [cols.join(';')].concat(state.leads.map((l) => cols.map((c) => {
    if (c === 'visitDate') return csvEsc(l.visit?.date);
    if (c === 'visitTime') return csvEsc(l.visit?.time);
    if (c === 'visitType') return csvEsc(l.visit?.type);
    return csvEsc(l[c]);
  }).join(';')));
  const blob = new Blob([`﻿${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `leads-casa-jardim-${toISODate(new Date())}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('CSV exportado');
});
$('[data-reset]').addEventListener('click', async () => {
  if (!confirm('Restaurar os dados de exemplo? As solicitações feitas no site neste navegador serão apagadas.')) return;
  await resetDemoData();
  toast('Dados de exemplo restaurados');
});

/* ---------------- Toasts e tempo real ---------------- */
function toast(text) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2800);
  setTimeout(() => t.remove(), 3300);
}

onLeadsChanged(async (msg) => {
  if ($('#app').hidden) return;
  await refresh();
  if (msg?.type === 'created' && msg.id) {
    const l = state.leads.find((x) => x.id === msg.id);
    if (l) toast(`Novo pedido do site: ${l.name} (${l.id})`);
  }
});
