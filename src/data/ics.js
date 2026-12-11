/** Gera um arquivo .ics (calendário) para a visita agendada. */
const pad = (n) => String(n).padStart(2, '0');

function stamp(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}

export function visitToIcs(lead) {
  const [y, m, d] = lead.visit.date.split('-').map(Number);
  const [hh, mm] = lead.visit.time.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const online = lead.visit.type === 'video';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Alto Jardim Imoveis//Agendamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${lead.id}@altojardim.demo`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${online ? 'Visita por vídeo' : 'Visita'} · Casa Jardim (${lead.id})`,
    `LOCATION:${online ? 'Videochamada (o link será enviado pelo corretor)' : 'Estrada das Oliveiras\\, 210 · Santo Antônio do Pinhal\\, SP'}`,
    `DESCRIPTION:Protocolo ${lead.id}. Um corretor da Alto Jardim Imóveis vai confirmar a visita.`,
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Visita à Casa Jardim',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function downloadIcs(lead) {
  const blob = new Blob([visitToIcs(lead)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `visita-casa-jardim-${lead.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
