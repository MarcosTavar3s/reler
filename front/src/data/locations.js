// Dados precisos dos pontos de encontro extraídos de loc.csv (Natal/RN).
// Coordenadas WGS84 com alta precisão geodésica.

export const LOCATIONS_DATA = [
  {
    id: 'bczm',
    name: 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
    shortName: 'BCZM',
    subtitle: 'Biblioteca Central',
    zone: 'Campus Central',
    lat: -5.839829320126891,
    lng: -35.19899800236545,
    description: 'Ponto central e silencioso. Próximo à parada do circular e ao Centro de Convivência.',
    referencePlace: 'Em frente à entrada principal ou saguão da BCZM',
    color: '#0284c7', // Sky 600
  },
  {
    id: 'convivencia',
    name: 'UFRN - Centro de Convivência Djalma Marinho',
    shortName: 'Centro de Convivência',
    subtitle: 'Praça de Alimentação / Bancos',
    zone: 'Campus Central',
    lat: -5.839302739618392,
    lng: -35.200193561284614,
    description: 'Área movimentada com praça de alimentação, bancos, livraria e mesas ao ar livre.',
    referencePlace: 'Próximo às mesas do piso térreo',
    color: '#0d9488', // Teal 600
  },
  {
    id: 'ect',
    name: 'UFRN - Escola de Ciências e Tecnologia (ECT)',
    shortName: 'ECT',
    subtitle: 'Setor Tecnológico',
    zone: 'Campus Central',
    lat: -5.843399531846855,
    lng: -35.199398272320245,
    description: 'Polo das engenharias e bacharelado em ciências e tecnologia da UFRN.',
    referencePlace: 'Saguão do bloco de aulas da ECT',
    color: '#2563eb', // Blue 600
  },
  {
    id: 'setor4',
    name: 'UFRN - Setor de Aulas IV (Próximo à Reitoria)',
    shortName: 'Setor IV (Reitoria)',
    subtitle: 'Complexo de Salas',
    zone: 'Campus Central',
    lat: -5.842470369948941,
    lng: -35.200081258740724,
    description: 'Bloco de salas de aula localizado perto da Reitoria e do anel viário do campus.',
    referencePlace: 'Entrada dos blocos de aula ou bancos externos',
    color: '#7c3aed', // Violet 600
  },
  {
    id: 'dimap',
    name: 'UFRN - DIMAp (Departamento de Informática)',
    shortName: 'DIMAp',
    subtitle: 'Informática e Computação',
    zone: 'Campus Central',
    lat: -5.841493980155829,
    lng: -35.19835231126628,
    description: 'Departamento de Informática e Matemática Aplicada (CCET), polo de TI da UFRN.',
    referencePlace: 'Recepção ou hall de entrada do DIMAp',
    color: '#4f46e5', // Indigo 600
  },
  {
    id: 'civica',
    name: 'UFRN - Praça Cívica do Campus Central',
    shortName: 'Praça Cívica',
    subtitle: 'Entrada Principal / Reitoria',
    zone: 'Campus Central',
    lat: -5.837745729798253,
    lng: -35.21007648640091,
    description: 'Espaço aberto para eventos, manifestações culturais e parada de ônibus da entrada do campus.',
    referencePlace: 'Próximo ao monumento da praça ou parada principal',
    color: '#059669', // Emerald 600
  },
  {
    id: 'midway',
    name: 'Natal - Midway Mall (Praça de Alimentação)',
    shortName: 'Midway Mall',
    subtitle: 'Zona Leste / Tirol',
    zone: 'Natal - Cidade',
    lat: -5.811124014972587,
    lng: -35.20619198795881,
    description: 'Principal shopping de Natal. Local seguro com fácil acesso por linhas de ônibus da cidade.',
    referencePlace: 'Praça de alimentação (piso L3)',
    color: '#d97706', // Amber 600
  },
  {
    id: 'mirassol',
    name: 'Natal - Praça da Árvore de Mirassol',
    shortName: 'Praça de Mirassol',
    subtitle: 'Zona Sul / BR-101',
    zone: 'Natal - Cidade',
    lat: -5.846514866183725,
    lng: -35.20745819570504,
    description: 'Praça tradicional com feira de artesanato e quiosques, ao lado da BR-101 e da UFRN.',
    referencePlace: 'Próximo à área central dos quiosques',
    color: '#ea580c', // Orange 600
    aliases: ['Natal - Praça de Mirassol'],
  },
];

export const MEETING_POINTS = LOCATIONS_DATA.map((l) => l.name);

// Mapa rápido por nome exato e aliases
export const LOCATIONS_BY_NAME = new Map();
LOCATIONS_DATA.forEach((loc) => {
  LOCATIONS_BY_NAME.set(loc.name, loc);
  if (loc.aliases) {
    loc.aliases.forEach((alias) => LOCATIONS_BY_NAME.set(alias, loc));
  }
});

/**
 * Normaliza nomes de pontos de encontro mantendo compatibilidade com versões anteriores.
 */
export function normalizeLocationName(name) {
  if (!name) return MEETING_POINTS[0];
  const found = LOCATIONS_BY_NAME.get(name.trim());
  return found ? found.name : name;
}
