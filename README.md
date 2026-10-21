# 📚 REler — Comunidade de Troca de Livros Universitários e Literários em Natal/UFRN

O **REler** é uma plataforma comunitária de economia circular desenvolvida para estudantes, docentes, servidores e leitores de **Natal/RN** e da **Universidade Federal do Rio Grande do Norte (UFRN)**. Seu objetivo é facilitar **trocas diretas 1:1 de livros físicos** (didáticos, técnicos e literários) e doações solidárias mediadas por encontros presenciais em pontos seguros do campus universitário e da cidade, eliminando custos de frete e incentivando a circulação do conhecimento.

Para publicar com **Vercel + Render Free + Firebase Auth/Firestore + Cloudinary Free**, siga o [guia de deploy](DEPLOY.md). A produção usa Cloudinary para fotos, sem exigir Firebase Storage/Blaze. O Render Free suspende a API após inatividade.

---

## ✨ Principais Funcionalidades

- **Exploração Georreferenciada em Natal/UFRN:** Busca instantânea por título, autor ou ISBN combinada com filtros por área do conhecimento, estado de conservação, ponto de encontro no campus (BCZM, Centro de Convivência, ECT, Setores de Aulas I–V, IMD/Metrópole Digital, CTEC, CCS/HUOL, Via Direta, Midway Mall, etc.) e raio de distância em quilômetros, com visualização em **Grade**, **Lista** e **Mapa Interativo (Leaflet)**.
- **Gestão de Acervo Pessoal (`POST /books`):** Cadastro inteligente integrado às APIs **Google Books** e **Open Library** (autocompletar por ISBN), upload de foto real do exemplar físico e controle de status (`disponivel`, `pausado`, `em_negociacao`). O cadastro registra o livro diretamente com `status = disponivel` sem concessão artificial de créditos.
- **Negociações 1:1 (`schemaVersion: 2`):**
  - **Troca Direta de Livros (`swapType = book` / `kind = troca`):** Proposta vinculando um exemplar disponível do próprio acervo (`offeredBookId`) pelo exemplar desejado (`requestedBookId`).
  - **Créditos / Doação (`swapType = credits` / `kind = doacao`):** Solicitação com reserva transacional de crédito (`heldCredits`) transferido ao doador na conclusão presencial.
  - **Proteção Anti-Spam:** Limite de até **10 propostas pendentes simultâneas** por usuário, prevenção contra propostas duplicadas e expiração automática de propostas não respondidas.
- **Agendamento e Confirmação Bilateral Presencial:**
  - Fluxo completo: `pendente` -> `aceita` -> `agendada` -> `concluida`.
  - Chat em tempo real via Cloud Firestore para combinar o encontro em pontos seguros de Natal/UFRN.
  - Geração de **códigos individuais de 10 caracteres (e QR Code)** no estado `agendada`.
  - Conclusão (`concluida`) somente após a confirmação mútua de ambos os participantes (`POST /swaps/:id/confirm-code` / `POST /swaps/:id/confirm-receipt`), realizando a **transferência automática de `ownerId`** dos livros em transação atômica.
- **Moderação, Denúncias e Painel Administrativo (`/admin/*`):** Abertura de incidentes por participantes (`em_disputa`), resolução auditada por administradores/moderadores, ajuste transacional de créditos e bloqueio/desbloqueio de contas com revogação de sessão.
- **Privacidade e Conformidade LGPD:** Perfil público sanitizado (`GET /auth/users/:uid/public`), telefone visível apenas para a contraparte de uma troca aceita e **autoexclusão completa de conta (`DELETE /auth/me`)**.

---

## 🏗️ Arquitetura do Repositório

O projeto é organizado como um monorepo contendo o cliente web (`front/`), a API backend (`back/`) e as regras e índices declarativos do Firebase na raiz:

```text
REler/
├── front/                     # Aplicação Web (React 19, Vite 6, Tailwind v4, Firebase Web SDK, Leaflet, QRCode)
├── back/                      # API RESTful (Fastify 5, TypeScript, Zod, Firebase Admin SDK)
│   └── Dockerfile             # Container multi-stage (node:24-alpine) expondo a porta 10000
├── .github/workflows/ci.yml   # Pipeline de Integração Contínua (GitHub Actions - Node 20)
├── firestore.rules            # Regras de segurança do Cloud Firestore (Zero-Trust para escrita direta)
├── firestore.indexes.json     # Índices compostos para consultas paginadas de trocas e acervo
├── storage.rules              # Regras de segurança do Firebase Storage para upload de avatares
├── firebase.json              # Configuração dos emuladores locais (Auth: 9099, Firestore: 8080, UI: 4000)
└── package.json               # Scripts unificados de desenvolvimento, build, typecheck/lint e testes
```

### Diagrama de Arquitetura

