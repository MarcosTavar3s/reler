// Serviço de integração com Google Books API e fallback para Open Library API
// Atende ao requisito do PDF: "APIs Externas: Google Books API (para preenchimento automático de dados de livros pelo ISBN)"

const POPULAR_PRESETS = [
  {
    label: 'Cálculo James Stewart',
    isbn: '9788522112586',
    title: 'Cálculo - Volume 1',
    author: 'James Stewart',
    category: 'Engenharia & Exatas',
    publisher: 'Cengage Learning',
    year: 2013,
    pages: 680,
    coverUrl: 'https://m.media-amazon.com/images/I/71rPAoP12rL._AC_UF1000,1000_QL80_.jpg',
    description: 'Livro clássico adotado na UFRN para as disciplinas de Cálculo I e II.',
  },
  {
    label: 'Clean Code (Código Limpo)',
    isbn: '9788576082675',
    title: 'Código Limpo: Habilidades Práticas do Agile Software',
    author: 'Robert C. Martin',
    category: 'Computação & TI',
    publisher: 'Alta Books',
    year: 2009,
    pages: 456,
    coverUrl: 'https://m.media-amazon.com/images/I/71T7aD3EOTL._AC_UF1000,1000_QL80_.jpg',
    description: 'Guia clássico sobre boas práticas de engenharia de software e refatoração.',
  },
  {
    label: 'Torto Arado',
    isbn: '9786556920405',
    title: 'Torto Arado',
    author: 'Itamar Vieira Junior',
    category: 'Literatura Brasileira',
    publisher: 'Todavia',
    year: 2019,
    pages: 264,
    coverUrl: 'https://m.media-amazon.com/images/I/81k39lV+19L._AC_UF1000,1000_QL80_.jpg',
    description: 'Vencedor dos prêmios Jabuti e Oceanos. Retrato emocionante do sertão baiano.',
  },
  {
    label: 'Entendendo Algoritmos',
    isbn: '9788575225639',
    title: 'Entendendo Algoritmos: Um Guia Ilustrado',
    author: 'Aditya Y. Bhargava',
    category: 'Computação & TI',
    publisher: 'Novatec',
    year: 2017,
    pages: 264,
    coverUrl: 'https://m.media-amazon.com/images/I/71Vkg7GfPFL._AC_UF1000,1000_QL80_.jpg',
    description: 'Um guia prático com ilustrações para dominar algoritmos de pesquisa, ordenação e grafos.',
  },
  {
    label: 'Inteligência Artificial (Russell & Norvig)',
    isbn: '9788535237016',
    title: 'Inteligência Artificial: Uma Abordagem Moderna (3ª Edição)',
    author: 'Stuart Russell, Peter Norvig',
    category: 'Computação & TI',
    publisher: 'Campus / Elsevier',
    year: 2013,
    pages: 1040,
    coverUrl: 'https://m.media-amazon.com/images/I/71oDlh0q0NL._AC_UF1000,1000_QL80_.jpg',
    description: 'A referência definitiva na área de inteligência artificial adotada mundialmente.',
  },
  {
    label: 'Dom Casmurro',
    isbn: '9788594318602',
    title: 'Dom Casmurro',
    author: 'Machado de Assis',
    category: 'Literatura Brasileira',
    publisher: 'Antofágica',
    year: 2019,
    pages: 416,
    coverUrl: 'https://m.media-amazon.com/images/I/81S8lU7H4mL._AC_UF1000,1000_QL80_.jpg',
    description: 'Clássico imortal da literatura brasileira sobre ciúmes, memória e Capitu.',
  },
];

