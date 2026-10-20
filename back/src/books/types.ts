export const BOOK_CATEGORIES = [
  'Computação & TI',
  'Engenharia & Exatas',
  'Literatura Brasileira',
  'Ficção Científica & Fantasia',
  'Ciências Humanas & Sociais',
  'Medicina & Saúde',
  'Negócios & Economia',
  'HQ & Graphic Novels',
  'Idiomas & Linguística',
  'Romance',
  'Suspense & Mistério',
  'Terror & Horror',
  'Aventura',
  'Ficção Histórica',
  'Ficção Contemporânea',
  'Literatura Estrangeira',
  'Clássicos da Literatura',
  'Poesia',
  'Contos & Crônicas',
  'Teatro & Dramaturgia',
  'Infantil',
  'Juvenil & Young Adult',
  'Mangás & Manhwas',
  'Biografias & Memórias',
  'Autoajuda & Desenvolvimento Pessoal',
  'Religião & Espiritualidade',
  'Filosofia',
  'Psicologia',
  'História',
  'Geografia & Geopolítica',
  'Política & Sociologia',
  'Direito',
  'Educação & Pedagogia',
  'Ciências Biológicas & Meio Ambiente',
  'Matemática',
  'Física & Astronomia',
  'Química',
  'Artes & Fotografia',
  'Música',
  'Arquitetura & Design',
  'Culinária & Gastronomia',
  'Esportes & Lazer',
  'Viagens & Turismo',
  'Didáticos & Vestibular',
  'Concursos Públicos',
] as const;

export const BOOK_CONDITIONS = ['novo', 'seminovo', 'bom', 'marcas'] as const;

export type BookStatus = 'disponivel' | 'em_negociacao' | 'trocado' | 'pausado';

/** Campos que o dono pode informar ao cadastrar/editar um exemplar. */
export interface BookInput {
  exchangePreference?: 'troca' | 'doacao' | 'ambos';
  title: string;
  author: string;
  category: (typeof BOOK_CATEGORIES)[number];
  condition: (typeof BOOK_CONDITIONS)[number];
  conditionNotes: string;
  isbn: string;
  publisher: string;
  year?: number;
  pages?: number;
  coverUrl: string;
  description: string;
  location: string;
}

/** Livro como o cliente enxerga: dados do exemplar + dono hidratado + distância até quem consulta. */
export interface BookView extends BookInput {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar: string | null;
  ownerReputation: number;
  ownerRatingCount?: number;
  distanceKm: number;
  status: BookStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BookService {
  list(uid: string): Promise<BookView[]>;
  create(uid: string, input: BookInput): Promise<BookView>;
  update(uid: string, bookId: string, patch: Partial<BookInput>): Promise<BookView>;
  setStatus(uid: string, bookId: string, status: 'disponivel' | 'pausado'): Promise<BookView>;
  remove(uid: string, bookId: string): Promise<void>;
}
