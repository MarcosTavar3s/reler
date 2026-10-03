# Análise de Maturidade — REler (protótipo “Livro Livre”)

> **Data da análise:** 03/10/2026
> **Escopo:** repositório inteiro (`/front`, `/back`, arquivos raiz) comparado com os requisitos de `front/solucao_explicado.pdf`.
> **Objetivo:** listar, com prioridade, tudo o que falta para sair de um **protótipo de demonstração** e chegar a um **produto profissional**.

---

## 1. Resumo Executivo

| Dimensão | Situação atual | Nota (0–5) |
|---|---|:-:|
| Interface visual (UI) | Bonita, consistente, Tailwind v4, responsiva no geral | **3.5** |
| Regras de negócio | Implementadas só no navegador, com várias falhas e brechas | **1.5** |
| Backend / API | **Não existe** (`/back` contém só um README de 10 bytes) | **0** |
| Banco de dados | **Não existe** (tudo em `localStorage`) | **0** |
| Autenticação (RF01) | **Não existe** — usuário fixo "Marcos Silva" | **0** |
| Multiusuário / tempo real | **Não existe** — o chat só conversa consigo mesmo | **0** |
| Segurança / LGPD | Inexistente | **0** |
| Qualidade de código (testes, lint, tipos, CI) | Inexistente | **0.5** |
| Infraestrutura / deploy | Inexistente (sem Docker, sem CI/CD, sem `.env`) | **0** |
| Documentação | README bom para o protótipo, mas descreve coisas que não existem | **2** |

**Diagnóstico:** o que existe hoje é um **mockup navegável de alta fidelidade**. Toda a “plataforma” roda em um único `React Context` que simula o mundo inteiro (usuários, livros, trocas, chat) dentro do `localStorage` de um único navegador. A boa notícia: a UI e o modelo mental das telas estão bem resolvidos e podem ser reaproveitados. A má notícia: praticamente **toda a camada de produto (backend, dados, identidade, segurança, tempo real)** ainda precisa ser construída.

O build de produção (`npm run build`) passa sem erros (bundle ≈ 361 kB / 102 kB gzip).

---

## 2. Inventário do que existe hoje

```
Projeto REler/
├── .gitignore              # só ignora front/node_modules
├── package-lock.json       # ⚠ arquivo órfão na raiz (sem package.json)
├── back/README.md          # "## Backend" — vazio
└── front/
    ├── solucao_explicado.pdf
    ├── README.md
    ├── vite.config.js / index.html / package.json
    └── src/
        ├── App.jsx                     # layout + "roteamento" por estado (activeTab)
        ├── context/AppContext.jsx      # TODO o estado e TODA a regra de negócio
        ├── data/mockData.js            # usuários, livros, trocas, categorias, pontos
        ├── services/bookApiService.js  # Google Books → Open Library → presets
        └── components/ (11 componentes, alguns com 400–600 linhas)
```

- **Histórico Git:** 1 único commit (`3492c35 frontend`); há alterações não commitadas em `front/package-lock.json` e um `package-lock.json` não rastreado na raiz.
- **Stack:** React 19 + Vite 6 + Tailwind 4 + lucide-react. Sem router, sem gerenciador de dados assíncronos, sem TypeScript, sem testes.

---

## 3. Cobertura dos Requisitos Funcionais (PDF)

| Req. | Descrição no PDF | Status | O que falta |
|---|---|:-:|---|
| **RF01** | Cadastro e login com **validação de e-mail** | ❌ **Ausente** | Tudo: telas de cadastro/login/recuperação de senha, verificação de e-mail via Firebase Auth (público geral, sem restrição de domínio), sessão, logout, perfil editável. |
| **RF02** | CRUD de livros com foto, gênero, título, autor, estado | 🟡 Parcial (só local) | Persistência real, upload de imagem para storage (S3/Cloudinary/Firebase Storage), múltiplas fotos, validação, regras que impeçam excluir/pausar livro em negociação. |
| **RF03** | Busca por título, autor, categoria e **localização aproximada** | 🟡 Parcial (simulada) | Busca no servidor com paginação; busca sem acento; distância real (geolocalização/bairro) — hoje `distanceKm` é um número fixo inventado no mock. |
| **RF04** | Controle de créditos + proposta 1:1 | 🟡 Parcial e **com brechas** | Ledger de créditos no servidor, fluxo de **doação** (inexistente) além da troca 1:1, anti-fraude. A renovação periódica do PDF foi substituída pela regra da §9.6. Ver §4. |
| **RF05** | Chat + agendamento + ponto de encontro | 🟡 Visual apenas | Chat real entre 2 usuários (WebSocket/Firestore), **data/hora do encontro** (`scheduledDate` existe no modelo mas é sempre `null`), notificações, mensagens não lidas. |
| **RF06** | Confirmação **mútua** (QR/bilateral) + reputação | ❌ Simulado | O "QR Code" é um **ícone estático**; a conclusão é unilateral (um clique); a nota dada **não altera** a reputação de ninguém. |

