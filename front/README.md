# Livro Livre - Protótipo Tecnológico de Trocas Diretas 1:1 e Gestão de Acervos

Protótipo tecnológico desenvolvido para a disciplina **CTA3** da **Universidade Federal do Rio Grande do Norte (UFRN)**, atendendo integralmente às diretrizes e requisitos especificados em [`solucao_explicado.pdf`](file:///home/marcos/Downloads/ufrn/sexto_semestre/cta3/solucao_explicado.pdf), com ênfase primordial nas funcionalidades de **Gestão de Acervo (RF02)** e **Mecanismos de Buscas e Filtros (RF03)**.

---

## 🎯 1. Visão Geral e Objetivo da Solução

O **Livro Livre** é uma plataforma focada na comunidade acadêmica e local (UFRN e Natal/RN) para viabilizar **trocas diretas (1 para 1) de livros físicos**, promovendo:
- O reaproveitamento sustentável de acervos pessoais;
- A democratização do acesso a livros didáticos de alto custo e obras literárias;
- O incentivo à leitura contínua através de mecânicas de engajamento e gamificação (créditos periódicos renováveis estilo *streaks/energia* do Duolingo);
- A eliminação de custos de frete e descarte de embalagens plásticas e papelão (economia circular e pegada de carbono reduzida).

---

## 🚀 2. Como Executar o Protótipo

### Pré-requisitos
- Node.js (versão 18+)
- NPM

### Passos de Instalação e Execução
```bash
# 1. Instalar as dependências
npm install

# 2. Iniciar o servidor de desenvolvimento
npm run dev

# 3. Acesse a aplicação no seu navegador:
# http://localhost:3000/
```

Para gerar a build de produção:
```bash
npm run build
npm run preview
```

---

## 📚 3. Mapeamento de Funcionalidades e Requisitos

### 🔹 RF02 — Gestão de Acervo (Foco Principal)
*Acesse pela aba superior **"Meu Acervo"** ou pelo botão **"+ Cadastrar Livro"**.*

- **Estante Virtual Pessoal**:
  - Painel com métricas de impacto: Total de livros registrados, disponíveis para troca, em negociação, livros trocados, estimativa de economia financeira gerada (R$) e pegada de carbono poupada (kg de CO₂).
  - Abas de filtragem na própria estante: *Todos*, *Disponíveis*, *Em Negociação* e *Histórico de Trocados*.
- **Cadastro Inteligente Integrado a APIs Externas**:
  - **Integração Google Books API & Open Library API**: Permite digitar o **ISBN** (ex: `9788575225639`) ou o **Título** (ex: *Código Limpo*, *Cálculo Stewart*, *Torto Arado*).
  - Consulta automática com preenchimento instantâneo de: Título oficial, autores, editora, ano de publicação, páginas, gênero/categoria e capa em alta resolução.
  - Seleção de edições retornadas pela API.
  - Atalhos de 1 clique para demonstração rápida durante apresentações.
- **Upload de Fotos Reais e Ficha Física**:
  - Suporte a upload de fotos do próprio exemplar físico via arquivo local (`FileReader`) ou URL.
  - Seleção visual do **Estado de Conservação**: *Novo (lacrado)*, *Seminovo*, *Usado - Bom Estado* e *Usado - Com Marcas*.
  - Campo específico para anotações do leitor sobre marcas, grifos e detalhes da conservação física.
  - Seleção do **Ponto de Encontro Preferencial** no campus (ex: BCZM, Centro de Convivência, ECT, Setor de Aulas IV, etc.).
- **Edição e Exclusão**:
  - Modal completa de edição de dados e fotos.
  - Pausa/reativação temporária do livro para trocas.
  - Exclusão segura com diálogo de confirmação.
- **Gamificação ao Cadastrar**:
  - Cada livro disponibilizado premia o usuário com **+1 Crédito de Troca (⚡)** e **+50 XP**.

---

### 🔹 RF03 — Mecanismos Avançados de Busca e Filtros (Foco Principal)
*Acesse pela aba **"Explorar & Filtros"**.*

- **Busca Textual em Tempo Real**:
  - Busca combinada instantânea por título, autor, palavras-chave da sinopse e ISBN.
  - Atalhos de tags para termos frequentes (*Cálculo*, *Clean Code*, *Algoritmos*, *Torto Arado*, *Ficção Científica*, *BCZM*).
  - Botão de limpeza rápida de busca.
- **Carrossel Facetado de Categorias com Contadores Dinâmicos**:
  - Chips clicáveis para todas as categorias (*Computação & TI*, *Engenharia & Exatas*, *Literatura Brasileira*, *Ficção Científica & Fantasia*, *Ciências Humanas*, etc.) exibindo em tempo real quantos livros correspondem à seleção.
- **Painel de Filtros Avançados**:
  - **Por Estado de Conservação**: Qualquer estado, Novo, Seminovo, Usado - Bom Estado, Usado - Com Marcas.
  - **Por Localização / Ponto de Encontro**: Dropdown com pontos específicos do campus universitário e polos de Natal.
  - **Por Raio de Distância**: Slider interativo de proximidade (0.5 km no campus até 10 km na região metropolitana).
  - **Por Disponibilidade**: Opção de ocultar livros atualmente em negociação ou pausados.
- **Ordenação Flexível**:
  - Mais recentes primeiro
  - Mais próximos da minha localização atual
  - Melhor reputação do leitor
  - Título em ordem alfabética (A-Z)
- **Modos de Visualização & Estados Vazios**:
  - Alternância entre visualização em **Grade (Cards)** e **Lista**.
  - Empty State amigável quando nenhum resultado atende aos filtros, com botão de reset imediato.

---

### 🔹 RF04 — Sistema de Créditos e Permuta Direta 1:1
- Regra de permuta direta: 1 livro físico oferecido por 1 livro físico recebido.
- **Mecânica de Créditos Periódicos (Estilo Duolingo)**:
  - O usuário possui uma quantidade de créditos de troca (ex: ⚡ 3 créditos iniciais).
  - Ao propor uma troca, 1 crédito é reservado para a solicitação.
  - Se a proposta for recusada ou cancelada, o crédito é estornado integralmente.
  - Quando a troca é concluída presencialmente, o crédito é renovado com sucesso!
- Modal de Permuta 1:1:
  - Exibe lado a lado o *Livro Solicitado* ⇄ *Livro Oferecido pelo Usuário*.
  - Validação de saldo de créditos e disponibilidade do acervo.

---

### 🔹 RF05 — Chat Interno e Ponto de Encontro Seguro
- Aba dedicada **"Trocas & Chat"**:
  - Painel de propostas recebidas e enviadas.
  - Sistema de mensagens (chat integrado) para combinar o dia, horário e ponto de encontro físico.
  - Sugestão de pontos de referência seguros dentro do campus (ex: Balcão de atendimento da Biblioteca Central Zila Mamede - BCZM).

---

### 🔹 RF06 — Confirmação Bilateral e Reputação do Usuário
- Botão **"Concluir Troca Presencial"**:
  - Gera tela com **QR Code de Validação Bilateral** para ser escaneado ou apresentado no momento da entrega dos livros.
  - Formulário de avaliação de 1 a 5 estrelas sobre a experiência, pontualidade e estado do livro recebido.
  - Renovação automática do crédito de troca ao concluir a permuta.

---

## 🛠️ 4. Arquitetura e Tecnologias Empregadas

- **Framework**: React 19 com Vite
- **Estilização**: Tailwind CSS v4 (design limpo, responsivo para desktop e mobile)
- **Ícones**: Lucide React
- **APIs Externas**:
  - **Google Books API**: Consulta por ISBN e termos para metadados de livros.
  - **Open Library Search API**: Fallback resiliente automático para garantir que a busca por ISBN nunca sofra indisponibilidade ou limite de cota.
- **Persistência de Dados**: `localStorage` no navegador, permitindo adicionar, editar, remover livros e gerenciar trocas mantendo o estado salvo entre sessões.
- **Dados de Demonstração (Seed Data)**: Livros reais representativos da grade acadêmica da UFRN (Cálculo Stewart, Clean Code, Cormen, Bhargava, Duna, Torto Arado, Machado de Assis, etc.).
