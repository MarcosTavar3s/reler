import { LOCATIONS_BY_NAME, LOCATIONS_DATA } from '../data/locations.js';

export const EARTH_RADIUS_KM = 6371;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calcula a distância geodésica em quilômetros usando a fórmula de Haversine.
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 === lat2 && lon1 === lon2) return 0;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Obtém as coordenadas [lat, lng] de um ponto cadastrado (ou seus aliases).
 */
export function getLocationCoordinates(locationName) {
  if (!locationName) return null;
  const found = LOCATIONS_BY_NAME.get(locationName.trim());
  if (!found) return null;
  return [found.lat, found.lng];
}

/**
 * Calcula a distância em km entre dois pontos de encontro da plataforma.
 */
export function calculateDistanceBetweenLocations(fromName, toName) {
  const coordA = getLocationCoordinates(fromName);
  const coordB = getLocationCoordinates(toName);
  if (!coordA || !coordB) return 0;
  return haversineDistanceKm(coordA[0], coordA[1], coordB[0], coordB[1]);
}

/**
 * Formata a distância para exibição amigável ao usuário:
 * - 0 km -> "No mesmo local"
 * - < 1 km -> "145 m"
 * - >= 1 km -> "1.2 km" ou "3.3 km"
 */
export function formatDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || isNaN(distanceKm)) {
    return 'Distância não disponível';
  }
  const km = Number(distanceKm);
  if (km === 0) {
    return 'No mesmo local';
  }
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${meters} m`;
  }
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/**
 * Formata a distância com sufixo "de você":
 * Ex: "150 m de você", "1.2 km de você", "No seu local"
 */
export function formatDistanceWithLabel(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || isNaN(distanceKm)) {
    return 'Localização disponível';
  }
  const km = Number(distanceKm);
  if (km === 0) {
    return 'No seu ponto preferido';
  }
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${meters} m de você`;
  }
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km de você`;
}

/**
 * Estima o tempo de caminhada a pé (~4.5 km/h no campus).
 */
export function estimateWalkingMinutes(distanceKm) {
  if (!distanceKm || distanceKm <= 0) return 0;
  return Math.max(1, Math.round((distanceKm / 4.5) * 60));
}

/**
 * Estima o tempo de carro/ônibus urbano em Natal (~25 km/h).
 */
export function estimateDrivingMinutes(distanceKm) {
  if (!distanceKm || distanceKm <= 0) return 0;
  return Math.max(2, Math.round((distanceKm / 25) * 60));
}

/**
 * Encontra o ponto de encontro cadastrado mais próximo de uma coordenada qualquer.
 */
export function findNearestLocation(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  let nearest = null;
  let minDistance = Infinity;

  for (const loc of LOCATIONS_DATA) {
    const dist = haversineDistanceKm(lat, lng, loc.lat, loc.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = { ...loc, distanceKm: dist };
    }
  }

  return nearest;
}

/**
 * Retorna coordenadas formatadas em graus (ex: 5°50'23" S, 35°11'56" W ou formato decimal curto).
 */
export function formatCoordinatesShort(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return '';
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