```mermaid
flowchart LR
  subgraph Client["Frontend Web (React 19 + Vite 6)"]
    UI["Interface REler\n(Leaflet + QR Code + Tailwind v4)"]
    FBWeb["Firebase Web SDK"]
  end

  subgraph Firebase["Firebase / Emulator Suite"]
    Auth["Firebase Authentication"]
    Firestore[("Cloud Firestore\n(Rules + Indexes)")]
  end

  subgraph Server["Backend API (Fastify 5 + TypeScript)"]
    API["Rotas REST\n(/auth, /books, /swaps, /admin)"]
    AdminSDK["Firebase Admin SDK\n(Transações Atômicas)"]
  end
  Images[("Cloudinary\n(Avatares e capas)")]

  UI --> FBWeb
  FBWeb -->|"Login / ID Token"| Auth
  FBWeb -->|"Leitura em Tempo Real (onSnapshot)"| Firestore
  UI -->|"Upload autenticado de imagem"| API
  API -->|"Envio assinado"| Images
  UI -->|"HTTPS + Authorization: Bearer <ID Token>"| API
  API --> AdminSDK
  AdminSDK -->|"Verifica Token / Custom Claims"| Auth
  AdminSDK -->|"Escrita Transacional (schemaVersion: 2)"| Firestore
```

### Camada de Segurança (Firebase Rules & API)

- **Escritas Protegidas no Servidor:** As regras em [`firestore.rules`](file:///c:/Users/Cau%C3%A3/Desktop/REler/firestore.rules) bloqueiam qualquer criação, edição ou exclusão direta de documentos pelo cliente (`allow write: if false`). Toda mutação de estado (cadastro de livros, propostas, agendamento, confirmação de código, transferência de `ownerId`, avaliações e moderação) ocorre exclusivamente na API Fastify via transações do Firebase Admin SDK.
- **Leituras Autenticadas e Restritas:** No Firestore, apenas participantes de uma troca (`uid in resource.data.participants`) podem ler o documento da negociação e suas mensagens em tempo real, e usuários bloqueados (`disabled == true`) perdem imediatamente o acesso tanto na API quanto nas regras do banco.

---

## 🛡️ Diretrizes de Segurança e Isenção de Responsabilidade em Encontros Presenciais

### Recomendações para Encontros Presenciais Seguros
1. **Prefira sempre locais públicos, iluminados e movimentados em Natal/UFRN:** Utilize prioritariamente os pontos de encontro sugeridos pela plataforma dentro do Campus Central da UFRN ou em espaços públicos de grande circulação, tais como:
   - **BCZM (Biblioteca Central Zila Mamede — UFRN)**
   - **Centro de Convivência da UFRN**
   - **ECT (Escola de Ciências e Tecnologia — UFRN)**
   - **Setores de Aulas I, II, III, IV e V — UFRN**
   - **IMD (Instituto Metrópole Digital — UFRN)**
   - **Praças de alimentação de shoppings locais (Via Direta, Midway Mall, Natal Shopping)**
2. **Horários diurnos e expediente acadêmico:** Agende as entregas preferencialmente durante o horário de funcionamento normal dos setores universitários.
3. **Confira o exemplar antes de confirmar o código:** No momento do encontro, verifique o estado físico do livro recebido. Somente informe ou valide o **código de 10 caracteres / QR Code** após estar com o livro em mãos.
4. **Utilize o botão de Denúncia em caso de irregularidades:** Caso identifique comportamento inadequado no chat ou divergência grave na entrega presencial, utilize a opção **Denunciar** na própria tela da negociação para suspender o pedido (`em_disputa`) e acionar a moderação administrativa.

### Termo de Isenção de Responsabilidade
> **Aviso Importante:** O **REler** atua exclusivamente como uma ferramenta tecnológica facilitadora de contato e catalogação comunitária entre leitores independentes. A plataforma, seus desenvolvedores, mantenedores e a UFRN **não participam da posse física dos exemplares, não intermediam pagamentos financeiros e não se responsabilizam** pela veracidade das declarações dos usuários, pelo estado físico real das obras nem por eventuais incidentes, atrasos, perdas ou danos decorrentes de encontros presenciais combinados entre os membros. A decisão de agendar, comparecer e concluir qualquer permuta ou doação é de inteira e exclusiva responsabilidade dos participantes envolvidos.

---

## 🚀 Passo a Passo para Executar Localmente

### Pré-requisitos
- **Node.js 24 LTS** e **npm**
- **Java JDK 11+** (necessário apenas se for executar o Firebase Emulator Suite localmente)
- **Firebase CLI** (`npm install -g firebase-tools`)

### 1. Instalar Dependências

Instale as dependências da raiz, do backend e do frontend:

```bash
npm install
npm --prefix back install
npm --prefix front install
```

### 2. Configurar Variáveis de Ambiente

Copie os arquivos de exemplo `.env.example` no backend e no frontend:

```bash
cp back/.env.example back/.env
cp front/.env.example front/.env
```

#### Opção A: Rodando com Firebase Emulator Suite (Recomendado para Desenvolvimento)
Os arquivos `.env.example` já vêm pré-configurados para o projeto local `demo-reler` apontando para os emuladores em `127.0.0.1:9099` (Auth) e `127.0.0.1:8080` (Firestore).

1. Em um terminal na raiz do repositório, inicie os emuladores:
   ```bash
   firebase emulators:start --only auth,firestore --project demo-reler
   ```
   *(A interface visual do Emulator Suite ficará disponível em `http://127.0.0.1:4000`)*

2. (Opcional) Popule o banco local com livros e leitores de exemplo de Natal/UFRN e crie uma conta de administrador:
   ```bash
   npm --prefix back run seed
   npm --prefix back run admin:create
   ```

#### Opção B: Rodando com Projeto Firebase Real
1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/) e habilite **Authentication** (E-mail/Senha e Google), **Cloud Firestore** e **Cloud Storage**.
2. Implante as regras e índices do repositório:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
3. Em `back/.env`, defina `FIREBASE_PROJECT_ID` e `FIREBASE_STORAGE_BUCKET` com os dados reais do seu projeto e **remova/comente** as variáveis `FIREBASE_AUTH_EMULATOR_HOST` e `FIRESTORE_EMULATOR_HOST`. Configure as credenciais do ambiente via *Application Default Credentials* (`GOOGLE_APPLICATION_CREDENTIALS`).
4. Em `front/.env`, preencha `VITE_FIREBASE_*` com as credenciais web do seu aplicativo Firebase e **remova/comente** `VITE_FIREBASE_AUTH_EMULATOR_HOST` e `VITE_FIRESTORE_EMULATOR_HOST`.

