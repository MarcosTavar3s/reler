# Trocas, doações, chat e avaliação

## Regras implementadas

- Troca 1:1 funciona com saldo zero e não altera créditos.
- Pedido de doação reserva um crédito de quem recebe, sem reduzir o saldo total nessa etapa. Disponível = créditos − reservas.
- Depois das duas confirmações presenciais, receber doação desconta 1 e doar acrescenta 1, na mesma transação que transfere o livro. Recusa, cancelamento ou expiração libera a reserva sem movimentar saldo.
- Cadastro de livro não gera crédito. Saldos existentes são preservados; contas novas continuam com o saldo inicial já definido pelo projeto.
- O anúncio aceita troca, doação ou ambas. Livros ficam reservados somente no aceite e recebidos ficam pausados até republicação explícita.
- Avaliação é opcional e independente da entrega. Cada participante avalia o outro uma vez por negociação concluída. Reenvio idêntico é idempotente; alteração posterior é rejeitada. Média = soma das notas / quantidade, arredondada a uma casa decimal. A tela informa a contagem e não apresenta cinco estrelas como avaliação real de quem ainda não tem notas.

## Firebase

Escritas de domínio passam pela API Fastify/Admin SDK. Cliente usa listeners Firestore apenas para mensagens, mudanças de negociação, avisos e histórico de créditos. Rules impedem escrita direta em propriedade, reservas, saldo, reputação e confirmação; perfis/ledger são privados e mensagens só podem ser lidas por participantes verificados.

Publicar a aplicação em um projeto Firebase exige também publicar os arquivos locais `firestore.rules` e `firestore.indexes.json` nesse mesmo projeto, antes de habilitar o cliente novo. Com Firebase CLI configurado:

```powershell
firebase deploy --only firestore:rules,firestore:indexes --project SEU_PROJECT_ID
```

Este comando é instrução de operação, não foi executado contra produção nesta implementação.

No frontend configure `VITE_FIREBASE_PROJECT_ID`, credenciais web do projeto e `VITE_API_URL`. Para emuladores, configure `VITE_FIREBASE_AUTH_EMULATOR_HOST` e `VITE_FIRESTORE_EMULATOR_HOST`. Backend usa as configurações existentes em `back/.env`; nunca exponha credenciais Admin no frontend.

## Banco anterior

Trocas sem `schemaVersion: 2` mantêm histórico, mas ações de entrega ficam bloqueadas até reconciliação. O endpoint unilateral `/complete` agora responde 410.

Com a API anterior desativada e o projeto/credenciais conferidos, execute na pasta `back`:

```powershell
npm run migrate:swaps
npm run migrate:swaps -- --apply
```

O primeiro comando simula sem escrita. O segundo copia mensagens e atualiza apenas trocas ativas com posse/reservas inequívocas, estornando uma única vez o crédito cobrado pelo protótipo. Conclusões antigas permanecem como legado: não se inventa entrega bilateral nem transferência de posse. Registros `blocked` exigem reconciliação manual; não forçar a migração. A simulação feita no banco local configurado não encontrou trocas antigas.

## Validação

Resultado: 42 testes aprovados no emulador, typecheck e build aprovados. O teste de navegador também passou em duas contas: chat ao vivo, troca sem alteração de saldo, doação −1/+1, duas avaliações e média atualizada, sem erros React ou rolagem horizontal em 390px. Evidências locais ficam em .artifacts/.

Testes de integração e Rules usam projetos `demo-reler-domain-tests` e `demo-reler-rules-tests`, separados dos dados locais do usuário.

```powershell
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
npm --prefix back test
npm --prefix back run typecheck
npm --prefix front run build
```

`back/test/ui-smoke.cjs` percorre duas sessões reais, chat, troca, doação e duas avaliações. Exige Playwright com navegador instalado, Auth Emulator próprio em 9199 (`back/test/firebase.ui.json`), Firestore em 8080, API em 3004 e Vite em 3005. Ambos devem usar `demo-reler-ui-tests`; WEB_ORIGIN da API deve ser `http://localhost:3005`. O Auth Emulator resolve login pela chave para seu projeto padrão, por isso o teste inicia uma instância Auth dedicada. O script instala Rules apenas no projeto de testes e cria contas fictícias.

## Operação e limites

Validade padrão de proposta: 72 horas (SWAP_PROPOSAL_TTL_HOURS); código: 300 segundos (SWAP_CONFIRMATION_TTL_SECONDS).

Propostas pendentes expiram ao consultar a página correspondente da lista; não há job externo de expiração/lembrete instalado. Não expirar entregas parcialmente confirmadas. Conversas encerradas ficam somente para consulta. Paginação: 50 negociações ou mensagens por página; avisos e movimentos exibem os 20 mais recentes.

Incidentes congelam conclusão, posse e reservas. Resolução é feita pelo endpoint `POST /swaps/:id/incidents/resolve`, com `action: resume|cancel` e justificativa, exigindo custom claim Firebase `moderator: true` ou `admin: true` verificada pelo servidor. A decisão é auditada; nenhum participante pode se promover a moderador. Não há painel administrativo nem envio de e-mails/push nesta entrega.


## Interface e experiência de uso

- Lista de pedidos com distinção entre troca e doação, etapa atual e orientação da próxima ação.
- Detalhes com progresso, livros que cada pessoa entrega/recebe e encontro destacado.
- No celular, abertura do pedido em uma área própria, retorno à lista e atalho para a conversa.
- Escolha entre troca e doação com custo explícito antes do envio.
- Saldo disponível e reserva separados; histórico distingue reserva/liberação de gasto/ganho.
- Explicação compartilhada no menu de créditos, na ajuda e na tela de pedidos; perfil mostra saldo disponível.
- Confirmação presencial dividida em mostrar seu código e inserir o código da outra pessoa.
- Teste de navegador validou novamente troca, doação, chat, avaliações, navegação móvel e limites do popover de créditos em 390px. Build aprovado.
