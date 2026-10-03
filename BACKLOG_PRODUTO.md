# Backlog de produto — REler

> Base: [ANALISE_PRODUTO.md](ANALISE_PRODUTO.md), analisado em 03/10/2026. Este backlog descreve **trabalho ainda não concluído**; a interface atual é um protótipo com dados locais. Marque uma tarefa somente depois de verificar sua entrega. As decisões das seções 8 e 9 da análise prevalecem sobre propostas anteriores do mesmo documento.

## Como usar

- **Hierarquia:** épico → história → tarefa. Os identificadores são estáveis para abrir issues ou importar o backlog para um gerenciador de projetos.
- **Prioridade:** **P0** = bloqueia a base segura do produto; **P1** = necessária para o piloto público; **P2** = evolução posterior. Prioridade não substitui as dependências.
- **Fases:** **F0** fundação; **F1** identidade/API; **F2** acervo/busca; **F3** trocas/doações; **F4** confiança/PWA; **F5** piloto e operação.
- **Pronto:** código integrado, estados de erro tratados, testes proporcionais ao risco, documentação afetada atualizada e validação com dois usuários/dispositivos nos fluxos que exigem interação.
- **Stack definida:** TypeScript, React/Vite PWA, Fastify, Firebase Auth/Firestore/Storage/FCM, Firebase Emulator Suite, Firebase Hosting e Cloud Run. A busca textual externa ainda exige escolha entre Algolia e Typesense.

## Ordem de execução

| Sequência | Entrega verificável | Épicos principais |
|---|---|---|
| F0 | Repositório, regras e ambiente local preparados | E01, E11 |
| F1 | Duas contas reais verificadas, API autenticada e dados protegidos | E02, E03, E10 |
| F2 | Uma conta publica um exemplar e outra o encontra | E04, E05 |
| F3 | Duas pessoas concluem troca e doação com saldos corretos | E06, E07, E08 |
| F4 | Fluxo público utilizável, acessível e com mecanismos de confiança | E09, E10, E12 |
| F5 | Ambientes implantados, monitorados e piloto medido | E11, E13 |

**Caminho crítico:** E01 → E02/E03 → E04/E05 → E06 → E07/E08 → E10/E11 → piloto. Atividades independentes de design, documentação e acessibilidade podem avançar em paralelo.

---

## E01 — Fundação técnica e decisões de domínio · P0 · F0

### H01.1 — Estrutura única de projeto

**Como equipe**, quero um monorepo reproduzível para desenvolver web, API e contratos sem divergência.

- [ ] **H01.1-T01** Migrar `front/` para `apps/web/`, criar `apps/api/` e `packages/shared/` com npm workspaces; preservar a interface existente.
- [ ] **H01.1-T02** Renomear pacote, aplicação, título da página e referências de produto para **REler**.
- [ ] **H01.1-T03** Configurar TypeScript incremental no web (`allowJs` durante a migração), estrito na API e nos contratos compartilhados.
- [ ] **H01.1-T04** Remover o `package-lock.json` órfão da raiz ou substituí-lo pelo lockfile válido do workspace; corrigir `.gitignore` para `dist`, dependências, logs, segredos e artefatos locais.
- [ ] **H01.1-T05** Criar scripts raiz para instalar, desenvolver, verificar e compilar todos os pacotes.

**Aceite:** instalação limpa e comandos raiz sobem o web e a API; `npm run build` funciona após a migração.

### H01.2 — Modelo e contrato de negócio

**Como equipe**, quero regras explícitas para impedir interpretações diferentes no cliente e no servidor.

- [ ] **H01.2-T01** Documentar troca 1:1, doação, elegibilidade, reserva de crédito, cancelamento, expiração, conclusão e disputas conforme §9.6 da análise.
- [ ] **H01.2-T02** Definir máquina de estados de proposta (`PENDENTE`, `ACEITA`, `AGENDADA`, `CONCLUIDA`, `RECUSADA`, `CANCELADA`, `EXPIRADA`, além de disputa quando aplicável), atores autorizados e transições.
- [ ] **H01.2-T03** Criar tipos e schemas Zod compartilhados para usuários, edições, exemplares, propostas, mensagens, avaliações, denúncias e erros de API; usar UUID/IDs gerados pelo serviço, nunca `Date.now()`.
- [ ] **H01.2-T04** Definir índices, limites de paginação, campos de localização aproximada e snapshots necessários para documentos Firestore; documentar atualização de dados denormalizados.
- [ ] **H01.2-T05** Registrar decisões pendentes com responsável e prazo: Algolia ou Typesense; escrita de mensagens via API ou cliente com Rules; prazo de proposta e limites de solicitações. Usar os valores sugeridos na análise apenas como configuração inicial, não como regra implícita.

