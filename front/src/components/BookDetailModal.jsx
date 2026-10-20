import React from 'react';
import { 
  X, 
  MapPin, 
  Star, 
  ArrowRightLeft, 
  ShieldCheck, 
  Edit3,
  UserCheck
} from 'lucide-react';
import { CONDITIONS } from '../data/constants';
import { formatDistanceWithLabel } from '../utils/geo';
import LocationsMap from './LocationsMap';
import PublicProfileModal from './PublicProfileModal';
import { useApp } from '../context/AppContext';
import relerSimbolo from '../assets/REler-simbolo.svg';

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80';

export default function BookDetailModal() {
  const { 
    selectedBookForDetail, 
    setSelectedBookForDetail, 
    setSelectedBookForSwap, 
    setBookToEdit, 
    setIsBookFormOpen,
    user 
  } = useApp();

  const [showLocationMap, setShowLocationMap] = React.useState(false);
  const [isPublicProfileOpen, setIsPublicProfileOpen] = React.useState(false);

  React.useEffect(() => {
    setShowLocationMap(false);
    setIsPublicProfileOpen(false);
  }, [selectedBookForDetail?.id]);

  if (!selectedBookForDetail) return null;

  const book = selectedBookForDetail;
  const isOwner = Boolean(user && book.ownerId === (user.id || user.uid));

  const conditionConfig = CONDITIONS.find((c) => c.id === book.condition) || {
    label: book.condition,
    description: 'Estado conservado pelo leitor',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const handleProposeSwap = () => {
    setSelectedBookForDetail(null);
    setSelectedBookForSwap(book);
  };

  const handleEdit = () => {
    setSelectedBookForDetail(null);
    setBookToEdit(book);
    setIsBookFormOpen(true);
  };

  return (
    <div className="mobile-modal fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in">
      <div role="dialog" aria-modal="true" aria-label={`Detalhes de ${book.title}`} className="bg-white rounded-3xl max-w-3xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90dvh]">
        
        {/* Barra Superior */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ficha Técnica do Exemplar</span>
            {isOwner && (
              <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-extrabold">
                Seu Livro
              </span>
            )}
          </div>
          <button
            onClick={() => setSelectedBookForDetail(null)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo com Scroll */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          <div className="flex flex-col md:flex-row gap-6 sm:gap-8">
            
            {/* Coluna da Capa */}
            <div className="w-full md:w-56 shrink-0 flex flex-col items-center">
              <div className="relative aspect-[3/4] w-48 md:w-full rounded-2xl overflow-hidden shadow-xl border border-slate-200/80 bg-slate-100">
                <img
                  src={book.coverUrl || DEFAULT_COVER}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Badges de Conservação */}
              <div className="w-full mt-4 space-y-2">
                <div className={`p-3 rounded-2xl border text-center ${conditionConfig.badgeColor}`}>
                  <div className="text-xs font-extrabold">{conditionConfig.label}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">{conditionConfig.description}</div>
                </div>
              </div>
            </div>

            {/* Coluna de Informações Detalhadas */}
            <div className="flex-1 space-y-5">
              <div>
                <span className="inline-block px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-xs mb-2">
                  {book.category}
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                  {book.title}
                </h1>
                <p className="text-sm font-semibold text-slate-500 mt-1">
                  por <strong className="text-slate-700">{book.author}</strong>
                </p>
              </div>

              {/* Notas do Proprietário sobre o Estado Físico */}
              {book.conditionNotes && (
                <div className="bg-accent-50/70 border border-accent-200/80 p-3.5 rounded-2xl text-xs text-accent-900">
                  <div className="font-bold flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-4 h-4 text-accent-600" />
                    <span>Observações do Leitor sobre a Conservação:</span>
                  </div>
                  <p className="leading-relaxed">{book.conditionNotes}</p>
                </div>
              )}

              {/* Tabela de Especificações do Livro */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block font-medium">Editora</span>
                  <span className="font-bold text-slate-800">{book.publisher || 'Não informada'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Ano de Edição</span>
                  <span className="font-bold text-slate-800">{book.year || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Nº de Páginas</span>
                  <span className="font-bold text-slate-800">{book.pages ? `${book.pages} pág.` : 'N/A'}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block font-medium">ISBN</span>
                  <span className="font-bold text-slate-800 font-mono text-[11px]">{book.isbn || 'Cadastrado sem ISBN'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Distância</span>
                  <span className="font-bold text-brand-600">{formatDistanceWithLabel(book.distanceKm)}</span>
                </div>
              </div>

              {/* Sinopse / Descrição */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Sinopse & Conteúdo
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-white">
                  {book.description || 'Nenhuma descrição detalhada informada pelo cadastrador.'}
                </p>
              </div>

              {showLocationMap && (
                <div className="rounded-2xl overflow-hidden border border-slate-200">
                  <LocationsMap initialFocusLocation={book.location} compact={true} showCatalogFilter={false} />
                </div>
              )}

              {/* Card Disponibilizado por / Dono do Livro */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={book.ownerAvatar || relerSimbolo}
                    alt={book.ownerName}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-brand-500/20"
                  />
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      Disponibilizado por
                    </span>
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <span>{isOwner ? 'Você (Proprietário)' : book.ownerName}</span>
                      <span className="flex items-center text-accent-500 text-xs font-extrabold">
                        <Star className="w-3.5 h-3.5 fill-accent-400 text-accent-400 ml-0.5" />
                        {book.ownerReputation}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-brand-600" />
                      <span>{book.location}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowLocationMap((p) => !p)}
                        className="text-[11px] font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>{showLocationMap ? 'Ocultar mapa' : 'Ver ponto no mapa'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsPublicProfileOpen(true)}
                        className="text-[11px] font-bold text-brand-700 hover:text-brand-900 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                        <span>Ver perfil e avaliações</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-right hidden sm:block">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Ponto Sugerido</span>
                  <span className="text-xs font-semibold text-slate-700">Presencial / Seguro</span>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Rodapé com Botões de Ação */}
        <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            {book.status === 'disponivel' ? (
              <span className="text-brand-700 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                Disponível para solicitação
              </span>
            ) : (
              <span className="text-accent-700 font-bold">
                Exemplar atualmente em negociação
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedBookForDetail(null)}
              className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-700 transition-colors cursor-pointer"
            >
              Fechar
            </button>

            {isOwner ? (
              <button
                onClick={handleEdit}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-slate-300"
              >
                <Edit3 className="w-4 h-4" />
                <span>Editar Meu Livro</span>
              </button>
            ) : (
              <button
                disabled={book.status !== 'disponivel'}
                onClick={handleProposeSwap}
                className={`px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                  book.status === 'disponivel'
                    ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-200 active:scale-95'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Trocar ou receber doação</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {isPublicProfileOpen && (
        <PublicProfileModal
          userId={book.ownerId}
          initialOwnerSummary={{
            id: book.ownerId,
            uid: book.ownerId,
            name: book.ownerName,
            displayName: book.ownerName,
            avatar: book.ownerAvatar,
            photoURL: book.ownerAvatar,
            reputation: book.ownerReputation,
            ratingCount: book.ownerRatingCount,
            preferredLocation: book.location,
          }}
          onClose={() => setIsPublicProfileOpen(false)}
        />
      )}
    </div>
  );
}
