# REler — API Backend (`@reler/api`)

API RESTful da plataforma **REler** (Comunidade de Troca de Livros Universitários e Literários em Natal/UFRN), construída com **Fastify 5**, **TypeScript**, **Zod**, **Firebase Admin SDK** e **Cloud Firestore**.

O Firebase Web SDK no cliente realiza o cadastro e login com E-mail/Senha ou Google; a API nunca recebe senhas nem credenciais OAuth. O cliente envia o Firebase ID Token no cabeçalho `Authorization: Bearer <token>`, e o backend valida assinatura, validade, revogação, verificação de e-mail (`email_verified`) e status de bloqueio administrativo (`disabled`) antes de autorizar qualquer operação.

---

## Requisitos

- **Node.js 24 LTS**
- Projeto Firebase com **Authentication** e **Cloud Firestore** habilitados
- Conta **Cloudinary Free** para as imagens de produção; veja [DEPLOY.md](../DEPLOY.md)
- Para desenvolvimento e testes locais: **Firebase Emulator Suite** (`auth` na porta `9099` e `firestore` na porta `8080`)

---

## Configuração (`.env`)

Copie `.env.example` para `.env`, informe o ID do projeto Firebase e configure `WEB_ORIGIN` com a origem exata do frontend web:

```env
NODE_ENV=development
HOST=0.0.0.0
PORT=3001
WEB_ORIGIN=http://localhost:3000
FIREBASE_PROJECT_ID=demo-reler
FIREBASE_STORAGE_BUCKET=demo-reler.appspot.com
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
SWAP_PROPOSAL_TTL_HOURS=72
SWAP_CONFIRMATION_TTL_SECONDS=300
```

- **Regra de segurança de emuladores:** `FIREBASE_AUTH_EMULATOR_HOST` e `FIRESTORE_EMULATOR_HOST` devem ser configurados juntos (ambos definidos ou ambos omitidos) para impedir mistura acidental entre dados locais e de produção.
- **Produção:** Configure *Application Default Credentials* (ADC) pelo Secret File do Render e as três variáveis `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET`. Consulte `.env.production.example` e [DEPLOY.md](../DEPLOY.md). Nunca versione chaves privadas de Service Account no repositório. Produção rejeita emuladores, projetos demo e origem web local/HTTP.

---

## Execução e Scripts

Para desenvolvimento local, inicie primeiro os emuladores na raiz do projeto:

```bash
firebase emulators:start --only auth,firestore --project demo-reler
```

Em seguida, no diretório `back/`:

```bash
npm install
npm run dev          # Inicia o servidor Fastify em modo watch (http://localhost:3001)
```

Outros scripts disponíveis:

```bash
npm test             # Executa a suíte de testes automatizados (Vitest)
npm run typecheck    # Valida tipos TypeScript (tsc --noEmit)
npm run build        # Compila TypeScript para dist/
npm start            # Executa a build compilada (node dist/server.js)
npm run seed         # Popula o Firestore com usuários e acervo acadêmico/literário de Natal/UFRN
npm run admin:create # Cria ou promove conta administrativa (admin: true)
npm run migrate:swaps # Reconcilia negociações legadas para o schemaVersion: 2
```

### Containerização (Docker)

O diretório `back/` possui um `Dockerfile` multi-stage baseado em `node:24-alpine` que compila o código TypeScript e expõe o servidor de produção na porta `10000`. Prepare um arquivo local de ambiente real a partir de `.env.production.example` e monte a credencial somente no runtime:

```bash
docker build -t reler-api ./back
docker run --rm -p 10000:10000 --env-file ./back/.env.production.local --mount type=bind,source=/caminho/absoluto/firebase-adminsdk.json,target=/etc/secrets/firebase-adminsdk.json,readonly reler-api
```

---

## Regras de Domínio Atuais (`schemaVersion: 2`)

> **Nota de evolução:** As regras antigas de protótipo (onde `POST /books` concedia `+1 crédito` gratuito no cadastro e `POST /swaps/:id/complete` concluía trocas unilateralmente) foram **descontinuadas e removidas**. O endpoint legado `POST /swaps/:id/complete` responde com `410 Gone (BILATERAL_CONFIRMATION_REQUIRED)`.

