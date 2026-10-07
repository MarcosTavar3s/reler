import React, { useState, useEffect } from 'react';
import { 
  X, 
  ArrowRightLeft, 
  Zap, 
  MapPin, 
  Plus, 
  AlertCircle, 
  Check, 
  MessageSquare,
  ShieldCheck 
} from 'lucide-react';
import { MEETING_POINTS } from '../data/constants';
import { useApp } from '../context/AppContext';

export default function SwapProposalModal() {
  const { 
    selectedBookForSwap, 
    setSelectedBookForSwap, 
    myAvailableBooks, 
    user, 
    proposeSwap, 
    setIsBookFormOpen,
    setActiveTab
  } = useApp();

  const [selectedOfferedBookId, setSelectedOfferedBookId] = useState(
    myAvailableBooks.length > 0 ? myAvailableBooks[0].id : ''
  );
  const [meetingPoint, setMeetingPoint] = useState(
    selectedBookForSwap ? selectedBookForSwap.location : MEETING_POINTS[0]
  );
  const [message, setMessage] = useState(
    'Olá! Tenho muito interesse neste livro. Gostaria de propor uma troca 1:1 pelo meu exemplar. Podemos combinar o encontro!'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sincroniza o livro oferecido padrão e o local sugerido sempre que abrir o modal de proposta
  useEffect(() => {
    if (selectedBookForSwap) {
      if (
        myAvailableBooks.length > 0 &&
        (!selectedOfferedBookId || !myAvailableBooks.some((b) => b.id === selectedOfferedBookId))
      ) {
        setSelectedOfferedBookId(myAvailableBooks[0].id);
      }
      setMeetingPoint(selectedBookForSwap.location || MEETING_POINTS[0]);
    }
  }, [selectedBookForSwap, myAvailableBooks, selectedOfferedBookId]);

  if (!selectedBookForSwap) return null;

  const requestedBook = selectedBookForSwap;
  const offeredBook = myAvailableBooks.find((b) => b.id === selectedOfferedBookId);
  const hasCredits = user.credits >= 1;
  const hasBooksToOffer = myAvailableBooks.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!offeredBook) {
      alert('Selecione um livro do seu acervo para oferecer na troca 1:1.');
      return;
    }
    if (isSubmitting) return;

    setIsSubmitting(true);
    const swap = await proposeSwap({
      requestedBook,
      offeredBook,
      meetingPoint,
      message,
    });
    setIsSubmitting(false);

    if (swap) {
      setSelectedBookForSwap(null);
      setActiveTab('swaps');
    }
  };

  const handleOpenAddBook = () => {
    setSelectedBookForSwap(null);
    setIsBookFormOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Cabeçalho */}
        <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-brand-500/30 text-brand-300 border border-brand-400/20 uppercase tracking-wider">
                RF04 • Permuta Direta 1:1
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-500/20 text-accent-300 border border-accent-400/30 flex items-center gap-1">
                <Zap className="w-3 h-3 text-accent-400" />
                Consome 1 Crédito
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Propor Troca Direta de Livros
            </h2>
          </div>

          <button
            onClick={() => setSelectedBookForSwap(null)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6">
          
          {/* Alerta de Créditos (RF04) */}
          <div className="bg-accent-50 border border-accent-200 p-3.5 rounded-2xl flex items-start gap-3 text-xs text-accent-900">
            <Zap className="w-4 h-4 text-accent-600 shrink-0 mt-0.5 fill-accent-400" />
            <div>
              <span className="font-bold">Mecânica de Créditos do Projeto: </span>
              Você possui atualmente <strong>{user.credits} créditos de troca</strong>. 1 crédito será reservado para esta solicitação 1:1. Caso a proposta não se concretize, o crédito é estornado imediatamente.
            </div>
          </div>

          {/* Comparativo Visual 1:1 (Livro Desejado ⇄ Livro Oferecido) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
            
            {/* Livro Desejado */}
            <div className="p-4 rounded-2xl border border-brand-200 bg-brand-50/40 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 block mb-2">
                  1. Livro Solicitado
                </span>
                <div className="flex gap-3">
                  <img
                    src={requestedBook.coverUrl}
                    alt={requestedBook.title}
                    className="w-14 h-20 object-cover rounded-lg shadow-xs shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                      {requestedBook.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5 line-clamp-1">
                      {requestedBook.author}
                    </p>
                    <p className="text-[10px] text-brand-700 font-semibold mt-1">
                      Dono(a): {requestedBook.ownerName}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Livro Oferecido */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-2">
                  2. Seu Livro em Contrapartida (1:1)
                </span>

                {hasBooksToOffer ? (
                  <div>
                    <select
                      value={selectedOfferedBookId}
                      onChange={(e) => setSelectedOfferedBookId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:border-brand-500 outline-hidden cursor-pointer mb-2"
                    >
                      {myAvailableBooks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.author})
                        </option>
                      ))}
                    </select>

                    {offeredBook && (
                      <div className="flex gap-3 mt-2">
                        <img
                          src={offeredBook.coverUrl}
                          alt={offeredBook.title}
                          className="w-14 h-20 object-cover rounded-lg shadow-xs shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                            {offeredBook.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 font-medium mt-0.5 line-clamp-1">
                            {offeredBook.author}
                          </p>
                          <span className="text-[10px] bg-brand-100 text-brand-800 px-1.5 py-0.5 rounded font-bold mt-1 inline-block">
                            Disponível na sua estante
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-rose-600 font-medium mb-2">
                      Você não tem livros disponíveis no seu acervo no momento.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenAddBook}
                      className="px-3 py-1.5 bg-brand-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 mx-auto cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Cadastrar Livro Agora</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Ícone de Troca Central */}
            <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 items-center justify-center text-brand-600">
              <ArrowRightLeft className="w-4 h-4" />
            </div>

          </div>

          {/* Seleção do Ponto de Encontro Físico (RF05) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Ponto de Encontro Físico Sugerido (RF05)
            </label>
            <select
              value={meetingPoint}
              onChange={(e) => setMeetingPoint(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:border-brand-500 outline-hidden cursor-pointer"
            >
              {MEETING_POINTS.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
              <span>Locais seguros e movimentados da universidade e cidade recomendados pela plataforma.</span>
            </p>
          </div>

          {/* Mensagem Inicial */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mensagem Inicial para o Leitor
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:border-brand-500 outline-hidden"
              placeholder="Escreva uma mensagem para combinar o melhor horário e local..."
            />
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSelectedBookForSwap(null)}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!hasCredits || !hasBooksToOffer}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white rounded-xl text-xs sm:text-sm font-extrabold shadow-md shadow-brand-200 transition-all cursor-pointer flex items-center gap-2"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Confirmar & Enviar Proposta (1 ⚡)</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
