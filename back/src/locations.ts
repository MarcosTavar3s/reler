// Coordenadas extraídas com precisão de loc.csv (Natal/RN).
// Usadas para calcular a distância geodésica entre o ponto do leitor e o livro.
export const MEETING_POINT_COORDINATES: Record<string, readonly [number, number]> = {
  'UFRN - Biblioteca Central Zila Mamede (BCZM)': [-5.839829320126891, -35.19899800236545],
  'UFRN - Centro de Convivência Djalma Marinho': [-5.839302739618392, -35.200193561284614],
  'UFRN - Escola de Ciências e Tecnologia (ECT)': [-5.843399531846855, -35.199398272320245],
  'UFRN - Setor de Aulas IV (Próximo à Reitoria)': [-5.842470369948941, -35.200081258740724],
  'UFRN - DIMAp (Departamento de Informática)': [-5.841493980155829, -35.19835231126628],
  'UFRN - Praça Cívica do Campus Central': [-5.837745729798253, -35.21007648640091],
  'Natal - Midway Mall (Praça de Alimentação)': [-5.811124014972587, -35.20619198795881],
  'Natal - Praça da Árvore de Mirassol': [-5.846514866183725, -35.20745819570504],
  // Alias de compatibilidade com cadastros anteriores
  'Natal - Praça de Mirassol': [-5.846514866183725, -35.20745819570504],
};

export const EARTH_RADIUS_KM = 6371;

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Retorna as coordenadas [latitude, longitude] de um ponto de encontro cadastrado.
 */
export function getMeetingPointCoordinates(location?: string | null): readonly [number, number] | undefined {
  if (!location) return undefined;
  const trimmed = location.trim();
  if (MEETING_POINT_COORDINATES[trimmed]) {
    return MEETING_POINT_COORDINATES[trimmed];
  }
  // Tolerância para variações no nome de Mirassol
  if (trimmed.includes('Mirassol')) {
    return MEETING_POINT_COORDINATES['Natal - Praça da Árvore de Mirassol'];
  }
  return undefined;
}

/**
 * Calcula a distância geodésica exata (km) entre dois pares de coordenadas via Haversine.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  if (lat1 === lat2 && lon1 === lon2) return 0;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Distância (km, arredondada com precisão configurável, padrão 2 casas decimais)
 * entre dois pontos de encontro; retorna 0 se algum for desconhecido ou se coincidirem.
 */
export function distanceBetweenLocationsKm(
  from?: string | null,
  to?: string | null,
  decimals: number = 2,
): number {
  const a = getMeetingPointCoordinates(from);
  const b = getMeetingPointCoordinates(to);
  if (!a || !b) return 0;
  if (a[0] === b[0] && a[1] === b[1]) return 0;

  const km = haversineDistanceKm(a[0], a[1], b[0], b[1]);
  const factor = 10 ** decimals;
  return Math.round(km * factor) / factor;
}

