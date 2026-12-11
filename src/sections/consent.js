/**
 * Aviso de cookies e armazenamento (LGPD).
 * O site não usa cookies de publicidade nem de análise; o aviso informa o
 * armazenamento essencial e os serviços de terceiros (fontes e mapa).
 */
const KEY = 'aj-consent-v1';
const BASE = import.meta.env.BASE_URL;

export function initConsent() {
  const show = () => {
    if (document.querySelector('.consent')) return;
    const box = document.createElement('div');
    box.className = 'consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Aviso de privacidade');
    box.innerHTML = `
      <p><strong>Sem cookies de rastreamento.</strong> Guardamos no seu navegador só o que você enviar no agendamento. <a href="${BASE}privacidade/">Política de privacidade</a></p>
      <button type="button" class="btn btn-gold btn-sm">Entendi</button>`;
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add('is-in'));
    box.querySelector('button').addEventListener('click', () => {
      try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* modo privado */ }
      box.classList.remove('is-in');
      setTimeout(() => box.remove(), 400);
    });
  };
  let seen = null;
  try { seen = localStorage.getItem(KEY); } catch { /* modo privado */ }
  if (!seen) {
    // na página inicial, só depois da abertura
    if (document.documentElement.classList.contains('is-loading')) window.addEventListener('site:ready', () => setTimeout(show, 2200), { once: true });
    else setTimeout(show, 1800);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cookie-prefs]')) show();
  });
}
