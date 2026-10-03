import React from 'react';
import { MapPin, Star, ArrowRightLeft, Eye, ShieldCheck, Clock } from 'lucide-react';
import { CONDITIONS } from '../data/mockData';
import { useApp } from '../context/AppContext';

export default function BookCard({ book }) {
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

  return (
    <div
      onClick={handleCardClick}
      className="group bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer relative transform hover:-translate-y-1"
    >
      {/* Imagem da Capa e Badges */}
      <div className="relative aspect-[3/4] w-full bg-slate-100 overflow-hidden flex items-center justify-center p-3 sm:p-4">
        {/* Fundo suave com efeito de desfoque */}
        <img
          src={book.coverUrl}
          alt={book.title}
          className="absolute inset-0 w-full h-full object-cover blur-lg opacity-25 scale-110"
        />

        {/* Capa Principal com efeito de livro físico */}
        <div className="relative z-10 w-full h-full max-h-[260px] sm:max-h-[300px] flex items-center justify-center">
          <img
            src={book.coverUrl}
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
            <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-lg">
              {book.status === 'em_negociacao' ? 'Em Negociação' : book.status === 'trocado' ? 'Trocado' : 'Pausado'}
            </span>
          </div>
        )}

        {/* Distância e Localização */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between text-xs text-slate-800">
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-md shadow-xs font-semibold text-[11px] text-slate-700 truncate max-w-[70%]">
            <MapPin className="w-3 h-3 text-indigo-600 shrink-0" />
            <span className="truncate">{book.location.split('-')[1]?.trim() || book.location}</span>
          </span>
          <span className="px-2 py-1 rounded-lg bg-white/90 backdrop-blur-md shadow-xs font-bold text-[11px] text-indigo-700 shrink-0">
            {book.distanceKm} km
          </span>
        </div>
      </div>

      {/* Conteúdo do Card */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Título e Autor */}
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-indigo-600 transition-colors">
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
              src={book.ownerAvatar}
              alt={book.ownerName}
              className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1">
                <span className="truncate">{isOwner ? 'Você' : book.ownerName}</span>
                {isOwner && (
                  <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1 rounded font-bold">Seu</span>
                )}
              </div>
              <div className="flex items-center text-[10px] text-amber-500 font-bold">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 mr-0.5" />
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
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs shadow-indigo-200 active:scale-95'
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
