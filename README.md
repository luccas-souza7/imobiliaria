# Casa Jardim · Alto Jardim Imóveis

Site de imobiliária com **planta 3D navegável**, agendamento de visitas e painel do corretor.

**Site no ar:** https://luccas-souza7.github.io/imobiliaria/
**Painel do corretor (demo):** https://luccas-souza7.github.io/imobiliaria/corretor/

![Maquete 3D da Casa Jardim](public/renders/maquete.jpg)

> Projeto de portfólio. A marca, o imóvel, o endereço, os valores e os clientes são fictícios.

## O que tem

### Abertura e rolagem
- **Abertura** "Carregando seu próximo lar", com a marca se desenhando e a porcentagem real de carregamento (fontes, página e vídeo do hero). Ao recarregar, a página sempre volta ao topo e passa pela abertura.
- **Barra de rolagem própria**: só o polegar, sem trilho; aparece ao rolar e esmaece quando a página para.
- **Seções do tamanho da tela**: no desktop e no notebook cada seção cabe inteira na janela.

### Hero com vídeo na rolagem
O topo é um vídeo aéreo em tela cheia que avança conforme a pessoa rola a página, com as informações da casa entrando linha a linha ao longo do sobrevoo. Os textos são calculados direto da posição da rolagem, então nenhum bloco fica "fantasma" na tela. O vídeo foi recodificado em H.264 com quadro-chave a cada 8 quadros, o que deixa a busca por tempo instantânea, e há uma versão paisagem para desktop e outra retrato 9:16 para celular (o site é mobile first). O download começa depois que a página carrega.

### Planta 3D interativa
A casa (térrea, 160 m², 3 quartos, piscina) foi projetada para este projeto, e o modelo 3D é **gerado por código a partir da planta**, sem arquivos de modelagem.

- **Maquete:** girar, aproximar e arrastar, com a casa sem telhado.
- **Planta:** vista de cima, mais uma **planta baixa 2D em SVG** com zoom e arraste.
- **Passeio:** caminhar por dentro da casa em 1ª pessoa (WASD e mouse, ou joystick no celular), com colisão em paredes e móveis.
- **Clique em um cômodo:** a câmera vai até ele e um cartão mostra a área, as medidas e a descrição.
- **Condomínio completo**: o Vale das Oliveiras tem duas ruas asfaltadas, transversais, calçadas, postes, portaria, praça com lago e cerca de 40 casas geradas por código (térreas, sobrados e casas de campo), com piscinas, carros e ciprestes, além de olival, colinas, nuvens e céu com halo do sol. O exterior da Casa Jardim (deck escuro, pergolado branco, muros e oliveiras) segue a vila do vídeo do hero.
- **Luz e acabamento**: sombras em todo o bairro, reflexos gerados a partir do céu, oclusão de ambiente no desktop e brilho das luzes à noite. Em aparelhos lentos o visor reduz a qualidade sozinho.
- **Tour guiado** pelos 17 ambientes, **dia/noite** (com a iluminação interna e a da piscina acesas) e botões para mostrar ou ocultar móveis e telhado.

### Galeria horizontal
A galeria fica presa na tela e a rolagem vertical passa as imagens na horizontal, quase em tela cheia, em capítulos: a casa, lazer, o clube do condomínio (piscina, academia, quadra de tênis, spa e jardins) e imagens do modelo 3D. Clique em uma imagem para ampliar.

### Agendamento e solicitação de contato
O cliente não cria conta. Ele faz uma solicitação em etapas:
1. escolhe entre agendar visita ou pedir retorno;
2. escolhe dia e horário livres nos próximos 30 dias (presencial ou por vídeo);
3. informa o interesse (morar ou investir, faixa de valor, financiamento);
4. deixa os dados de contato, com consentimento LGPD.

No fim recebe um **protocolo**, um arquivo **.ics** para a agenda e um resumo para guardar no WhatsApp. O cômodo que a pessoa olhava na planta 3D vai junto na solicitação.

### Conteúdo e SEO
- Simulador de financiamento (SAC e Price), passo a passo da compra e perguntas frequentes em acordeão animado.
- As etapas do agendamento trocam com transição (deslizam e a altura do cartão acompanha).
- Blog com 6 artigos (visita, documentos, SAC ou Price, térrea ou sobrado, piscina, vida na serra), com sumário, barra de leitura e compartilhamento.
- Termos de uso e política de privacidade (LGPD), com foto no topo, e aviso de cookies.
- Dados estruturados (RealEstateAgent, RealEstateListing, FAQPage, BlogPosting e BreadcrumbList), sitemap e preview de link para WhatsApp e redes.

### Painel do corretor (`/corretor/`)
- **Funil** em kanban (Novo → Em contato → Visita agendada → Proposta → Fechado/Perdido), com arrastar e soltar.
- **Lista** com busca e filtros, e **agenda semanal** das visitas.
- Ficha do cliente com WhatsApp, ligação e e-mail, troca de status e de corretor, anotações e histórico.
- Indicadores, exportação em CSV e dados de exemplo.
- Um pedido feito no site aparece **na hora** no painel aberto em outra aba (BroadcastChannel).

## Arquitetura

```
src/
  plan/house.js        fonte única da planta: cômodos, paredes, aberturas, móveis
  plan/geometry.js     trechos de parede, peitoris e vergas (usado no 2D e no 3D)
  plan/plan2d.js       gera a planta baixa em SVG (navegador e Node)
  content/             artigos do blog e documentos legais (HTML)
  viewer/              Three.js: cena, materiais procedurais, casa, móveis, passeio
  data/                "banco" de leads (IndexedDB), horários, seed e .ics
  sections/            seções da landing e formulário de agendamento
  admin/               painel do corretor
scripts/export-plan.mjs  exporta public/planta-casa-jardim.svg antes do build
scripts/build-pages.mjs  gera blog, termos, privacidade e sitemap a partir de src/content
```

Como a planta 2D, o modelo 3D e a ficha técnica saem do mesmo `house.js`, os três não divergem. As áreas da ficha são calculadas a partir dos polígonos dos cômodos.

### Sobre o banco de dados
O GitHub Pages hospeda só arquivos estáticos. Por isso, os leads ficam no **IndexedDB do navegador**, atrás de uma camada única (`src/data/leadsRepository.js`) com `createLead`, `listLeads`, `updateLead`, `listSlots` e outras funções. Para usar um banco real (Supabase, Firebase ou uma API própria), basta reescrever esse arquivo mantendo as mesmas funções: o site e o painel não precisam mudar.

## Rodando localmente

```bash
npm install
npm run dev       # http://localhost:5173/imobiliaria/
npm run build     # gera dist/ (exporta a planta SVG antes)
npm run preview
```

O deploy roda em cada push na `main`, pelo GitHub Actions (`.github/workflows/deploy.yml`).

## Stack
Vite · JavaScript sem framework · Three.js (pós-processamento GTAO e bloom) · Lenis · CSS puro · IndexedDB · GitHub Pages

## Créditos das imagens
O vídeo aéreo do hero é de Philippe Weickmann, publicado no [Pexels](https://www.pexels.com) sob a licença Pexels.
As fotos ilustrativas vêm do [Unsplash](https://unsplash.com) e são usadas sob a licença Unsplash. Os autores são Esphera ArqEng, Zoshua Colah, Clay Banks, Paul Yarnell, Puscas Adryan, GoodLifeConstruction, Alef Morais e Rikokill. As imagens em `public/renders/` foram geradas do próprio modelo 3D.