### 1. Cadastro e Gestão de Acervo (`POST /books`)
- `POST /books` cadastra o exemplar físico sempre com `status = disponivel` e **não concede créditos gratuitos** (`CREDITS_PER_NEW_BOOK = 0`).
- O proprietário define a preferência de circulação (`exchangePreference`: `troca`, `doacao` ou `ambos`), estado de conservação (`novo`, `seminovo`, `bom`, `marcas`), notas físicas e ponto de encontro preferencial em **Natal/UFRN** (ex.: *BCZM - UFRN*, *Centro de Convivência - UFRN*, *ECT - Escola de Ciências e Tecnologia*, *Setor de Aulas III*, *IMD / Metrópole Digital*, *Via Direta / Mirassol*, etc.).
- Livros com `status = pausado` ficam ocultos da vitrine pública para outros usuários e não podem receber propostas.
- Livros em negociação ativa (`status = em_negociacao`, vinculados por `reservedBySwapId`) não podem ser editados, pausados ou excluídos até a conclusão ou cancelamento da troca.

### 2. Modelo de Trocas 1:1 e Créditos (`POST /swaps`)
- Todas as negociações seguem o contrato `schemaVersion: 2`.
- **Modalidades suportadas:**
  - **Permuta Direta 1:1 de Livros (`swapType = book` / `kind = troca`):** Exige informar `offeredBookId` pertencente ao próprio proponente e com `status = disponivel`. Não consome créditos.
  - **Créditos Legados / Doação (`swapType = credits` / `kind = doacao`):** Não inclui `offeredBookId`; reserva 1 crédito disponível (`heldCredits + 1`) do solicitante no ato da proposta e transfere o crédito ao doador apenas após a confirmação bilateral presencial.
- **Limite Anti-Spam:** Cada usuário pode manter no máximo **10 propostas pendentes simultâneas** enviadas. Também há bloqueio transacional contra propostas duplicadas para o mesmo par de livros (`DUPLICATE_PROPOSAL`) e expiração automática após o TTL configurado (`SWAP_PROPOSAL_TTL_HOURS`, padrão 72h).
- **Reserva na Aceitação:** Ao criar a proposta (`pendente`), os livros permanecem visíveis até o destinatário aceitar. Quando o destinatário executa `POST /swaps/:id/accept`, ambos os livros entram transacionalmente em `status = em_negociacao` com `reservedBySwapId`, cancelando automaticamente outras propostas pendentes conflitantes para os mesmos exemplares.

### 3. Ciclo de Vida e Fluxo de Status da Troca

```text
pendente ──► aceita ──► agendada ──► aguardando_confirmacao ──► concluida
   │            │          │                   │
   ▼            ▼          ▼                   ▼
recusada / cancelada / expirada           em_disputa (denúncia/incidente)
```

1. **`pendente`**: Proposta enviada pelo proponente. O destinatário pode aceitar (`POST /swaps/:id/accept`) ou recusar (`POST /swaps/:id/reject`), e o proponente pode cancelar (`POST /swaps/:id/cancel`).
2. **`aceita`**: Livros reservados (`em_negociacao`). O telefone de contato (`phone`) passa a ficar visível apenas entre a dupla participante. Os participantes combinam local em Natal/UFRN e data/hora futura via chat e agendamento (`POST /swaps/:id/meeting`).
3. **`agendada`**: A contraparte confirma a proposta de encontro presencial (`POST /swaps/:id/meeting/accept` ou agendamento acordado em ponto de encontro de Natal/UFRN). Nessa etapa, são gerados **códigos individuais de confirmação de 10 caracteres hexadecimais (com suporte a QR Code)** para validação presencial.
4. **`aguardando_confirmacao` -> `concluida`**:
   - No encontro presencial em Natal/UFRN, cada leitor apresenta seu código de 10 caracteres (ou QR Code) e insere/escaneia o código do outro participante em `POST /swaps/:id/confirm-code` (também disponível em `POST /swaps/:id/confirm-receipt` com geração dinâmica via `POST /swaps/:id/confirmation-token`).
   - Os códigos são validados de forma segura (`timingSafeEqual` sobre hash SHA-256, limite de tentativas e controle de expiração).
   - Quando **ambos os participantes** confirmam seus códigos, a troca transita automaticamente para **`concluida`**:
     - O `ownerId` dos livros é **transferido automaticamente** para os novos donos;
     - Os livros recebidos têm seu status atualizado para `pausado` no novo acervo (para que o novo dono decida se e quando deseja disponibilizá-los novamente) e `reservedBySwapId` é removido;
     - Os contadores `completedSwaps` / `completedDonations` e o extrato de créditos (`creditTransactions`, quando aplicável) são atualizados na mesma transação Firestore.

