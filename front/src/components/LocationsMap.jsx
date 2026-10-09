import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import { MapPin, RotateCcw, X, BookOpen, ChevronRight } from 'lucide-react';
import { LOCATIONS_DATA, LOCATIONS_BY_NAME, normalizeLocationName } from '../data/locations.js';
import { haversineDistanceKm, formatDistanceWithLabel } from '../utils/geo.js';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export default function LocationsMap({
  initialFocusLocation = null,
  compact = false,
  onSelectLocation = null,
  showCatalogFilter = true,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef(new Map());

  const { books, setSelectedLocation, setSelectedBookForDetail } = useApp();
  const { user } = useAuth();

  // Local preferencial do usuário para cálculo de distância
  const userPreferredLocation = useMemo(() => {
    return normalizeLocationName(user?.preferredLocation) || LOCATIONS_DATA[0].name;
  }, [user?.preferredLocation]);

  const userCoords = useMemo(() => {
    const found = LOCATIONS_BY_NAME.get(userPreferredLocation) || LOCATIONS_DATA[0];
    return [found.lat, found.lng];
  }, [userPreferredLocation]);

  // Ponto selecionado para visualização de detalhes
  const [selectedPoint, setSelectedPoint] = useState(() => {
    if (initialFocusLocation) {
      return (
        LOCATIONS_BY_NAME.get(initialFocusLocation) ||
        LOCATIONS_BY_NAME.get(normalizeLocationName(initialFocusLocation)) ||
        null
      );
    }
    return null;
  });

  // Agrupa os livros disponíveis por ponto de encontro
  const booksByLocation = useMemo(() => {
    const map = new Map();
    LOCATIONS_DATA.forEach((loc) => map.set(loc.name, []));

    (books || []).forEach((book) => {
      if (book.status && book.status !== 'disponivel') return;
      const normalized = normalizeLocationName(book.location);
      if (map.has(normalized)) {
        map.get(normalized).push(book);
      }
    });
    return map;
  }, [books]);

  // Total de livros disponíveis somados
  const totalAvailableBooks = useMemo(() => {
    let count = 0;
    booksByLocation.forEach((list) => {
      count += list.length;
    });
    return count;
  }, [booksByLocation]);

  // Inicialização do Mapa Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    let initialCenter = [-5.8398, -35.2023];
    let initialZoom = compact ? 15 : 15;

    if (initialFocusLocation) {
      const found =
        LOCATIONS_BY_NAME.get(initialFocusLocation) ||
        LOCATIONS_BY_NAME.get(normalizeLocationName(initialFocusLocation));
      if (found) {
        initialCenter = [found.lat, found.lng];
        initialZoom = 16;
      }
    }

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: !compact,
      attributionControl: true,
      scrollWheelZoom: !compact,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapInstanceRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [compact, initialFocusLocation]);

  // Atualização dos Marcadores no Mapa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    LOCATIONS_DATA.forEach((loc) => {
      const bookCount = booksByLocation.get(loc.name)?.length || 0;
      const isSelected = selectedPoint?.name === loc.name;
      const isUserBase = loc.name === userPreferredLocation;

      // Pin sóbrio e limpo: fundo escuro (slate-900), badge discreta com contagem de livros
      const html = `
        <div class="cursor-pointer transition-transform duration-150 flex flex-col items-center ${
          isSelected ? 'scale-110 z-30' : 'hover:scale-105 z-10'
        }">
          <div class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full shadow-md border ${
            isSelected
              ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-400'
              : bookCount > 0
              ? 'bg-slate-900 text-white border-slate-700'
              : 'bg-white text-slate-700 border-slate-300'
          }">
            <span class="w-1.5 h-1.5 rounded-full ${
              bookCount > 0 ? 'bg-emerald-400' : 'bg-slate-300'
            }"></span>
            <span class="text-[11px] font-bold whitespace-nowrap">${loc.shortName}</span>
            ${
              bookCount > 0
                ? `<span class="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-emerald-600 text-white">${bookCount}</span>`
                : ''
            }
          </div>
          ${
            isUserBase
              ? `<span class="mt-0.5 text-[9px] font-bold bg-slate-100 text-slate-600 px-1 rounded border border-slate-200">Você</span>`
              : ''
          }
          <div class="w-0.5 h-1.5 bg-slate-700"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html,
        className: 'custom-reler-pin',
        iconSize: [110, 44],
        iconAnchor: [55, 42],
      });

      const marker = L.marker([loc.lat, loc.lng], { icon: customIcon });

      marker.on('click', () => {
        setSelectedPoint(loc);
        map.flyTo([loc.lat, loc.lng], 16, { duration: 0.6 });
      });

      marker.addTo(map);
      markersRef.current.set(loc.name, marker);
    });
  }, [booksByLocation, selectedPoint, userPreferredLocation]);

  // Recentralizar no Campus Central
  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo([-5.8398, -35.2023], 15, { duration: 0.6 });
  };

  // Filtrar o catálogo por esse ponto
  const handleFilterLocation = (locationName) => {
    if (setSelectedLocation) {
      setSelectedLocation(locationName);
    }
    if (onSelectLocation) {
      onSelectLocation(locationName);
    }
  };

  // Livros disponíveis no ponto selecionado
  const selectedBooks = useMemo(() => {
    if (!selectedPoint) return [];
    return booksByLocation.get(selectedPoint.name) || [];
  }, [selectedPoint, booksByLocation]);

  // Distância do ponto selecionado até o usuário
  const selectedDistanceFormatted = useMemo(() => {
    if (!selectedPoint || !userCoords) return '';
    const d = haversineDistanceKm(userCoords[0], userCoords[1], selectedPoint.lat, selectedPoint.lng);
    return formatDistanceWithLabel(d);
  }, [selectedPoint, userCoords]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      {/* Cabeçalho Limpo e Direto */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-slate-700" />
          <h3 className="font-bold text-sm text-slate-800">
            Pontos de Encontro
          </h3>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500">
            <strong>{totalAvailableBooks}</strong> {totalAvailableBooks === 1 ? 'livro disponível' : 'livros disponíveis'}
          </span>
        </div>

        <button
          onClick={handleRecenter}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Recentralizar no campus"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Área do Mapa e Painel de Informações */}
      <div className="relative flex-1 min-h-[380px] sm:min-h-[440px] flex flex-col md:flex-row">
        {/* Container do Mapa Leaflet */}
        <div ref={mapContainerRef} className="flex-1 w-full h-[360px] md:h-auto min-h-[320px] z-0" />

        {/* Card do Ponto Selecionado */}
        {selectedPoint && (
          <div className="w-full md:w-80 bg-white border-t md:border-t-0 md:border-l border-slate-200 p-4 flex flex-col justify-between overflow-y-auto max-h-[360px] md:max-h-[460px] z-10">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">
                    {selectedPoint.name}
                  </h4>
                  {selectedDistanceFormatted && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedDistanceFormatted}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setSelectedPoint(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                  aria-label="Fechar detalhes do ponto"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Lista de Livros Disponíveis */}
              <div>
                <span className="text-xs font-semibold text-slate-700 block mb-2">
                  {selectedBooks.length > 0
                    ? `${selectedBooks.length} ${selectedBooks.length === 1 ? 'livro disponível' : 'livros disponíveis'}:`
                    : 'Nenhum livro disponível neste local no momento.'}
                </span>

                {selectedBooks.length > 0 && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {selectedBooks.map((book) => (
                      <div
                        key={book.id}
                        onClick={() => setSelectedBookForDetail(book)}
                        className="flex items-center gap-2 p-2 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer group"
                      >
                        {book.coverUrl ? (
                          <img
                            src={book.coverUrl}
                            alt=""
                            className="w-7 h-10 object-cover rounded shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-10 bg-slate-100 rounded flex items-center justify-center shrink-0">
                            <BookOpen className="w-3 h-3 text-slate-400" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h5 className="text-xs font-bold text-slate-800 truncate group-hover:text-slate-950">
                            {book.title}
                          </h5>
                          <p className="text-[10px] text-slate-500 truncate">{book.author}</p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Ação: Filtrar acervo por este local */}
            {showCatalogFilter && selectedBooks.length > 0 && (
              <div className="pt-3 border-t border-slate-100 mt-3">
                <button
                  onClick={() => handleFilterLocation(selectedPoint.name)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Ver apenas livros deste local
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Legenda simples e discreta no rodapé */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Com livros disponíveis</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-300"></span>
            <span>Sem livros no momento</span>
          </span>
        </div>
        <span className="hidden sm:inline">Clique em um ponto para ver os livros</span>
      </div>
    </div>
  );
}
