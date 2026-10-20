import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/data/constants.js';
import { filterCategories } from '../src/utils/categories.js';

test('busca categorias sem distinguir acentos, maiúsculas ou espaços extras', () => {
  assert.deepEqual(filterCategories(CATEGORIES, '  FICCAO   HISTORICA '), ['Ficção Histórica']);
  assert.deepEqual(filterCategories(CATEGORIES, 'MANGAS'), ['Mangás & Manhwas']);
  assert.deepEqual(filterCategories(CATEGORIES, 'poesia'), ['Poesia']);
});

test('busca vazia exibe todas as categorias e termo desconhecido não retorna opções', () => {
  assert.deepEqual(filterCategories(CATEGORIES, '  '), CATEGORIES);
  assert.deepEqual(filterCategories(CATEGORIES, 'categoria inexistente'), []);
});
