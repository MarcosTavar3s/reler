# REler — Aplicação Web Frontend (`front/`)

Interface web da plataforma **REler** (Comunidade de Troca de Livros Universitários e Literários em Natal/UFRN). Permite explorar o acervo comunitário com busca facetada e mapa interativo dos pontos de encontro na UFRN e em Natal/RN, gerenciar a estante virtual pessoal, negociar trocas diretas 1:1 em tempo real via chat e realizar a confirmação bilateral presencial por código de 10 caracteres ou QR Code.

Produção na Vercel está configurada em `vercel.json`. O Firebase público está em `.env.production`; defina `VITE_API_URL` com a URL real da API no Render. Os uploads usam Cloudinary pela API autenticada (`VITE_IMAGE_UPLOAD_PROVIDER=cloudinary`), sem segredo no navegador. Veja [DEPLOY.md](../DEPLOY.md).

---

## Stack Tecnológica

- **Framework UI:** [React 19](https://react.dev/) (`react`, `react-dom`)
- **Bundler & Dev Server:** [Vite 6](https://vite.dev/) (`@vitejs/plugin-react`)
- **Estilização:** [Tailwind CSS v4](https://tailwindcss.com/) (`tailwindcss`, `@tailwindcss/vite`)
- **Autenticação, Tempo Real & Armazenamento:** [Firebase Web SDK v12](https://firebase.google.com/docs/web/setup)
  - **Firebase Auth:** Login com E-mail/Senha, Google OAuth, verificação de e-mail e recuperação de senha.
  - **Cloud Firestore (`onSnapshot`):** Assinatura em tempo real para mensagens do chat da troca e notificações instantâneas.
  - **Cloudinary via API:** Upload autenticado de avatares e capas, de até 4 MB. O adaptador Firebase Storage continua disponível em desenvolvimento com `VITE_IMAGE_UPLOAD_PROVIDER=firebase`.
- **Mapas Georreferenciados:** [Leaflet 1.9](https://leafletjs.com/) para visualização interativa de livros e pontos de encontro seguros em Natal e no Campus Central da UFRN (BCZM, Centro de Convivência, ECT, Setores de Aulas, IMD, etc.).
- **Confirmação Presencial:** [`qrcode`](https://www.npmjs.com/package/qrcode) para renderização local de QR Codes contendo o código individual de 10 caracteres da entrega presencial.
- **Ícones:** [`lucide-react`](https://lucide.dev/)
- **Catálogo Externo de Metadados:** Integração com **Google Books API** e fallback automático para **Open Library Search API** no preenchimento inteligente por ISBN ou título.

---

## Variáveis de Ambiente (`.env`)

Copie o arquivo `.env.example` para `.env` na pasta `front/` e configure as variáveis abaixo:

```env
# URL base da API Backend Fastify
VITE_API_BASE_URL=http://localhost:3001
VITE_API_URL=http://localhost:3001

# Configuração do Projeto Firebase (Web SDK)
VITE_FIREBASE_API_KEY=AIzaSyFakeKeyForLocalDevelopment123456789
VITE_FIREBASE_AUTH_DOMAIN=demo-reler.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=demo-reler
VITE_FIREBASE_STORAGE_BUCKET=demo-reler.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456

# Emuladores locais do Firebase (defina apenas em desenvolvimento local)
VITE_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
VITE_FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
```

| Variável | Obrigatória | Descrição |
|---|---|---|
| `VITE_API_BASE_URL` / `VITE_API_URL` | Sim | URL base da API Fastify (`http://localhost:3001` localmente) |
| `VITE_FIREBASE_API_KEY` | Sim | Chave pública da aplicação web no Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Sim | Domínio de autenticação Firebase (`<project-id>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Sim | ID do projeto Firebase (deve coincidir com `FIREBASE_PROJECT_ID` do backend) |
| `VITE_FIREBASE_STORAGE_BUCKET` | Sim | Bucket do Firebase Storage para avatares de perfil |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sim | Sender ID do projeto Firebase |
| `VITE_FIREBASE_APP_ID` | Sim | App ID da aplicação web no Firebase |
| `VITE_FIREBASE_AUTH_EMULATOR_HOST` | Opcional | Host/porta do Auth Emulator (`127.0.0.1:9099` em ambiente local) |
| `VITE_FIRESTORE_EMULATOR_HOST` | Opcional | Host/porta do Firestore Emulator (`127.0.0.1:8080` em ambiente local) |
| `VITE_IMAGE_UPLOAD_PROVIDER` | Sim em produção | `cloudinary` envia pela API autenticada; `firebase` usa o adaptador Firebase Storage |

---

## Scripts Disponíveis

No diretório `front/`:

```bash
npm install        # Instala dependências do frontend
npm run dev        # Inicia o servidor de desenvolvimento Vite (http://localhost:3000)
npm run build      # Gera a build otimizada de produção em dist/
npm run preview    # Serve localmente a build de produção gerada
npm run lint       # Executa checagem estática / lint do código frontend
npm test           # Executa os testes automatizados (node --test)
```

---

## Arquitetura de Pastas e Componentes

```text
front/
├── index.html
├── vite.config.js
├── package.json
├── test/                         # Testes automatizados de componentes, serviços e fluxos
└── src/
    ├── main.jsx                  # Ponto de entrada React 19
    ├── App.jsx                   # Composição de Providers (AuthProvider, AuthGuard, AppProvider) e Layout
    ├── index.css                 # Tokens visuais e utilitários Tailwind CSS v4
    ├── context/
    │   ├── AuthContext.jsx       # Sessão Firebase Auth, sincronização com GET /auth/me e perfil unificado
    │   └── AppContext.jsx        # Estado global do acervo, filtros RF03, trocas, notificações e modais
    ├── services/
    │   ├── firebase.js           # Inicialização única de Firebase Auth, Firestore e Storage + Emuladores
    │   ├── authApi.js            # Cliente para /auth/me, /auth/profile, /auth/users/:uid/public, DELETE /auth/me e /health
    │   ├── backendApi.js         # Cliente autenticado (Bearer ID Token) para /books, /swaps e /admin
    │   └── bookLookupService.js  # Busca de metadados por ISBN/título (Google Books + Open Library fallback)
    ├── data/
    │   └── mockData.js           # Constantes de categorias, estados de conservação e pontos de Natal/UFRN
    └── components/
        ├── Navbar.jsx            # Navegação principal, notificações em tempo real e menu do usuário
        ├── DiscoveryHero.jsx     # Banner principal de descoberta e atalhos da comunidade UFRN/Natal
        ├── SearchBarAndFilters.jsx # Busca textual instantânea, filtros por categoria, estado, ponto e distância
        ├── BookGrid.jsx          # Exibição do acervo em Grade, Lista ou Mapa interativo (Leaflet)
        ├── BookMapView.jsx       # Mapa Leaflet com marcadores georreferenciados em Natal/UFRN
        ├── MyCollection.jsx      # Gestão do acervo pessoal (RF02): abas por status, edição, pausa e exclusão
        ├── BookFormModal.jsx     # Cadastro/edição de livros com autocompletar por ISBN e compressão de capa
        ├── BookDetailModal.jsx   # Ficha detalhada do exemplar, perfil público do dono e botão de proposta
        ├── SwapProposalModal.jsx # Proposta de troca 1:1 (seleção de livro oferecido ou crédito) e ponto de encontro
        ├── SwapsAndChatModal.jsx # Central de negociações (schemaVersion: 2): propostas, chat, agendamento, QR Code / código de 10 caracteres, denúncias e avaliações
        ├── AdminDashboard.jsx    # Painel administrativo: métricas, moderação de denúncias, créditos e bloqueio de contas
        ├── HowItWorksModal.jsx   # Guia ilustrado das regras da plataforma e dicas de segurança presencial
        ├── ToastNotification.jsx # Feedbacks visuais de ações e alertas de erro
        ├── auth/
        │   └── AuthGuard.jsx     # Proteção de rotas para usuários autenticados e com e-mail verificado
        └── profile/
            └── ProfileSettingsModal.jsx # Edição de perfil, upload de avatar no Storage e autoexclusão LGPD
```

---

## Fluxos Principais na Interface

1. **Autenticação e Verificação (`AuthContext` + `AuthGuard`):**
   - Usuários entram com E-mail/Senha ou Google. Contas sem e-mail verificado visualizam a tela de verificação com reenvio de link antes de acessar a plataforma.
2. **Exploração Georreferenciada (`SearchBarAndFilters` + `BookGrid` + `BookMapView`):**
   - Filtragem combinada por termo/ISBN, categoria acadêmica ou literária, estado físico, ponto de encontro em Natal/UFRN e raio máximo de distância em quilômetros, com alternância entre Grade, Lista e Mapa Leaflet.
3. **Gestão de Acervo (`MyCollection` + `BookFormModal`):**
   - Cadastro com busca automática por ISBN, upload de foto real otimizada no cliente e controle de disponibilidade (`disponivel` / `pausado`) sem concessão artificial de créditos no cadastro.
4. **Negociação, Encontro Presencial e Confirmação Bilateral (`SwapsAndChatModal`):**
   - Acompanhamento passo a passo da máquina de estados (`pendente` -> `aceita` -> `agendada` -> `concluida`), chat em tempo real via Firestore, agendamento de encontro em pontos movimentados da UFRN/Natal e confirmação mútua com código de 10 caracteres / QR Code.