**Aceite:** os contratos permitem expressar troca e doação sem campo `type` relativo ao usuário; regras e transições podem ser testadas isoladamente.

### H01.3 — Ambiente local e configuração

**Como pessoa desenvolvedora**, quero iniciar o sistema completo sem credenciais de produção.

- [ ] **H01.3-T01** Configurar projeto Firebase, Emulator Suite (Auth, Firestore, Storage) e seeds de desenvolvimento separados da produção.
- [ ] **H01.3-T02** Criar `.env.example` para web e API; validar configuração na inicialização e manter chaves privadas apenas no servidor/secret manager.
- [ ] **H01.3-T03** Criar Dockerfile da API e `docker compose` para os serviços locais necessários, usando emuladores em vez do PostgreSQL/Redis da proposta superada.
- [ ] **H01.3-T04** Documentar instalação, inicialização, reset dos emuladores e execução das verificações no README raiz.

**Aceite:** uma instalação limpa consegue executar o fluxo local com dados de exemplo sem acessar produção.

## E02 — Identidade, contas e perfis (RF01) · P0 · F1

### H02.1 — Cadastro e sessão

**Como visitante**, quero criar e acessar minha conta para usar o REler com minha própria identidade.

- [ ] **H02.1-T01** Implementar cadastro e login por e-mail/senha com Firebase Auth; avaliar login Google como opção complementar prevista no roadmap.
- [ ] **H02.1-T02** Implementar verificação obrigatória de e-mail antes de publicar, propor ou pedir doação; reenvio, recuperação de senha e logout.
- [ ] **H02.1-T03** Criar sessão persistente, estados de carregamento e proteção de rotas; remover o usuário fixo e o reset público de dados de demonstração.
- [ ] **H02.1-T04** Criar o documento `users/{uid}` de forma idempotente depois da verificação e aplicar exatamente uma vez o saldo inicial de **1** crédito.
- [ ] **H02.1-T05** Validar maioridade ou declaração exigida para participação e aceite de termos/privacidade no cadastro, conforme definição jurídica do produto.

**Aceite:** duas contas independentes entram em dispositivos distintos; conta sem e-mail verificado não executa ações protegidas; recarregar a página não troca a identidade.

### H02.2 — Perfis próprios e públicos

**Como leitor**, quero atualizar meu perfil e avaliar a confiança de outra pessoa antes de negociar.

- [ ] **H02.2-T01** Implementar API de edição do próprio nome, foto, biografia, cidade/bairro aproximado e preferências, com validação e autorização por UID.
- [ ] **H02.2-T02** Sincronizar snapshots de dono nos exemplares e outros dados denormalizados quando o perfil mudar.
- [ ] **H02.2-T03** Criar perfil público com livros disponíveis, histórico público apropriado, reputação e avaliações recebidas.
- [ ] **H02.2-T04** Criar tela de perfil próprio com histórico de trocas/doações e transações de créditos.

**Aceite:** um usuário não edita o perfil de outro; informação privada não aparece no perfil público; a edição atualiza as listagens afetadas.

## E03 — API, dados e proteção de acesso · P0 · F1

### H03.1 — API autenticada e observável

**Como cliente web**, quero contratos estáveis para executar operações com validação e erros compreensíveis.

- [ ] **H03.1-T01** Criar Fastify com rotas versionadas para perfis, exemplares, busca, propostas, créditos, avaliações, denúncias, locais de encontro e metadados por ISBN.
- [ ] **H03.1-T02** Validar Firebase ID Token no servidor; exigir autorização por recurso e verificação de e-mail onde aplicável.
- [ ] **H03.1-T03** Validar entrada/saída com Zod, padronizar códigos e corpo de erro, configurar CORS, limites de payload e rate limit.
- [ ] **H03.1-T04** Adicionar logs estruturados com ID de correlação e sem dados pessoais desnecessários; gerar documentação OpenAPI.
- [ ] **H03.1-T05** Criar cliente HTTP no web com token atualizado, tratamento uniforme de falha e estados de carregamento.

