import { createLead, listSlots } from '../data/leadsRepository.js';
import { downloadIcs } from '../data/ics.js';

const BASE = import.meta.env.BASE_URL;
const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEK_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const BUDGETS = ['Até R$ 1,5 mi', 'R$ 1,5 a 2 mi', 'R$ 2 a 2,5 mi', 'Acima de R$ 2,5 mi'];

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function maskPhone(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function formatVisit(v) {
  const [y, m, d] = v.date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${WEEK[dt.getDay()]}, ${d} de ${MONTHS[m - 1]} às ${v.time.replace(':', 'h')}`;
}

export function initSchedule(host) {
  if (!host) return;

  const data = {
    mode: 'visita', // visita | retorno
    visit: { date: null, time: null, type: 'presencial' },
    goal: 'morar', budget: BUDGETS[2], financing: 'nao', room: null, message: '',
    name: '', phone: '', email: '', contactPref: 'whatsapp', bestTime: 'tarde', consent: false,
  };
  let step = 0;
  let slots = null;
  let calMonth = null;

  function renderCalendar() {
    const bySlot = new Map(slots.map((d) => [d.date, d]));
    const first = slots[0].day;
    const last = slots[slots.length - 1].day;
    const y = calMonth.getFullYear();
    const m = calMonth.getMonth();
    const startPad = new Date(y, m, 1).getDay();
    const daysIn = new Date(y, m + 1, 0).getDate();
    const canPrev = new Date(y, m, 1) > new Date(first.getFullYear(), first.getMonth(), 1);
    const canNext = new Date(y, m + 1, 1) <= last;
    let cells = '';
    for (let i = 0; i < startPad; i++) cells += '<span class="sch-cell is-pad"></span>';
    for (let d = 1; d <= daysIn; d++) {
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const slot = bySlot.get(key);
      if (!slot) { cells += `<span class="sch-cell is-off" aria-hidden="true">${d}</span>`; continue; }
      const free = slot.hours.filter((h) => h.free).length;
      const state = slot.closed ? 'closed' : free ? (free <= 2 ? 'few' : 'free') : 'full';
      const label = `${d} de ${MONTHS_LONG[m]}: ${slot.closed ? 'sem visitas' : free ? `${free} horários livres` : 'lotado'}`;
      cells += `<button type="button" class="sch-cell is-${state} ${key === data.visit.date ? 'is-sel' : ''}" data-date="${key}" ${state === 'closed' || state === 'full' ? 'disabled' : ''} aria-label="${label}" aria-pressed="${key === data.visit.date}">${d}</button>`;
    }
    return `<div class="sch-cal">
      <div class="sch-cal-head">
        <button type="button" class="sch-cal-nav" data-cal="-1" ${canPrev ? '' : 'disabled'} aria-label="Mês anterior">‹</button>
        <strong>${MONTHS_LONG[m][0].toUpperCase()}${MONTHS_LONG[m].slice(1)} de ${y}</strong>
        <button type="button" class="sch-cal-nav" data-cal="1" ${canNext ? '' : 'disabled'} aria-label="Próximo mês">›</button>
      </div>
      <div class="sch-cal-week" aria-hidden="true"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div>
      <div class="sch-cal-grid">${cells}</div>
      <p class="sch-cal-legend"><span class="lg free"></span>livre <span class="lg few"></span>últimos horários <span class="lg full"></span>lotado</p>
    </div>`;
  }

  function hoursHTML(sel) {
    return `<p class="sch-hours-title">${sel ? `Horários de ${WEEK_LONG[sel.day.getDay()]}, ${sel.day.getDate()} de ${MONTHS_LONG[sel.day.getMonth()]}` : 'Selecione um dia no calendário'}</p>
            <div class="sch-hours" role="listbox" aria-label="Horários">
              ${sel ? sel.hours.map((h, i) => `<button type="button" role="option" style="--i:${i}" class="sch-hour ${h.time === data.visit.time ? 'is-sel' : ''}" data-time="${h.time}" ${h.free ? '' : 'disabled'} aria-selected="${h.time === data.visit.time}"><span>${h.time}</span><small>${h.free ? 'livre' : 'ocupado'}</small></button>`).join('') : ''}
            </div>`;
  }

  /* ---------- Transições entre etapas ----------
     A etapa atual desliza e some, a nova entra do lado certo e a altura do
     cartão acompanha a troca, sem salto. dir: 1 avança, -1 volta. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  let busy = false;
  async function swap(dir, fn) {
    if (reduce || busy) { await fn(); return; }
    busy = true;
    try {
      const h0 = body.offsetHeight;
      const n0 = nav.offsetHeight;
      const out = [body, nav].map((el) => el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${dir * -26}px, 0, 0)` }],
        { duration: 220, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
      ));
      await Promise.all(out.map((a) => a.finished.catch(() => {})));
      await fn();
      const h1 = body.offsetHeight;
      const n1 = nav.offsetHeight;
      body.style.overflow = 'hidden';
      const grow = body.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 460, easing: EASE });
      if (n0 !== n1) nav.animate([{ height: `${n0}px` }, { height: `${n1}px` }], { duration: 460, easing: EASE });
      const ins = [body, nav].map((el, i) => el.animate(
        [{ opacity: 0, transform: `translate3d(${dir * 34}px, 0, 0)` }, { opacity: 1, transform: 'none' }],
        { duration: 560, delay: i * 60, easing: EASE, fill: 'backwards' },
      ));
      out.forEach((a) => a.cancel());
      // os itens da nova etapa entram em cascata
      body.querySelectorAll('h3, .sch-options > *, .sch-cal, .sch-hours-box, .sch-vtype > *, .sch-grid > *, .sch-field, .sch-check, .sch-summary, .sch-chip').forEach((el, i) => {
        el.animate([{ opacity: 0, transform: 'translate3d(0, 12px, 0)' }, { opacity: 1, transform: 'none' }],
          { duration: 520, delay: 60 + Math.min(i, 8) * 45, easing: EASE, fill: 'backwards' });
      });
      await grow.finished.catch(() => {});
      body.style.overflow = '';
      await Promise.all(ins.map((a) => a.finished.catch(() => {})));
    } finally {
      busy = false;
    }
  }

  const steps = () => (data.mode === 'visita' ? ['tipo', 'horario', 'interesse', 'contato'] : ['tipo', 'interesse', 'contato']);
  const LABELS = { tipo: 'Atendimento', horario: 'Data e horário', interesse: 'Seu interesse', contato: 'Seus dados' };

  host.innerHTML = '<form class="sch" novalidate><div class="sch-progress"></div><div class="sch-body" aria-live="polite"></div><div class="sch-nav"></div></form>';
  const form = host.querySelector('form');
  const progress = host.querySelector('.sch-progress');
  const body = host.querySelector('.sch-body');
  const nav = host.querySelector('.sch-nav');

  function renderProgress() {
    const list = steps();
    progress.innerHTML = list.map((s, i) => `<span class="${i < step ? 'done' : i === step ? 'current' : ''}"><b>${i + 1}</b>${LABELS[s]}</span>`).join('');
  }

  function renderNav(errorText = '') {
    const list = steps();
    const last = step === list.length - 1;
    nav.innerHTML = `
      ${errorText ? `<p class="sch-error" role="alert">${esc(errorText)}</p>` : ''}
      ${step > 0 ? '<button type="button" class="btn btn-outline sch-btn" data-back>Voltar</button>' : '<span></span>'}
      <button type="submit" class="btn btn-gold sch-btn" data-next>${last ? (data.mode === 'visita' ? 'Confirmar agendamento' : 'Enviar solicitação') : 'Continuar'}</button>`;
  }

  function option(name, value, label, desc = '', checked = false, extra = '') {
    return `<label class="sch-option ${extra}"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}/>
      <span><strong>${label}</strong>${desc ? `<small>${desc}</small>` : ''}</span></label>`;
  }

  async function renderStep() {
    renderProgress();
    const s = steps()[step];
    if (s === 'tipo') {
      body.innerHTML = `
        <h3>Como prefere ser atendido?</h3>
        <div class="sch-options">
          ${option('mode', 'visita', 'Agendar uma visita', 'Escolha dia e horário para conhecer a casa modelo', data.mode === 'visita', 'big')}
          ${option('mode', 'retorno', 'Quero que um corretor me ligue', 'Sem horário marcado: retornamos em até 2 horas úteis', data.mode === 'retorno', 'big')}
        </div>
        ${data.room ? `<p class="sch-chip">Interesse vindo da planta 3D: <strong>${esc(data.room)}</strong> <button type="button" data-clear-room aria-label="Remover">×</button></p>` : ''}`;
    }
    if (s === 'horario') {
      body.innerHTML = '<h3>Escolha o dia e o horário</h3><div class="sch-loading">Carregando agenda…</div>';
      slots = await listSlots(45);
      if (steps()[step] !== 'horario') return;
      if (!data.visit.date) data.visit.date = slots.find((d) => !d.closed && d.hours.some((h) => h.free))?.date;
      const sel = slots.find((d) => d.date === data.visit.date);
      if (!calMonth) calMonth = sel ? new Date(sel.day.getFullYear(), sel.day.getMonth(), 1) : new Date(slots[0].day.getFullYear(), slots[0].day.getMonth(), 1);
      body.innerHTML = `
        <h3>Escolha o dia e o horário</h3>
        <div class="sch-cal-wrap">
          ${renderCalendar()}
          <div class="sch-side">
            <div class="sch-hours-box">${hoursHTML(sel)}</div>
            <div class="sch-options two sch-vtype" role="radiogroup" aria-label="Tipo de visita">
              ${option('vtype', 'presencial', 'Presencial', 'Na casa, com um corretor', data.visit.type === 'presencial')}
              ${option('vtype', 'video', 'Por vídeo', 'Ao vivo, com um corretor', data.visit.type === 'video')}
            </div>
          </div>
        </div>`;
    }
    if (s === 'interesse') {
      body.innerHTML = `
        <h3>Conte um pouco sobre o que procura</h3>
        <div class="sch-options two">
          ${option('goal', 'morar', 'Para morar', '', data.goal === 'morar')}
          ${option('goal', 'investir', 'Para investir', '', data.goal === 'investir')}
        </div>
        <div class="sch-grid">
          <label class="sch-field"><span>Faixa de investimento</span>
            <select name="budget">${BUDGETS.map((b) => `<option ${b === data.budget ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
          <label class="sch-field"><span>Pretende financiar?</span>
            <select name="financing"><option value="nao" ${data.financing === 'nao' ? 'selected' : ''}>Não, à vista</option><option value="sim" ${data.financing === 'sim' ? 'selected' : ''}>Sim, parte do valor</option><option value="avaliar" ${data.financing === 'avaliar' ? 'selected' : ''}>Quero avaliar</option></select></label>
        </div>
        <label class="sch-field"><span>Mensagem (opcional)</span>
          <textarea name="message" rows="3" maxlength="600" placeholder="Dúvidas, permuta, pets, o que quiser contar">${esc(data.message)}</textarea></label>`;
    }
    if (s === 'contato') {
      body.innerHTML = `
        <h3>Para quem o corretor deve retornar?</h3>
        <div class="sch-grid">
          <label class="sch-field full"><span>Nome completo</span><input name="name" autocomplete="name" required value="${esc(data.name)}" /></label>
          <label class="sch-field"><span>Celular / WhatsApp</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000" required value="${esc(data.phone)}" /></label>
          <label class="sch-field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required value="${esc(data.email)}" /></label>
          <label class="sch-field"><span>Prefere contato por</span>
            <select name="contactPref"><option value="whatsapp">WhatsApp</option><option value="ligacao">Ligação</option><option value="email">E-mail</option></select></label>
          <label class="sch-field"><span>Melhor período</span>
            <select name="bestTime"><option value="manha">Manhã</option><option value="tarde">Tarde</option><option value="noite">Noite</option></select></label>
        </div>
        <label class="sch-check"><input type="checkbox" name="consent" ${data.consent ? 'checked' : ''}/>
          <span>Autorizo o uso dos meus dados apenas para este atendimento, conforme a <a href="${BASE}privacidade/" target="_blank" rel="noopener">política de privacidade</a>.</span></label>
        ${data.mode === 'visita' && data.visit.date ? `<p class="sch-summary">Visita ${data.visit.type === 'video' ? 'por vídeo' : 'presencial'} · ${formatVisit(data.visit)}</p>` : ''}`;
      body.querySelector('[name=contactPref]').value = data.contactPref;
      body.querySelector('[name=bestTime]').value = data.bestTime;
    }
    renderNav();
  }

  function collect() {
    const f = new FormData(form);
    const s = steps()[step];
    if (s === 'tipo') data.mode = f.get('mode') || data.mode;
    if (s === 'horario') data.visit.type = f.get('vtype') || data.visit.type;
    if (s === 'interesse') {
      data.goal = f.get('goal');
      data.budget = f.get('budget');
      data.financing = f.get('financing');
      data.message = String(f.get('message') || '').trim();
    }
    if (s === 'contato') {
      data.name = String(f.get('name') || '').trim();
      data.phone = String(f.get('phone') || '').trim();
      data.email = String(f.get('email') || '').trim();
      data.contactPref = f.get('contactPref');
      data.bestTime = f.get('bestTime');
      data.consent = f.get('consent') === 'on';
    }
  }

  function validate() {
    const s = steps()[step];
    body.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    const mark = (name) => body.querySelector(`[name=${name}]`)?.closest('.sch-field, .sch-check')?.classList.add('is-invalid');
    if (s === 'horario' && (!data.visit.date || !data.visit.time)) return 'Escolha um dia e um horário livre.';
    if (s === 'contato') {
      const errs = [];
      if (data.name.split(/\s+/).filter(Boolean).length < 2) { mark('name'); errs.push('nome e sobrenome'); }
      if (data.phone.replace(/\D/g, '').length < 10) { mark('phone'); errs.push('um celular com DDD'); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) { mark('email'); errs.push('um e-mail válido'); }
      if (!data.consent) { mark('consent'); errs.push('a autorização de uso dos dados'); }
      if (errs.length) return `Falta informar ${errs.join(', ').replace(/, ([^,]*)$/, ' e $1')}.`;
    }
    return '';
  }

  async function submit() {
    const btn = nav.querySelector('[data-next]');
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    try {
      const lead = await createLead({
        type: data.mode,
        name: data.name, phone: data.phone, email: data.email,
        contactPref: data.contactPref, bestTime: data.bestTime,
        goal: data.goal, budget: data.budget, financing: data.financing,
        room: data.room, message: data.message, consent: true,
        visit: data.mode === 'visita' ? { ...data.visit } : null,
      });
      await swap(1, () => renderDone(lead));
    } catch (err) {
      if (err.message === 'slot-taken') {
        data.visit.time = null;
        step = steps().indexOf('horario');
        await renderStep();
        renderNav('Esse horário acabou de ser reservado. Escolha outro, por favor.');
        return;
      }
      console.error(err);
      renderNav('Não foi possível enviar agora. Tente de novo em instantes.');
    }
  }

  function renderDone(lead) {
    progress.innerHTML = '';
    nav.innerHTML = '';
    const first = lead.name.split(' ')[0];
    const resumo = lead.visit
      ? `Visita ${lead.visit.type === 'video' ? 'por vídeo' : 'presencial'} na Casa Jardim: ${formatVisit(lead.visit)}. Protocolo ${lead.id}.`
      : `Pedido de retorno sobre a Casa Jardim. Protocolo ${lead.id}.`;
    body.innerHTML = `
      <div class="sch-done">
        <div class="sch-done-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
        <p class="eyebrow">Solicitação recebida</p>
        <h3>Obrigado, ${esc(first)}!</h3>
        <p class="sch-protocol">Protocolo <strong>${lead.id}</strong></p>
        <p>${lead.visit
          ? `Sua visita ficou pré-agendada para <strong>${formatVisit(lead.visit)}</strong>${lead.visit.type === 'video' ? ', por videochamada' : ''}. Um corretor vai confirmar pelo ${{ whatsapp: 'WhatsApp', ligacao: 'telefone', email: 'e-mail' }[lead.contactPref]}.`
          : `Um corretor vai entrar em contato pelo ${{ whatsapp: 'WhatsApp', ligacao: 'telefone', email: 'e-mail' }[lead.contactPref]} no período da ${{ manha: 'manhã', tarde: 'tarde', noite: 'noite' }[lead.bestTime]}.`}</p>
        <div class="sch-done-actions">
          ${lead.visit ? '<button type="button" class="btn btn-gold btn-sm" data-ics>Adicionar à agenda</button>' : ''}
          <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(resumo)}">Guardar resumo no WhatsApp</a>
        </div>
        <p class="sch-demo">Demonstração: <a href="${BASE}corretor/?lead=${lead.id}" target="_blank" rel="noopener">veja este pedido no painel do corretor</a>.</p>
        <button type="button" class="link-arrow sch-again" data-again>Fazer outra solicitação</button>
      </div>`;
    body.querySelector('[data-ics]')?.addEventListener('click', () => downloadIcs(lead));
    body.querySelector('[data-again]').addEventListener('click', () => {
      Object.assign(data, { visit: { date: null, time: null, type: 'presencial' }, message: '', consent: false, room: null });
      calMonth = null;
      step = 0;
      swap(-1, renderStep);
    });
  }

  /* ---------------- Eventos ---------------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    collect();
    const err = validate();
    if (err) { renderNav(err); return; }
    if (step === steps().length - 1) { submit(); return; }
    step += 1;
    await swap(1, renderStep);
    body.querySelector('h3')?.focus?.({ preventScroll: true });
  });
  form.addEventListener('click', async (e) => {
    if (e.target.closest('[data-back]')) {
      if (busy) return;
      collect();
      step = Math.max(0, step - 1);
      swap(-1, renderStep);
      return;
    }
    const calBtn = e.target.closest('[data-cal]');
    if (calBtn && !calBtn.disabled) {
      collect();
      const dir = Number(calBtn.dataset.cal);
      calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + dir, 1);
      const cal = body.querySelector('.sch-cal');
      cal.outerHTML = renderCalendar();
      const fresh = body.querySelector('.sch-cal');
      if (!reduce) {
        fresh.querySelector('.sch-cal-grid').animate([{ opacity: 0, transform: `translate3d(${dir * 30}px, 0, 0)` }, { opacity: 1, transform: 'none' }], { duration: 480, easing: EASE });
        fresh.querySelector('.sch-cal-head strong').animate([{ opacity: 0, transform: 'translate3d(0, 8px, 0)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
      }
      fresh.querySelector(`[data-cal="${dir}"]`)?.focus({ preventScroll: true });
      return;
    }
    const day = e.target.closest('[data-date]');
    if (day) {
      collect();
      data.visit.date = day.dataset.date;
      data.visit.time = null;
      body.querySelectorAll('[data-date]').forEach((b) => {
        const on = b === day;
        b.classList.toggle('is-sel', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const sel = slots.find((d) => d.date === data.visit.date);
      const box = body.querySelector('.sch-hours-box');
      box.innerHTML = hoursHTML(sel);
      if (!reduce) {
        box.querySelector('.sch-hours-title').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
        box.querySelectorAll('.sch-hour').forEach((b, i) => b.animate(
          [{ opacity: 0, transform: 'translate3d(0, 10px, 0) scale(.96)' }, { opacity: 1, transform: 'none' }],
          { duration: 460, delay: i * 50, easing: EASE, fill: 'backwards' },
        ));
      }
      renderNav();
      return;
    }
    const hour = e.target.closest('[data-time]');
    if (hour) {
      data.visit.time = hour.dataset.time;
      form.querySelectorAll('[data-time]').forEach((b) => {
        b.classList.toggle('is-sel', b === hour);
        b.setAttribute('aria-selected', String(b === hour));
      });
      renderNav();
    }
    if (e.target.closest('[data-clear-room]')) {
      data.room = null;
      const chip = body.querySelector('.sch-chip');
      if (reduce || !chip) renderStep();
      else chip.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 260, easing: 'ease-in' }).finished.then(() => renderStep());
    }
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'mode') { data.mode = e.target.value; renderProgress(); renderNav(); }
  });
  form.addEventListener('input', (e) => {
    if (e.target.name === 'phone') e.target.value = maskPhone(e.target.value);
  });

  // Vindo de um botão "Agendar visita" (ex.: do cartão de um cômodo)
  window.addEventListener('schedule:focus', (e) => {
    const room = e.detail?.room;
    if (room && room !== data.room) {
      data.room = room;
      data.mode = 'visita';
      if (step === 0) renderStep();
    }
  });

  renderStep();
}
