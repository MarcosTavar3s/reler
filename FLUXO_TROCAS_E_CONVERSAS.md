# Trocas e conversas: especificação do fluxo até a conclusão

> Escopo ampliado durante a implementação: troca e doação estão disponíveis. A regra final e a validação estão em TROCAS_E_DOACOES.md; o escopo de doação separada descrito abaixo registra o planejamento inicial.

Data: 08/10/2026. Entrega desta etapa: estrutura funcional para orientar a implementação. As funcionalidades abaixo ainda precisam ser implementadas e validadas.

Referências: `ANALISE_PRODUTO.md` (§9.6) e `BACKLOG_PRODUTO.md` (H06.2, H07.1–H07.3, H08.1–H08.3). Este documento detalha esses itens para o código atual, sem substituir o backlog geral.

## 1. Objetivo e escopo

Duas contas reais devem conseguir propor uma troca de livros 1:1, conversar, concordar com um encontro, confirmar individualmente a entrega e consultar o resultado nos dois acervos e históricos. Cada participante pode avaliar o outro depois da conclusão.

O primeiro ciclo cobre troca 1:1 presencial. Doação e ledger de créditos ficam em um ciclo separado: a regra já definida é que troca 1:1 não exige nem movimenta créditos, inclusive com saldo zero. Cadastro de livro também não gera crédito segundo a análise de produto.

Uma troca é finalizada quando o servidor registra as duas confirmações e, na mesma transação, transfere os dois exemplares e atualiza os históricos. Avaliar, enviar mensagem ou abrir um QR não conclui a operação.

## 2. Diagnóstico do código atual

| Área | Existe | Lacuna para o fluxo completo |
| --- | --- | --- |
| Proposta | API autenticada, validação de propriedade e disponibilidade | Consome um crédito e reserva os dois livros antes do aceite; conflita com H06.2 |
| Aceite | Apenas o destinatário aceita | Precisa reservar os livros atomicamente no aceite e tratar propostas concorrentes |
| Cancelamento | Libera livros e devolve crédito do protótipo | Recusa e cancelamento usam o mesmo estado; faltam motivo, ator e política após confirmação parcial |
| Chat | Envio via API, mensagens persistidas, atualização a cada 5 segundos na aba de trocas | Array no documento com limite de 500 mensagens; faltam paginação, leitura, eventos e reconexão explícita |
| Envio na tela | Campo e botão disponíveis | Campo é apagado antes da resposta; falhas podem fazer o usuário perder o texto; chat recusado ainda mostra envio |
| Agendamento | `meetingPoint` e `scheduledDate` no contrato | Falta fluxo de proposta e concordância de dia, hora e local |
| Entrega | Endpoint `/complete` | Um participante conclui sozinho; QR é um ícone estático sem validação |
| Avaliação | Nota atualiza agregados de reputação | Nota e comentário únicos na troca, exigidos na conclusão; tela começa com cinco estrelas e elogio preenchido |
| Acervo | Livros passam a `trocado` | `ownerId` não muda; exemplar recebido não entra no acervo do novo dono |
| Histórico | Lista de até 100 trocas | Concluídas e canceladas aparecem como negociações ativas; faltam filtros e paginação |
| Autorização | API verifica participantes | Firestore Rules permitem alterações diretas por participantes, contornando as regras da API; perfis expõem campos privados |

Arquivos principais: `back/src/swaps/{types,routes,repository}.ts`, `back/src/books/repository.ts`, `front/src/context/AppContext.jsx`, `front/src/services/backendApi.js`, `front/src/components/{SwapProposalModal,SwapsAndChatModal}.jsx` e `firestore.rules`.

## 3. Estados e transições

Usar identificadores em minúsculas para manter consistência com o código atual. `type: enviada/recebida` continua sendo uma projeção relativa ao usuário, nunca a identidade persistida da negociação.

| Estado | Significado | Próxima ação |
| --- | --- | --- |
| `pendente` | Proposta enviada; livros ainda não reservados | Destinatário aceita ou recusa; proponente cancela; prazo configurado pode expirar |
| `aceita` | Aceite registrado; os dois livros reservados por esta troca | Participantes conversam e propõem encontro |
| `agendada` | Ambos concordaram com a mesma versão do encontro | Reagendar, confirmar entrega ou relatar problema |
| `aguardando_confirmacao` | Uma entrega confirmada | Outro participante confirma ou abre incidente; sem transferência de posse ainda |
| `concluida` | As duas confirmações e a liquidação foram gravadas | Avaliar e consultar comprovante/histórico |
| `recusada` | Destinatário recusou proposta pendente | Histórico; envio encerrado |
| `cancelada` | Participante encerrou antes de qualquer confirmação de entrega | Histórico; reservas liberadas |
| `expirada` | Proposta pendente ultrapassou prazo configurado | Histórico; novo pedido exige nova proposta |
| `em_disputa` | Problema de entrega precisa de resolução | Conclusão congelada; resolução registrada por moderador |