**Aceite:** chamadas anônimas ou de outro dono falham corretamente; erros de validação são previsíveis e não vazam dados internos.

### H03.2 — Firestore e Storage seguros

**Como usuário**, quero que somente participantes autorizados leiam meus dados e que saldos não possam ser alterados pelo navegador.

- [ ] **H03.2-T01** Implementar coleções e conversores Firestore conforme §9.3, com validação dos documentos na leitura/escrita.
- [ ] **H03.2-T02** Escrever `firestore.rules`, `storage.rules` e índices compostos; bloquear escrita do cliente em créditos, status de propostas, reputação e dados administrativos.
- [ ] **H03.2-T03** Restringir leitura de conversas aos participantes e de dados privados ao titular; restringir upload a dono, tipos e tamanhos permitidos.
- [ ] **H03.2-T04** Testar Rules com Emulator Suite, incluindo acesso indevido a documentos por ID e tentativas de forjar saldo/avaliação.

**Aceite:** testes de Rules provam as permissões e negações principais; não há escrita direta do cliente em campos sensíveis.

## E04 — Acervo e metadados reais (RF02) · P0 · F2

### H04.1 — Cadastro e gestão de exemplares

**Como leitor**, quero publicar e administrar meus livros físicos para disponibilizá-los com informações confiáveis.

- [ ] **H04.1-T01** Separar edição bibliográfica (`editions`) do exemplar físico (`copies`) e implementar CRUD por API com paginação.
- [ ] **H04.1-T02** Validar título, autor, gênero, estado de conservação, observações, localização aproximada e preferência `aceita troca`/`aceita doação`/`ambos`.
- [ ] **H04.1-T03** Permitir pausar, reativar e excluir somente nos estados permitidos; impedir pausar/excluir exemplar reservado em negociação ou referenciado por operação ativa.
- [ ] **H04.1-T04** Corrigir filtro de livros pausados no Meu Acervo e estados de vazio, carregamento e erro.
- [ ] **H04.1-T05** Remover qualquer concessão de crédito ou XP por cadastrar, editar ou excluir livro.

**Aceite:** os livros persistem entre dispositivos e usuários; nenhum exemplar ativo fica órfão; cadastrar/excluir repetidamente não altera saldo.

### H04.2 — Fotos e dados de livros

**Como leitor**, quero fotos do exemplar e preenchimento por ISBN sem perder controle sobre dados incorretos.

- [ ] **H04.2-T01** Implementar upload de múltiplas fotos no Firebase Storage com validação de formato/tamanho, compressão, miniaturas e exclusão dos arquivos substituídos.
- [ ] **H04.2-T02** Remover Base64 do `localStorage`; apresentar falha de upload e permitir correção antes da publicação.
- [ ] **H04.2-T03** Mover consultas Google Books/Open Library para serviço de metadados com cache por ISBN, chave no servidor, cotas e timeout.
- [ ] **H04.2-T04** Corrigir classificação padrão incorreta de categorias; permitir correção manual e registrar a fonte dos metadados.
- [ ] **H04.2-T05** Usar imagens autorizadas/armazenadas ou fallback; eliminar dependência de hotlinks frágeis para capas e ativar carregamento sob demanda.

**Aceite:** uploads inválidos são rejeitados; fotos não consomem `localStorage`; falha de fonte externa não impede cadastro manual.

## E05 — Descoberta, localização e encontros (RF03) · P0/P1 · F2

### H05.1 — Busca e filtros reais · P0

**Como leitor**, quero encontrar exemplares disponíveis por texto e atributos para iniciar uma negociação.

- [ ] **H05.1-T01** Escolher e integrar Algolia ou Typesense; documentar custo, operação e estratégia de sincronização com Firestore.
- [ ] **H05.1-T02** Indexar título, autor, ISBN, categoria e disponibilidade; atualizar/remover índice em criação, edição, pausa, reserva e conclusão.
- [ ] **H05.1-T03** Implementar busca sem acento, filtros combinados e ordenação suportada, com paginação por cursor/limite.
- [ ] **H05.1-T04** Persistir busca/filtros na URL e oferecer estados de carregamento, vazio, erro e limpeza.
- [ ] **H05.1-T05** Garantir que resultados respeitem visibilidade, bloqueios e status do exemplar antes de exibir ou propor.

**Aceite:** usuário B encontra livro de A por termo sem acento; filtros e paginação funcionam em dados reais; link de busca é compartilhável.

