# API de autenticação

Esta API usa Fastify, Firebase Admin SDK e Cloud Firestore. O Firebase Web SDK no cliente é responsável pelo cadastro e login com e-mail/senha ou Google; a API nunca recebe senhas nem credenciais OAuth. O cliente envia o Firebase ID token no cabeçalho `Authorization: Bearer <token>`, e a API valida assinatura, validade e revogação antes de autorizar operações.

## Requisitos

- Node.js 20 ou superior
- Projeto Firebase com Authentication e Cloud Firestore habilitados
- Para execução local, Firebase Emulator Suite (Auth e Firestore)

## Configuração

Copie `.env.example` para `.env`, informe o ID do projeto Firebase e configure `WEB_ORIGIN` com a origem exata do cliente web.

Em produção, configure Application Default Credentials por meio do ambiente de execução (por exemplo, a identidade de serviço do Cloud Run). Não salve chaves de conta de serviço no repositório.

Para desenvolvimento local, inicie os emuladores de Auth e Firestore:

```bash
firebase emulators:start --only auth,firestore --project demo-reler
```

Configure os endereços dos emuladores em `.env`. A API exige que ambos estejam configurados juntos para evitar misturar dados locais e de produção.

## Executar

```bash
npm install
npm run dev
```

A API fica disponível em `http://localhost:3001`. Outros comandos:

```bash
npm test
npm run typecheck
npm run seed     # Popula o Firestore com usuários e acervo da comunidade
npm run build
npm start
```

## Administrador e painel

No ambiente local configurado com Auth e Firestore Emulator, crie o administrador com:

```bash
npm run admin:create
```

O comando cria `admin@reler.local` com senha aleatória, exibida uma única vez no terminal. Se a conta já existir, mantém a senha, o perfil e as demais custom claims, adicionando `admin: true`. Os dados do emulador seguem o ciclo de importação/exportação configurado na sua execução; se forem apagados, execute o comando novamente.

Para escolher outra conta, defina `ADMIN_EMAIL` no ambiente antes de executar o comando. `ADMIN_PASSWORD` é opcional e só é usada na criação de uma conta nova. Fora dos emuladores, `ADMIN_EMAIL` é obrigatório, a execução exige credenciais de serviço do Firebase e o e-mail precisa passar pela verificação normal.

Entre na plataforma e abra **Menu da conta → Painel administrativo**. Caso já estivesse conectado antes da promoção, saia e entre novamente. O painel exibe totais de usuários, livros, pedidos e incidentes, lista usuários com paginação e permite retomar ou cancelar pedidos em disputa com justificativa e registro do administrador responsável.

O acesso é autorizado pela custom claim `admin` do token validado no servidor. O campo editável `role` do perfil é uma descrição acadêmica e não concede permissões. O painel consulta a API, sem ampliar as regras de acesso direto ao Firestore. Administradores também podem usar a operação de resolução de incidentes já existente.

Participantes podem usar **Denunciar conversa** desde a proposta pendente ou **Denunciar problema na entrega** na confirmação presencial. O relato exige de 5 a 1000 caracteres e fica disponível em **Painel administrativo → Denúncias para análise**, com autor, participantes, data, pedido e origem (`conversa` ou `finalizacao`). A denúncia suspende o pedido e impede sua conclusão até a decisão do administrador, mantendo as reservas existentes. O motivo também é visível aos participantes. Após a resolução, o registro original permanece na subcoleção `incidents` e a decisão em `resolutions`.

Em **Usuários da comunidade → Gerenciar**, o admin pode adicionar ou retirar créditos, bloquear ou desbloquear uma conta e consultar o histórico administrativo. As ações exigem justificativa de 5 a 500 caracteres. Ajustes de crédito ocorrem em transação: não permitem saldo negativo nem retirada de créditos reservados, geram auditoria com saldo anterior/novo e também aparecem no extrato do usuário.

Cada alteração exige `requestId` UUID; repetir a mesma tentativa não duplica o ajuste nem reaplica um bloqueio antigo. O histórico fica em `users/{uid}/adminActions` e só é consultado pela API administrativa. O bloqueio impede acesso à API e às leituras do Firestore, desativa a conta no Firebase Authentication e revoga suas sessões. O desbloqueio exige novo login; sessões revogadas não são restauradas. O admin não pode bloquear a própria conta.