Transições principais: `pendente → aceita → agendada → aguardando_confirmacao → concluida`.

Reagendamento antes de confirmar entrega invalida as concordâncias anteriores e retorna a `aceita`. Não permitir reagendamento nem cancelamento unilateral depois de uma confirmação: encaminhar para incidente. Recusa só é possível enquanto pendente e pelo destinatário. Cancelamento antes da primeira confirmação é permitido aos dois participantes e registra quem cancelou.

Estados encerrados não reabrem. Avaliação é um processo independente e não cria novo estado da troca. Expiração de negociação aceita/agendada não será automática no primeiro ciclo; não liberar reservas com entrega parcialmente confirmada.

## 4. Features e critérios de aceite

| ID / prioridade | Feature | Critério de aceite |
| --- | --- | --- |
| TR01 / P0 | Proposta válida sem créditos | Conta verificada oferece livro próprio disponível por livro de outro usuário; saldo zero não bloqueia; autoproposta e duplicata aberta são rejeitadas |
| TR02 / P0 | Reserva no aceite | Destinatário aceita; servidor revalida dono e disponibilidade de ambos; cada exemplar fica associado a uma única troca; dois aceites concorrentes não reservam o mesmo livro |
| TR03 / P0 | Recusa e cancelamento | Atores e estados validados; só reservas desta troca são liberadas; duas requisições não causam dois efeitos |
| CH01 / P0 | Conversa privada persistida | Mensagens de duas contas chegam ao vivo e sobrevivem à recarga; terceira conta não consegue ler nem enviar por API ou Firestore |
| CH02 / P0 | Envio confiável | Texto vazio ou maior que 1.000 caracteres é rejeitado; rascunho permanece em falha; reenvio do mesmo identificador não duplica mensagem; botão mostra envio em andamento |
| AG01 / P0 | Propor e confirmar encontro | Data futura, hora, local público e fuso explícitos; só o outro participante pode aceitar a proposta; encontro só fica agendado com concordância de ambos |
| AG02 / P0 | Reagendamento versionado | Alterar data/local cria nova versão e exige nova concordância; aceite atrasado de versão anterior é rejeitado |
| EN01 / P0 | QR/PIN real de entrega | Código aleatório gerado pelo servidor, com validade e uso único; só o outro participante o valida; ID público da troca não serve como segredo |
| EN02 / P0 | Confirmação individual | Ao validar o código do outro, participante confirma explicitamente que recebeu seu livro; primeira confirmação mostra espera; mesma pessoa não confirma pelos dois |
| EN03 / P0 | Conclusão atômica | Segunda confirmação transfere `ownerId` dos dois livros, limpa reservas, deixa recebidos `pausado`, grava `completedAt` e incrementa uma única vez os contadores de ambos; créditos permanecem iguais |
| HI01 / P0 | Resultado e histórico | Ambos veem mesmos livros, participantes, encontro e conclusão; acervo mostra exemplar recebido; histórico guarda snapshots mesmo que o anúncio mude depois |
| SE01 / P0 | Escrita protegida | Cliente não altera diretamente troca, confirmação, propriedade, crédito ou reputação; API deriva ator do token; Rules e API possuem testes de autorização |
| IN01 / P0 | Incidente após confirmação parcial | Participante relata motivo; registro bloqueia conclusão, transferência e liberação de reservas; tela informa que aguarda resolução, sem promessa de atendimento automático |
| AV01 / P1 | Avaliação independente | Cada participante avalia o outro uma vez após conclusão, com nota 1–5 e comentário opcional até 500 caracteres; formulário começa vazio; avaliação não é requisito para concluir |
| CH03 / P1 | Não lidas e histórico de mensagens | Contador por participante, cursor de leitura, paginação e ordem estável; abrir outra conversa não apaga rascunho desta |
| NT01 / P1 | Avisos dentro do app | Proposta, resposta, mensagem, encontro e confirmação aparecem para o destinatário certo, uma vez por evento; nenhuma mensagem própria gera aviso de não lida |
| IN02 / P1 | Resolução de incidentes | Moderador autorizado registra decisão e motivo; sem conclusão unilateral pelos participantes; cada efeito sobre acervo é transacional e auditado |
| EX01 / P1 | Expiração e lembretes | Prazos configuráveis; job idempotente expira só pendentes e envia lembretes deduplicados |

