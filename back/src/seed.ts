import { firestore } from './firebase.js';

interface SeedUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  credits: number;
  ratingSum: number;
  ratingCount: number;
  completedSwaps: number;
  preferredLocation: string;
  role: string;
  bio: string;
  phone: string;
  favoriteGenres: string[];
}

interface SeedBook {
  id: string;
  title: string;
  author: string;
  category: string;
  condition: 'novo' | 'seminovo' | 'bom' | 'marcas';
  conditionNotes: string;
  isbn: string;
  publisher: string;
  year: number;
  pages: number;
  coverUrl: string;
  description: string;
  ownerId: string;
  location: string;
  status: 'disponivel' | 'em_negociacao' | 'trocado' | 'pausado';
}

const SEED_USERS: SeedUser[] = [
  {
    uid: 'user_sofia',
    email: 'sofia.andrade@ufrn.edu.br',
    displayName: 'Sofia Andrade',
    photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    credits: 5,
    ratingSum: 25,
    ratingCount: 5,
    completedSwaps: 5,
    preferredLocation: 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
    role: 'Letras • UFRN',
    bio: 'Leitora apaixonada por literatura contemporânea e ficção científica.',
    phone: '(84) 99823-4411',
    favoriteGenres: ['Literatura Brasileira', 'Ficção Científica & Fantasia'],
  },
  {
    uid: 'user_lucas',
    email: 'lucas.menezes@ufrn.edu.br',
    displayName: 'Lucas Menezes',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    credits: 4,
    ratingSum: 24,
    ratingCount: 5,
    completedSwaps: 4,
    preferredLocation: 'UFRN - Escola de Ciências e Tecnologia (ECT)',
    role: 'Engenharia • UFRN',
    bio: 'Estudante de exatas trocando livros didáticos de cálculo e física.',
    phone: '(84) 99811-2233',
    favoriteGenres: ['Engenharia & Exatas', 'Computação & TI'],
  },
  {
    uid: 'user_ana',
    email: 'ana.clara@ufrn.edu.br',
    displayName: 'Ana Clara Ribeiro',
    photoURL: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    credits: 6,
    ratingSum: 30,
    ratingCount: 6,
    completedSwaps: 6,
    preferredLocation: 'UFRN - DIMAp (Departamento de Informática)',
    role: 'Ciência da Computação • UFRN',
    bio: 'Foco em algoritmos, arquitetura de sistemas e software livre.',
    phone: '(84) 99744-5566',
    favoriteGenres: ['Computação & TI'],
  },
  {
    uid: 'user_felipe',
    email: 'felipe.barreto@ufrn.edu.br',
    displayName: 'Felipe Barreto',
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    credits: 3,
    ratingSum: 14,
    ratingCount: 3,
    completedSwaps: 3,
    preferredLocation: 'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
    role: 'História & Humanas • UFRN',
    bio: 'Interessado em ciências humanas, história global e sociologia.',
    phone: '(84) 99655-7788',
    favoriteGenres: ['Ciências Humanas & Sociais'],
  },
  {
    uid: 'user_beatriz',
    email: 'beatriz.vasconcelos@ufrn.edu.br',
    displayName: 'Beatriz Vasconcelos',
    photoURL: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    credits: 5,
    ratingSum: 24,
    ratingCount: 5,
    completedSwaps: 5,
    preferredLocation: 'UFRN - Centro de Convivência Djalma Marinho',
    role: 'Comunicação Social • UFRN',
    bio: 'Amante de clássicos da literatura brasileira e latino-americana.',
    phone: '(84) 99566-8899',
    favoriteGenres: ['Literatura Brasileira'],
  },
  {
    uid: 'user_pedro',
    email: 'pedro.cavalcanti@ufrn.edu.br',
    displayName: 'Pedro Cavalcanti',
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    credits: 4,
    ratingSum: 19,
    ratingCount: 4,
    completedSwaps: 4,
    preferredLocation: 'UFRN - Praça Cívica do Campus Central',
    role: 'Design • UFRN',
    bio: 'Leitor assíduo de ficção científica, distopias e fantasia épica.',
    phone: '(84) 99477-1122',
    favoriteGenres: ['Ficção Científica & Fantasia', 'HQ & Graphic Novels'],
  },
  {
    uid: 'user_carla',
    email: 'carla.medeiros@ufrn.edu.br',
    displayName: 'Carla Medeiros',
    photoURL: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    credits: 5,
    ratingSum: 20,
    ratingCount: 4,
    completedSwaps: 4,
    preferredLocation: 'UFRN - Escola de Ciências e Tecnologia (ECT)',
    role: 'TI • UFRN',
    bio: 'Compartilhando livros de fundamentos de programação e estrutura de dados.',
    phone: '(84) 99388-3344',
    favoriteGenres: ['Computação & TI'],
  },
  {
    uid: 'user_gabriel',
    email: 'gabriel.nascimento@ufrn.edu.br',
    displayName: 'Gabriel Nascimento',
    photoURL: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    credits: 3,
    ratingSum: 14,
    ratingCount: 3,
    completedSwaps: 3,
    preferredLocation: 'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
    role: 'Física • UFRN',
    bio: 'Estudante de licenciatura em física.',
    phone: '(84) 99299-5566',
    favoriteGenres: ['Engenharia & Exatas'],
  },
  {
    uid: 'user_mariana',
    email: 'mariana.duarte@ufrn.edu.br',
    displayName: 'Mariana Duarte',
    photoURL: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
    credits: 4,
    ratingSum: 20,
    ratingCount: 4,
    completedSwaps: 4,
    preferredLocation: 'Natal - Praça de Mirassol',
    role: 'Pedagogia • UFRN',
    bio: 'Leitora de clássicos universais, fábulas e literatura infanto-juvenil.',
    phone: '(84) 99188-7788',
    favoriteGenres: ['Literatura Brasileira'],
  },
  {
    uid: 'user_tiago',
    email: 'tiago.ramos@ufrn.edu.br',
    displayName: 'Tiago Ramos',
    photoURL: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    credits: 4,
    ratingSum: 19,
    ratingCount: 4,
    completedSwaps: 4,
    preferredLocation: 'UFRN - DIMAp (Departamento de Informática)',
    role: 'Engenharia de Software • UFRN',
    bio: 'Boas práticas, design patterns e arquitetura de software.',
    phone: '(84) 99077-9900',
    favoriteGenres: ['Computação & TI'],
  },
  {
    uid: 'user_aline',
    email: 'aline.souza@ufrn.edu.br',
    displayName: 'Aline Souza',
    photoURL: 'https://images.unsplash.com/photo-1534751516642-a171ed29621b?w=150&auto=format&fit=crop&q=80',
    credits: 4,
    ratingSum: 20,
    ratingCount: 4,
    completedSwaps: 4,
    preferredLocation: 'Natal - Midway Mall (Praça de Alimentação)',
    role: 'Serviço Social • UFRN',
    bio: 'Literatura regional e clássicos modernos.',
    phone: '(84) 98966-1122',
    favoriteGenres: ['Literatura Brasileira', 'Ciências Humanas & Sociais'],
  },
];

