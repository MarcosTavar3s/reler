// Constantes de interface do Livro Livre (listas de seleção usadas em formulários e filtros).
// Os dados de usuários, livros e trocas vêm do backend (Firestore); nada aqui é dado de negócio.

export const CATEGORIES = [
  'Todos',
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
];

export const CONDITIONS = [
  { id: 'novo', label: 'Novo', description: 'Sem uso ou lacrado, em perfeito estado', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'seminovo', label: 'Seminovo', description: 'Lido uma vez, sem grifos, marcas ou dobras', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'bom', label: 'Usado - Bom Estado', description: 'Pequenos sinais de manuseio normal, miolo firme', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'marcas', label: 'Usado - Com Marcas', description: 'Possui grifos, anotações ou páginas amareladas', badgeColor: 'bg-orange-50 text-orange-700 border-orange-200' },
];

// Pontos de encontro baseados em loc.csv (coordenadas e metadados em ./locations.js)
export { MEETING_POINTS, LOCATIONS_DATA, normalizeLocationName } from './locations.js';