O piloto público depende de um caminho operacional de resolução de incidentes. Até IN02 existir, incidentes ficam congelados para tratamento administrativo auditado; não apresentar um botão sem destino funcional.

## 5. Contratos de dados propostos

Manter `books` como coleção de exemplares nesta entrega, evitando exigir a migração global para `copies`/`editions` prevista no backlog.

| Registro | Campos necessários |
| --- | --- |
| `swaps/{id}` | `proposerId`, `receiverId`, `participants`, IDs e snapshots dos dois livros, `status`, `version`, `createdAt`, `updatedAt`, `expiresAt`, `acceptedAt`, `completedAt`, encerramento com ator/motivo/data |
| Reserva em `books/{id}` | `reservedBySwapId`; status reservado representado por `em_negociacao`; posse continua com o dono original até conclusão |
| Encontro na troca | `version`, `proposedBy`, `scheduledAt` em UTC, `timeZone`, `meetingPoint`, confirmações por UID e data |
| Confirmação na troca | Confirmações de recebimento por UID e data; versão do encontro vinculada; nunca aceitar timestamps/ator fornecidos pelo cliente |
| Tokens privados | Hash do token, troca, emissor, destinatário, versão, expiração e consumo; código bruto só devolvido ao emissor ao gerar; não expor hash/segredo na leitura pública da troca |
| `swaps/{id}/messages/{messageId}` | `senderId`, `kind: text/system`, texto ou evento permitido, `createdAt` do servidor, chave de deduplicação |
| Leitura por participante | Última mensagem lida e timestamp; só avançar o cursor do próprio usuário; não copiar todo o histórico em cada leitura |
| `reviews/{swapId_authorId}` | `swapId`, `authorId`, `targetId` derivado pelo servidor, nota, comentário e criação; chave garante uma avaliação por autor/troca |
| Incidente/eventos | Troca, ator, motivo, estado, criação e resolução; trilha imutável de transições e decisões |

As views públicas incluem confirmação própria/alheia, avaliação própria pendente e permissões de ação calculadas pelo servidor. Separar perfil público de telefone e saldo; leitura direta para chat exige Rules compatíveis com essa separação. Não permitir mensagem `system` criada por cliente.

## 6. Contratos de API propostos

Preservar a base `/swaps`, autenticação Firebase e validação Zod atuais. Rotas abaixo são propostas, não endpoints já disponíveis.

| Endpoint | Responsabilidade |
| --- | --- |
| `POST /swaps` | Propor com IDs dos livros e mensagem inicial opcional, sem débito de crédito |
| `GET /swaps?status=...&cursor=...` | Listagem paginada por participante |
| `GET /swaps/:id` | Detalhe e ações disponíveis |
| `POST /swaps/:id/accept` | Aceitar e reservar ambos os livros em transação |
| `POST /swaps/:id/reject` | Recusar proposta recebida pendente |
| `POST /swaps/:id/cancel` | Cancelar antes da primeira confirmação, com motivo opcional |
| `POST /swaps/:id/meeting` | Propor/reagendar encontro com versão esperada |
| `POST /swaps/:id/meeting/accept` | Concordar com versão exata do encontro |
| `GET /swaps/:id/messages?cursor=...` | Histórico paginado; listener Firestore para novas mensagens |
| `POST /swaps/:id/messages` | Enviar texto com identificador de reenvio; escrita exclusivamente pela API |
| `POST /swaps/:id/read` | Atualizar leitura do usuário autenticado |
| `POST /swaps/:id/confirmation-token` | Emitir/renovar QR ou PIN privado do participante |
| `POST /swaps/:id/confirm-receipt` | Validar token do outro e registrar recebimento individual; segunda confirmação conclui atomicamente |
| `POST /swaps/:id/reviews` | Avaliar outro participante após conclusão |
| `POST /swaps/:id/incidents` | Abrir incidente com motivo |

Descontinuar o `/complete` unilateral na migração: ele não pode continuar ativo ao lado do novo fluxo. Repetições com mesma chave de idempotência retornam o resultado original; alterações com versão obsoleta retornam conflito e a tela recarrega o estado. Idempotência e consumo de token devem ser gravados na mesma transação da ação.

O QR contém apenas o token de confirmação e o identificador da troca necessário ao fluxo. Exibir os livros e exigir a confirmação de recebimento depois da leitura; ler QR sozinho não confirma entrega. PIN deve ter limitação de tentativas e expiração; câmera indisponível tem alternativa manual. Tempos de validade e limites serão configuração, não valores implícitos.

## 7. Organização da interface

