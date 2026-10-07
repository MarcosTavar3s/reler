// Coordenadas aproximadas dos pontos de encontro oferecidos no app (Natal/RN).
// Usadas para calcular a distância entre o local preferido de quem consulta
// e o local onde o livro está disponível.
const MEETING_POINT_COORDINATES: Record<string, readonly [number, number]> = {
  'UFRN - Biblioteca Central Zila Mamede (BCZM)': [-5.8399, -35.2023],
  'UFRN - Centro de Convivência Djalma Marinho': [-5.8387, -35.2048],
  'UFRN - Escola de Ciências e Tecnologia (ECT)': [-5.8426, -35.1963],
  'UFRN - Setor de Aulas IV (Próximo à Reitoria)': [-5.8398, -35.2005],
  'UFRN - DIMAp (Departamento de Informática)': [-5.8419, -35.1975],
  'UFRN - Praça Cívica do Campus Central': [-5.838, -35.2035],
  'Natal - Midway Mall (Praça de Alimentação)': [-5.8112, -35.2063],
  'Natal - Praça de Mirassol': [-5.8231, -35.2181],
};

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Distância (km, 1 casa decimal) entre dois pontos de encontro; 0 se algum for desconhecido. */
export function distanceBetweenLocationsKm(from?: string | null, to?: string | null): number {
  const a = from ? MEETING_POINT_COORDINATES[from] : undefined;
  const b = to ? MEETING_POINT_COORDINATES[to] : undefined;
  if (!a || !b) return 0;

  const dLat = toRadians(b[0] - a[0]);
  const dLon = toRadians(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a[0])) * Math.cos(toRadians(b[0])) * Math.sin(dLon / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));

  return Math.round(km * 10) / 10;
}