export async function searchBookByQuery(query) {
  if (!query || !query.trim()) return [];

  const cleanQuery = query.trim();
  const isIsbn = /^[0-9xX-]{10,17}$/.test(cleanQuery.replace(/[-\s]/g, ''));
  const normalizedIsbn = cleanQuery.replace(/[-\s]/g, '');

  let results = [];

  // 1. Tentar Google Books API
  try {
    const googleQuery = isIsbn ? `isbn:${normalizedIsbn}` : encodeURIComponent(cleanQuery);
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${googleQuery}&maxResults=6`);
    
    if (response.ok) {
      const data = await response.json();
      if (data.items && data.items.length > 0) {
        results = data.items.map((item) => {
          const info = item.volumeInfo || {};
          
          // Extrair ISBN
          let foundIsbn = '';
          if (info.industryIdentifiers) {
            const isbn13 = info.industryIdentifiers.find((id) => id.type === 'ISBN_13');
            const isbn10 = info.industryIdentifiers.find((id) => id.type === 'ISBN_10');
            foundIsbn = isbn13 ? isbn13.identifier : (isbn10 ? isbn10.identifier : '');
          }

          // Imagem da capa (preferir https e maior resolução)
          let cover = '';
          if (info.imageLinks) {
            cover = info.imageLinks.thumbnail || info.imageLinks.smallThumbnail || '';
            cover = cover.replace('http://', 'https://');
          }

          // Inferir categoria para o catálogo brasileiro
          let mappedCategory = 'Literatura Brasileira';
          const cats = (info.categories || []).join(' ').toLowerCase();
          if (cats.includes('computer') || cats.includes('comput') || cats.includes('tech') || cats.includes('software')) {
            mappedCategory = 'Computação & TI';
          } else if (cats.includes('engineering') || cats.includes('engenharia') || cats.includes('math') || cats.includes('matemática') || cats.includes('física') || cats.includes('physics')) {
            mappedCategory = 'Engenharia & Exatas';
          } else if (cats.includes('science fiction') || cats.includes('ficção científica') || cats.includes('fantasy')) {
            mappedCategory = 'Ficção Científica & Fantasia';
          } else if (cats.includes('social') || cats.includes('human') || cats.includes('sociology') || cats.includes('history')) {
            mappedCategory = 'Ciências Humanas & Sociais';
          } else if (cats.includes('medical') || cats.includes('saúde') || cats.includes('health')) {
            mappedCategory = 'Medicina & Saúde';
          } else if (cats.includes('business') || cats.includes('negócio') || cats.includes('econom')) {
            mappedCategory = 'Negócios & Economia';
          }

          return {
            source: 'Google Books API',
            title: info.title || 'Sem título',
            author: (info.authors && info.authors.join(', ')) || 'Autor Desconhecido',
            publisher: info.publisher || '',
            year: info.publishedDate ? parseInt(info.publishedDate.substring(0, 4), 10) : undefined,
            pages: info.pageCount || undefined,
            isbn: foundIsbn || (isIsbn ? normalizedIsbn : ''),
            category: mappedCategory,
            coverUrl: cover || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80',
            description: info.description || '',
          };
        });

        if (results.length > 0) {
          return results;
        }
      }
    }
  } catch (err) {
    console.warn('Google Books API indisponível ou limitada, tentando fallback...', err);
  }

  // 2. Fallback: Open Library Search API
  try {
    const olQuery = isIsbn ? `isbn=${normalizedIsbn}` : `q=${encodeURIComponent(cleanQuery)}`;
    const olResp = await fetch(`https://openlibrary.org/search.json?${olQuery}&limit=5`);
    if (olResp.ok) {
      const olData = await olResp.json();
      if (olData.docs && olData.docs.length > 0) {
        results = olData.docs.map((doc) => {
          const cover = doc.cover_i 
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` 
            : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80';

          return {
            source: 'Open Library API',
            title: doc.title,
            author: (doc.author_name && doc.author_name.join(', ')) || 'Autor Desconhecido',
            publisher: (doc.publisher && doc.publisher[0]) || '',
            year: doc.first_publish_year || (doc.publish_year && doc.publish_year[0]) || undefined,
            pages: doc.number_of_pages_median || undefined,
            isbn: (doc.isbn && doc.isbn[0]) || (isIsbn ? normalizedIsbn : ''),
            category: 'Computação & TI',
            coverUrl: cover,
            description: doc.first_sentence ? (Array.isArray(doc.first_sentence) ? doc.first_sentence.join(' ') : doc.first_sentence) : 'Livro indexado da comunidade acadêmica.',
          };
        });

        if (results.length > 0) {
          return results;
        }
      }
    }
  } catch (err) {
    console.warn('Open Library API falhou:', err);
  }

  // 3. Fallback: Catálogo local pré-cadastrado
  const localMatch = POPULAR_PRESETS.filter((p) => 
    p.title.toLowerCase().includes(cleanQuery.toLowerCase()) ||
    p.author.toLowerCase().includes(cleanQuery.toLowerCase()) ||
    (p.isbn && p.isbn.includes(normalizedIsbn))
  );

  if (localMatch.length > 0) {
    return localMatch.map((p) => ({ ...p, source: 'Catálogo de Exemplo' }));
  }

  return [];
}

export function getPopularPresets() {
  return POPULAR_PRESETS;
}
