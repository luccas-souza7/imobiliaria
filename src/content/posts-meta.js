/**
 * Metadados dos artigos do blog. O corpo de cada artigo fica em
 * src/content/posts/<slug>.html e é montado em página pelo gerador
 * (scripts/build-pages.mjs).
 */
export const posts = [
  {
    slug: 'checklist-visita-casa',
    title: 'Checklist para visitar uma casa à venda',
    description: 'O que olhar numa visita além da decoração: umidade, telhado, instalações, sol, vizinhança e documentos. Uma lista para levar no celular.',
    category: 'Compra',
    date: '2026-12-08',
    readingMinutes: 7,
    cover: 'photos/estar.jpg',
    coverSm: 'photos/estar-sm.jpg',
    coverAlt: 'Sala de estar com portas de vidro abertas para o jardim',
  },
  {
    slug: 'sac-ou-price',
    title: 'SAC ou Price: qual sistema de financiamento escolher',
    description: 'Como cada sistema calcula a parcela, quanto de juros você paga no total e quando a SAC passa a custar menos por mês, com um exemplo em números.',
    category: 'Financiamento',
    date: '2026-12-03',
    readingMinutes: 6,
    cover: 'photos/suite.jpg',
    coverSm: 'photos/suite-sm.jpg',
    coverAlt: 'Quarto de casal em tons neutros',
  },
  {
    slug: 'documentos-compra-imovel',
    title: 'Documentos para comprar um imóvel com segurança',
    description: 'Matrícula, certidões do vendedor, IPTU, ITBI, escritura e registro: o que pedir, para que serve cada documento e em que ordem as coisas acontecem.',
    category: 'Compra',
    date: '2026-11-26',
    readingMinutes: 8,
    cover: 'photos/cozinha.jpg',
    coverSm: 'photos/cozinha-sm.jpg',
    coverAlt: 'Cozinha com ilha central e luminárias pendentes',
  },
  {
    slug: 'casa-terrea-ou-sobrado',
    title: 'Casa térrea ou sobrado: como decidir',
    description: 'Escadas, terreno, privacidade, custo de obra e manutenção. O que pesa a favor de cada tipo de casa em cada fase da vida.',
    category: 'Estilo de vida',
    date: '2026-11-19',
    readingMinutes: 6,
    cover: 'photos/fachada.jpg',
    coverSm: 'photos/fachada-sm.jpg',
    coverAlt: 'Fachada de casa com ripado de madeira e jardim',
  },
  {
    slug: 'custo-manutencao-piscina',
    title: 'Quanto custa manter uma piscina em casa',
    description: 'Produtos químicos, energia da bomba, água e manutenção do filtro. Como calcular o gasto mensal da sua piscina e onde dá para economizar.',
    category: 'Casa',
    date: '2026-11-12',
    readingMinutes: 6,
    cover: 'photos/piscina.jpg',
    coverSm: 'photos/piscina-sm.jpg',
    coverAlt: 'Piscina com deck de madeira e espreguiçadeiras',
  },
  {
    slug: 'morar-serra-da-mantiqueira',
    title: 'Morar na Serra da Mantiqueira: como é o dia a dia',
    description: 'Clima, acesso, serviços, internet e lazer para quem pensa em trocar a cidade grande por uma casa na serra, perto de Santo Antônio do Pinhal.',
    category: 'Região',
    date: '2026-11-05',
    readingMinutes: 7,
    cover: 'photos/gourmet.jpg',
    coverSm: 'photos/gourmet-sm.jpg',
    coverAlt: 'Varanda coberta com pergolado voltada para o jardim',
  },
];

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}
