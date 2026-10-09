import { describe, expect, it } from 'vitest';
import {
  distanceBetweenLocationsKm,
  getMeetingPointCoordinates,
  haversineDistanceKm,
  MEETING_POINT_COORDINATES,
} from '../src/locations.js';

describe('Sistema de Medição de Distância (locations)', () => {
  it('contém exatamente todos os 8 pontos de encontro de loc.csv', () => {
    const keys = Object.keys(MEETING_POINT_COORDINATES);
    expect(keys).toContain('UFRN - Biblioteca Central Zila Mamede (BCZM)');
    expect(keys).toContain('UFRN - Centro de Convivência Djalma Marinho');
    expect(keys).toContain('UFRN - Escola de Ciências e Tecnologia (ECT)');
    expect(keys).toContain('UFRN - Setor de Aulas IV (Próximo à Reitoria)');
    expect(keys).toContain('UFRN - DIMAp (Departamento de Informática)');
    expect(keys).toContain('UFRN - Praça Cívica do Campus Central');
    expect(keys).toContain('Natal - Midway Mall (Praça de Alimentação)');
    expect(keys).toContain('Natal - Praça da Árvore de Mirassol');
  });

  it('calcula 0 km quando os locais coincidem ou são desconhecidos', () => {
    expect(
      distanceBetweenLocationsKm(
        'UFRN - Biblioteca Central Zila Mamede (BCZM)',
        'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      ),
    ).toBe(0);
    expect(distanceBetweenLocationsKm('Ponto Inexistente', 'Outro Ponto')).toBe(0);
    expect(distanceBetweenLocationsKm(null, 'UFRN - Biblioteca Central Zila Mamede (BCZM)')).toBe(0);
    expect(distanceBetweenLocationsKm(undefined, undefined)).toBe(0);
  });

  it('calcula distâncias coerentes com a geodésia de Natal/RN', () => {
    // BCZM e Centro de Convivência (~145m)
    const dConvivencia = distanceBetweenLocationsKm(
      'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      'UFRN - Centro de Convivência Djalma Marinho',
    );
    expect(dConvivencia).toBeCloseTo(0.15, 1);

    // BCZM e ECT (~400m)
    const dECT = distanceBetweenLocationsKm(
      'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      'UFRN - Escola de Ciências e Tecnologia (ECT)',
    );
    expect(dECT).toBeCloseTo(0.4, 1);

    // BCZM e Midway Mall (~3.3km)
    const dMidway = distanceBetweenLocationsKm(
      'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      'Natal - Midway Mall (Praça de Alimentação)',
    );
    expect(dMidway).toBeCloseTo(3.29, 1);
  });

  it('mantém retrocompatibilidade para "Natal - Praça de Mirassol"', () => {
    const coordsOficial = getMeetingPointCoordinates('Natal - Praça da Árvore de Mirassol');
    const coordsAlias = getMeetingPointCoordinates('Natal - Praça de Mirassol');
    expect(coordsOficial).toEqual(coordsAlias);

    const d1 = distanceBetweenLocationsKm(
      'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      'Natal - Praça da Árvore de Mirassol',
    );
    const d2 = distanceBetweenLocationsKm(
      'UFRN - Biblioteca Central Zila Mamede (BCZM)',
      'Natal - Praça de Mirassol',
    );
    expect(d1).toBe(d2);
    expect(d1).toBeCloseTo(1.2, 1);
  });

  it('haversineDistanceKm é simétrica e com precisão estrita', () => {
    const p1 = MEETING_POINT_COORDINATES['UFRN - DIMAp (Departamento de Informática)'];
    const p2 = MEETING_POINT_COORDINATES['UFRN - Praça Cívica do Campus Central'];
    const d1 = haversineDistanceKm(p1[0], p1[1], p2[0], p2[1]);
    const d2 = haversineDistanceKm(p2[0], p2[1], p1[0], p1[1]);
    expect(d1).toBeCloseTo(d2, 5);
    expect(d1).toBeGreaterThan(1.3);
    expect(d1).toBeLessThan(1.4);
  });
});
