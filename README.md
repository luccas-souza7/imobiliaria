# Casa Jardim · Alto Jardim Imóveis

Site de imobiliária com **planta 3D navegável**, agendamento de visitas e painel do corretor.

**Site no ar:** https://luccas-souza7.github.io/imobiliaria/
**Painel do corretor (demo):** https://luccas-souza7.github.io/imobiliaria/corretor/

![Maquete 3D da Casa Jardim](public/renders/maquete.jpg)

> Projeto de portfólio. A marca, o imóvel, o endereço, os valores e os clientes são fictícios.

## O que tem

### Planta 3D interativa
A casa (térrea, 160 m², 3 quartos, piscina) foi projetada para este projeto, e o modelo 3D é **gerado por código a partir da planta**, sem arquivos de modelagem.

- **Maquete:** girar, aproximar e arrastar, com a casa sem telhado.
- **Planta:** vista de cima, mais uma **planta baixa 2D em SVG** com zoom e arraste.
- **Passeio:** caminhar por dentro da casa em 1ª pessoa (WASD e mouse, ou joystick no celular), com colisão em paredes e móveis.
- **Clique em um cômodo:** a câmera vai até ele e um cartão mostra a área, as medidas e a descrição.
- **Tour guiado** pelos 17 ambientes, **dia/noite** (com a iluminação interna e a da piscina acesas) e botões para mostrar ou ocultar móveis e telhado.

### Agendamento e solicitação de contato
O cliente não cria conta. Ele faz uma solicitação em etapas:
1. escolhe entre agendar visita ou pedir retorno;
2. escolhe dia e horário livres nos próximos 30 dias (presencial ou por vídeo);
3. informa o interesse (morar ou investir, faixa de valor, financiamento);
4. deixa os dados de contato, com consentimento LGPD.

No fim recebe um **protocolo**, um arquivo **.ics** para a agenda e um resumo para guardar no WhatsApp. O cômodo que a pessoa olhava na planta 3D vai junto na solicitação.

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
  viewer/              Three.js: cena, materiais procedurais, casa, móveis, passeio
  data/                "banco" de leads (IndexedDB), horários, seed e .ics
  sections/            seções da landing e formulário de agendamento
  admin/               painel do corretor
scripts/export-plan.mjs  exporta public/planta-casa-jardim.svg antes do build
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
Vite · JavaScript sem framework · Three.js · CSS puro · IndexedDB · GitHub Pages

## Créditos das imagens
As fotos ilustrativas vêm do [Unsplash](https://unsplash.com) e são usadas sob a licença Unsplash. Os autores são Esphera ArqEng, Zoshua Colah, Clay Banks, Paul Yarnell, Puscas Adryan, GoodLifeConstruction, Alef Morais e Rikokill. As imagens em `public/renders/` foram geradas do próprio modelo 3D.