### 3. Iniciar Backend e Frontend

Em dois terminais separados na raiz do repositório, execute:

```bash
# Terminal 1 — API Backend Fastify (http://localhost:3001)
npm run dev:back

# Terminal 2 — Aplicação Web Vite (http://localhost:3000)
npm run dev:front
```

Acesse a aplicação em **`http://localhost:3000`**.

---

## 🧪 Comandos Unificados (Raiz do Monorepo)

O [`package.json`](file:///c:/Users/Cau%C3%A3/Desktop/REler/package.json) da raiz disponibiliza scripts unificados para operar ambos os pacotes (`back/` e `front/`):

| Comando na Raiz | Ação Executada |
|---|---|
| `npm run dev:back` | Inicia o servidor Fastify em modo de desenvolvimento (`npm --prefix back run dev`) |
| `npm run dev:front` | Inicia o servidor Vite do frontend (`npm --prefix front run dev`) |
| `npm run build` | Compila o backend TypeScript e gera o bundle de produção do frontend |
| `npm run typecheck` | Executa `typecheck` no backend (`tsc --noEmit`) e `lint` no frontend |
| `npm test` | Executa a suíte de testes automatizados do backend (Vitest) e do frontend (`node --test`) |

Você também pode executar os testes individualmente por pacote:

```bash
# Testes unitários e de regras de negócio da API (Vitest)
npm --prefix back test

# Testes automatizados de componentes e fluxos do Frontend
npm --prefix front test
```

---

## 🐳 Containerização (Docker) e CI/CD

- **Docker (`back/Dockerfile`):** Imagem multi-stage baseada em `node:24-alpine` que compila o TypeScript (`npm run build`), instala somente dependências de produção no estágio final e inicia `node dist/server.js` como usuário `node`, expondo a porta `10000` (ou `PORT` do ambiente).
- **GitHub Actions (`.github/workflows/ci.yml`):** Pipeline automatizado executado em todo `push` e `pull_request` com Node.js 24, validando em paralelo:
  - **Backend (`back/`):** `npm ci` -> `npm run typecheck` -> `npm test` -> `npm run build`
  - **Frontend (`front/`):** `npm ci` -> `npm run lint` -> `npm test` -> `npm run build`

---

## 📄 Documentação Específica por Pacote

- [**Documentação da API Backend (`back/README.md`)**](file:///c:/Users/Cau%C3%A3/Desktop/REler/back/README.md) — Detalhes de autenticação, regras de domínio (`schemaVersion: 2`), tabela completa de endpoints (`/auth`, `/books`, `/swaps`, `/admin`) e códigos de erro.
- [**Documentação do Frontend (`front/README.md`)**](file:///c:/Users/Cau%C3%A3/Desktop/REler/front/README.md) — Stack React 19 + Vite 6 + Tailwind v4, variáveis `VITE_*`, árvore de componentes e contextos.