### H05.2 — Proximidade com privacidade · P1

**Como leitor**, quero encontrar livros próximos sem divulgar meu endereço exato.

- [ ] **H05.2-T01** Coletar cidade/bairro ou localização do navegador com consentimento; armazenar apenas localização aproximada/geohash para descoberta.
- [ ] **H05.2-T02** Implementar consulta por raio e cálculo de distância real, com fallback quando a pessoa não autorizar localização.
- [ ] **H05.2-T03** Substituir distâncias fixas dos mocks e pontos de campus hardcoded por dados configuráveis e locais públicos sugeridos.
- [ ] **H05.2-T04** Criar catálogo de pontos de encontro administrável e exibição em mapa/lista sem mostrar endereço pessoal.

**Aceite:** distância calculada corresponde à região aproximada escolhida; localização exata e histórico de posição não ficam públicos.

### H05.3 — Lista de desejos · P2

**Como leitor**, quero registrar um livro desejado para ser avisado quando houver exemplar compatível.

- [ ] **H05.3-T01** Criar lista de desejos por usuário e critérios de correspondência.
- [ ] **H05.3-T02** Gerar alerta ao surgir exemplar elegível, com controle de preferência e prevenção de avisos duplicados.

**Aceite:** o usuário recebe somente alertas relevantes e pode remover o desejo.

## E06 — Propostas, doações e créditos (RF04) · P0 · F3

### H06.1 — Ledger e saldo íntegro

**Como participante**, quero um saldo auditável para que doações sejam justas e não possam gerar créditos artificiais.

- [ ] **H06.1-T01** Implementar `creditTransactions` imutável e saldo derivado/atualizado em transação Firestore; registrar saldo inicial uma única vez.
- [ ] **H06.1-T02** Implementar reserva (`HELD`) ao pedir doação, respeitando saldo disponível e sem permitir saldo negativo.
- [ ] **H06.1-T03** Liberar reserva na recusa, cancelamento ou expiração; liquidar na conclusão bilateral: receptor **−1**, doador **+1**, atomicamente e uma só vez.
- [ ] **H06.1-T04** Garantir que troca 1:1 não exija nem movimente créditos, inclusive com saldo zero.
- [ ] **H06.1-T05** Exibir saldo disponível, créditos reservados e histórico legível; retirar textos de “renovação periódica” e “crédito por cadastro”.
- [ ] **H06.1-T06** Testar repetição de requisições, concorrência, rollback e tentativa de fabricar saldo por cadastro/exclusão ou conclusão recebida.

**Aceite:** saldo permanece correto sob pedidos simultâneos e requisições repetidas; ledger explica cada alteração.

### H06.2 — Pedido de troca 1:1

**Como leitor**, quero propor um exemplar meu por outro sem bloquear o livro do dono antes da aceitação.

- [ ] **H06.2-T01** Modelar participantes por `proposerId`/`receiverId`, `requestedCopyId` e `offeredCopyId`; remover `type: enviada/recebida` persistido.
- [ ] **H06.2-T02** Validar propriedade, disponibilidade, preferência por troca e ausência de autoproposta; corrigir seleção obsoleta do livro oferecido e local no modal.
- [ ] **H06.2-T03** Criar proposta `PENDENTE` sem mudar o status do livro solicitado; definir cancelamento/recusa por ator autorizado.
- [ ] **H06.2-T04** Ao aceitar, reservar os exemplares em transação; impedir dois aceites concorrentes sobre o mesmo exemplar e encerrar propostas incompatíveis.
- [ ] **H06.2-T05** Implementar contra-proposta de exemplar/local com nova aceitação explícita das duas partes.

**Aceite:** propostas não sequestram livros; somente uma negociação aceita pode reservar cada exemplar.

### H06.3 — Pedido de doação

**Como leitor**, quero solicitar um exemplar sem oferecer outro quando o dono aceita doação e eu tenho crédito disponível.

- [ ] **H06.3-T01** Criar pedido `DOACAO` sem `offeredCopyId` e exibir ação apenas em exemplares que aceitam doar.
- [ ] **H06.3-T02** Reservar o crédito do receptor na proposta e devolver em todos os encerramentos sem conclusão.
- [ ] **H06.3-T03** Aplicar limites configuráveis de pedidos abertos por conta/livro e prevenção de solicitações duplicadas.
- [ ] **H06.3-T04** Expirar pedidos sem resposta por job idempotente e notificar participantes do resultado.

