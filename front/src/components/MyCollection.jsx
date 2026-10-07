import React, { useState } from 'react';
import { 
  Library, 
  Plus, 
  Edit3, 
  Trash2, 
  PauseCircle, 
  PlayCircle, 
  Eye, 
  CheckCircle2, 
  Clock, 
  Leaf, 
  Coins, 
  MapPin, 
  BookOpen, 
  AlertTriangle 
} from 'lucide-react';
import { CONDITIONS } from '../data/constants';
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
      
      {/* Visão geral da estante */}
      <section className="relative overflow-hidden rounded-2xl border border-brand-900 bg-gradient-to-br from-[#0c2f33] to-[#071d25] px-5 py-6 text-white shadow-[0_14px_34px_rgba(15,74,76,0.14)] sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute right-10 top-12 h-36 w-36 rounded-full border border-white/[0.06]" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-xl">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-brand-200">
              <Library className="h-4 w-4" aria-hidden="true" />
              Sua coleção pessoal
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Minha estante</h1>
            <p className="mt-2 text-sm leading-6 text-brand-100 sm:text-base">
              Organize seus livros, acompanhe as trocas e deixe disponíveis os títulos que quer compartilhar.
            </p>
          </div>

          <button
            onClick={handleOpenAdd}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-950 shadow-sm transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Adicionar livro
          </button>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-brand-100"><BookOpen className="h-3.5 w-3.5" aria-hidden="true" />Na estante</div>
            <div className="mt-2 text-2xl font-bold text-white">{myBooks.length}</div>
            <div className="mt-0.5 text-[11px] text-brand-200/80">livros cadastrados</div>
          </div>

          <div className="rounded-xl border border-emerald-300/15 bg-emerald-400/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-100"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Disponíveis</div>
            <div className="mt-2 text-2xl font-bold text-emerald-300">{myAvailableBooks.length}</div>
            <div className="mt-0.5 text-[11px] text-emerald-100/70">aparecem na busca</div>
          </div>

          <div className="rounded-xl border border-sky-300/15 bg-sky-400/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-sky-100"><Clock className="h-3.5 w-3.5" aria-hidden="true" />Em andamento</div>
            <div className="mt-2 text-2xl font-bold text-sky-300">{myNegotiatingBooks.length}</div>
            <div className="mt-0.5 text-[11px] text-sky-100/70">trocas em conversa</div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-brand-100"><Coins className="h-3.5 w-3.5" aria-hidden="true" />Economia estimada</div>
            <div className="mt-2 text-2xl font-bold text-white">R$ {estimatedSavings}</div>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-brand-200/80"><Leaf className="h-3 w-3" aria-hidden="true" />{carbonAvoidedKg} kg de CO₂ evitados</div>
          </div>
        </div>
      </section>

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
                  ? 'bg-brand-600 text-white shadow-xs'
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
                          <CheckCircle2 className="w-6 h-6 text-brand-400" />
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
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-accent-100 text-accent-800">
                            Em Negociação
                          </span>
                        ) : isSwapped ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                            Trocado
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-100 text-brand-800">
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
                    className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors cursor-pointer"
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
                          <PlayCircle className="w-4 h-4 text-brand-600" />
                        ) : (
                          <PauseCircle className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    {/* Botão Editar Ficha */}
                    <button
                      onClick={() => handleOpenEdit(book)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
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
          <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-4">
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
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-100 transition-all cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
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
