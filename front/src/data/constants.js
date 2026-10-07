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
];

export const CONDITIONS = [
  { id: 'novo', label: 'Novo', description: 'Sem uso ou lacrado, em perfeito estado', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'seminovo', label: 'Seminovo', description: 'Lido uma vez, sem grifos, marcas ou dobras', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'bom', label: 'Usado - Bom Estado', description: 'Pequenos sinais de manuseio normal, miolo firme', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'marcas', label: 'Usado - Com Marcas', description: 'Possui grifos, anotações ou páginas amareladas', badgeColor: 'bg-orange-50 text-orange-700 border-orange-200' },
];

// Os mesmos pontos têm coordenadas no backend (back/src/locations.ts), usadas para calcular distâncias.
export const MEETING_POINTS = [
  'UFRN - Biblioteca Central Zila Mamede (BCZM)',
  'UFRN - Centro de Convivência Djalma Marinho',
  'UFRN - Escola de Ciências e Tecnologia (ECT)',
  'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
  'UFRN - DIMAp (Departamento de Informática)',
  'UFRN - Praça Cívica do Campus Central',
  'Natal - Midway Mall (Praça de Alimentação)',
  'Natal - Praça de Mirassol',
];