**Aceite:** doação pode ocorrer entre duas contas reais; saldo insuficiente bloqueia pedido; expiração devolve a reserva uma única vez.

## E07 — Conversa, agendamento e avisos (RF05) · P1 · F3

### H07.1 — Conversa entre participantes

**Como participante de uma negociação**, quero conversar com a outra pessoa para acertar a entrega.

- [ ] **H07.1-T01** Persistir mensagens em `swaps/{id}/messages`, com leitura em tempo real via `onSnapshot`, ordenação e paginação.
- [ ] **H07.1-T02** Autorizar leitura/escrita somente para participantes; aplicar tamanho máximo, rate limit e filtro básico de conteúdo.
- [ ] **H07.1-T03** Implementar estado de não lidas, marcação de leitura e tratamento de reconexão/erro.
- [ ] **H07.1-T04** Remover mensagens pré-escritas de demonstração e evitar que uma conta converse consigo mesma.

**Aceite:** dois dispositivos trocam mensagens ao vivo; terceira conta não lê nem envia mensagens nessa conversa.

### H07.2 — Encontro combinado

**Como participante**, quero concordar com dia, hora e local público antes de confirmar a entrega.

- [ ] **H07.2-T01** Implementar proposta de data/hora e ponto de encontro, com fuso horário explícito e validação de data futura.
- [ ] **H07.2-T02** Exigir confirmação de ambas as partes para marcar `AGENDADA`; registrar alterações e cancelar agendamento anterior ao mudar a proposta.
- [ ] **H07.2-T03** Mostrar local, horário e instruções de segurança no resumo da negociação; padronizar apresentação de datas em `pt-BR`.
- [ ] **H07.2-T04** Criar lembretes idempotentes para encontros agendados.

**Aceite:** o encontro não aparece como confirmado após aprovação de apenas uma pessoa; alterações solicitam nova concordância.

### H07.3 — Notificações

**Como leitor**, quero saber quando uma proposta, mensagem ou encontro exige minha atenção.

- [ ] **H07.3-T01** Criar notificações in-app para proposta, resposta, mensagem, agendamento, expiração e conclusão.
- [ ] **H07.3-T02** Integrar e-mail transacional para eventos essenciais e FCM/Web Push após consentimento.
- [ ] **H07.3-T03** Criar preferências de canal, deduplicação e fallback quando push não estiver disponível.

**Aceite:** eventos críticos aparecem para a pessoa certa, uma vez por evento; opt-out de canais opcionais é respeitado.

## E08 — Entrega bilateral e reputação (RF06) · P0/P1 · F3

### H08.1 — Confirmação presencial segura · P0

**Como participante**, quero confirmar a entrega com a outra pessoa para que a plataforma conclua apenas transações reais.

- [ ] **H08.1-T01** Criar token de uso único e validade curta para QR real, com alternativa de PIN curto e verificação no servidor.
- [ ] **H08.1-T02** Registrar confirmação individual dos dois participantes, impedir autoconfirmação dupla e reutilização de token.
- [ ] **H08.1-T03** Concluir somente após confirmação bilateral, usando transação idempotente que atualiza status, posse dos exemplares e ledger de doação quando aplicável.
- [ ] **H08.1-T04** Exibir o exemplar recebido no acervo do novo dono, inicialmente indisponível até decisão explícita de republicar.
- [ ] **H08.1-T05** Testar perda de conexão, cliques repetidos, tokens vencidos e corridas com cancelamento/disputa.

**Aceite:** um único clique ou QR estático nunca conclui a operação; os dois históricos e os saldos refletem a mesma transação.

### H08.2 — Avaliações e reputação · P1

**Como leitor**, quero avaliações legítimas após a entrega para escolher com quem negociar.

- [ ] **H08.2-T01** Permitir uma avaliação por participante por negociação concluída, com nota de 1 a 5 e comentário opcional.
- [ ] **H08.2-T02** Remover nota e elogio pré-preenchidos; impedir avaliação antes da conclusão e de si mesmo.
- [ ] **H08.2-T03** Calcular reputação no servidor, atualizar snapshots públicos e mostrar contagem de avaliações para contextualizar a média.
- [ ] **H08.2-T04** Definir política de edição/remoção de avaliações e moderação de conteúdo.

**Aceite:** a nota dada por A altera a reputação de B; duplicatas e notas forjadas são rejeitadas.