Se a sincronização de bloqueio/desbloqueio com o Firebase falhar, a ação permanece pendente e o painel permite **Concluir sincronização** no histórico do administrador responsável. O estado de bloqueio registrado no Firestore continua sendo verificado pela API e pelas regras. As regras atualizadas de `firestore.rules` devem acompanhar a implantação do servidor.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/admin/overview` | Admin + e-mail verificado | Totais da comunidade e incidentes abertos |
| `GET` | `/admin/users?cursor=...` | Admin + e-mail verificado | Página de até 50 usuários, com `items` e `nextCursor` |
| `GET` | `/admin/incidents?cursor=...` | Admin + e-mail verificado | Página de até 50 pedidos em disputa |
| `POST` | `/swaps/:id/incidents` | Participante + e-mail verificado | Registra `reason` e `source` (`conversa`, `finalizacao` ou `troca`, padrão para clientes antigos) e suspende o pedido |
| `POST` | `/swaps/:id/incidents/resolve` | Admin ou moderador + e-mail verificado | Registra `action` (`resume` ou `cancel`) e `reason` (5 a 1000 caracteres) |
| `POST` | `/admin/users/:uid/credits` | Admin + e-mail verificado | Ajusta `amount` inteiro e diferente de zero (até ±1.000.000), com `reason` e `requestId` |
| `POST` | `/admin/users/:uid/account` | Admin + e-mail verificado | Altera `disabled` booleano, com `reason` e `requestId` |
| `GET` | `/admin/users/:uid/history?cursor=...` | Admin + e-mail verificado | Até 50 ações administrativas, em ordem da mais recente |

## Fluxo no cliente

Habilite os provedores **E-mail/senha** e **Google** em Firebase Console → Authentication → Sign-in method. A configuração web do Firebase (incluindo a API key pública) pertence ao cliente; nunca exponha credenciais de Admin.

Exemplo com o Firebase Web SDK:

```ts
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';

const emailCredential = await createUserWithEmailAndPassword(auth, email, password);
await sendEmailVerification(emailCredential.user);

// Para login:
await signInWithEmailAndPassword(auth, email, password);

// Para login com Google:
await signInWithPopup(auth, new GoogleAuthProvider());
```

Após a pessoa verificar o e-mail, obtenha um token atualizado e envie-o à API:

```ts
await auth.currentUser?.reload();
const idToken = await auth.currentUser?.getIdToken(true);
const response = await fetch('http://localhost:3001/auth/me', {
  headers: { Authorization: `Bearer ${idToken}` },
});
```

O endpoint `GET /auth/me` exige token válido e e-mail verificado. No primeiro acesso verificado, cria `users/{uid}` no Firestore com saldo inicial de **1 crédito**; leituras seguintes não reinicializam o saldo. A sessão e o logout são gerenciados pelo Firebase Web SDK (`signOut(auth)`).

## Endpoints

### Autenticação & Perfil
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/health` | Público | Verifica se a API está ativa |
| `GET` | `/auth/me` | Autenticado + verificado | Retorna ou inicializa o perfil do usuário no Firestore |
| `PATCH` | `/auth/profile` | Autenticado + verificado | Atualiza dados do perfil (nome, foto, local preferido, bio, contato) |

### Gestão de Acervo (Livros)
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/books` | Autenticado + verificado | Lista livros disponíveis na comunidade com distâncias relativas ao usuário |
| `POST` | `/books` | Autenticado + verificado | Cadastra um novo exemplar ligado ao usuário e credita +1 crédito de troca |
| `PATCH` | `/books/:id` | Dono do livro | Atualiza informações e ficha do livro próprio |
| `PATCH` | `/books/:id/status` | Dono do livro | Pausa ou reativa a disponibilidade do livro para trocas |
| `DELETE` | `/books/:id` | Dono do livro | Remove o livro do acervo pessoal (não permitido se em negociação) |

### Trocas 1:1 & Chat
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/swaps` | Autenticado + verificado | Lista trocas recebidas e enviadas do usuário autenticado |
| `POST` | `/swaps` | Autenticado + verificado | Propõe troca 1:1 (consome 1 crédito e coloca ambos os livros em negociação) |
| `POST` | `/swaps/:id/accept` | Destinatário da proposta | Aceita a proposta de troca para combinar encontro presencial |
| `POST` | `/swaps/:id/cancel` | Participante | Cancela ou recusa a proposta, liberando os livros e devolvendo o crédito |
| `POST` | `/swaps/:id/complete` | Participante | Conclui a troca bilateral, registra avaliação (1 a 5 estrelas) e renova créditos |
| `POST` | `/swaps/:id/messages` | Participante | Envia mensagem no chat da negociação para combinar ponto e horário |

Erros de autenticação e validação usam o formato padronizado `{ "error": { "code": "...", "message": "..." } }`. Token ausente/inválido retorna `401`; e-mail não verificado retorna `403`.
