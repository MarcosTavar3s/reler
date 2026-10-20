import React, { useState, useMemo } from 'react';
import { LayoutGrid, List, MapPin, BookX, Plus } from 'lucide-react';
import BookCard from './BookCard';
import LocationsMap from './LocationsMap';
import { useApp } from '../context/AppContext';

export function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function BookGrid({ onFilterCountChange }) {
  const {
    books,
    isDataLoading,
    searchQuery,
    selectedCategory,
    selectedCondition,
    selectedLocation,
    maxDistance,
    sortBy,
    onlyAvailable,
    clearFilters,
    setIsBookFormOpen,
    setBookToEdit,
    viewMode: contextViewMode,
    setViewMode: setContextViewMode
  } = useApp();

  const [localViewMode, setLocalViewMode] = useState('grid');
  const viewMode = contextViewMode || localViewMode;
  const setViewMode = setContextViewMode || setLocalViewMode;

  // Filtragem e Ordenação Reativa
  const filteredBooks = useMemo(() => {
    let result = [...books];

    // 1. Busca Textual insensível a acentos e caixa
    const q = normalizeSearchText(searchQuery);
    if (q !== '') {
      const compactQuery = q.replace(/[-\s]/g, '');
      result = result.filter(
        (b) =>
          normalizeSearchText(b.title).includes(q) ||
          normalizeSearchText(b.author).includes(q) ||
          normalizeSearchText(b.category).includes(q) ||
          normalizeSearchText(b.ownerName).includes(q) ||
          (b.isbn && normalizeSearchText(b.isbn).replace(/[-\s]/g, '').includes(compactQuery)) ||
          (b.description && normalizeSearchText(b.description).includes(q)) ||
          normalizeSearchText(b.location).includes(q)
      );
    }

    // 2. Categoria
    if (selectedCategory !== 'Todos') {
      result = result.filter((b) => b.category === selectedCategory);
    }

    // 3. Estado de Conservação
    if (selectedCondition !== 'all') {
      result = result.filter((b) => b.condition === selectedCondition);
    }

    // 4. Localização / Ponto de Encontro
    if (selectedLocation !== 'all') {
      result = result.filter((b) => b.location === selectedLocation);
    }

    // 5. Distância Máxima
    if (maxDistance) {
      result = result.filter((b) => (b.distanceKm || 0) <= maxDistance);
    }

    // 6. Apenas Disponíveis
    if (onlyAvailable) {
      result = result.filter((b) => b.status === 'disponivel');
    }

    // 7. Ordenação
    result.sort((a, b) => {
      if (sortBy === 'distance') {
        return (a.distanceKm || 0) - (b.distanceKm || 0);
      }
      if (sortBy === 'reputation') {
        return (b.ownerReputation || 0) - (a.ownerReputation || 0);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      // 'recent'
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return result;
  }, [books, searchQuery, selectedCategory, selectedCondition, selectedLocation, maxDistance, sortBy, onlyAvailable]);

  // Atualiza contagem para o componente pai
  React.useEffect(() => {
    if (onFilterCountChange) {
      onFilterCountChange(filteredBooks.length);
    }
  }, [filteredBooks.length, onFilterCountChange]);

  const handleOpenAddBook = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };

  return (
    <div>
      {/* Controles de Visualização */}
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs sm:text-sm font-semibold text-slate-500">
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
            Na comunidade <span className="ml-1 text-sm font-medium text-slate-500">{filteredBooks.length}</span>
            {selectedLocation !== 'all' && (
              <span className="ml-2 text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {selectedLocation.split('-')[1]?.trim() || selectedLocation}
              </span>
            )}
          </h2>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            aria-label="Visualização em grade"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Visualização em Grade"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            aria-label="Visualização em lista"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'list' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Visualização em Lista"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            aria-label="Visualização em mapa"
            aria-pressed={viewMode === 'map'}
            onClick={() => setViewMode('map')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'map' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Visualização no Mapa de Distâncias"
          >
            <MapPin className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-bold hidden sm:inline">Mapa</span>
          </button>
        </div>
      </div>

      {/* Visualização em Mapa */}
      {viewMode === 'map' ? (
        <div className="space-y-6">
          <LocationsMap />

          {/* Livros Filtrados Abaixo do Mapa */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Livros correspondentes aos filtros ({filteredBooks.length})
              </h3>
            </div>

            {filteredBooks.length > 0 ? (
              <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {filteredBooks.map((book) => (
                  <BookCard key={book.id} book={book} viewMode="grid" />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center max-w-lg mx-auto">
                <p className="text-sm text-slate-500">
                  Nenhum livro no raio de {maxDistance} km com os filtros atuais.
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-3 text-xs font-bold text-brand-600 hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </div>
        </div>
      ) : isDataLoading ? (
        viewMode === 'grid' ? (
          <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 animate-pulse">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-white rounded-3xl border border-slate-200 p-4 space-y-4">
                <div className="aspect-[3/4] bg-slate-100 rounded-2xl w-full" />
                <div className="h-4 bg-slate-100 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-8 bg-slate-100 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-48 md:w-56 h-48 bg-slate-100 rounded-2xl shrink-0" />
                <div className="flex-1 space-y-3 py-2">
                  <div className="h-5 bg-slate-100 rounded w-1/3" />
                  <div className="h-4 bg-slate-100 rounded w-1/4" />
                  <div className="h-10 bg-slate-100 rounded w-3/4" />
                  <div className="h-8 bg-slate-100 rounded-xl w-full sm:w-40" />
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredBooks.length > 0 ? (
        <div
          className={
            viewMode === 'grid'
              ? 'catalog-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5'
              : 'flex flex-col gap-4'
          }
        >
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} viewMode={viewMode} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-4">
            <BookX className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">
            Nenhum livro encontrado
          </h3>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Não encontramos nenhum livro com os critérios selecionados. Tente alterar o termo de busca ou redefinir os filtros.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={clearFilters}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Limpar Filtros de Busca
            </button>
            <button
              onClick={handleOpenAddBook}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-100 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Novo Livro</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