### H08.3 — Incidentes de entrega · P1

**Como participante**, quero relatar ausência, desacordo ou entrega incorreta sem perder automaticamente livro ou crédito.

- [ ] **H08.3-T01** Criar fluxo de “não compareceu”/disputa com motivo, evidências mínimas e prazo.
- [ ] **H08.3-T02** Congelar conclusão e movimentação de créditos enquanto houver disputa; estabelecer resolução por moderador e trilha de auditoria.
- [ ] **H08.3-T03** Definir consequências de cancelamento após agendamento e notificar as duas partes.

**Aceite:** disputa não pode ser encerrada por apenas uma parte com ganho de crédito indevido.

## E09 — Experiência web, acessibilidade e PWA · P1 · F0–F4

### H09.1 — Navegação e arquitetura do web

**Como leitor**, quero URLs e estados previsíveis para abrir, voltar e compartilhar páginas.

- [ ] **H09.1-T01** Implementar React Router para início, livro, acervo, trocas, conversa, perfil, login e cadastro.
- [ ] **H09.1-T02** Substituir `AppContext` monolítico por cliente de API/TanStack Query e estado local de interface; retirar persistência de negócio no `localStorage`.
- [ ] **H09.1-T03** Migrar componentes para TypeScript; extrair peças reutilizáveis de formulários, modais, botões, campos, badges e abas.
- [ ] **H09.1-T04** Adotar React Hook Form + Zod e padronizar loading, erro, vazio, skeleton e `ErrorBoundary`; substituir `alert()` nativo.
- [ ] **H09.1-T05** Corrigir efeitos colaterais dentro de atualizadores de estado e renomear `SwapsAndChatModal` conforme sua função de página.

**Aceite:** voltar/avançar e abrir link direto funcionam; um reload não restaura dados falsos de outro usuário.

### H09.2 — Interface de produto

**Como visitante**, quero entender o REler sem ver elementos de demonstração ou números sem fundamento.

- [ ] **H09.2-T01** Remover selos `RFxx`, rodapé de protótipo, atalhos de apresentação, dados fixos, referências à UFRN/campus e ações de reset.
- [ ] **H09.2-T02** Criar identidade visual REler (logo, favicon, paleta e tipografia) e textos genéricos para público geral.
- [ ] **H09.2-T03** Criar onboarding e página permanente “Como funciona” para troca, doação, créditos e segurança presencial.
- [ ] **H09.2-T04** Remover ou fundamentar métricas de economia financeira/CO₂; retirar XP e streak estáticos. Se aprovados como evolução, implementar medição e fontes antes de exibir.
- [ ] **H09.2-T05** Revisar layout em telas pequenas, formulários, filtros, leitura de chat e estados de rede lenta.

**Aceite:** nenhuma tela promete QR, XP, dados ambientais ou funcionalidade que não esteja efetivamente disponível.

### H09.3 — Acessibilidade

**Como pessoa que usa teclado ou tecnologia assistiva**, quero completar os fluxos principais sem barreiras.

- [ ] **H09.3-T01** Corrigir modais com semântica, foco preso, `Esc`, retorno de foco e nomes acessíveis.
- [ ] **H09.3-T02** Substituir `div` clicável por elemento interativo correto; garantir teclado, foco visível, contraste e rótulos de formulário/erro.
- [ ] **H09.3-T03** Testar cadastro, publicação, busca, proposta, chat e confirmação com teclado e leitor de tela; corrigir achados prioritários.

**Aceite:** fluxos centrais são utilizáveis sem mouse e não apresentam erros críticos na revisão de acessibilidade.

### H09.4 — PWA instalável

**Como leitor no celular**, quero instalar e receber avisos do REler com comportamento claro quando estiver offline.

- [ ] **H09.4-T01** Configurar manifest, ícones, service worker e estratégia de atualização com `vite-plugin-pwa`.
- [ ] **H09.4-T02** Definir cache seguro para shell e leituras não sensíveis; mostrar estado offline e impedir promessa de envio/conclusão sem conexão.
- [ ] **H09.4-T03** Integrar permissão e recebimento de push às preferências de H07.3; verificar instalação e atualização em Android e desktop.

**Aceite:** PWA instala, abre novamente e explica claramente quais ações exigem conexão.

## E10 — Confiança, LGPD e administração · P0/P1 · F1–F4

### H10.1 — Privacidade e direitos do titular · P0

