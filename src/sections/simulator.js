/**
 * Simulador de financiamento (SAC e Price).
 * Taxa mensal equivalente: (1 + a)^(1/12) - 1. Sem seguros, tarifas e TR.
 */
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const pct = (v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export function simulate({ valor, entradaPct, anos, taxaAno, sistema }) {
  const pv = valor * (1 - entradaPct / 100);
  const n = Math.round(anos * 12);
  const i = Math.pow(1 + taxaAno / 100, 1 / 12) - 1;
  let first; let last; let total; const series = [];
  if (sistema === 'price') {
    const pmt = (pv * i) / (1 - Math.pow(1 + i, -n));
    first = last = pmt;
    total = pmt * n;
    for (let k = 0; k <= 30; k++) series.push(pmt);
  } else {
    const amort = pv / n;
    first = amort + pv * i;
    last = amort + amort * i;
    total = pv + (i * pv * (n + 1)) / 2;
    for (let k = 0; k <= 30; k++) {
      const month = Math.round((k / 30) * (n - 1));
      series.push(amort + (pv - amort * month) * i);
    }
  }
  return { pv, n, first, last, total, juros: total - pv, series };
}

export function initSimulator() {
  const form = document.getElementById('simulador');
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const valorEl = $('sim-valor');
  const state = { sistema: 'sac' };

  const parseValor = () => Number(valorEl.value.replace(/\D/g, '')) || 0;

  function animateNumber(el, to) {
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = brl(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = brl(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function chart(series) {
    const svg = $('sim-chart');
    const max = Math.max(...series) * 1.08;
    const pts = series.map((v, k) => [(k / (series.length - 1)) * 300, 90 - (v / max) * 86]);
    const line = pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
    svg.innerHTML = `
      <defs><linearGradient id="simg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a56c" stop-opacity=".45"/><stop offset="1" stop-color="#c9a56c" stop-opacity="0"/></linearGradient></defs>
      <polygon points="0,90 ${line} 300,90" fill="url(#simg)"/>
      <polyline points="${line}" fill="none" stroke="#b08d57" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  }

  function update() {
    const entrada = Number($('sim-entrada').value);
    const anos = Number($('sim-prazo').value);
    const taxa = Number($('sim-taxa').value);
    $('sim-entrada-out').textContent = `${entrada}%`;
    $('sim-prazo-out').textContent = `${anos} anos`;
    $('sim-taxa-out').textContent = pct(taxa);
    $('sim-chart-end').textContent = `${anos} anos`;
    const r = simulate({ valor: parseValor(), entradaPct: entrada, anos, taxaAno: taxa, sistema: state.sistema });
    $('sim-first-label').textContent = state.sistema === 'price' ? 'Parcela fixa' : 'Primeira parcela';
    $('sim-last-label').textContent = state.sistema === 'price' ? 'Número de parcelas' : 'Última parcela';
    animateNumber($('sim-first'), r.first);
    $('sim-financiado').textContent = brl(r.pv);
    $('sim-last').textContent = state.sistema === 'price' ? `${r.n}` : brl(r.last);
    $('sim-juros').textContent = brl(r.juros);
    // bancos costumam limitar a parcela a cerca de 30% da renda
    $('sim-renda').textContent = brl(r.first / 0.3);
    chart(r.series);
    // preenchimento visual das barras
    form.querySelectorAll('input[type=range]').forEach((inp) => {
      const p = ((inp.value - inp.min) / (inp.max - inp.min)) * 100;
      inp.style.setProperty('--p', `${p}%`);
    });
  }

  valorEl.addEventListener('input', () => {
    const v = parseValor();
    valorEl.value = v ? brl(v) : '';
    update();
  });
  form.querySelectorAll('input[type=range]').forEach((inp) => inp.addEventListener('input', update));
  form.querySelectorAll('[data-sys]').forEach((b) => b.addEventListener('click', () => {
    state.sistema = b.dataset.sys;
    form.querySelectorAll('[data-sys]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    update();
  }));
  update();
}
