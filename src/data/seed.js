/**
 * Leads fictícios para o painel do corretor não começar vazio.
 * Datas relativas a "hoje", para a demonstração parecer sempre atual.
 */
const PEOPLE = [
  ['Camila Ferreira', 'camila.ferreira@exemplo.com'],
  ['Rafael Nogueira', 'rafael.nogueira@exemplo.com'],
  ['Juliana Prado', 'ju.prado@exemplo.com'],
  ['Marcos Albuquerque', 'marcos.alb@exemplo.com'],
  ['Patrícia Lemos', 'patricia.lemos@exemplo.com'],
  ['Eduardo Sampaio', 'edu.sampaio@exemplo.com'],
  ['Beatriz Carvalho', 'bia.carvalho@exemplo.com'],
  ['Thiago Monteiro', 'thiago.m@exemplo.com'],
  ['Fernanda Rocha', 'fernanda.rocha@exemplo.com'],
  ['Gustavo Pires', 'gustavo.pires@exemplo.com'],
  ['Larissa Andrade', 'larissa.andrade@exemplo.com'],
  ['Ricardo Teles', 'ricardo.teles@exemplo.com'],
];

const BUDGETS = ['Até R$ 1,5 mi', 'R$ 1,5 a 2 mi', 'R$ 2 a 2,5 mi', 'Acima de R$ 2,5 mi'];
const ROOMS = [null, 'Varanda gourmet', 'Cozinha', 'Suíte master', 'Jardim e piscina', null, 'Estar', null];
const MESSAGES = [
  'Gostaria de saber se aceitam permuta por apartamento.',
  'Tenho interesse em financiar parte do valor.',
  'Vi a planta 3D e gostei muito da varanda gourmet.',
  'A casa aceita pets? Temos dois cachorros.',
  '',
  'Quero levar meu arquiteto na visita.',
  'Qual o valor do condomínio e do IPTU?',
  '',
];

const BROKERS = ['Marina Costa', 'André Vilela'];

function at(base, dayOffset, hour = 10, min = 0) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hour, min);
  return d;
}
const iso = (d) => d.toISOString();
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function nextWorkday(base, offset) {
  let d = at(base, offset);
  while (d.getDay() === 0) d = at(d, 1);
  return d;
}

export function seedLeads(today) {
  // [pessoa, criado há N dias, status, visita em +N dias (ou null), hora, tipo]
  const plan = [
    [0, 0, 'novo', null],
    [1, 0, 'novo', null],
    [2, 1, 'visita', 2, '10:00', 'presencial'],
    [3, 2, 'contato', null],
    [4, 3, 'visita', 3, '14:30', 'video'],
    [5, 4, 'proposta', null],
    [6, 5, 'visita', 5, '11:00', 'presencial'],
    [7, 7, 'contato', null],
    [8, 9, 'fechado', null],
    [9, 11, 'perdido', null],
    [10, 1, 'novo', null],
    [11, 6, 'visita', 1, '16:30', 'presencial'],
  ];
  return plan.map(([p, ago, status, visitIn, time, vtype], i) => {
    const [name, email] = PEOPLE[p];
    const created = at(today, -ago, 9 + (i % 8), (i * 17) % 60);
    const visitDay = visitIn != null ? nextWorkday(today, visitIn) : null;
    const isSaturday = visitDay?.getDay() === 6;
    const visitTime = isSaturday && time > '12:00' ? '10:00' : time;
    const broker = status === 'novo' ? null : BROKERS[i % 2];
    const history = [{ at: iso(created), text: visitDay ? 'Visita solicitada pelo site' : 'Pedido de retorno pelo site' }];
    if (status !== 'novo') history.push({ at: iso(at(created, 0, created.getHours() + 1)), text: `Atribuído a ${broker}` });
    if (status === 'proposta') history.push({ at: iso(at(today, -1, 15)), text: 'Proposta enviada: R$ 2.250.000' });
    if (status === 'fechado') history.push({ at: iso(at(today, -2, 11)), text: 'Contrato assinado' });
    if (status === 'perdido') history.push({ at: iso(at(today, -3, 17)), text: 'Cliente optou por outro imóvel' });
    return {
      id: `AJ-${today.getFullYear()}-${String(18 + i).padStart(4, '0')}`,
      createdAt: iso(created),
      updatedAt: iso(created),
      source: 'seed',
      name,
      email,
      phone: `(11) 90000-${String(100 + i).padStart(4, "0")}`,
      contactPref: ['whatsapp', 'ligacao', 'email'][i % 3],
      bestTime: ['manha', 'tarde', 'noite'][i % 3],
      goal: i % 4 === 3 ? 'investir' : 'morar',
      budget: BUDGETS[i % BUDGETS.length],
      financing: i % 3 === 1 ? 'sim' : 'nao',
      room: ROOMS[i % ROOMS.length],
      message: MESSAGES[i % MESSAGES.length],
      visit: visitDay ? { date: dateKey(visitDay), time: visitTime, type: vtype } : null,
      status,
      broker,
      consent: true,
      notes: status === 'contato' ? [{ at: iso(at(today, -1, 10)), text: 'Retornar com valores de condomínio.', author: broker }] : [],
      history,
    };
  });
}
