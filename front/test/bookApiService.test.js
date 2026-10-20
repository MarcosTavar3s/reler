import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchBookByQuery, getBookDetails, canonicalIsbn, validIsbn, rankBooks, inferCategory } from '../src/services/bookApiService.js';
function mock(t, handler) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const data = await handler(new URL(url), options);
    return { ok: true, json: async () => data };
  };
  t.after(() => { globalThis.fetch = original; });
}
test('ISBN com prefixo, espaços e dígito X; ISBN-10 e 13 equivalentes', () => {
  assert.ok(validIsbn('ISBN-10: 0-306-40615-2'));
  assert.ok(validIsbn('080442957X'));
  assert.equal(canonicalIsbn('0306406152'), '9780306406157');
  assert.equal(validIsbn('9780306406158'), false);
});
test('ISBN inválido não dispara consulta externa', async t => {
  mock(t, () => assert.fail('Não deveria consultar'));
  await assert.rejects(searchBookByQuery('9780306406158'), /ISBN inválido/);
});
test('Resultados das duas fontes enriquecem apenas ISBNs equivalentes e preservam edições', () => {
  const results = rankBooks([
    { id: 'a', title: 'Livro teste', isbn: '0306406152', publisher: 'Editora A' },
    { id: 'b', title: 'Livro teste', isbn: '9780306406157', pages: 200 },
    { id: 'c', title: 'Livro teste', isbn: '9788575225639', publisher: 'Editora C', pages: 264 },
  ], 'Livro teste');
  assert.equal(results.length, 2);
  const first = results.find(b => canonicalIsbn(b.isbn) === '9780306406157');
  assert.equal(first.publisher, 'Editora A'); assert.equal(first.pages, 200);
  assert.equal(rankBooks(results, '9780306406157').length, 1);
});
test('Busca reúne fontes e não atribui dados da obra à edição', async t => {
  mock(t, url => url.hostname.includes('google') ? { items: [{ id: 'g', volumeInfo: { title: 'Teste bibliográfico', authors: ['Autor'], language: 'en' } }] }
    : { docs: [{ key: '/works/OL123W', title: 'Teste bibliográfico', author_name: ['Autor'], publisher: ['Outra edição'], first_publish_year: 1900, number_of_pages_median: 900,
      editions: { docs: [{ key: '/books/OL123M', title: 'Teste bibliográfico', language: ['por'] }] } }] });
  const results = await searchBookByQuery('Teste bibliográfico');
  assert.equal(results.length, 2); assert.equal(results[0].source, 'Open Library');
  assert.equal(results[0].year, undefined); assert.equal(results[0].pages, undefined); assert.equal(results[0].publisher, '');
  assert.equal(results[0].isbn, ''); assert.equal(results[0].category, '');
});
test('Escolha de edição recupera páginas, editora, ano, capa e sinopse da obra', async t => {
  mock(t, url => url.pathname.includes('/books/') ? { title: 'Edição correta', isbn_13: ['9780306406157'], publishers: ['Editora exata'], publish_date: 'March 2020', number_of_pages: 250, covers: [123], works: [{ key: '/works/OL999W' }] }
    : { description: { value: 'Uma sinopse real.' }, subjects: ['Computer science'] });
  const result = await getBookDetails({ id: 'open:test', openKey: '/books/OL999M', title: 'Edição correta', author: 'Autor' });
  assert.equal(result.publisher, 'Editora exata'); assert.equal(result.pages, 250); assert.equal(result.year, 2020);
  assert.equal(result.description, 'Uma sinopse real.'); assert.equal(result.category, 'Computação & TI');
  assert.match(result.coverUrl, /123-L/);
});
test('Falha de uma fonte mantém resultados da outra', async t => {
  mock(t, url => { if (url.hostname.includes('google')) throw new Error('quota'); return { docs: [{ key: '/works/OL22W', title: 'Busca resiliente' }] }; });
  assert.equal((await searchBookByQuery('Busca resiliente'))[0].title, 'Busca resiliente');
});
test('Falha total é diferente de nenhum resultado', async t => {
  mock(t, () => { throw new Error('offline'); });
  await assert.rejects(searchBookByQuery('Catálogos indisponíveis'), /Não foi possível consultar/);
});
test('Cancelamento não deixa resultados antigos aparecerem', async t => {
  const controller = new AbortController();
  mock(t, () => { controller.abort(); return { items: [], docs: [] }; });
  await assert.rejects(searchBookByQuery('Busca cancelada', { signal: controller.signal }), { name: 'AbortError' });
});
test('Categorias não são inventadas para dados sem assunto', () => {
  assert.equal(inferCategory([]), ''); assert.equal(inferCategory(['Comics & Graphic Novels']), 'HQ & Graphic Novels');
});

test('Importação reconhece os novos gêneros e prioriza assuntos específicos', () => {
  assert.equal(inferCategory(['Fiction / Romance']), 'Romance');
  assert.equal(inferCategory(['Fiction / Historical']), 'Ficção Histórica');
  assert.equal(inferCategory(['Historical fiction']), 'Ficção Histórica');
  assert.equal(inferCategory(['Comics & Graphic Novels / Manga']), 'Mangás & Manhwas');
  assert.equal(inferCategory(['Poetry']), 'Poesia');
  assert.equal(inferCategory(['Mathematics']), 'Matemática');
  assert.equal(inferCategory(['Psychology']), 'Psicologia');
});