**Como usuário**, quero saber como meus dados são usados e poder exercer meus direitos.

- [ ] **H10.1-T01** Elaborar Termos de Uso e Política de Privacidade com revisão jurídica para conta, localização aproximada, fotos, mensagens, notificações e retenção.
- [ ] **H10.1-T02** Registrar versão e aceite dos textos no cadastro; oferecer gestão de consentimentos opcionais.
- [ ] **H10.1-T03** Implementar exportação de dados da conta e solicitação de exclusão com tratamento de Auth, Firestore, Storage, índices e backups conforme política de retenção.
- [ ] **H10.1-T04** Definir idade mínima, fluxo para menores e minimização de dados; evitar exposição de endereço e dados pessoais nas listagens.

**Aceite:** usuário encontra os textos e solicita exportação/exclusão; exclusão cobre dados operacionais sem quebrar histórico necessário de outras pessoas.

### H10.2 — Segurança e prevenção de abuso · P0

**Como participante**, quero proteção contra acesso indevido, spam e fraude.

- [ ] **H10.2-T01** Aplicar HTTPS, headers/CSP, validação e sanitização; revisar IDOR em todas as rotas e Rules.
- [ ] **H10.2-T02** Limitar tentativas de login, criação de propostas, mensagens e upload; monitorar contas novas e padrões suspeitos de doações repetidas entre o mesmo par.
- [ ] **H10.2-T03** Implementar bloqueio de usuário e impedir novas interações entre contas bloqueadas, preservando tratamento de negociações já abertas.
- [ ] **H10.2-T04** Exibir orientações de segurança presencial e exigir leitura no primeiro agendamento; nunca recomendar endereço particular.
- [ ] **H10.2-T05** Criar auditoria das ações sensíveis de crédito, confirmação, moderação e privilégios administrativos.

**Aceite:** testes adversariais básicos não permitem acessar conversa alheia, alterar saldo, enviar spam ilimitado ou negociar com conta bloqueada.

### H10.3 — Denúncias e moderação · P1

**Como usuário**, quero denunciar conta, anúncio ou mensagem para que conteúdo abusivo seja tratado.

- [ ] **H10.3-T01** Criar denúncia com categoria, alvo, estado e confirmação de recebimento; incluir controles em perfis, livros e chat.
- [ ] **H10.3-T02** Criar painel com custom claims para moderadores/admins gerenciarem denúncias, suspensão de usuários, conteúdo e recursos recorrentes.
- [ ] **H10.3-T03** Administrar categorias e pontos de encontro verificados sem alteração direta do cliente comum.
- [ ] **H10.3-T04** Definir fila, SLA, registro de decisão e possibilidade de revisão; filtrar conteúdo básico de textos e fotos.

**Aceite:** usuário comum não acessa o painel; denúncia percorre abertura, análise e resolução com trilha de decisão.

## E11 — Qualidade, entrega e operação · P0/P1 · F0–F5

### H11.1 — Verificações automatizadas · P0

**Como equipe**, quero detectar regressões antes de publicar.

- [ ] **H11.1-T01** Configurar ESLint, Prettier e verificação de tipos em todos os pacotes; adicionar hooks de pre-commit quando estáveis.
- [ ] **H11.1-T02** Testar regras de crédito, transições, concorrência e autorização na API com Vitest e emuladores.
- [ ] **H11.1-T03** Testar Rules de Firestore/Storage, componentes críticos com Testing Library e fluxos multiusuário com Playwright.
- [ ] **H11.1-T04** Criar GitHub Actions para lint, tipos, testes e build; bloquear merge em falhas e registrar convenções de branch/PR.

**Aceite:** CI executa em PR; casos de fraude, acesso indevido e conclusão unilateral têm testes que falham se a proteção for removida.

### H11.2 — Ambientes e implantação · P1

**Como equipe**, quero publicar sem misturar dados de desenvolvimento e produção.

- [ ] **H11.2-T01** Separar projetos/configurações `dev`, `staging` e `prod`, com secrets próprios e permissões mínimas.
- [ ] **H11.2-T02** Automatizar build e deploy de PWA no Firebase Hosting e API containerizada no Cloud Run.
- [ ] **H11.2-T03** Definir regras/índices, seeds controlados e plano de migração de documentos antes de releases incompatíveis.
- [ ] **H11.2-T04** Configurar domínios, HTTPS, CORS de produção, rollback e checagem pós-deploy.

