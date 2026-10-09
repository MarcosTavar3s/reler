import React from 'react';
import { MapPin, Star, ArrowUpRight, Pencil, ArrowRightLeft } from 'lucide-react';
import { CONDITIONS } from '../data/constants';
import { formatDistanceWithLabel } from '../utils/geo';
import { useApp } from '../context/AppContext';
import BookCover from './BookCover';
import relerSimbolo from '../assets/REler-simbolo.svg';

const conditionLabels = { novo: 'Novo', seminovo: 'Seminovo', bom: 'Bom estado', marcas: 'Com marcas' };

export default function BookCard({ book, viewMode = 'grid' }) {
  const { user, setSelectedBookForDetail, setSelectedBookForSwap, setBookToEdit, setIsBookFormOpen } = useApp();
  const isOwner = book.ownerId === user.id;
  const available = book.status === 'disponivel';
  const condition = CONDITIONS.find(c => c.id === book.condition);
  const open = () => setSelectedBookForDetail(book);
  const act = e => {
    e.stopPropagation();
    if (isOwner) { setBookToEdit(book); setIsBookFormOpen(true); }
    else setSelectedBookForSwap(book);
  };
  return <article className={`catalog-card ${viewMode === 'list' ? 'catalog-card-list' : ''}`}>
    <button onClick={open} className="catalog-cover" aria-label={`Ver detalhes de ${book.title}`}>
      <BookCover book={book} />
      <span className={`catalog-condition ${condition?.badgeColor || 'bg-slate-100 text-slate-700'}`}>
        {conditionLabels[book.condition] || condition?.label || book.condition}
      </span>
      {!available && <span className="catalog-unavailable">{book.status === 'em_negociacao' ? 'Em negociação' : book.status === 'trocado' ? 'Trocado' : 'Pausado'}</span>}
      <span className="catalog-cover-link" aria-hidden="true"><ArrowUpRight size={18} /></span>
    </button>
    <div className="catalog-card-content">
      <div>
        <button onClick={open} className="catalog-title-button"><h3>{book.title}</h3></button>
        <p className="catalog-author">{book.author}</p>
        <div className="catalog-location" title={book.location}><MapPin size={13} aria-hidden="true" />
          <span>{Number.isFinite(book.distanceKm) ? `${book.distanceKm} km de você` : book.location?.split('-')[1]?.trim() || book.location}</span>
        </div>
      </div>
      <div className="catalog-card-bottom">
        <div className="catalog-reader" title={isOwner ? 'Seu livro' : book.ownerName}>
          <img src={book.ownerAvatar || relerSimbolo} alt="" />
          <span className="catalog-reader-name">{isOwner ? 'Seu livro' : book.ownerName}</span>
          {!isOwner && book.ownerRatingCount > 0 && <span className="catalog-rating"><Star size={12} aria-hidden="true" />{book.ownerReputation}</span>}
        </div>
        <button onClick={act} disabled={!isOwner && !available} className={`catalog-action ${isOwner ? 'catalog-action-edit' : ''}`}
          aria-label={isOwner ? `Editar ${book.title}` : `Solicitar ${book.title}`}>
          {isOwner ? <Pencil size={14} aria-hidden="true" /> : <ArrowRightLeft size={14} aria-hidden="true" />}
          {isOwner ? 'Editar' : book.exchangePreference === 'doacao' ? 'Receber' : 'Quero ler'}
        </button>
      </div>
    </div>
  </article>;
}
