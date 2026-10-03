import React, { useState } from 'react';
import { 
  Library, 
  Plus, 
  Edit3, 
  Trash2, 
  PauseCircle, 
  PlayCircle, 
  Eye, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Leaf, 
  Coins, 
  MapPin, 
  BookOpen, 
  AlertTriangle 
} from 'lucide-react';
import { CONDITIONS } from '../data/mockData';
import { useApp } from '../context/AppContext';

export default function MyCollection() {
  const { 
    user, 
    myBooks, 
    myAvailableBooks, 
    myNegotiatingBooks, 
    myCompletedBooks, 
    setIsBookFormOpen, 
    setBookToEdit, 
    deleteBook, 
    toggleBookAvailability,
    setSelectedBookForDetail
  } = useApp();

  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'disponivel', 'em_negociacao', 'trocado'
  const [bookToDelete, setBookToDelete] = useState(null);

  const handleOpenAdd = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };

  const handleOpenEdit = (book) => {
    setBookToEdit(book);
    setIsBookFormOpen(true);
  };

  const confirmDelete = () => {
    if (bookToDelete) {
      deleteBook(bookToDelete.id);
      setBookToDelete(null);
    }
  };

  // Filtragem dos livros da estante
  const displayedBooks = myBooks.filter((book) => {
    if (activeFilter === 'all') return true;
    return book.status === activeFilter;
  });

  // Cálculo de Métricas de Economia Circular (Seções 8 e 9 do PDF)
  const estimatedSavings = myCompletedBooks.length * 68; // média de R$ 68 por livro novo
  const carbonAvoidedKg = (myCompletedBooks.length * 1.8).toFixed(1); // ~1.8kg CO2 por livro impresso + frete evitado

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Cabeçalho da Gestão de Acervo */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        {/* Efeito decorativo de fundo */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-indigo-500/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-indigo-500/30 text-indigo-300 text-xs font-extrabold uppercase tracking-wider rounded-full border border-indigo-400/20">
                RF02 • Gestão de Acervo Pessoal
              </span>
              <span className="px-3 py-1 bg-amber-500/20 text-amber-300 text-xs font-bold rounded-full border border-amber-400/30 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Estante Virtual Ativa
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Minha Estante & Acervo
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-2 leading-relaxed">
              Gerencie seus livros físicos disponíveis para permuta 1:1 na comunidade. Cada livro cadastrado gera créditos e amplia o ecossistema de leitura compartilhada.
            </p>
          </div>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2.5 px-6 py-3.5 bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Cadastrar Novo Livro</span>
          </button>
        </div>

        {/* Estatísticas do Acervo e Economia Circular (RF02, Seção 8 e 9 do PDF) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-8 border-t border-slate-800">
          <div className="bg-slate-800/60 backdrop-blur-md p-4 rounded-2xl border border-slate-700/60">
            <div className="text-xs font-medium text-slate-400 mb-1">Total no Acervo</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white">{myBooks.length}</div>
            <div className="text-[11px] text-slate-400 mt-1">exemplares registrados</div>
          </div>

          <div className="bg-emerald-950/40 backdrop-blur-md p-4 rounded-2xl border border-emerald-500/30">
            <div className="text-xs font-medium text-emerald-300 mb-1">Disponíveis p/ Troca</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">{myAvailableBooks.length}</div>
            <div className="text-[11px] text-emerald-300/80 mt-1">visíveis na busca</div>
          </div>

          <div className="bg-amber-950/40 backdrop-blur-md p-4 rounded-2xl border border-amber-500/30">
            <div className="text-xs font-medium text-amber-300 mb-1">Em Negociação</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-400">{myNegotiatingBooks.length}</div>
            <div className="text-[11px] text-amber-300/80 mt-1">propostas em análise</div>
          </div>

          <div className="bg-blue-950/40 backdrop-blur-md p-4 rounded-2xl border border-blue-500/30">
            <div className="text-xs font-medium text-blue-300 mb-1">Economia Gerada</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-blue-400">R$ {estimatedSavings}</div>
            <div className="text-[11px] text-blue-300/80 mt-1 flex items-center gap-1">
              <Leaf className="w-3 h-3 text-emerald-400" />
              <span>{carbonAvoidedKg} kg CO₂ poupados</span>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Filtro da Própria Estante */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-xs border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'all', label: 'Todos os Meus Livros', count: myBooks.length },
            { id: 'disponivel', label: 'Disponíveis', count: myAvailableBooks.length },
            { id: 'em_negociacao', label: 'Em Negociação', count: myNegotiatingBooks.length },
            { id: 'trocado', label: 'Histórico de Trocados', count: myCompletedBooks.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all shrink-0 cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                  activeFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 font-medium self-end sm:self-center">
          Ponto de troca usual: <strong className="text-slate-700">{user.preferredLocation.split('-')[1]?.trim() || 'UFRN'}</strong>
        </div>
      </div>

      {/* Lista de Livros do Acervo Pessoal */}
      {displayedBooks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedBooks.map((book) => {
            const conditionConfig = CONDITIONS.find((c) => c.id === book.condition) || {
              label: book.condition,
              badgeColor: 'bg-slate-100 text-slate-700',
            };

            const isPaused = book.status === 'pausado';
            const isNegotiating = book.status === 'em_negociacao';
            const isSwapped = book.status === 'trocado';

            return (
              <div
                key={book.id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div>
                  {/* Topo: Capa + Dados Básicos */}
                  <div className="flex gap-4">
                    {/* Miniatura da Capa */}
                    <div className="w-24 h-32 shrink-0 bg-slate-100 rounded-xl overflow-hidden relative shadow-sm border border-slate-200">
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="w-full h-full object-cover"
                      />
                      {isSwapped && (
                        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        </div>
                      )}
                    </div>

                    {/* Informações */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${conditionConfig.badgeColor}`}
                        >
                          {conditionConfig.label}
                        </span>
                        
                        {isPaused ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            Pausado
                          </span>
                        ) : isNegotiating ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                            Em Negociação
                          </span>
                        ) : isSwapped ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                            Trocado
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                            Disponível
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-1">
                        {book.author}
                      </p>

                      <div className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{book.location.split('-')[1]?.trim() || book.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notas de Conservação */}
                  {book.conditionNotes && (
                    <div className="mt-3 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-600">
                      <span className="font-bold text-slate-700">Anotação: </span>
                      {book.conditionNotes}
                    </div>
                  )}

                  {/* Metadados Técnicos (ISBN, Páginas) */}
                  <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400 border-t border-slate-100 pt-2.5">
                    {book.isbn && <span>ISBN: {book.isbn}</span>}
                    {book.pages && <span>• {book.pages} páginas</span>}
                    {book.year && <span>• {book.year}</span>}
                  </div>
                </div>

                {/* Barra de Ações de Gestão de Acervo (RF02) */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                  <button
                    onClick={() => setSelectedBookForDetail(book)}
                    className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                    title="Ver Ficha Completa"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    {/* Botão Pausar / Reativar */}
                    {!isSwapped && (
                      <button
                        onClick={() => toggleBookAvailability(book.id)}
                        className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                        title={isPaused ? 'Reativar para trocas' : 'Pausar trocas deste livro'}
                      >
                        {isPaused ? (
                          <PlayCircle className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <PauseCircle className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    {/* Botão Editar Ficha */}
                    <button
                      onClick={() => handleOpenEdit(book)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {/* Botão Remover da Estante */}
                    <button
                      onClick={() => setBookToDelete(book)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Remover do Acervo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Library className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">
            Nenhum livro nesta categoria da estante
          </h3>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Cadastre seus livros pessoais para disponibilizá-los para troca e começar a acumular créditos de leitura.
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Meu Primeiro Livro</span>
          </button>
        </div>
      )}

      {/* Modal de Confirmação para Remoção de Livro */}
      {bookToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">
              Remover do acervo?
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              Você tem certeza que deseja remover <strong>"{bookToDelete.title}"</strong> da sua estante? O livro deixará de aparecer nas buscas da comunidade.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setBookToDelete(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-md shadow-rose-200 cursor-pointer"
              >
                Confirmar Remoção
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
