# Deploy gratuito: Vercel + Render + Firebase + Cloudinary

A configuração escolhida usa Vercel Hobby para o frontend, Render Free para a API,
Firebase Spark para Auth/Firestore e Cloudinary Free para as imagens. Os planos têm
cotas; o Render suspende a API após 15 minutos sem tráfego e a próxima chamada pode
levar cerca de um minuto. A Vercel Hobby permite uso pessoal e não comercial.

O projeto Firebase é `reler-4e38e`. O aplicativo **REler Web** já está registrado e
as configurações públicas estão em `front/.env.production`. O banco existente está
em `southamerica-east1`. Não é necessário ativar Firebase Storage nem Cloud Run.

## 1. Criar a conta Cloudinary Free

No [Cloudinary](https://cloudinary.com/), crie uma conta no plano Free e obtenha
**Cloud name**, **API key** e **API secret** em Settings → API Keys.

As três variáveis ficam apenas na API:

```dotenv
CLOUDINARY_CLOUD_NAME=seu-cloud-name
CLOUDINARY_API_KEY=sua-api-key
CLOUDINARY_API_SECRET=seu-api-secret
```

Não é necessário criar upload preset nem habilitar uploads unsigned. O backend
autentica o Firebase ID token, verifica e-mail e bloqueio, valida o formato e o
limite de 4 MB e assina o envio para o Cloudinary. O navegador recebe somente a URL
pública. Avatares usam um caminho próprio por usuário; fotos dos livros usam IDs
aleatórios. O JSON de serviço do Firebase e o segredo do Cloudinary nunca entram
em variáveis `VITE_*` ou no repositório.

## 2. Importar o frontend na Vercel

Importe o repositório, escolha **Root Directory: `front`**, framework **Vite** e
Node.js **24.x**. O arquivo `front/vercel.json` configura instalação, build,
diretório `dist`, cabeçalhos e fallback da SPA.

Reserve o domínio de produção do projeto, por exemplo `https://reler.vercel.app`.
O nome é ilustrativo e depende da disponibilidade na sua conta. Você pode obter
esse domínio nas configurações do projeto antes de concluir a primeira build.

Não publique ainda: falta a URL da API para definir `VITE_API_URL` na Vercel.

## 3. Criar a API no Render

No Render, use **New → Blueprint**, conecte o repositório e selecione `render.yaml`.
O Blueprint define explicitamente **plan: free**, Docker, raiz `back`, porta
`10000` e health check `/health`.

Quando solicitado, informe:

| Variável | Valor |
| --- | --- |
| `WEB_ORIGIN` | URL de produção da Vercel, sem barra final |
| `CLOUDINARY_CLOUD_NAME` | Cloud name da conta Cloudinary |
| `CLOUDINARY_API_KEY` | API key da conta Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret da conta Cloudinary |

As demais variáveis já estão declaradas no Blueprint. Não defina as variáveis
`FIREBASE_AUTH_EMULATOR_HOST` ou `FIRESTORE_EMULATOR_HOST` no Render.

Em **Environment → Secret Files**, adicione o arquivo com o nome exato
`firebase-adminsdk.json`. Cole nele o conteúdo do JSON de conta de serviço fornecido
para este projeto. O arquivo ficará em `/etc/secrets/firebase-adminsdk.json`, que
já está configurado em `GOOGLE_APPLICATION_CREDENTIALS`.

Se o primeiro deploy iniciar antes da inclusão do Secret File, adicione-o e faça
um novo deploy. A imagem Docker não inclui esse JSON: copia somente manifestos e
código compilado, e roda como usuário sem privilégios de administrador.

Após publicar a API, guarde a URL real `https://NOME-DO-SERVICO.onrender.com` e abra
`https://NOME-DO-SERVICO.onrender.com/health`. A resposta deve ser `{"status":"ok"}`.
Essa rota verifica o processo HTTP; não comprova sozinha o acesso ao Firebase ou
ao Cloudinary.

## 4. Configurar Firebase Auth e publicar regras/índices

No [Firebase Console](https://console.firebase.google.com/project/reler-4e38e/authentication/providers):

1. Confirme E-mail/Senha habilitado. Esse provedor já estava habilitado na inspeção.
2. Habilite Google e configure o e-mail de suporte, se ainda não estiver ativo.
3. Em Authentication → Settings → Authorized domains, adicione o hostname real
   da Vercel (por exemplo `reler.vercel.app`), sem `https://` ou caminho.
4. Se usar domínio próprio, adicione-o também e atualize `WEB_ORIGIN` no Render.
   URLs de preview não são autorizadas automaticamente.

Com Firebase CLI instalado, na raiz do repositório, publique somente Firestore:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\caminho\para\seu-json-de-servico.json'
firebase deploy --project reler-4e38e --only firestore:rules,firestore:indexes
```

O comando usa a conta de serviço; não precisa de `firebase login` se ela tiver as
permissões de publicação. Se houver erro de permissão, um administrador do projeto
deve executar a publicação com uma identidade autorizada. Aguarde a construção dos
índices antes de validar todas as consultas. Não execute seed ou migrações de teste
contra o banco real.

Não execute `firebase deploy` sem `--only`: Firebase Hosting e Firebase Storage
não fazem parte da hospedagem escolhida. `storage.rules` continua disponível para
desenvolvimento ou eventual uso futuro.

## 5. Publicar o frontend

Na Vercel → Settings → Environment Variables, defina para **Production**:

```dotenv
VITE_API_URL=https://NOME-DO-SERVICO.onrender.com
```

As configurações públicas do Firebase e `VITE_IMAGE_UPLOAD_PROVIDER=cloudinary`
já estão em `front/.env.production`. Não configure emuladores na Vercel. Variáveis
no painel têm prioridade sobre o arquivo, portanto remova configurações antigas
que apontem para `demo-reler` ou localhost.

Faça o deploy/redeploy do frontend após salvar a URL. O Vite incorpora essas
variáveis na build; mudar a URL exige nova build. O build falha se detectar API
local, HTTP, emuladores ou Firebase de demonstração. Configure `WEB_ORIGIN` no
Render com o domínio final exibido pela Vercel e redeploy a API se ele tiver mudado.

## 6. Validar a publicação

Na raiz, execute com as URLs reais:

```powershell
npm run deploy:smoke -- --web https://SEU-FRONTEND.vercel.app --api https://SUA-API.onrender.com
```

O script verifica o frontend, `/health`, CORS e a proteção das rotas de perfil e
upload. Depois valide no navegador:

1. Cadastro, verificação de e-mail, login e login Google.
2. Edição de perfil e upload do próprio avatar.
3. Cadastro de livro com foto e carregamento do acervo.
4. Proposta e chat entre duas contas, agendamento e confirmação bilateral.
5. Recarregar a página e repetir uma chamada após a API ficar ociosa.

O primeiro acesso após a suspensão pode demorar; aguarde a API iniciar. As imagens
ficam no Cloudinary, e os dados no Firestore, portanto o disco efêmero do Render
não armazena dados da aplicação. Os limites de envio são locais à instância e
reiniciam quando a API reinicia. Monitore as cotas nos painéis de cada serviço.

## Validação local da configuração de produção

```powershell
npm ci
npm --prefix back ci
npm --prefix front ci
$env:VITE_API_URL = 'https://SUA-API.onrender.com'
npm run typecheck
npm test
npm run build
```

Para iniciar localmente a API contra o Firebase real, use as variáveis de
`back/.env.production.example` no ambiente do processo, com caminho local do JSON
em `GOOGLE_APPLICATION_CREDENTIALS`. Remova as variáveis de emuladores também do
ambiente carregado por `back/.env`. O arquivo de exemplo não é carregado
automaticamente. O desenvolvimento padrão continua usando os emuladores.

## Validação desta preparação

- Typecheck e build de produção aprovados usando `https://api.example.com` como
  URL de teste; a publicação exige a URL real do Render.
- 107 testes de backend aprovados, incluindo regras e transações no emulador
  isolado do Firestore, e 22 testes de frontend aprovados.
- Upload real no Cloudinary e testes nas URLs públicas dependem da configuração
  da conta e da publicação dos serviços.
- O container não foi executado localmente porque o daemon do Docker estava
  indisponível. O código compilado e os testes passaram no Node.js 24.

## Referências

- [Render Free: suspensão e cotas](https://render.com/docs/free)
- [Secret Files em Docker no Render](https://render.com/docs/docker-secrets)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby)
- [Cloudinary Free](https://cloudinary.com/documentation/developer_onboarding_faq_free_plan)
- [Requisito de Blaze para Firebase Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