### 4. Perfil Público e Conformidade LGPD
- **Perfil Público (`GET /auth/users/:uid/public`):** Retorna apenas informações públicas e seguras de um leitor da comunidade (nome de exibição, avatar, reputação média, total de avaliações, localização preferencial em Natal/UFRN, bio acadêmica, gêneros favoritos e estatísticas de trocas), **sem expor** e-mail, telefone privado ou dados sensíveis.
- **Autoexclusão de Conta — LGPD (`DELETE /auth/me`):** Permite que o próprio usuário autenticado solicite a exclusão definitiva de sua conta e dados pessoais. A operação verifica se não há entregas presenciais parcialmente confirmadas ou disputas abertas, cancela propostas pendentes/ativas liberando reservas e créditos de terceiros, remove os livros do acervo pessoal que não estejam bloqueados, anonimiza/remove o perfil no Firestore e exclui o registro no Firebase Authentication.

---

## Administração e Moderação (`/admin/*`)

No ambiente local com emuladores, crie ou promova um administrador com:

```bash
npm run admin:create
```

O comando cria `admin@reler.local` com senha aleatória exibida uma única vez no terminal (ou promove a conta informada em `ADMIN_EMAIL` adicionando a custom claim `{ admin: true }`).

- O acesso às rotas `/admin/*` exige **custom claim `admin: true`** no Firebase ID Token validado no servidor. O campo editável `role` do perfil é apenas descritivo (ex.: *"Estudante de Engenharia — UFRN"*) e jamais concede permissões.
- **Denúncias e Disputas (`POST /swaps/:id/incidents`):** Qualquer participante pode abrir uma denúncia na conversa (`source = conversa`) ou na entrega presencial (`source = finalizacao`), suspendendo a troca em `status = em_disputa`.
- **Resolução Administrativa (`POST /swaps/:id/incidents/resolve`):** Administradores ou moderadores analisam o incidente e decidem entre retomar (`action = resume`) ou cancelar (`action = cancel`, liberando os livros e estornando reservas) com justificativa auditada nas subcoleções `incidents` e `resolutions`.
- **Gestão de Contas e Créditos:** Ajustes de créditos (`POST /admin/users/:uid/credits`) e bloqueio/desbloqueio de contas (`POST /admin/users/:uid/account`) exigem `requestId` (UUID idempotente) e justificativa (`reason` de 5 a 500 caracteres), registrando trilha de auditoria imutável em `users/{uid}/adminActions`.

---

## Tabela Completa de Endpoints

### Saúde, Autenticação, Perfil Público & LGPD

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/health` | Público | Verifica integridade e disponibilidade da API (`{ "status": "ok" }`) |
| `POST` | `/uploads/avatar` / `/uploads/book` | Autenticado + verificado | Recebe imagem binária JPG/PNG/WebP de até 4 MB e envia ao Cloudinary; retorna `{ "url": "https://..." }` |
| `GET` | `/auth/me` | Autenticado + verificado | Retorna ou inicializa o perfil do usuário no Firestore (1 crédito inicial no primeiro acesso) |
| `PATCH` | `/auth/profile` | Autenticado + verificado | Atualiza dados do perfil (`displayName`, `photoURL` no bucket oficial, `preferredLocation`, `role`, `bio`, `phone`, `favoriteGenres`) |
| `GET` | `/auth/users/:uid/public` | Autenticado + verificado | Consulta o perfil público sanitizado de outro leitor da comunidade (sem dados sensíveis) |
| `DELETE` | `/auth/me` | Autenticado + verificado | Autoexclusão da conta e tratamento de dados pessoais em conformidade com a LGPD |

### Gestão de Acervo (`/books`)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/books` | Autenticado + verificado | Lista livros disponíveis da comunidade (e todos os próprios) com cálculo de distância em km em Natal/UFRN |
| `POST` | `/books` | Autenticado + verificado | Cadastra novo livro com `status = disponivel` (não concede créditos gratuitos) |
| `PATCH` | `/books/:id` | Dono do livro | Atualiza dados cadastrais, estado físico, ponto de encontro e preferência (`troca`, `doacao`, `ambos`) |
| `PATCH` | `/books/:id/status` | Dono do livro | Alterna disponibilidade entre `disponivel` e `pausado` (bloqueado se `em_negociacao`) |
| `DELETE` | `/books/:id` | Dono do livro | Remove o livro do acervo pessoal (bloqueado se `em_negociacao`) |

