import React, { useState } from 'react';
import { 
  Search, 
  SlidersHorizontal, 
  X, 
  MapPin, 
  Sparkles, 
  Check, 
  ArrowUpDown,
  BookOpen,
  Filter
} from 'lucide-react';
import { CATEGORIES, CONDITIONS, MEETING_POINTS } from '../data/mockData';
import { useApp } from '../context/AppContext';

export default function SearchBarAndFilters({ totalResults }) {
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
    clearFilters
  } = useApp();

  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  // Calcula a contagem de livros por categoria
  const getCategoryCount = (category) => {
    if (category === 'Todos') return books.length;
    return books.filter((b) => b.category === category).length;
  };

  const quickSearchTags = ['Cálculo', 'Clean Code', 'Algoritmos', 'Torto Arado', 'Ficção Científica', 'BCZM'];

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
    <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-xs border border-slate-200/80 mb-8 transition-all">
      
      {/* Título da Seção & Descrição */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Explorar Acervo da Comunidade</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">
              RF03
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Descubra livros físicos disponíveis para troca direta 1:1 na UFRN e proximidades
          </p>
        </div>

        {/* Contador e Limpar Filtros */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <span className="text-xs sm:text-sm font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            {totalResults} {totalResults === 1 ? 'livro encontrado' : 'livros encontrados'}
          </span>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de Busca Principal */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, autor, palavras-chave ou ISBN (ex: Cálculo, Clean Code, 978857...)"
            className="w-full pl-12 pr-10 py-3.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-900 placeholder-slate-400 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all text-sm font-medium outline-hidden"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Botão para Filtros Avançados */}
        <button
          onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
          className={`flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border font-bold text-sm transition-all cursor-pointer ${
            isAdvancedOpen || hasActiveFilters
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          <span>Filtros Avançados</span>
          {(selectedCondition !== 'all' || selectedLocation !== 'all' || maxDistance < 10) && (
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
          )}
        </button>
      </div>

      {/* Sugestões Rápidas de Busca */}
      <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          Buscas comuns:
        </span>
        {quickSearchTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setSearchQuery(tag)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition-colors shrink-0 font-medium cursor-pointer"
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Carrossel de Categorias / Gêneros com Contadores */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((category) => {
            const count = getCategoryCount(category);
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                    : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Painel Expansível de Filtros Avançados (RF03) */}
      {isAdvancedOpen && (
        <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 animate-in fade-in slide-in-from-top-3">
          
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
                    ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>Qualquer estado</span>
                {selectedCondition === 'all' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
              </button>
              {CONDITIONS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCondition(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    selectedCondition === c.id
                      ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{c.label}</span>
                  {selectedCondition === c.id && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Ponto de Encontro / Localização Aproximada */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Ponto de Encontro / Campus
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-hidden cursor-pointer"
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
                className="w-full accent-indigo-600 cursor-pointer"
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
                      ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {sortBy === opt.id && <Check className="w-3.5 h-3.5 text-indigo-600" />}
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
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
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
