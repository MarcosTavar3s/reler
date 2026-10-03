import React, { useState, useMemo } from 'react';
import { LayoutGrid, List, BookX, Plus, Sparkles } from 'lucide-react';
import BookCard from './BookCard';
import { useApp } from '../context/AppContext';

export default function BookGrid({ onFilterCountChange }) {
  const {
    books,
    searchQuery,
    selectedCategory,
    selectedCondition,
    selectedLocation,
    maxDistance,
    sortBy,
    onlyAvailable,
    clearFilters,
    setIsBookFormOpen,
    setBookToEdit
  } = useApp();

  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Filtragem e Ordenação Reativa
  const filteredBooks = useMemo(() => {
    let result = [...books];

    // 1. Busca Textual
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          (b.isbn && b.isbn.replace(/[-\s]/g, '').includes(q.replace(/[-\s]/g, ''))) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          b.location.toLowerCase().includes(q)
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
      <div className="flex items-center justify-between mb-6">
        <div className="text-xs sm:text-sm font-semibold text-slate-500">
          Exibindo <span className="font-extrabold text-slate-800">{filteredBooks.length}</span> livros no catálogo
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Visualização em Grade"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'list' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Visualização em Lista"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid de Livros ou Empty State */}
      {filteredBooks.length > 0 ? (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6'
              : 'flex flex-col gap-4'
          }
        >
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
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
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center justify-center gap-1.5"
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
