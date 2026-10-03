import React, { useState } from 'react';
import { 
  ArrowRightLeft, 
  MessageSquare, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Send, 
  QrCode, 
  Star, 
  ShieldCheck, 
  Sparkles,
  X,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SwapsAndChat() {
  const { 
    swaps, 
    user, 
    acceptSwap, 
    cancelSwap, 
    completeSwap, 
    sendMessageInSwap 
  } = useApp();

  const [selectedSwapId, setSelectedSwapId] = useState(swaps.length > 0 ? swaps[0].id : null);
  const [chatInput, setChatInput] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('Troca excelente! Livro em ótimo estado e pontualidade no encontro.');

  const currentSwap = swaps.find((s) => s.id === selectedSwapId) || swaps[0];

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !currentSwap) return;
    sendMessageInSwap(currentSwap.id, chatInput);
    setChatInput('');
  };

  const handleCompleteSwap = () => {
    if (currentSwap) {
      completeSwap(currentSwap.id, rating, feedback);
      setShowQrModal(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Cabeçalho */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-extrabold px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100 uppercase tracking-wider">
                RF04 • RF05 • RF06
              </span>
              <span className="text-xs font-bold px-2.5 py-1 bg-amber-50 text-amber-800 rounded-full border border-amber-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Trocas 1:1 e Encontros
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Minhas Trocas & Chat de Agendamento
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Combine locais seguros da universidade, converse com outros leitores e conclua permutas presenciais.
            </p>
          </div>
        </div>
      </div>

      {swaps.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Coluna Esquerda: Lista de Trocas (4 colunas) */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Negociações Ativas ({swaps.length})
            </h3>

            <div className="space-y-2.5">
              {swaps.map((swap) => {
                const isSelected = currentSwap && currentSwap.id === swap.id;
                const statusConfigs = {
                  pendente: { label: 'Pendente', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
                  aceita: { label: 'Aceita • Combinando', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
                  concluida: { label: 'Concluída ✓', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                  recusada: { label: 'Cancelada', bg: 'bg-slate-100 text-slate-500 border-slate-200' },
                };
                const statusInfo = statusConfigs[swap.status] || statusConfigs.pendente;

                return (
                  <div
                    key={swap.id}
                    onClick={() => setSelectedSwapId(swap.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-100 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${statusInfo.bg}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {swap.type === 'recebida' ? 'Recebida' : 'Enviada'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <img
                        src={swap.requestedBook.coverUrl}
                        alt="Capa"
                        className="w-10 h-14 object-cover rounded-md shadow-2xs shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {swap.requestedBook.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate">
                          ⇄ com {swap.offeredBook.title}
                        </p>
                        <div className="text-[10px] text-indigo-700 font-semibold mt-1 truncate">
                          Com: {swap.otherUser.name}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Coluna Direita: Detalhes da Troca e Chat (8 colunas) */}
          {currentSwap && (
            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col h-[700px]">
              
              {/* Topo: Detalhes dos Livros e Ponto de Encontro */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/70">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <img
                      src={currentSwap.otherUser.avatar}
                      alt={currentSwap.otherUser.name}
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500/20"
                    />
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {currentSwap.otherUser.name}
                      </h3>
                      <div className="flex items-center text-xs text-amber-500 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 mr-1" />
                        <span>{currentSwap.otherUser.reputation} estrelas</span>
                      </div>
                    </div>
                  </div>

                  {/* Ações de Estado */}
                  <div className="flex items-center gap-2">
                    {currentSwap.status === 'pendente' && currentSwap.type === 'recebida' && (
                      <>
                        <button
                          onClick={() => cancelSwap(currentSwap.id)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Recusar
                        </button>
                        <button
                          onClick={() => acceptSwap(currentSwap.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Aceitar Troca
                        </button>
                      </>
                    )}

                    {currentSwap.status === 'aceita' && (
                      <button
                        onClick={() => setShowQrModal(true)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-200 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>Concluir Troca Presencial (RF06)</span>
                      </button>
                    )}

                    {currentSwap.status === 'concluida' && (
                      <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 text-xs font-extrabold rounded-xl flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Troca Finalizada com Sucesso!</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Resumo da Permuta 1:1 */}
                <div className="grid grid-cols-2 gap-3 bg-white p-3 rounded-2xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={currentSwap.requestedBook.coverUrl}
                      alt="Capa"
                      className="w-8 h-11 object-cover rounded shadow-2xs shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Livro 1</span>
                      <strong className="text-slate-800 block truncate">{currentSwap.requestedBook.title}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-l border-slate-100 pl-3">
                    <img
                      src={currentSwap.offeredBook.coverUrl}
                      alt="Capa"
                      className="w-8 h-11 object-cover rounded shadow-2xs shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Livro 2 (Contrapartida)</span>
                      <strong className="text-slate-800 block truncate">{currentSwap.offeredBook.title}</strong>
                    </div>
                  </div>
                </div>

                {/* Ponto de Encontro */}
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 font-medium">
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Ponto de Encontro: <strong className="text-slate-800">{currentSwap.meetingPoint}</strong></span>
                </div>
              </div>

              {/* Área de Mensagens do Chat (RF05) */}
              <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-slate-50/50">
                <div className="text-center my-2">
                  <span className="text-[11px] font-medium text-slate-400 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-2xs">
                    Início da conversa para alinhamento da troca presencial
                  </span>
                </div>

                {currentSwap.messages && currentSwap.messages.length > 0 ? (
                  currentSwap.messages.map((msg) => {
                    const isMe = msg.senderId === user.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] p-3.5 rounded-2xl text-xs sm:text-sm font-medium leading-relaxed ${
                            isMe
                              ? 'bg-indigo-600 text-white rounded-tr-none shadow-xs'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-2xs'
                          }`}
                        >
                          <div className={`text-[10px] font-bold mb-0.5 ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                            {msg.senderName}
                          </div>
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-slate-400 text-xs py-8">
                    Nenhuma mensagem enviada ainda. Envie uma mensagem abaixo para combinar o dia e horário!
                  </div>
                )}
              </div>

              {/* Caixa de Digitação de Mensagem */}
              <form onSubmit={handleSendMessage} className="p-3.5 bg-white border-t border-slate-100 flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Escreva uma mensagem sobre o ponto de encontro..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:border-indigo-500 outline-hidden"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline text-xs font-bold">Enviar</span>
                </button>
              </form>

            </div>
          )}

        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <ArrowRightLeft className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">
            Nenhuma troca no momento
          </h3>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Explore os livros da comunidade e proponha uma troca 1:1 utilizando seus créditos!
          </p>
        </div>
      )}

      {/* Modal de Conclusão Presencial e Avaliação (RF06) */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                RF06 • Confirmação & Reputação
              </span>
              <button
                onClick={() => setShowQrModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-lg font-extrabold text-slate-900 mb-1">
              Concluir Troca no Ponto de Encontro
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Mostre este código para o outro leitor ou escaneie no momento da entrega dos livros físicos:
            </p>

            {/* Simulação de QR Code de Validação Bilateral */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center mb-5">
              <div className="w-36 h-36 bg-white p-2.5 rounded-xl border border-slate-300 shadow-xs flex items-center justify-center">
                <QrCode className="w-full h-full text-slate-900" />
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-2 font-bold">
                CÓDIGO DE TROCA: LL-UFRN-{currentSwap.id.toUpperCase()}
              </span>
            </div>

            {/* Avaliação do Leitor */}
            <div className="space-y-3 mb-6">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Como foi a pontualidade e estado do livro recebido?
              </label>
              
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Comentário sobre a experiência (opcional)..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-hidden"
              />
            </div>

            <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-semibold mb-5 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Você terá seu <strong>+1 Crédito de Troca renovado</strong> imediatamente ao finalizar!</span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowQrModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleCompleteSwap}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-md shadow-emerald-200 cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirmar Conclusão da Troca</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
