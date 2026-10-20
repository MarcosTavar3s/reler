// Bibliographic data stays edition-specific. Work-level records only supply subjects/description.
const GOOGLE = 'https://www.googleapis.com/books/v1/volumes';
const OPEN = 'https://openlibrary.org';
const cache = new Map();
const detailCache = new Map();
const FIELDS = ['title', 'author', 'isbn', 'publisher', 'year', 'pages', 'coverUrl', 'description', 'category'];
export const normalizeIsbn = value => String(value || '').replace(/^ISBN(?:-1[03])?:?\s*/i, '').replace(/[\s-]/g, '').toUpperCase();
export function validIsbn(value) {
  const isbn = normalizeIsbn(value);
  if (/^\d{9}[\dX]$/.test(isbn)) return [...isbn].reduce((s, c, i) => s + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11 === 0;
  if (/^97[89]\d{10}$/.test(isbn)) return [...isbn].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  return false;
}
export function canonicalIsbn(value) {
  const isbn = normalizeIsbn(value);
  if (!validIsbn(isbn)) return '';
  if (isbn.length === 13) return isbn;
  const prefix = '978' + isbn.slice(0, 9);
  const sum = [...prefix].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0);
  return prefix + (10 - sum % 10) % 10;
}
const isbnFrom = identifiers => (identifiers || []).map(normalizeIsbn).filter(validIsbn).sort((a, b) => b.length - a.length)[0] || '';
const text = value => String(value?.value ?? value ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const fold = value => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const yearOf = value => { const match = String(value || '').match(/\b(1\d{3}|20\d{2}|2100)\b/); return match ? Number(match[0]) : undefined; };
const pagesOf = value => Number.isInteger(Number(value)) && Number(value) > 0 && Number(value) <= 20000 ? Number(value) : undefined;
const https = value => /^https?:\/\//i.test(value || '') ? value.replace(/^http:/i, 'https:') : '';
export function inferCategory(subjects = []) {
  const s = fold(subjects.join(' '));
  const groups = [
    ['Computação & TI', /computer|computacao|informatica|software|programming|algoritm/],
    ['Matemática', /mathemat|matemat|calculus|calculo/],
    ['Física & Astronomia', /physics|fisica|astronom/],
    ['Química', /chemistry|quimica/],
    ['Engenharia & Exatas', /engineering|engenharia/],
    ['Ficção Científica & Fantasia', /science fiction|ficcao cientifica|fantasy|fantasia/],
    ['Mangás & Manhwas', /\bmanga\b|\bmanhwa\b/],
    ['HQ & Graphic Novels', /comic|graphic novel|quadrinho/],
    ['Ficção Histórica', /historical fiction|fiction\s*\/\s*historical|ficcao historica/],
    ['Suspense & Mistério', /thriller|suspense|mystery|misterio|detective|policial/],
    ['Terror & Horror', /horror|terror/],
    ['Romance', /romance|romantic|romantico/],
    ['Aventura', /adventure|aventura/],
    ['Poesia', /poetry|poesia|poema/],
    ['Contos & Crônicas', /short stories|contos|cronicas/],
    ['Teatro & Dramaturgia', /drama|theater|theatre|teatro/],
    ['Juvenil & Young Adult', /young adult|juvenile|juvenil|adolescen/],
    ['Infantil', /children|infantil|picture book/],
    ['Biografias & Memórias', /biograph|biograf|memoir|memorias/],
    ['Autoajuda & Desenvolvimento Pessoal', /self.help|autoajuda|personal development|desenvolvimento pessoal/],
    ['Religião & Espiritualidade', /religio|spiritual|espiritual|bible|biblia/],
    ['Medicina & Saúde', /medical|medicina|health|saude/],
    ['Negócios & Economia', /business|negocio|econom|finance|administracao/],
    ['Idiomas & Linguística', /language|linguist|idioma|grammar/],
    ['Filosofia', /philosoph|filosof/],
    ['Psicologia', /psycholog|psicolog/],
    ['História', /history|historia/],
    ['Geografia & Geopolítica', /geograph|geograf|geopolit/],
    ['Política & Sociologia', /politic|sociolog/],
    ['Direito', /\blaw\b|direito|juridic/],
    ['Educação & Pedagogia', /education|educacao|pedagog/],
    ['Ciências Biológicas & Meio Ambiente', /biolog|ecolog|environment|meio ambiente/],
    ['Artes & Fotografia', /\bart\b|\barte\b|photograph|fotograf/],
    ['Música', /music|musica/],
    ['Arquitetura & Design', /architect|arquitet|\bdesign\b/],
    ['Culinária & Gastronomia', /cooking|culinaria|gastronom|cookbook/],
    ['Esportes & Lazer', /sports|esportes|recreation|lazer/],
    ['Viagens & Turismo', /travel|viage|turis/],
    ['Didáticos & Vestibular', /textbook|didatic|vestibular|\benem\b/],
    ['Concursos Públicos', /concursos publicos/],
    ['Ciências Humanas & Sociais', /social|humanities|ciencias humanas/],
    ['Literatura Brasileira', /brazilian|brasileir/],
  ];
  return groups.find(([, pattern]) => pattern.test(s))?.[0] || '';
}
async function json(url, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) throw new DOMException('Busca cancelada', 'AbortError');
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 7000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Consulta indisponível (${response.status})`);
    return await response.json();
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}
function googleBook(item) {
  const info = item.volumeInfo || {};
  return { id: `google:${item.id}`, googleId: item.id, source: 'Google Books',
    title: [info.title, info.subtitle].filter(Boolean).join(': '), author: (info.authors || []).join(', '),
    isbn: isbnFrom((info.industryIdentifiers || []).map(id => id.identifier)),
    publisher: info.publisher || '', year: yearOf(info.publishedDate), pages: pagesOf(info.pageCount),
    coverUrl: https(info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.small || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail),
    description: text(info.description), category: inferCategory(info.categories), language: info.language || '' };
}
function openData(data, isbn) {
  return { id: `open:${data.key || isbn}`, openKey: data.key, source: 'Open Library',
    title: [data.title, data.subtitle].filter(Boolean).join(': '), author: (data.authors || []).map(a => a.name).filter(Boolean).join(', '),
    isbn: isbnFrom([...(data.identifiers?.isbn_13 || []), ...(data.identifiers?.isbn_10 || []), isbn]),
    publisher: (data.publishers || []).map(p => p.name).join(', '), year: yearOf(data.publish_date), pages: pagesOf(data.number_of_pages),
    coverUrl: https(data.cover?.large || data.cover?.medium || data.cover?.small),
    description: text(data.description), category: inferCategory((data.subjects || []).map(s => s.name)), language: '' };
}
async function openIsbn(isbn, signal) {
  const data = await json(`${OPEN}/api/books?${new URLSearchParams({ bibkeys: `ISBN:${isbn}`, format: 'json', jscmd: 'data' })}`, signal);
  return data[`ISBN:${isbn}`] ? openData(data[`ISBN:${isbn}`], isbn) : null;
}
function completeSameEdition(primary, extra) {
  if (!extra || !primary.isbn || canonicalIsbn(primary.isbn) !== canonicalIsbn(extra.isbn)) return primary;
  const merged = { ...primary };
  for (const field of FIELDS) if (!merged[field] && extra[field]) merged[field] = extra[field];
  merged.openKey ||= extra.openKey;
  return merged;
}
export function rankBooks(books, query) {
  const wantedIsbn = canonicalIsbn(query);
  const words = fold(query).split(/\W+/).filter(w => w.length > 1);
  const score = book => {
    const title = fold(book.title), author = fold(book.author);
    return (wantedIsbn && canonicalIsbn(book.isbn) === wantedIsbn ? 1000 : 0)
      + (title === fold(query) ? 100 : 0) + words.reduce((sum, w) => sum + (title.includes(w) ? 12 : author.includes(w) ? 8 : 0), 0)
      + (['pt', 'por'].includes(book.language) ? 10 : 0) + FIELDS.filter(f => book[f]).length;
  };
  const editions = new Map();
  for (const book of books.filter(b => b?.title)) {
    if (wantedIsbn && canonicalIsbn(book.isbn) !== wantedIsbn) continue;
    const key = canonicalIsbn(book.isbn) || book.id;
    const previous = editions.get(key);
    editions.set(key, previous ? completeSameEdition(score(previous) >= score(book) ? previous : book, score(previous) >= score(book) ? book : previous) : book);
  }
  return [...editions.values()].sort((a, b) => score(b) - score(a)).slice(0, 12);
}
export async function searchBookByQuery(query, { signal } = {}) {
  const q = query?.trim();
  if (!q) return [];
  const candidate = normalizeIsbn(q);
  const isIsbn = /^(?:\d{9}[\dX]|\d{13})$/.test(candidate);
  if (isIsbn && !validIsbn(candidate)) throw new Error('ISBN inválido. Confira os 10 ou 13 caracteres do código.');
  const key = fold(q);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < 300000) return cached.results;
  const tasks = [json(`${GOOGLE}?${new URLSearchParams({ q: isIsbn ? `isbn:${candidate}` : q, maxResults: '12', orderBy: 'relevance', printType: 'books' })}`, signal).then(data => (data.items || []).map(googleBook))];
  if (isIsbn) tasks.push(openIsbn(candidate, signal).then(book => book ? [book] : []));
  else tasks.push(json(`${OPEN}/search.json?${new URLSearchParams({ q, lang: 'pt', limit: '8', fields: 'key,title,author_name,subject,editions,editions.key,editions.title,editions.language,editions.isbn,editions.cover_i' })}`, signal).then(data => (data.docs || []).map(doc => {
    const edition = doc.editions?.docs?.[0];
    return { id: `open:${edition?.key || doc.key}`, openKey: edition?.key, workKey: doc.key, source: 'Open Library',
      title: edition?.title || doc.title, author: (doc.author_name || []).join(', '), isbn: isbnFrom(edition?.isbn),
      // Work-level dates, publishers and median pages must never identify a selected edition.
      publisher: '', year: undefined, pages: undefined,
      coverUrl: edition?.cover_i ? `https://covers.openlibrary.org/b/id/${edition.cover_i}-L.jpg?default=false` : '',
      description: '', category: inferCategory(doc.subject), language: edition?.language?.[0] || '' };
  })));
  const responses = await Promise.allSettled(tasks);
  if (signal?.aborted) throw new DOMException('Busca cancelada', 'AbortError');
  if (responses.every(r => r.status === 'rejected')) throw new Error('Não foi possível consultar os catálogos. Tente novamente ou preencha manualmente.');
  const results = rankBooks(responses.flatMap(r => r.status === 'fulfilled' ? r.value : []), isIsbn ? candidate : q);
  if (results.length) {
    if (cache.size >= 30) cache.delete(cache.keys().next().value);
    cache.set(key, { at: Date.now(), results });
  }
  return results;
}
export async function getBookDetails(book, { signal } = {}) {
  if (detailCache.has(book.id)) return detailCache.get(book.id);
  let result = { ...book };
  const tasks = [];
  if (book.googleId) tasks.push(json(`${GOOGLE}/${encodeURIComponent(book.googleId)}`, signal).then(googleBook).then(data => { result = { ...result, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined)) }; }));
  if (book.openKey && /^\/books\/OL\d+M$/.test(book.openKey)) tasks.push(json(`${OPEN}${book.openKey}.json`, signal).then(data => {
    const exactIsbn = isbnFrom([...(data.isbn_13 || []), ...(data.isbn_10 || [])]);
    if (book.isbn && exactIsbn && canonicalIsbn(book.isbn) !== canonicalIsbn(exactIsbn)) return;
    result = { ...result, title: [data.title, data.subtitle].filter(Boolean).join(': ') || result.title,
      isbn: exactIsbn || result.isbn, publisher: (data.publishers || []).join(', ') || result.publisher,
      year: yearOf(data.publish_date) || result.year, pages: pagesOf(data.number_of_pages) || result.pages,
      description: text(data.description) || result.description,
      coverUrl: data.covers?.find(id => id > 0) ? `https://covers.openlibrary.org/b/id/${data.covers.find(id => id > 0)}-L.jpg?default=false` : result.coverUrl,
      workKey: data.works?.[0]?.key || result.workKey };
  }));
  await Promise.allSettled(tasks);
  if (signal?.aborted) throw new DOMException('Busca cancelada', 'AbortError');
  // Fill missing fields from the same ISBN only, never from another edition of the title.
  if (result.googleId && result.isbn && FIELDS.some(f => !result[f])) {
    try { result = completeSameEdition(result, await openIsbn(result.isbn, signal)); } catch { /* Keep available data. */ }
  }
  if (!result.description && /^\/works\/OL\d+W$/.test(result.workKey || '')) {
    try { const work = await json(`${OPEN}${result.workKey}.json`, signal); result.description = text(work.description); result.category ||= inferCategory(work.subjects); } catch { /* Work detail is optional. */ }
  }
  if (signal?.aborted) throw new DOMException('Busca cancelada', 'AbortError');
  result.title = text(result.title).slice(0, 200); result.author = text(result.author).slice(0, 200);
  result.publisher = text(result.publisher).slice(0, 200); result.description = text(result.description).slice(0, 4000);
  if (detailCache.size >= 30) detailCache.delete(detailCache.keys().next().value);
  detailCache.set(book.id, result);
  return result;
}
export function getPopularPresets() {
  return ['Cálculo Stewart', 'Código Limpo', 'Torto Arado', 'Entendendo Algoritmos'].map(label => ({ label, title: label }));
}