const SEED_BOOKS: SeedBook[] = [
  {
    id: 'book-1',
    title: 'Código Limpo: Habilidades Práticas do Agile Software',
    author: 'Robert C. Martin',
    category: 'Computação & TI',
    condition: 'seminovo',
    conditionNotes: 'Sem rabiscos, capas intactas, tradução brasileira oficial.',
    isbn: '9788576082675',
    publisher: 'Alta Books',
    year: 2009,
    pages: 456,
    coverUrl: 'https://m.media-amazon.com/images/I/71T7aD3EOTL._AC_UF1000,1000_QL80_.jpg',
    description: 'Mesmo um código ruim pode funcionar. Mas se o código não for limpo, pode acabar com uma empresa de desenvolvimento. Robert C. Martin apresenta um paradigma revolucionário com Código Limpo.',
    ownerId: 'user_tiago',
    location: 'UFRN - DIMAp (Departamento de Informática)',
    status: 'disponivel',
  },
  {
    id: 'book-2',
    title: 'Cálculo com Geometria Analítica - Vol. 1',
    author: 'James Stewart',
    category: 'Engenharia & Exatas',
    condition: 'bom',
    conditionNotes: 'Possui algumas marcações a lápis nos exercícios do capítulo 3.',
    isbn: '9788522112586',
    publisher: 'Cengage Learning',
    year: 2013,
    pages: 670,
    coverUrl: 'https://m.media-amazon.com/images/I/711Yh8WpG4L._AC_UF1000,1000_QL80_.jpg',
    description: 'Livro-texto padrão adotado nas engenharias e ciências exatas da UFRN. Cobre funções, limites, derivadas e introdução às integrais.',
    ownerId: 'user_lucas',
    location: 'UFRN - Escola de Ciências e Tecnologia (ECT)',
    status: 'disponivel',
  },
  {
    id: 'book-3',
    title: 'Algoritmos: Teoria e Prática (3ª Edição)',
    author: 'Thomas H. Cormen',
    category: 'Computação & TI',
    condition: 'novo',
    conditionNotes: 'Exemplar novo, ainda no plástico original de fábrica.',
    isbn: '9788535236996',
    publisher: 'Campus / Elsevier',
    year: 2012,
    pages: 1312,
    coverUrl: 'https://m.media-amazon.com/images/I/815bZ3vXWBL._AC_UF1000,1000_QL80_.jpg',
    description: 'A bíblia dos algoritmos e estruturas de dados. Obra de referência mundial e fundamental para disciplinas de computação e maratonas de programação.',
    ownerId: 'user_ana',
    location: 'UFRN - DIMAp (Departamento de Informática)',
    status: 'disponivel',
  },
  {
    id: 'book-4',
    title: 'Torto Arado',
    author: 'Itamar Vieira Junior',
    category: 'Literatura Brasileira',
    condition: 'seminovo',
    conditionNotes: 'Lido apenas uma vez com extremo cuidado. Sem qualquer dobra ou anotação.',
    isbn: '9786556920252',
    publisher: 'Todavia',
    year: 2019,
    pages: 264,
    coverUrl: 'https://m.media-amazon.com/images/I/81k39lV+19L._AC_UF1000,1000_QL80_.jpg',
    description: 'Vencedor dos prêmios Jabuti e Oceanos. Conta a história de duas irmãs no sertão baiano que encontram uma misteriosa faca e mudam seus destinos para sempre.',
    ownerId: 'user_sofia',
    location: 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
    status: 'disponivel',
  },
  {
    id: 'book-5',
    title: 'Sapiens: Uma Breve História da Humanidade',
    author: 'Yuval Noah Harari',
    category: 'Ciências Humanas & Sociais',
    condition: 'bom',
    conditionNotes: 'Lombada perfeita, páginas levemente amareladas pelo tempo.',
    isbn: '9788525432186',
    publisher: 'L&PM',
    year: 2015,
    pages: 464,
    coverUrl: 'https://m.media-amazon.com/images/I/713jIoMO3UL._AC_UF1000,1000_QL80_.jpg',
    description: 'Da Idade da Pedra ao Vale do Silício, Harari percorre a evolução do Homo sapiens investigando como a biologia e a história nos definiram.',
    ownerId: 'user_felipe',
    location: 'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
    status: 'disponivel',
  },
  {
    id: 'book-6',
    title: 'Memórias Póstumas de Brás Cubas',
    author: 'Machado de Assis',
    category: 'Literatura Brasileira',
    condition: 'novo',
    conditionNotes: 'Edição especial com notas explicativas e fortuna crítica.',
    isbn: '9788594318602',
    publisher: 'Antofágica',
    year: 2021,
    pages: 416,
    coverUrl: 'https://m.media-amazon.com/images/I/81xGZg4bO1L._AC_UF1000,1000_QL80_.jpg',
    description: 'Um clássico fundador do realismo brasileiro onde um defunto-autor narra sua trajetória mundana com ironia fina e brilhantismo estilístico.',
    ownerId: 'user_beatriz',
    location: 'UFRN - Centro de Convivência Djalma Marinho',
    status: 'disponivel',
  },
  {
    id: 'book-7',
    title: 'Duna (Volume 1)',
    author: 'Frank Herbert',
    category: 'Ficção Científica & Fantasia',
    condition: 'novo',
    conditionNotes: 'Edição de colecionador em capa dura, nunca folheado.',
    isbn: '9788576573135',
    publisher: 'Aleph',
    year: 2017,
    pages: 680,
    coverUrl: 'https://m.media-amazon.com/images/I/815U15pPd8L._AC_UF1000,1000_QL80_.jpg',
    description: 'No planeta desértico Arrakis, a única fonte da substância mais valiosa do universo, o jovem Paul Atreides enfrenta traição e destino político e ecológico.',
    ownerId: 'user_pedro',
    location: 'UFRN - Praça Cívica do Campus Central',
    status: 'disponivel',
  },
  {
    id: 'book-8',
    title: 'Entendendo Algoritmos: Um Guia Ilustrado',
    author: 'Aditya Y. Bhargava',
    category: 'Computação & TI',
    condition: 'seminovo',
    conditionNotes: 'Totalmente limpo, perfeito para estudantes dos primeiros períodos de exatas/TI.',
    isbn: '9788575225639',
    publisher: 'Novatec',
    year: 2017,
    pages: 264,
    coverUrl: 'https://m.media-amazon.com/images/I/71Vkg7GfPFL._AC_UF1000,1000_QL80_.jpg',
    description: 'Um guia prático e ricamente ilustrado que ensina como aplicar algoritmos comuns nos problemas práticos que você enfrenta diariamente na programação.',
    ownerId: 'user_carla',
    location: 'UFRN - Escola de Ciências e Tecnologia (ECT)',
    status: 'disponivel',
  },
  {
    id: 'book-9',
    title: 'Física Conceitual (12ª Edição)',
    author: 'Paul G. Hewitt',
    category: 'Engenharia & Exatas',
    condition: 'marcas',
    conditionNotes: 'Possui grifos com marca-texto amarelo nos capítulos iniciais de Mecânica.',
    isbn: '9788582603406',
    publisher: 'Bookman',
    year: 2015,
    pages: 792,
    coverUrl: 'https://m.media-amazon.com/images/I/71u9-4+aYgL._AC_UF1000,1000_QL80_.jpg',
    description: 'Aborda a física através de conceitos intuitivos e analogias com a vida real, antes de introduzir as formulações matemáticas. Ideal para reforçar a base de ciências.',
    ownerId: 'user_gabriel',
    location: 'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
    status: 'disponivel',
  },
  {
    id: 'book-10',
    title: 'O Pequeno Príncipe',
    author: 'Antoine de Saint-Exupéry',
    category: 'Literatura Brasileira',
    condition: 'novo',
    conditionNotes: 'Exemplar novíssimo em capa dura com ilustrações originais em aquarela.',
    isbn: '9788522031443',
    publisher: 'Agir',
    year: 2015,
    pages: 96,
    coverUrl: 'https://m.media-amazon.com/images/I/81S2Zg+2KcL._AC_UF1000,1000_QL80_.jpg',
    description: 'Um clássico atemporal que nos ensina que o essencial é invisível aos olhos e que nos tornamos eternamente responsáveis por aquilo que cativamos.',
    ownerId: 'user_mariana',
    location: 'Natal - Praça de Mirassol',
    status: 'disponivel',
  },
  {
    id: 'book-11',
    title: 'Arquitetura Limpa: O Guia do Artesão para Estrutura e Design',
    author: 'Robert C. Martin',
    category: 'Computação & TI',
    condition: 'bom',
    conditionNotes: 'Ótimo estado, leve vinco na quina superior da contracapa.',
    isbn: '9788550804606',
    publisher: 'Alta Books',
    year: 2019,
    pages: 432,
    coverUrl: 'https://m.media-amazon.com/images/I/81m1Bw-G2iL._AC_UF1000,1000_QL80_.jpg',
    description: 'Uncle Bob ensina regras universais de arquitetura de software para maximizar a manutenibilidade, separação de responsabilidades e independência de frameworks.',
    ownerId: 'user_tiago',
    location: 'UFRN - DIMAp (Departamento de Informática)',
    status: 'disponivel',
  },
  {
    id: 'book-12',
    title: 'Capitães da Areia',
    author: 'Jorge Amado',
    category: 'Literatura Brasileira',
    condition: 'seminovo',
    conditionNotes: 'Edição de bolso da Companhia das Letras em estado impecável.',
    isbn: '9788535914061',
    publisher: 'Companhia das Letras',
    year: 2008,
    pages: 280,
    coverUrl: 'https://m.media-amazon.com/images/I/71G1M5GkLmL._AC_UF1000,1000_QL80_.jpg',
    description: 'Retrata o drama de um grupo de meninos abandonados que habitam um trapiche abandonado em Salvador, revelando solidariedade e aspirações de liberdade.',
    ownerId: 'user_aline',
    location: 'Natal - Midway Mall (Praça de Alimentação)',
    status: 'disponivel',
  },
];