### Trocas 1:1, Agendamento, Confirmação Bilateral & Chat (`/swaps`)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/swaps?cursor=...` | Autenticado + verificado | Lista negociações do usuário paginadas (até 50 por página) e expira propostas vencidas |
| `GET` | `/swaps/:id` | Participante | Retorna detalhes atualizados de uma negociação específica |
| `POST` | `/swaps` | Autenticado + verificado | Cria proposta (`schemaVersion: 2`) no modelo 1:1 (`offeredBookId` / `swapType = book`) ou créditos (`swapType = credits`), com trava anti-spam de até 10 pendentes |
| `POST` | `/swaps/:id/accept` | Destinatário | Aceita proposta `pendente`, reserva os livros (`em_negociacao`) e cancela propostas conflitantes |
| `POST` | `/swaps/:id/reject` | Destinatário | Recusa proposta `pendente` e libera eventual reserva de crédito |
| `POST` | `/swaps/:id/cancel` | Participante | Cancela negociação (`pendente`, `aceita` ou `agendada`), liberando livros e créditos reservados |
| `POST` | `/swaps/:id/meeting` | Participante | Propõe ou reagenda ponto de encontro em Natal/UFRN, data/hora futura e fuso horário |
| `POST` | `/swaps/:id/meeting/accept` | Contraparte | Confirma o agendamento presencial, transitando a troca para `agendada` e habilitando os códigos de 10 caracteres / QR Code |
| `POST` | `/swaps/:id/confirmation-token` | Participante | Gera/renova código individual de 10 caracteres hexadecimais para apresentação via texto ou QR Code |
| `POST` | `/swaps/:id/confirm-code` | Participante | Confirma o código de 10 caracteres da contraparte; quando ambos confirmam, conclui a troca (`concluida`) e transfere o `ownerId` dos livros |
| `POST` | `/swaps/:id/confirm-receipt` | Participante | Rota equivalente de confirmação bilateral de recebimento presencial com código de 10 caracteres |
| `POST` | `/swaps/:id/complete` | Descontinuado | Retorna `410 BILATERAL_CONFIRMATION_REQUIRED` (substituído pela confirmação bilateral por código) |
| `POST` | `/swaps/:id/reviews` | Participante | Registra avaliação bilateral (1 a 5 estrelas + comentário) após `status = concluida` |
| `GET` | `/swaps/:id/messages?cursor=...` | Participante | Lista histórico paginado de mensagens e eventos de sistema da negociação |
| `POST` | `/swaps/:id/messages` | Participante | Envia mensagem no chat da troca (com suporte a `messageId` UUID idempotente) |
| `POST` | `/swaps/:id/read` | Participante | Atualiza marcador de leitura (`readAt`) das mensagens da negociação |
| `POST` | `/swaps/:id/incidents` | Participante | Registra denúncia (`conversa`, `finalizacao` ou `troca`) e suspende a negociação em `em_disputa` |
| `POST` | `/swaps/:id/incidents/resolve` | Admin / Moderador | Resolve disputa (`resume` para retomar ou `cancel` para cancelar e liberar reservas) |

### Administração (`/admin/*`)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/admin/overview` | Admin + verificado | Métricas globais da comunidade (usuários, livros, trocas concluídas e incidentes em aberto) |
| `GET` | `/admin/users?cursor=...` | Admin + verificado | Lista paginada de usuários (até 50 por página, com `items` e `nextCursor`) |
| `GET` | `/admin/incidents?cursor=...` | Admin + verificado | Lista paginada de negociações suspensas em `em_disputa` aguardando moderação |
| `POST` | `/admin/users/:uid/credits` | Admin + verificado | Ajusta saldo de créditos em transação auditada (`amount`, `reason`, `requestId` UUID) |
| `POST` | `/admin/users/:uid/account` | Admin + verificado | Bloqueia ou desbloqueia conta (`disabled`, `reason`, `requestId` UUID) e revoga sessões no Firebase Auth |
| `GET` | `/admin/users/:uid/history?cursor=...` | Admin + verificado | Histórico paginado de ações administrativas aplicadas ao usuário |

---

## Formato Padronizado de Erros

Todas as respostas de erro seguem o contrato JSON:

```json
{
  "error": {
    "code": "CODIGO_DO_ERRO",
    "message": "Mensagem clara em português para exibição ao usuário."
  }
}
```

- `401 Unauthorized`: Token ausente, expirado, inválido ou sessão revogada.
- `403 Forbidden`: E-mail ainda não verificado (`EMAIL_NOT_VERIFIED`), conta bloqueada (`ACCOUNT_DISABLED`) ou operação restrita ao dono/destinatário/administrador.
- `404 Not Found`: Livro, troca ou perfil não encontrado.
- `409 Conflict`: Conflito de estado da máquina de estados da troca (`INVALID_STATE`, `BOOK_UNAVAILABLE`, `VERSION_CONFLICT`, `DUPLICATE_PROPOSAL`).
- `410 Gone`: Endpoint legado descontinuado (`BILATERAL_CONFIRMATION_REQUIRED`).
- `429 Too Many Requests`: Limite de geração de códigos ou propostas atingido (`RATE_LIMIT`).
