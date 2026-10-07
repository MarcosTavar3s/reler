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
