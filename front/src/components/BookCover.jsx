import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

const palettes = ['#145b59', '#ab5738', '#394f78', '#7b5a79', '#627342'];

export default function BookCover({ book, className = '', eager = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const title = book?.title || '';
  const color = palettes[[...title].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % palettes.length];
  if (book?.coverUrl && failedUrl !== book.coverUrl) {
    return <img src={book.coverUrl} alt={`Capa de ${title}`} loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailedUrl(book.coverUrl)} className={`book-cover-image ${className}`} />;
  }
  return <div className={`book-cover-placeholder ${className}`} style={{ '--cover-color': color }}
    role="img" aria-label={title ? `${title}, capa não disponível` : 'Ilustração de livro'}>
    <span className="cover-edition">REler · biblioteca viva</span>
    <BookOpen className="cover-symbol" aria-hidden="true" />
    <span className="cover-title">{title || 'Uma nova história'}</span>
    {book?.author && <span className="cover-author">{book.author}</span>}
    <span className="cover-note">{title ? 'Capa não disponível' : 'Compartilhe leituras'}</span>
  </div>;
}
