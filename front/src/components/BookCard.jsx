import React from 'react';
import { MapPin, Star, ArrowRightLeft, Eye, ShieldCheck, Clock } from 'lucide-react';
import { CONDITIONS } from '../data/constants';
import { useApp } from '../context/AppContext';
import relerSimbolo from '../assets/REler-simbolo.svg';

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80';

export default function BookCard({ book, viewMode = 'grid' }) {
  const { user, setSelectedBookForDetail, setSelectedBookForSwap, setBookToEdit, setIsBookFormOpen } = useApp();

  const isOwner = book.ownerId === user.id;

  const conditionConfig = CONDITIONS.find((c) => c.id === book.condition) || {
    label: book.condition,
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const handleCardClick = () => {
    setSelectedBookForDetail(book);
  };

  const handleSwapClick = (e) => {
    e.stopPropagation();
    setSelectedBookForSwap(book);
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    setBookToEdit(book);
    setIsBookFormOpen(true);
  };

  // Layout Horizontal para Modo de Visualização em Lista
  if (viewMode === 'list') {
    return (
      <div
        onClick={handleCardClick}
        className="group bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-brand-200 transition-all duration-300 flex flex-col sm:flex-row overflow-hidden cursor-pointer relative transform hover:-translate-y-0.5"
      >
        {/* Imagem da Capa e Badges (Lateral fixa com tamanho controlado) */}
        <div className="relative w-full sm:w-48 md:w-56 h-60 sm:h-auto sm:min-h-[220px] bg-slate-100 overflow-hidden flex items-center justify-center p-3 sm:p-4 shrink-0">
          {/* Fundo suave com efeito de desfoque */}
          <img
            src={book.coverUrl || DEFAULT_COVER}
            alt={book.title}
            className="absolute inset-0 w-full h-full object-cover blur-lg opacity-25 scale-110"
          />

          {/* Capa Principal com efeito de livro físico */}
          <div className="relative z-10 w-full h-full max-h-[190px] flex items-center justify-center">
            <img
              src={book.coverUrl || DEFAULT_COVER}
              alt={book.title}
              className="w-auto h-full max-h-full object-contain rounded-md shadow-md group-hover:scale-105 transition-transform duration-300 ring-1 ring-black/5"
              loading="lazy"
            />
          </div>

          {/* Badges Flutuantes */}
          <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 items-start">
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shadow-xs backdrop-blur-md ${conditionConfig.badgeColor}`}
            >
              {conditionConfig.label}
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/80 text-white backdrop-blur-md">
              {book.category}
            </span>
          </div>

          {/* Status de Disponibilidade */}
          {book.status !== 'disponivel' && (
            <div className="absolute inset-0 z-25 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4">
              <span className="px-3 py-1.5 rounded-xl bg-accent-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-lg">
                {book.status === 'em_negociacao' ? 'Em Negociação' : book.status === 'trocado' ? 'Trocado' : 'Pausado'}
              </span>
            </div>
          )}
        </div>

        {/* Conteúdo do Card em Linha */}
        <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                {/* Título e Autor */}
                <h3 className="font-extrabold text-slate-900 text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-brand-600 transition-colors">
                  {book.title}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1 line-clamp-1">
                  por <strong className="text-slate-700">{book.author}</strong>
                </p>
              </div>

              {/* Distância */}
              <div className="flex items-center gap-2 shrink-0 self-start">
                <span className="px-2.5 py-1 rounded-xl bg-brand-50 border border-brand-200/60 text-brand-700 font-extrabold text-xs">
                  {book.distanceKm} km
                </span>
              </div>
            </div>

            {/* Anotação sobre o Estado Físico ou Sinopse */}
            {book.conditionNotes ? (
              <p className="text-xs text-slate-600 mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 line-clamp-2">
                <span className="font-bold text-slate-700">Estado: </span>
                {book.conditionNotes}
              </p>
            ) : book.description ? (
              <p className="text-xs text-slate-500 mt-2.5 line-clamp-2 leading-relaxed">
                {book.description}
              </p>
            ) : null}

            {/* Ponto de Encontro */}
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600 font-medium">
              <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
              <span className="truncate">{book.location}</span>
            </div>
          </div>

          {/* Rodapé do Card: Dono + Ação */}
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
            {/* Informações do Dono */}
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={book.ownerAvatar || relerSimbolo}
                alt={book.ownerName}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1.5">
                  <span className="truncate">{isOwner ? 'Você' : book.ownerName}</span>
                  {isOwner && (
                    <span className="text-[9px] bg-brand-50 text-brand-700 px-1.5 py-0.2 rounded font-bold">Seu</span>
                  )}
                </div>
                <div className="flex items-center text-[11px] text-accent-500 font-bold">
                  <Star className="w-3 h-3 fill-accent-400 text-accent-400 mr-1" />
                  <span>{book.ownerRatingCount ? book.ownerReputation + ' (' + book.ownerRatingCount + ')' : 'Sem avaliações'}</span>
                </div>
              </div>
            </div>

            {/* Botão de Ação */}
            {isOwner ? (
              <button
                onClick={handleEditClick}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors shrink-0 cursor-pointer"
              >
                Editar
              </button>
            ) : (
              <button
                disabled={book.status !== 'disponivel'}
                onClick={handleSwapClick}
                className={`flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shrink-0 cursor-pointer ${
                  book.status === 'disponivel'
                    ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-xs shadow-brand-200 active:scale-95'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Solicitar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Layout em Grade (Padrão)
  return (
    <div
      onClick={handleCardClick}
      className="group bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-brand-200 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer relative transform hover:-translate-y-1"
    >
      {/* Imagem da Capa e Badges */}
      <div className="relative aspect-[3/4] w-full bg-slate-100 overflow-hidden flex items-center justify-center p-3 sm:p-4">
        {/* Fundo suave com efeito de desfoque */}
        <img
          src={book.coverUrl || DEFAULT_COVER}
          alt={book.title}
          className="absolute inset-0 w-full h-full object-cover blur-lg opacity-25 scale-110"
        />

        {/* Capa Principal com efeito de livro físico */}
        <div className="relative z-10 w-full h-full max-h-[260px] sm:max-h-[300px] flex items-center justify-center">
          <img
            src={book.coverUrl || DEFAULT_COVER}
            alt={book.title}
            className="w-auto h-full max-h-full object-contain rounded-md shadow-lg group-hover:scale-105 transition-transform duration-300 ring-1 ring-black/5"
            loading="lazy"
          />
        </div>

        {/* Badges Flutuantes */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 items-start">
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shadow-xs backdrop-blur-md ${conditionConfig.badgeColor}`}
          >
            {conditionConfig.label}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/80 text-white backdrop-blur-md">
            {book.category}
          </span>
        </div>

        {/* Status de Disponibilidade (se não estiver disponível) */}
        {book.status !== 'disponivel' && (
          <div className="absolute inset-0 z-25 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4">
            <span className="px-3 py-1.5 rounded-xl bg-accent-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-lg">
              {book.status === 'em_negociacao' ? 'Em Negociação' : book.status === 'trocado' ? 'Trocado' : 'Pausado'}
            </span>
          </div>
        )}

        {/* Distância e Localização */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between text-xs text-slate-800">
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-md shadow-xs font-semibold text-[11px] text-slate-700 truncate max-w-[70%]">
            <MapPin className="w-3 h-3 text-brand-600 shrink-0" />
            <span className="truncate">{book.location.split('-')[1]?.trim() || book.location}</span>
          </span>
          <span className="px-2 py-1 rounded-lg bg-white/90 backdrop-blur-md shadow-xs font-bold text-[11px] text-brand-700 shrink-0">
            {book.distanceKm} km
          </span>
        </div>
      </div>

      {/* Conteúdo do Card */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Título e Autor */}
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-brand-600 transition-colors">
            {book.title}
          </h3>
          <p className="text-xs font-semibold text-slate-500 mt-1 line-clamp-1">
            {book.author}
          </p>

          {/* Anotação sobre o Estado Físico */}
          {book.conditionNotes && (
            <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-2 rounded-xl border border-slate-100 line-clamp-2">
              <span className="font-semibold text-slate-700">Estado: </span>
              {book.conditionNotes}
            </p>
          )}
        </div>

        {/* Rodapé do Card: Dono + Ação */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          {/* Informações do Dono */}
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={book.ownerAvatar || relerSimbolo}
              alt={book.ownerName}
              className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1">
                <span className="truncate">{isOwner ? 'Você' : book.ownerName}</span>
                {isOwner && (
                  <span className="text-[9px] bg-brand-50 text-brand-700 px-1 rounded font-bold">Seu</span>
                )}
              </div>
              <div className="flex items-center text-[10px] text-accent-500 font-bold">
                <Star className="w-2.5 h-2.5 fill-accent-400 text-accent-400 mr-0.5" />
                <span>{book.ownerReputation}</span>
              </div>
            </div>
          </div>

          {/* Botão de Ação */}
          {isOwner ? (
            <button
              onClick={handleEditClick}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors shrink-0 cursor-pointer"
            >
              Editar
            </button>
          ) : (
            <button
              disabled={book.status !== 'disponivel'}
              onClick={handleSwapClick}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all shrink-0 cursor-pointer ${
                book.status === 'disponivel'
                  ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-xs shadow-brand-200 active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Trocar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