export async function seedDatabase(force = false): Promise<void> {
  console.log('[Seed] Verificando estado do Firestore...');

  const booksCollection = firestore.collection('books');
  const usersCollection = firestore.collection('users');

  const existingBooksSnapshot = await booksCollection.limit(1).get();
  if (!existingBooksSnapshot.empty && !force) {
    console.log('[Seed] O Firestore já possui dados cadastrados. Operação ignorada. (Use --force para sobrescrever)');
    return;
  }

  console.log(`[Seed] Inserindo ${SEED_USERS.length} usuários da comunidade acadêmica no Firestore...`);
  const batch = firestore.batch();
  const now = new Date().toISOString();

  for (const user of SEED_USERS) {
    const userRef = usersCollection.doc(user.uid);
    batch.set(
      userRef,
      {
        uid: user.uid,
        email: user.email,
        emailVerified: true,
        displayName: user.displayName,
        photoURL: user.photoURL,
        credits: user.credits,
        ratingSum: user.ratingSum,
        ratingCount: user.ratingCount,
        completedSwaps: user.completedSwaps,
        preferredLocation: user.preferredLocation,
        role: user.role,
        bio: user.bio,
        phone: user.phone,
        favoriteGenres: user.favoriteGenres,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );
  }

  console.log(`[Seed] Inserindo ${SEED_BOOKS.length} livros comunitários no Firestore...`);
  for (const book of SEED_BOOKS) {
    const bookRef = booksCollection.doc(book.id);
    batch.set(
      bookRef,
      {
        ...book,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );
  }

  await batch.commit();
  console.log('[Seed] Banco de dados populado com sucesso com dados da comunidade!');
}

const isDirectRun = process.argv[1]?.includes('seed');
if (isDirectRun) {
  const force = process.argv.includes('--force');
  seedDatabase(force)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Erro ao popular banco:', err);
      process.exit(1);
    });
}
