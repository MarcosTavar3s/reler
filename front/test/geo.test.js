import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineDistanceKm,
  calculateDistanceBetweenLocations,
  formatDistance,
  formatDistanceWithLabel,
  estimateWalkingMinutes,
  estimateDrivingMinutes,
  findNearestLocation,
} from '../src/utils/geo.js';
import { LOCATIONS_DATA, normalizeLocationName } from '../src/data/locations.js';

test('LOCATIONS_DATA contém os 8 locais exatos de loc.csv', () => {
  assert.equal(LOCATIONS_DATA.length, 8);
  const names = LOCATIONS_DATA.map((l) => l.name);
  assert.ok(names.includes('UFRN - Biblioteca Central Zila Mamede (BCZM)'));
  assert.ok(names.includes('UFRN - Centro de Convivência Djalma Marinho'));
  assert.ok(names.includes('UFRN - Escola de Ciências e Tecnologia (ECT)'));
  assert.ok(names.includes('UFRN - Setor de Aulas IV (Próximo à Reitoria)'));
  assert.ok(names.includes('UFRN - DIMAp (Departamento de Informática)'));
  assert.ok(names.includes('UFRN - Praça Cívica do Campus Central'));
  assert.ok(names.includes('Natal - Midway Mall (Praça de Alimentação)'));
  assert.ok(names.includes('Natal - Praça da Árvore de Mirassol'));
});

test('haversineDistanceKm calcula distâncias geodésicas corretas', () => {
  // Mesmas coordenadas -> 0 km
  assert.equal(haversineDistanceKm(-5.8398, -35.1989, -5.8398, -35.1989), 0);

  // BCZM <-> Centro de Convivência (~145m)
  const bczm = LOCATIONS_DATA.find((l) => l.id === 'bczm');
  const conv = LOCATIONS_DATA.find((l) => l.id === 'convivencia');
  const dist = haversineDistanceKm(bczm.lat, bczm.lng, conv.lat, conv.lng);
  assert.ok(dist >= 0.14 && dist <= 0.15, `Distância esperada ~0.145 km, obteve ${dist}`);
});

test('calculateDistanceBetweenLocations funciona com nomes de pontos', () => {
  const d = calculateDistanceBetweenLocations(
    'UFRN - Biblioteca Central Zila Mamede (BCZM)',
    'Natal - Midway Mall (Praça de Alimentação)'
  );
  assert.ok(d > 3.2 && d < 3.4, `Distância BCZM - Midway esperada ~3.29 km, obteve ${d}`);
});

test('normalizeLocationName suporta aliases de compatibilidade', () => {
  assert.equal(
    normalizeLocationName('Natal - Praça de Mirassol'),
    'Natal - Praça da Árvore de Mirassol'
  );
  assert.equal(
    normalizeLocationName('UFRN - Biblioteca Central Zila Mamede (BCZM)'),
    'UFRN - Biblioteca Central Zila Mamede (BCZM)'
  );
});

test('formatDistance e formatDistanceWithLabel formatam adequadamente', () => {
  assert.equal(formatDistance(0), 'No mesmo local');
  assert.equal(formatDistance(0.145), '145 m');
  assert.equal(formatDistance(1.247), '1.2 km');
  assert.equal(formatDistance(12.4), '12 km');

  assert.equal(formatDistanceWithLabel(0), 'No seu ponto preferido');
  assert.equal(formatDistanceWithLabel(0.399), '399 m de você');
  assert.equal(formatDistanceWithLabel(3.29), '3.3 km de você');
});

test('estimativas de tempo a pé e de veículo', () => {
  assert.equal(estimateWalkingMinutes(0.15), 2); // ~145m leva ~2 min a pé
  assert.equal(estimateWalkingMinutes(1.2), 16); // ~1.2km leva ~16 min a pé
  assert.ok(estimateDrivingMinutes(3.3) >= 7); // ~3.3km leva ~8 min de carro
});

test('findNearestLocation encontra o ponto mais próximo de coordenadas dadas', () => {
  // Próximo à BCZM
  const nearest = findNearestLocation(-5.8398, -35.1990);
  assert.equal(nearest.id, 'bczm');
});