**Aceite:** staging reproduz o fluxo ponta a ponta; deploy de produção pode ser revertido sem perder dados.

### H11.3 — Observabilidade e continuidade · P1

**Como equipe de operação**, quero detectar falhas e recuperar o serviço.

- [ ] **H11.3-T01** Configurar monitoramento de erros web/API, logs estruturados, health checks e alertas de indisponibilidade.
- [ ] **H11.3-T02** Definir backup/exportação periódica do Firestore/Storage e testar restauração em ambiente isolado.
- [ ] **H11.3-T03** Monitorar custo/quotas Firebase, busca externa, e-mail e push; criar limites e alertas.
- [ ] **H11.3-T04** Documentar incidentes, suporte, rotação de segredos e recuperação.

**Aceite:** erro de transação ou queda da API gera sinal observável; restauração é executada ao menos uma vez em staging.

### H11.4 — Documentação e compartilhamento · P1

**Como equipe e visitante**, quero documentação fiel ao produto atual.

- [ ] **H11.4-T01** Atualizar README raiz/web/API, removendo alegações falsas do protótipo e links locais `file:///`.
- [ ] **H11.4-T02** Publicar contratos OpenAPI, diagrama de arquitetura, regras de negócio, fluxo de estados, guia de contribuição e operação.
- [ ] **H11.4-T03** Configurar títulos, descrição, favicon, metadados Open Graph e prévia compartilhável para páginas públicas de livro; verificar limitações de renderização do SPA.

**Aceite:** uma pessoa nova consegue rodar o projeto e entende quais funcionalidades estão disponíveis em cada ambiente.

## E12 — Engajamento opcional · P2 · após piloto

### H12.1 — Leitura e conquistas

**Como leitor**, quero registrar leituras e conquistas sem interferir na economia de créditos.

- [ ] **H12.1-T01** Definir eventos verificáveis de leitura, metas, streak e conquistas com regra antifraude e política de privacidade.
- [ ] **H12.1-T02** Implementar histórico de leitura e indicadores apenas após validar utilidade com participantes do piloto.
- [ ] **H12.1-T03** Remover definitivamente promessas estáticas de `+50 XP` caso o recurso não seja aprovado.

**Aceite:** conquistas não alteram saldo de doações; a interface mostra apenas dados realmente calculados.

## E13 — Piloto público e melhoria contínua · P1 · F5

### H13.1 — Preparar lançamento

**Como equipe de produto**, quero lançar em uma região delimitada e responder a problemas reais.

- [ ] **H13.1-T01** Definir cidade/região piloto, critérios de entrada, canais de suporte e processo de moderação antes da abertura.
- [ ] **H13.1-T02** Executar checklist de segurança, LGPD, acessibilidade, custos, backups e fluxos ponta a ponta em staging.
- [ ] **H13.1-T03** Instrumentar métricas agregadas: contas verificadas, livros publicados, buscas com resultado, propostas, doações, trocas concluídas, disputas e tempo de resolução.
- [ ] **H13.1-T04** Publicar gradualmente, acompanhar erros/feedback e priorizar correções com base no uso.

**Aceite:** primeiras transações reais são concluídas com suporte e monitoramento; indicadores não expõem dados pessoais.

---

## Marcos de aceitação do produto

1. **Identidade segura:** dois usuários verificados, dados segregados e Rules testadas.
2. **Catálogo real:** A publica um exemplar; B o encontra por busca e proximidade sem ver endereço privado.
3. **Troca 1:1:** funciona com saldo zero, sem crédito movimentado, reserva só após aceite e entrega confirmada pelos dois.
4. **Doação:** receptor com saldo disponível reserva 1; recusa/expiração estorna; entrega bilateral debita 1 e credita 1 atomicamente.
5. **Confiança:** conversa privada, denúncia/bloqueio, moderação, avaliação legítima e disputa têm caminhos verificáveis.
6. **Piloto:** PWA instalada, deploy monitorado, restauração testada e documentação alinhada ao funcionamento real.

## Nota sobre propostas superadas

As menções a PostgreSQL, Prisma, Redis, Vercel/Render, renovação periódica de créditos e escopo restrito à UFRN nas seções iniciais da análise são histórico de alternativas. **Não são tarefas deste backlog.** O PDF original permanece como referência de requisitos; as decisões de produto e arquitetura das seções 8–9 da análise definem a implementação planejada.
