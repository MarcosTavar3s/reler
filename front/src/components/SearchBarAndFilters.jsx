import React, { useState } from 'react';
import { Search, SlidersHorizontal, X, Check, BookOpen, MapPin, Monitor, Ruler, Feather, Rocket, Users, HeartPulse, Briefcase, PanelsTopLeft, Languages } from 'lucide-react';
import { CATEGORIES, CONDITIONS, MEETING_POINTS } from '../data/constants';
import { useApp } from '../context/AppContext';
import CategorySearch from './CategorySearch';
import { filterCategories } from '../utils/categories';

const categoryIcons = { 'Computação & TI': Monitor, 'Engenharia & Exatas': Ruler, 'Literatura Brasileira': Feather, 'Ficção Científica & Fantasia': Rocket, 'Ciências Humanas & Sociais': Users, 'Medicina & Saúde': HeartPulse, 'Negócios & Economia': Briefcase, 'HQ & Graphic Novels': PanelsTopLeft, 'Idiomas & Linguística': Languages };
function CategoryIcon({ category, ...props }) { const Icon = categoryIcons[category] || BookOpen; return <Icon {...props} />; }

export default function SearchBarAndFilters() {
  const {
    books,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedCondition,
    setSelectedCondition,
    selectedLocation,
    setSelectedLocation,
    maxDistance,
    setMaxDistance,
    sortBy,
    setSortBy,
    onlyAvailable,
    setOnlyAvailable,
    clearFilters,
    viewMode,
    setViewMode
  } = useApp();

  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  const matchingCategories = filterCategories(CATEGORIES.filter((category) => category !== 'Todos'), categoryQuery);
  const visibleCategories = ['Todos', ...new Set([
    ...(selectedCategory !== 'Todos' ? [selectedCategory] : []),
    ...matchingCategories,
  ])];

  // Calcula a contagem de livros por categoria
  const getCategoryCount = (category) => {
    if (category === 'Todos') return books.length;
    return books.filter((b) => b.category === category).length;
  };


  // Verifica se há filtros ativos além do padrão
  const hasActiveFilters = 
    searchQuery.trim() !== '' ||
    selectedCategory !== 'Todos' ||
    selectedCondition !== 'all' ||
    selectedLocation !== 'all' ||
    maxDistance < 10 ||
    sortBy !== 'recent' ||
    !onlyAvailable;

  return (
    <div className="discovery-search">
      
      {/* Barra de Busca Principal */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Buscar livros por título, autor ou ISBN"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Título, autor ou ISBN"
            className="w-full pl-12 pr-10 py-3.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-900 placeholder-slate-400 rounded-2xl border border-slate-200 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm font-medium outline-hidden"
          />
          {searchQuery && (
            <button
              aria-label="Limpar busca"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

                {/* Alternar Visualização do Mapa */}
        <button
          aria-label={viewMode === 'map' ? 'Fechar visualização do mapa' : 'Abrir visualização do mapa'}
          onClick={() => setViewMode(viewMode === 'map' ? 'grid' : 'map')}
          className={`flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-3.5 rounded-2xl border font-bold text-sm transition-all cursor-pointer ${
            viewMode === 'map'
              ? 'bg-brand-600 text-white border-brand-700 shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Ver mapa geográfico com distâncias"
        >
          <MapPin className={`w-4 h-4 ${viewMode === 'map' ? 'text-white' : 'text-brand-600'}`} />
          <span className="hidden sm:inline">{viewMode === 'map' ? 'Ver Grade' : 'Mapa'}</span>
        </button>

        {/* Botão para Filtros Avançados */}
        <button
          aria-label={isAdvancedOpen ? 'Fechar filtros' : 'Filtrar e ordenar'}
          aria-expanded={isAdvancedOpen}
          aria-controls="advanced-filters"
          onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
          className={`flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border font-bold text-sm transition-all cursor-pointer ${
            isAdvancedOpen || hasActiveFilters
              ? 'bg-brand-50 text-brand-700 border-brand-200 shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-brand-600" />
          <span className="hidden sm:inline">{isAdvancedOpen ? 'Fechar filtros' : 'Filtros'}</span>
          {(selectedCondition !== 'all' || selectedLocation !== 'all' || maxDistance < 10) && (
            <span className="w-2 h-2 rounded-full bg-brand-600"></span>
          )}
        </button>
      </div>

      {/* Busca e seleção de categorias */}
      <div className="mt-3 sm:mt-4">
        <div className="flex flex-wrap items-end gap-3 mb-3">
          <div className="w-full sm:w-80">
            <CategorySearch value={categoryQuery} onChange={setCategoryQuery} />
          </div>
          <button type="button" aria-expanded={isCategoriesExpanded} aria-controls="category-options" onClick={() => { setIsCategoriesExpanded(!isCategoriesExpanded); setCategoryQuery(''); }} className="py-2.5 text-xs font-semibold text-brand-700 hover:text-brand-900 cursor-pointer">
            {isCategoriesExpanded ? 'Recolher categorias' : `Ver todas as ${CATEGORIES.length - 1} categorias`}
          </button>
        </div>
        <div id="category-options" role="group" aria-label="Categorias de livros" className={`flex gap-2 pb-1 ${isCategoriesExpanded || categoryQuery.trim() ? 'flex-wrap max-h-64 overflow-y-auto' : 'items-center overflow-x-auto no-scrollbar'}`}>
          {visibleCategories.map((category) => {
            const count = getCategoryCount(category);
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(category)}
                className={`flex items-center gap-1.5 max-w-full px-3.5 py-2 rounded-full text-left text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-100'
                    : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <CategoryIcon category={category} className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{category}</span>
                <span
                  className={`hidden sm:inline text-[11px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        {categoryQuery.trim() && <p role="status" className="mt-2 text-xs text-slate-500">{matchingCategories.length ? `${matchingCategories.length} ${matchingCategories.length === 1 ? 'categoria encontrada' : 'categorias encontradas'}.` : 'Nenhuma categoria encontrada. Tente outro termo.'}</p>}
      </div>

      {hasActiveFilters && <button onClick={() => { clearFilters(); setCategoryQuery(''); }} className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand-800"><X size={14} aria-hidden="true" />Limpar filtros</button>}

      {/* Painel Expansível de Filtros Avançados (RF03) */}
      {isAdvancedOpen && (
        <div id="advanced-filters" className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 animate-in fade-in slide-in-from-top-3">
          
          {/* 1. Estado de Conservação */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Estado de Conservação
            </label>
            <div className="space-y-1.5">
              <button
                onClick={() => setSelectedCondition('all')}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                  selectedCondition === 'all'
                    ? 'bg-brand-50 text-brand-700 font-bold border border-brand-100'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>Qualquer estado</span>
                {selectedCondition === 'all' && <Check className="w-3.5 h-3.5 text-brand-600" />}
              </button>
              {CONDITIONS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCondition(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    selectedCondition === c.id
                      ? 'bg-brand-50 text-brand-700 font-bold border border-brand-100'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{c.label}</span>
                  {selectedCondition === c.id && <Check className="w-3.5 h-3.5 text-brand-600" />}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Ponto de Encontro / Localização Aproximada */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ponto de Encontro / Campus
              </label>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className="text-[11px] font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3 h-3" />
                <span>Ver no mapa</span>
              </button>
            </div>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden cursor-pointer"
            >
              <option value="all">Todas as localizações</option>
              {MEETING_POINTS.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>

            <div className="mt-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Raio de Distância: {maxDistance} km
              </label>
              <input
                type="range"
                min="0.5"
                max="10"
                step="0.5"
                value={maxDistance}
                onChange={(e) => setMaxDistance(parseFloat(e.target.value))}
                className="w-full accent-brand-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0.5 km (No campus)</span>
                <span>10 km (Região)</span>
              </div>
            </div>
          </div>

          {/* 3. Ordenação */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Ordenar Resultados
            </label>
            <div className="space-y-1.5">
              {[
                { id: 'recent', label: 'Mais recentes primeiro' },
                { id: 'distance', label: 'Mais próximos de mim' },
                { id: 'reputation', label: 'Melhor reputação do leitor' },
                { id: 'title', label: 'Título (A - Z)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSortBy(opt.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    sortBy === opt.id
                      ? 'bg-brand-50 text-brand-700 font-bold border border-brand-100'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {sortBy === opt.id && <Check className="w-3.5 h-3.5 text-brand-600" />}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Disponibilidade e Ações */}
          <div className="flex flex-col justify-between">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Disponibilidade
              </label>
              <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-700">
                  Apenas disponíveis agora (ocultar trocados/em negociação)
                </span>
              </label>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={clearFilters}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Resetar todos
              </button>
              <button
                onClick={() => setIsAdvancedOpen(false)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