**Requisitos não funcionais do PDF também ausentes:** Node.js (Express/Fastify), PostgreSQL/Firebase, Docker, deploy em nuvem (Vercel/Render), e o PDF fala em **aplicação mobile** (Flutter/React Native) — hoje é apenas web, sem nem PWA.

---

## 4. Bugs e Falhas de Regra de Negócio (encontrados no código atual)

> Mesmo considerando só o protótipo, estes problemas quebram a lógica do produto. Ordenados por gravidade.

### 🔴 Críticos

1. **“Fazenda” infinita de créditos** — [`addBook`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/context/AppContext.jsx#L86-L110) dá `+1 crédito` a cada cadastro e [`deleteBook`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/context/AppContext.jsx#L119-L126) não remove o crédito. Cadastrar → excluir → cadastrar gera créditos ilimitados. Exatamente o tipo de “especulação” que o PDF quer evitar.
2. **Inflação de créditos ao concluir troca** — [`completeSwap`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/context/AppContext.jsx#L241-L267) dá `+1` para quem conclui, inclusive em trocas **recebidas** (em que o usuário nunca gastou crédito).
3. **Pausar um livro em negociação o libera** — [`toggleBookAvailability`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/context/AppContext.jsx#L128-L142) faz `status === 'disponivel' ? 'pausado' : 'disponivel'`; logo um livro `em_negociacao` vira `disponivel` com a troca ainda ativa. O botão aparece para livros em negociação em [`MyCollection.jsx`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/components/MyCollection.jsx#L272-L276).
4. **Excluir livro com troca ativa** — nada impede; a troca fica apontando para um livro inexistente.
5. **Proposta “sequestra” o livro alheio** — [`proposeSwap`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/context/AppContext.jsx#L195-L202) marca o livro **do outro usuário** como `em_negociacao` antes de ele aceitar. Qualquer pessoa pode travar qualquer livro da plataforma só enviando propostas.
6. **Conclusão unilateral** — um único clique conclui a troca, marca os dois livros como `trocado` e não transfere a posse. Não há confirmação da outra parte (contraria RF06).

### 🟠 Altos

7. **Estado obsoleto no modal de proposta** — [`SwapProposalModal`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/components/SwapProposalModal.jsx#L27-L35) está sempre montado em `App.jsx`; os `useState` iniciais rodam uma única vez (quando `selectedBookForSwap` é `null`). Resultado: o ponto de encontro **nunca** usa o local do livro (sempre `MEETING_POINTS[0]`) e o livro oferecido pode apontar para um item que já não está disponível.
8. **Modelo de troca não funciona com múltiplos usuários** — o campo `type: 'enviada' | 'recebida'` é relativo ao usuário logado. Com backend real precisa ser `proposerId` / `receiverId`.
9. **Dados do dono duplicados no livro** (`ownerName`, `ownerAvatar`, `ownerReputation`) — ficam desatualizados quando o perfil muda.
10. **Imagens em Base64 no `localStorage`** — [`handleFileUpload`](file:///c:/Users/cauam/OneDrive/Desktop/Projeto%20REler/front/src/components/BookFormModal.jsx#L150-L159) não valida tipo/tamanho nem comprime; poucas fotos estouram a cota (~5 MB) e o `setItem` falha silenciosamente (só `console.warn`).
11. **Efeito colateral dentro de `setState`** — `showToast` é chamado dentro do updater de `setBooks` em `toggleBookAvailability` (em StrictMode roda duas vezes).
12. **IDs com `Date.now()`** — colisões possíveis; usar UUID (no servidor).

### 🟡 Médios / Baixos

13. Busca **sensível a acentos**: “calculo” não encontra “Cálculo” (falta `normalize('NFD')`).
14. Fallback da Open Library força `category: 'Computação & TI'` para qualquer livro; o mapeamento do Google Books usa “Literatura Brasileira” como padrão para tudo que não reconhece.
15. Google Books chamado **sem API key** (cota anônima baixa) e direto do navegador.
16. Formulário de avaliação já vem **pré-preenchido com 5 estrelas e elogio** — enviesa a reputação.
17. Aba “Meu Acervo” não tem filtro para livros **pausados** (só aparecem em “Todos”).
18. Uso de `alert()` nativo para validação.
19. Métricas “R$ economizados” e “kg CO₂” usam constantes mágicas (`68`, `1.8`) sem fonte.
20. `streakDays` e “+50 XP” (citados no README) são estáticos / não implementados.

---

## 5. O que falta — por área

### 5.1 Backend e API (inexistente — maior lacuna)

- [ ] Escolher e estruturar o servidor: **Node.js + Fastify/Express** (conforme PDF), ou NestJS para mais estrutura.
- [ ] ORM e migrações: **Prisma** ou Drizzle com **PostgreSQL**.
- [ ] Mover **todas** as regras de negócio do `AppContext` para o servidor (créditos, status de livros, máquina de estados da troca). O cliente nunca deve decidir saldo.
- [ ] API REST (ou tRPC/GraphQL) versionada: `/auth`, `/users`, `/books`, `/swaps`, `/swaps/:id/messages`, `/reviews`, `/meeting-points`, `/isbn/:isbn`.
- [ ] Proxy/cache para Google Books (API key no servidor, cache por ISBN).
- [ ] Validação de entrada (Zod/Joi), tratamento de erros padronizado, rate limiting, CORS.
- [ ] Upload de imagens para storage de objetos + geração de thumbnails.
- [ ] Jobs agendados: expiração de pedidos sem resposta (devolvendo créditos reservados), lembretes de encontro.
- [ ] Documentação OpenAPI/Swagger.

### 5.2 Modelo de Dados (proposta inicial)

```mermaid
erDiagram
    USER ||--o{ BOOK_COPY : possui
    USER ||--o{ SWAP : propoe
    USER ||--o{ SWAP : recebe
    USER ||--o{ CREDIT_TRANSACTION : tem
    USER ||--o{ REVIEW : escreve
    BOOK_EDITION ||--o{ BOOK_COPY : "é edição de"
    BOOK_COPY ||--o{ BOOK_PHOTO : tem
    SWAP ||--o{ MESSAGE : contem
    SWAP ||--o{ REVIEW : gera
    SWAP }o--|| MEETING_POINT : "encontro em"

    USER { uuid id string email bool emailVerified string name string avatarUrl float reputation int creditBalance }
    BOOK_EDITION { uuid id string isbn string title string authors string publisher int year string category }
    BOOK_COPY { uuid id uuid ownerId uuid editionId string condition string notes string status uuid meetingPointId }
    SWAP { uuid id uuid proposerId uuid receiverId uuid requestedCopyId uuid offeredCopyId string status datetime scheduledAt string confirmToken bool proposerConfirmed bool receiverConfirmed }
    CREDIT_TRANSACTION { uuid id uuid userId int amount string reason uuid refId datetime createdAt }
    MESSAGE { uuid id uuid swapId uuid senderId string text datetime readAt }
    REVIEW { uuid id uuid swapId uuid authorId uuid targetId int rating string comment }
```

Pontos-chave:
- Separar **edição** (dados do ISBN, compartilhados) de **exemplar** (o livro físico de alguém).
- **Ledger de créditos** (`CREDIT_TRANSACTION`) em vez de um número solto — auditável e à prova de fraude.
- Máquina de estados explícita para `SWAP`: `PENDENTE → ACEITA → AGENDADA → CONCLUIDA` / `RECUSADA` / `CANCELADA` / `EXPIRADA`.
- Status do livro só muda para `EM_NEGOCIACAO` quando a troca é **aceita**, não ao ser proposta.

### 5.3 Autenticação e Contas (RF01)

- [ ] Cadastro, login, logout, “esqueci minha senha”.
- [ ] **Verificação de e-mail** obrigatória (token por e-mail — Resend/SendGrid/SES), com opção de restringir a domínios institucionais.
- [ ] Senhas com bcrypt/argon2, sessão via JWT (access + refresh) em cookie `httpOnly` — ou usar um provedor (Firebase Auth, Supabase Auth, Clerk).
- [ ] Página de perfil: editar nome, foto, curso, ponto de encontro preferido; ver reputação e histórico de trocas.
- [ ] Perfil público de outros leitores (avaliações recebidas, livros disponíveis).
- [ ] Proteção de rotas no front.

### 5.4 Sistema de Créditos, Doações e Gamificação (RF04)

> Regras definidas em §9.6: saldo inicial 1; doar = +1; receber doação = −1; troca 1:1 = 0.

- [ ] Novo fluxo de **pedido de doação** (hoje só existe a troca 1:1).
- [ ] Preferência por exemplar: aceita troca / aceita doar / ambos.
- [ ] Ledger de créditos com reserva (`HELD`) e liquidação atômica na conclusão.
- [ ] Remover o crédito por cadastro de livro e a renovação de créditos do protótipo.
- [ ] Streak/conquistas (opcional, separadas dos créditos) e “leitura registrada” citada no PDF.
- [ ] Histórico de créditos visível ao usuário.

### 5.5 Trocas, Chat e Agendamento (RF05)

- [ ] Chat em tempo real (Socket.IO ou Firestore, como sugere o PDF) com persistência, paginação e indicador de não lidas.
- [ ] Seletor de **data e hora** do encontro + confirmação de agendamento pelos dois.
- [ ] Contra-proposta (trocar o livro oferecido / o local).
- [ ] Limite de propostas simultâneas por usuário e por livro; resolver concorrência (dois aceites para o mesmo livro).
- [ ] Expiração automática de propostas.
- [ ] Notificações: in-app, e-mail e push (Web Push / FCM).

### 5.6 Confirmação e Reputação (RF06)

- [ ] QR Code **real** (lib `qrcode`) contendo token assinado e de uso único; o outro usuário escaneia pela câmera (`html5-qrcode`) ou digita um código curto (PIN de 6 dígitos).
- [ ] Conclusão só quando **ambos** confirmam (ou um escaneia o QR do outro).
- [ ] Transferência de posse: o exemplar recebido entra na estante do novo dono (opcionalmente como “recebido, não disponível”).
- [ ] Avaliação **de cada lado**, cálculo de reputação no servidor (média ponderada/bayesiana para poucos votos).
- [ ] Fluxo de “não compareceu” / disputa.

### 5.7 Busca e Localização (RF03)

- [ ] Busca no servidor com **full-text** (PostgreSQL `tsvector` + `unaccent`, ou Meilisearch/Typesense) e paginação/scroll infinito.
- [ ] Localização aproximada real: geolocalização do navegador ou bairro/CEP → coordenadas; cálculo de distância com PostGIS ou Haversine. **Nunca** expor localização exata (privacidade).
- [ ] Pontos de encontro como entidade gerenciável (não hardcoded), com mapa (Leaflet/OpenStreetMap).
- [ ] Lista de desejos (“quero este livro”) e alerta quando alguém cadastrar.
- [ ] Filtros persistidos na URL (compartilháveis).

### 5.8 Frontend — Arquitetura

- [ ] **Roteamento real** (React Router / TanStack Router): hoje não há URLs, o botão “voltar” do navegador não funciona e não existe link para um livro. Rotas sugeridas: `/`, `/livro/:id`, `/acervo`, `/trocas`, `/trocas/:id`, `/perfil/:id`, `/login`, `/cadastro`.
- [ ] Quebrar o `AppContext` monolítico: estado de servidor com **TanStack Query**; estado de UI local nos componentes (ou Zustand).
- [ ] Camada `api/` com cliente HTTP, interceptors de autenticação e tratamento de erro.
- [ ] Componentes grandes demais (ex.: `BookFormModal.jsx` com 600 linhas) → extrair subcomponentes e um design system básico (`Button`, `Modal`, `Input`, `Badge`, `Tabs`).
- [ ] Formulários com React Hook Form + Zod.
- [ ] Estados de loading/erro/vazio padronizados, skeletons, `ErrorBoundary`.
- [ ] Renomear `SwapsAndChatModal.jsx` (não é um modal).
- [ ] Imagens: `loading="lazy"`, `onError` com fallback, não depender de hotlink da Amazon (`m.media-amazon.com`) — frágil e com questão de direitos.
- [ ] Considerar **TypeScript** (o domínio tem muitos objetos aninhados e status em string).

### 5.9 “Cara de protótipo” a remover da UI

- [ ] Selos `RF02`, `RF03`, `RF04 • RF05 • RF06` visíveis nas telas.
- [ ] Rodapé “Protótipo Tecnológico CTA3 … conforme `solucao_explicado.pdf`”.
- [ ] Botão de **reset de dados de demonstração** na Navbar e “atalhos de 1 clique para apresentação” no cadastro.
- [ ] Usuário/avatar/dados fixos e mensagens pré-escritas (proposta e avaliação).
- [ ] Definir **nome e identidade**: o repositório chama “REler”, a aplicação chama “Livro Livre”. Criar logo, favicon, paleta e tipografia próprios (hoje é um ícone lucide em data-URI).

### 5.10 Acessibilidade, UX e Mobile

- [ ] Modais com `role="dialog"`, `aria-modal`, foco preso, fechar com `Esc`, retorno de foco.
- [ ] `div`s clicáveis → `button`/`a` reais; navegação por teclado; contraste (vários textos `text-[10px] text-slate-400`).
- [ ] Revisar fluxos no celular (o PDF pede app mobile): **PWA** (manifest, service worker, instalável, push) como passo intermediário, ou React Native/Expo reaproveitando a lógica.
- [ ] Onboarding do primeiro acesso; página de “como funciona” fora de modal.
- [ ] Internacionalização das datas (`toLocaleTimeString([])` usa locale do navegador; padronizar `pt-BR`).

### 5.11 Segurança, Confiança e LGPD

- [ ] **Termos de Uso** e **Política de Privacidade** (dados pessoais, e-mail, localização, conversas).
- [ ] Consentimento, exportação e exclusão de conta/dados (LGPD).
- [ ] **Denunciar** usuário/anúncio/mensagem, **bloquear** usuário, painel de moderação.
- [ ] Filtro básico de conteúdo no chat e nas fotos.
- [ ] Dicas de segurança para encontros presenciais (já há texto; tornar fluxo obrigatório no primeiro encontro).
- [ ] Hardening: HTTPS, headers (Helmet/CSP), rate limit em login e envio de mensagens, sanitização, proteção contra IDOR (usuário só altera o que é dele).

### 5.12 Painel Administrativo

- [ ] Gestão de usuários (suspender, verificar), de denúncias, de pontos de encontro e categorias.
- [ ] Métricas do produto: usuários ativos, trocas concluídas, taxa de conclusão, livros por categoria.

### 5.13 Qualidade de Engenharia

- [ ] **ESLint + Prettier** (não há nenhuma configuração), `husky` + `lint-staged`.
- [ ] Testes: unitários (Vitest) para regras de créditos/trocas; componentes (Testing Library); E2E (Playwright) dos fluxos principais; testes de API (Supertest).
- [ ] Variáveis de ambiente (`.env.example`) — hoje nada é configurável.
- [ ] Convenção de commits e branches; Pull Requests; o repositório tem um único commit.
- [ ] `.gitignore` incompleto: falta `dist/`, `.env*`, `*.log`, `back/node_modules`, `.DS_Store`, etc. Remover o `package-lock.json` órfão da raiz (ou transformar a raiz num monorepo com workspaces).

### 5.14 Infraestrutura e Operação

- [ ] **Docker** + `docker-compose` (API + PostgreSQL + Redis) — exigido pelo PDF.
- [ ] CI/CD (GitHub Actions): lint, testes, build, deploy.
- [ ] Deploy: front na Vercel/Netlify, API no Render/Railway/Fly, banco gerenciado (Neon/Supabase).
- [ ] Ambientes `dev` / `staging` / `prod`, migrações automatizadas, seed separado do código de produção.
- [ ] Observabilidade: logs estruturados, Sentry (front e back), uptime monitor, backups do banco.
- [ ] SEO/compartilhamento: meta tags e Open Graph para páginas de livro.

### 5.15 Documentação

- [ ] README raiz explicando o monorepo e como subir tudo (`docker compose up`).
- [ ] README do front descreve funcionalidades que não existem de fato (XP, QR de validação, “nunca sofra indisponibilidade”) e aponta para um caminho local (`file:///home/marcos/...`).
- [ ] Documento de **regras de negócio** (créditos, estados da troca, penalidades).
- [ ] Arquitetura (diagrama), contrato da API, guia de contribuição.

---

## 6. Roadmap Sugerido

```mermaid
flowchart LR
    F0["Fase 0<br/>Fundação"] --> F1["Fase 1<br/>Backend + Auth"]
    F1 --> F2["Fase 2<br/>Acervo e Busca reais"]
    F2 --> F3["Fase 3<br/>Trocas, Chat e Confirmação"]
    F3 --> F4["Fase 4<br/>Confiança e Polimento"]
    F4 --> F5["Fase 5<br/>Lançamento piloto"]
```

| Fase | Entregas principais | Critério de “pronto” |
|---|---|---|
| **0 — Fundação** | Renomear para **REler**, monorepo (`apps/web`, `apps/api`, `packages/shared`), ESLint/Prettier, `.gitignore`, router no front, remover selos de protótipo e referências fixas à UFRN, projeto Firebase + **Emulator Suite**, escrever regras de negócio | Repositório organizado, `npm run dev` sobe web + API + emuladores |
| **1 — Auth + API base** | Firebase Auth (e-mail/senha com verificação + Google), migração para **TypeScript**, API Node (Fastify) validando ID Token via Admin SDK, coleção `users`, perfil, **Security Rules** iniciais, Dockerfile da API, CI básico | Dois usuários reais conseguem se cadastrar, verificar e-mail e logar |
| **2 — Acervo e Busca** | CRUD de exemplares via API, upload no **Firebase Storage** (com compressão no cliente), proxy Google Books com cache em Firestore, busca textual (Algolia/Typesense) + **geohash** para distância, paginação por cursor | Usuário A cadastra, usuário B encontra pela busca e pela distância |
| **3 — Trocas** | Máquina de estados da troca em **transações Firestore** na API, dois tipos de transação (**troca 1:1** e **doação**), ledger de créditos com reserva, chat em tempo real (`onSnapshot`), agendamento, QR/PIN de confirmação bilateral, reputação | Troca completa entre dois dispositivos diferentes, ponta a ponta |
| **4 — PWA, Confiança e Polimento** | `vite-plugin-pwa` (manifest, service worker, instalável, offline do acervo), push via **FCM**, denúncia/bloqueio/moderação, termos e privacidade (LGPD), acessibilidade, painel admin (custom claims), testes E2E, Sentry | Lighthouse PWA ok, checklist LGPD e acessibilidade ok |
| **5 — Lançamento** | Deploy (Firebase Hosting + Cloud Run), beta aberto em uma cidade piloto, métricas e feedback | Primeiras trocas reais concluídas |

---

## 7. O que vale a pena reaproveitar

- **Layout e componentes visuais** (cards, filtros facetados, estante com métricas, tela de troca lado a lado) — boa base de UX.
- **Integração com Google Books/Open Library** — a lógica de mapeamento serve, mas deve ir para o backend.
- **Catálogo de categorias e estados de conservação** — viram dados de seed no Firestore. Os **pontos de encontro da UFRN** deixam de ser lista fixa (ver §9.4).
- **Fluxo conceitual** cadastro → busca → proposta → chat → encontro → confirmação → avaliação, que está correto e alinhado ao PDF.

---

## 8. Decisões

| # | Tema | Decisão | Status |
|:-:|---|---|:-:|
| 1 | Plataforma | **PWA** (React + Vite + `vite-plugin-pwa`) | ✅ Decidido |
| 2 | Backend | **Node próprio** + **Firebase** (Auth, Firestore, Storage, FCM) | ✅ Decidido |
| 3 | Público | **Geral** (aberto, não restrito a instituição) | ✅ Decidido |
| 4 | Regras de créditos | Saldo inicial 1 · doar +1 · receber doação −1 · troca 1:1 = 0 (§9.6) | ✅ Decidido |
| 5 | Linguagem | **TypeScript** (justificativa em §9.8) | ✅ Decidido |
| 6 | Nome | **REler** | ✅ Decidido |

> [!NOTE]
> Com Firebase como banco, a proposta de **PostgreSQL/Prisma** das seções 5.1 e 5.2 fica **substituída** pelo modelo Firestore da §9.3. O diagrama ER da §5.2 continua válido como modelo **conceitual** das entidades.

---

## 9. Arquitetura alvo (após as decisões)

### 9.1 Visão geral

```mermaid
flowchart LR
    subgraph Cliente["PWA REler (React + Vite)"]
        UI["UI / Router"]
        SW["Service Worker<br/>(cache + push)"]
        SDK["Firebase Web SDK<br/>(Auth, leitura em tempo real)"]
    end

    subgraph API["API Node (Fastify) — Cloud Run"]
        MW["Middleware: verifica ID Token"]
        BL["Regras de negócio<br/>(créditos, trocas, reputação)"]
        JOBS["Jobs agendados<br/>(expiração, lembretes)"]
    end

    subgraph Firebase
        AUTH["Firebase Auth"]
        FS["Cloud Firestore"]
        ST["Cloud Storage"]
        FCM["Cloud Messaging"]
    end

    EXT["Google Books / Open Library"]
    SEARCH["Algolia ou Typesense<br/>(busca textual)"]

    UI --> SDK
    SDK --> AUTH
    SDK -- "leitura (onSnapshot)" --> FS
    SDK -- "upload de fotos" --> ST
    UI -- "escritas sensíveis (HTTPS + Bearer token)" --> MW
    MW --> BL
    BL -- "Admin SDK (transações)" --> FS
    BL --> FCM
    BL --> EXT
    BL --> SEARCH
    JOBS --> FS
    FCM --> SW
```

**Princípio central:** o cliente **lê** direto do Firestore (rápido e em tempo real) mas **nunca escreve** em dados sensíveis (créditos, status de troca, reputação). Toda escrita que envolve regra de negócio passa pela API Node, que usa o **Admin SDK** com transações. As **Security Rules** garantem isso no servidor do Firebase.

### 9.2 Divisão de responsabilidades

| Operação | Quem faz | Por quê |
|---|---|---|
| Cadastro, login, verificação de e-mail, reset de senha | Firebase Auth (direto do cliente) | Pronto, seguro, gratuito |
| Criar/editar perfil | API | Validar campos, sincronizar dados denormalizados |
| Upload de foto | Cliente → Storage (regras limitam tipo/tamanho/dono) | Evita trafegar binário pela API |
| CRUD de exemplar | API | Validar status (não excluir em negociação), indexar na busca |
| Buscar livros | API → Algolia/Typesense + geohash | Firestore não tem busca textual nem por raio |
| Propor/aceitar/recusar/concluir troca | API (transação) | Créditos e status precisam ser atômicos |
| Ler trocas e mensagens | Cliente (`onSnapshot`) | Tempo real sem servidor de WebSocket |
| Enviar mensagem | Cliente direto (com regras) **ou** API | Direto é mais simples; via API permite moderação/rate limit |
| Créditos e reputação | Somente API / jobs | Antifraude |

### 9.3 Modelo de dados no Firestore

```
users/{uid}
  displayName, photoURL, bio, city, geohash (aprox.), createdAt
  reputation { avg, count }, creditBalance, streak { days, lastActiveAt }
  roles (via custom claims: admin, moderator)
  └─ creditTransactions/{txId}   amount, reason, refId, createdAt   (só API escreve)
  └─ blockedUsers/{uid}

editions/{isbn}                   title, authors[], publisher, year, pages, category, coverUrl, source
copies/{copyId}                   ownerId, ownerSnapshot{name, photoURL, reputation},
                                  isbn, title, authors[], category (denormalizado p/ listagem),
                                  condition, notes, photos[], status, geohash, approxLocationLabel,
                                  createdAt, updatedAt
swaps/{swapId}                    proposerId, receiverId, participants[2],
                                  requestedCopyId, offeredCopyId, copiesSnapshot{...},
                                  status, meetingPlace{label, geohash}, scheduledAt,
                                  confirmation{ code(hash), proposerConfirmedAt, receiverConfirmedAt },
                                  expiresAt, createdAt, updatedAt
  └─ messages/{msgId}             senderId, text, createdAt, readBy[]
reviews/{reviewId}                swapId, authorId, targetId, rating, comment, createdAt
reports/{reportId}                reporterId, targetType, targetId, reason, status
meetingPlaces/{placeId}           label, address, geohash, type, verified    (sugestões públicas)
config/credits                    regras parametrizáveis (ver §9.6)
```

Pontos de atenção do Firestore:
- **Denormalização é intencional** (ex.: `ownerSnapshot` no exemplar) — a API atualiza em lote quando o perfil muda.
- `participants[]` em `swaps` permite a regra `request.auth.uid in resource.data.participants` e a consulta `where('participants', 'array-contains', uid)`.
- Índices compostos precisam ser declarados em `firestore.indexes.json`.
- Custos são por leitura: paginar sempre, evitar listeners em coleções grandes.

### 9.4 Impactos de ser **público geral**

- **Localização:** sai a lista fixa de pontos da UFRN; entra cidade/bairro do usuário → **geohash aproximado** (precisão ~1–5 km) para busca por raio sem expor endereço. Usar `geofire-common` para consultas por raio.
- **Pontos de encontro:** sugestões de lugares públicos (bibliotecas, shoppings, estações) cadastrados por admins + opção de local combinado no chat. Mapa com Leaflet/OpenStreetMap.
- **Confiança e segurança ganham peso:** verificação de e-mail obrigatória antes de propor troca; opcionalmente verificação de telefone (Firebase Phone Auth); denúncia, bloqueio e moderação desde o lançamento; limites mais rígidos para contas novas.
- **LGPD e menores de idade:** coletar data de nascimento ou declaração de maioridade; termos e política de privacidade obrigatórios no cadastro; exclusão de conta apagando dados (Auth + Firestore + Storage).
- **Conteúdo/marketing:** remover textos “UFRN”, “BCZM”, “campus” do front e do seed; onboarding genérico.
- **Escala:** busca textual externa (Algolia tem plano gratuito; Typesense pode ser self-hosted) passa a ser necessária, não opcional.

### 9.5 Stack definida

| Camada | Tecnologia |
|---|---|
| Web/PWA | React 19, Vite, Tailwind 4, React Router, TanStack Query, React Hook Form + Zod, `vite-plugin-pwa`, Firebase Web SDK |
| API | Node 20+, **Fastify**, Zod, `firebase-admin`, Pino (logs), node-cron ou Cloud Scheduler |
| Dados | Cloud Firestore, Cloud Storage, Firebase Auth, FCM |
| Busca | Algolia (início) ou Typesense |
| Dev local | **Firebase Emulator Suite** (Auth, Firestore, Storage) + Docker para a API |
| Deploy | Firebase Hosting (PWA) + Cloud Run (API em container) |
| Qualidade | ESLint, Prettier, Vitest, Testing Library, Playwright, testes de Security Rules (`@firebase/rules-unit-testing`), GitHub Actions |

### 9.6 Regras de créditos (✅ definidas)

**Regra de negócio (definida pelo produto):**

> O usuário começa com **1 crédito**. Ao **doar** um livro, ganha **+1**. Ao **pegar** um livro de alguém (sem dar outro em troca), perde **−1**. Na **troca 1:1**, os créditos de ambos **não mudam**.

Na prática, o crédito vira uma “moeda de doação”: a plataforma passa a ter **dois tipos de transação**.

| Tipo | Como funciona | Quem dá o livro | Quem recebe o livro | Efeito nos créditos |
|---|---|---|---|---|
| **Troca 1:1** | Um livro por outro livro | Ambos | Ambos | **Nenhum** (0 / 0) |
| **Doação** | Um livro sem contrapartida | Doador | Receptor | Doador **+1** · Receptor **−1** |

Regras operacionais derivadas (para implementação):

| Situação | Comportamento |
|---|---|
| Cadastro de conta (após verificar e-mail) | Saldo inicial = **1** |
| Pedir um livro como doação | Exige saldo ≥ 1. O crédito fica **reservado** (`HELD`) enquanto o pedido está aberto |
| Pedido recusado, expirado ou cancelado | Crédito reservado é **devolvido** |
| Doação concluída (confirmação bilateral, RF06) | Reserva do receptor é **consumida** (−1) e o doador recebe **+1** — na mesma transação |
| Propor / concluir troca 1:1 | Não exige nem movimenta crédito (pode ser feita com saldo 0) |
| Cadastrar, editar ou excluir livro | **Não** gera crédito (elimina a “fazenda” de créditos do §4) |
| Saldo | Nunca negativo |
| Renovação periódica | **Não existe** — crédito só se ganha doando |

Decisões de UX complementares (recomendadas):
- Cada exemplar tem uma preferência do dono: **“aceito troca”**, **“aceito doar”** ou **ambos**. O botão de pedir doação só aparece se o dono aceitar doar.
- Usuário com saldo 0 vê o incentivo claro: *“Doe um livro para ganhar crédito”* ou *“Proponha uma troca”*.
- Histórico de créditos visível no perfil (vem do ledger `creditTransactions`).

> [!WARNING]
> **Risco de fraude com contas falsas:** como o crédito é conservado (só entra na plataforma pelo saldo inicial de cada conta nova), a única forma de “fabricar” créditos é criar contas falsas que pedem doações fictícias para a conta principal (cada conta falsa vale 1 crédito). Mitigações: e-mail verificado obrigatório, verificação de telefone opcional/para contas suspeitas, confirmação bilateral por QR/PIN, limite de doações recebidas do mesmo par de usuários, sinalização de padrões (mesmo dispositivo/IP) e reputação.

> [!NOTE]
> O PDF original falava em créditos “renováveis periodicamente estilo Duolingo”. Essa regra foi **substituída** pela decisão acima. A gamificação (streak, conquistas) pode continuar existindo, mas **separada** dos créditos.

Parâmetros que continuam configuráveis em `config/credits` no Firestore: saldo inicial, expiração de pedidos (sugestão: 72 h), máximo de pedidos abertos simultâneos (sugestão: 3; contas com menos de 7 dias: 1).

**Impacto no modelo de dados (§9.3):** `swaps` passa a ter `type: 'TROCA' | 'DOACAO'`, `offeredCopyId` vira opcional (nulo em doações) e `copies` ganha `acceptsSwap: boolean` e `acceptsDonation: boolean`.

### 9.8 Linguagem: TypeScript (✅ definida)

Com web + API Node + Firebase no mesmo monorepo, **TypeScript** é a melhor escolha:

- **Tipos compartilhados** em `packages/shared`: o mesmo `Swap`, `Copy`, `SwapStatus` e os schemas Zod são usados no PWA e na API — se o contrato mudar, o compilador aponta todos os pontos quebrados.
- **Firestore não tem schema**: sem tipos, um campo com nome errado é gravado silenciosamente. Com `withConverter<T>()` e Zod, os documentos são validados na leitura e na escrita.
- **Regras de crédito e máquina de estados** são o coração do produto; uniões discriminadas (`type: 'TROCA' | 'DOACAO'`) e `switch` exaustivo evitam esquecer um caso.
- Todo o ecossistema escolhido (React 19, Vite, Fastify, `firebase`, `firebase-admin`, TanStack Query, Zod) tem suporte TypeScript de primeira classe.
- A migração do front atual é incremental (`allowJs`), e os componentes visuais podem ser reaproveitados.

### 9.7 Estrutura de repositório proposta

```
reler/
├── apps/
│   ├── web/          # PWA (atual /front migrado)
│   └── api/          # Node + Fastify
├── packages/
│   └── shared/       # tipos, schemas Zod, enums (status, condições, categorias)
├── firebase/
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   └── storage.rules
├── firebase.json     # emuladores + hosting
├── docker-compose.yml
└── package.json      # npm workspaces
```