- Lista com filtros: recebidas, enviadas, em andamento e histórico; não contar encerradas como ativas. Seleção por ID acompanha atualização do servidor.
- Detalhe mostra claramente “Você entrega” e “Você recebe”, participante, progresso e ação pendente de cada lado.
- Chat mantém rascunho por conversa, mostra falha/reenvio e não desloca quem está lendo mensagens antigas. Encerradas ficam disponíveis para consulta, com envio desativado; disputa permite diálogo registrado.
- Card de encontro apresenta proposta, data/hora em `pt-BR` e fuso, ponto público e ações aceitar/reagendar; sugestão de local não aparece como encontro confirmado.
- Entrega apresenta QR/PIN real, confirmação explícita e “Aguardando confirmação de [nome]” após primeira confirmação. Botões aguardam resposta e não fecham o modal em falha.
- Resultado mostra os dois livros recebidos, data da conclusão, acesso ao acervo e avaliação opcional sem elogio ou nota predefinidos.
- Carregamento, lista vazia, sessão expirada, conflito e ausência de conexão possuem mensagens e recuperação. Controles acessíveis por teclado e modal com foco gerenciado.

## 8. Ordem de implementação e migração

1. **Base de domínio:** tipos, estados, permissões, transações, vínculo de reserva e Rules. Corrigir crédito de troca 1:1 e impedir conclusão unilateral antes de habilitar novas telas.
2. **Proposta e reserva:** aceite transacional, recusa, cancelamento, encerramento de propostas incompatíveis e eventos. Propostas pendentes não reservam nenhum dos livros.
3. **Conversa:** migrar array para subcoleção, paginação, leitura em tempo real e envio confiável. API continua sendo o ponto de escrita; listener recebe só dados permitidos.
4. **Encontro:** proposta versionada, aceite pelo outro e reagendamento.
5. **Entrega e acervo:** tokens, confirmação bilateral, incidente mínimo, transferência de posse e histórico. Conclusão atualiza snapshots do novo proprietário usados nas listagens.
6. **Pós-troca:** avaliações independentes, notificações, resolução de incidentes, expiração e lembretes.

Migração deve ser ensaiada no emulador e auditável. Classificar registros existentes antes de aplicar regras novas:

- Trocas ativas do protótipo: devolver uma única vez o crédito debitado, com marcador de migração; reconstruir reservas das aceitas; liberar reservas das pendentes somente se realmente pertencerem à negociação. Dados sem vínculo confiável exigem reconciliação de propriedade/status.
- `recusada` legado: preservar estado e identificar origem como encerramento legado, pois não há informação suficiente para distinguir recusa de cancelamento.
- `concluida` legado: preservar como histórico legado de conclusão unilateral; não inventar confirmação bilateral nem transferir livros automaticamente.
- Mensagens: conservar IDs e timestamps existentes ao copiar para subcoleção; permitir retomada sem duplicação; validar contagem antes de retirar o array.
- Avaliações únicas antigas: atribuir autoria apenas quando `completedBy` identificar participante válido; preservar demais como legado sem recriar efeitos na reputação.
- Atualizar testes existentes: alguns atualmente exigem crédito por cadastro e conclusão unilateral, comportamentos que não representarão o contrato novo.

## 9. Validação do fluxo final

O teste de aceite usa duas contas verificadas (A e B) em sessões separadas e uma terceira conta C para autorização:

1. A oferece seu livro por um de B com saldo zero; proposta persiste e livros seguem disponíveis.
2. B aceita; ambos ficam reservados pela mesma troca. Aceite concorrente para qualquer um deles falha sem reservar o outro parcialmente.
3. A e B trocam mensagens ao vivo; C não lê nem escreve. Desconexão mantém rascunho e reenvio não duplica.
4. A propõe encontro e B aceita a versão correta; mudança anterior invalida aceite antigo.
5. Cada pessoa confirma recebimento com código válido da outra. Apenas uma confirmação não muda dono nem contadores; código expirado, próprio ou reutilizado é rejeitado.
6. Segunda confirmação conclui uma vez, inclusive sob reenvio/concor­rência. Os livros entram pausados no acervo dos novos donos, os históricos coincidem e créditos não mudam.
7. Cada pessoa avalia a outra separadamente. Duplicata, autoavaliação e avaliação antecipada falham; média e contagem corretas no servidor.
8. Cancelamento antes de confirmar libera só reservas próprias; corrida entre cancelar/confirmar não gera efeito parcial. Incidente após primeira confirmação congela o fluxo.
9. Tentativas de escrita direta pelo SDK Firestore não alteram status, posse, confirmação, créditos ou reputação.

Executar testes de domínio/API e integração com Firestore Emulator, testes de Rules com SDK cliente e validação do fluxo em duas sessões. A primeira entrega só pode ser chamada de funcional quando os itens P0 e este fluxo passarem; sucesso isolado de um botão não constitui aceite.
