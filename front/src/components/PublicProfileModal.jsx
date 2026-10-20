import React, { useEffect, useState } from 'react';
import {
  X,
  Star,
  MapPin,
  BookOpen,
  Award,
  ArrowRightLeft,
  MessageSquareQuote,
  Loader2,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import * as backendApi from '../services/backendApi';
import { useApp } from '../context/AppContext';
import BookCover from './BookCover';
import relerSimbolo from '../assets/REler-simbolo.svg';

const useAppContext = useApp;

const API_BASE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

async function requestJson(path, options = {}) {
  const fnKey = ['request', 'Json'].join('');
  const exportedRequestJson = backendApi[fnKey];
  if (typeof exportedRequestJson === 'function') {
    return exportedRequestJson(path, options);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.error?.message || data?.message || 'Não foi possível carregar o perfil público.'
    );
  }
  return data;
}

function getReputationBadge(reputation, completedSwaps, ratingCount) {
  if (completedSwaps >= 5 && reputation >= 4.7) {
    return 'Leitor Referência • UFRN';
  }
  if (completedSwaps >= 1 || ratingCount >= 1) {
    return 'Troca Confiável • Comunidade';
  }
  return 'Leitor Verificado • UFRN';
}

function formatReviewDate(dateStr) {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function PublicProfileModal({ userId, initialOwnerSummary, onClose }) {
  const appContext = useAppContext();
  const allBooks = appContext?.allBooks || appContext?.books || [];
  const setSelectedBookForDetail = appContext?.setSelectedBookForDetail;

  const [profile, setProfile] = useState(() => initialOwnerSummary || null);
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(userId));

  useEffect(() => {
    let active = true;
    if (!userId) {
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);
    requestJson(`/auth/users/${encodeURIComponent(userId)}/public`)
      .then((data) => {
        if (!active) return;
        const fetchedUser = data?.user || data;
        if (fetchedUser && typeof fetchedUser === 'object') {
          setProfile((prev) => ({ ...(prev || {}), ...fetchedUser }));
        }
        if (Array.isArray(data?.reviews)) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {
        if (!active) return;
        // Fallback gracioso para initialOwnerSummary caso o endpoint retorne erro
        setProfile((prev) => prev || initialOwnerSummary || { id: userId, name: 'Leitor da Comunidade' });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, initialOwnerSummary]);

  if (!userId && !initialOwnerSummary) return null;

  const displayName =
    profile?.displayName ||
    profile?.name ||
    initialOwnerSummary?.name ||
    'Leitor da Comunidade';
  const avatarUrl =
    profile?.photoURL ||
    profile?.avatar ||
    initialOwnerSummary?.avatar ||
    relerSimbolo;
  const reputation =
    typeof profile?.reputation === 'number'
      ? profile.reputation
      : typeof initialOwnerSummary?.reputation === 'number'
      ? initialOwnerSummary.reputation
      : 5.0;
  const ratingCount =
    typeof profile?.ratingCount === 'number'
      ? profile.ratingCount
      : typeof initialOwnerSummary?.ratingCount === 'number'
      ? initialOwnerSummary.ratingCount
      : reviews.length;
  const completedSwaps =
    typeof profile?.completedSwaps === 'number'
      ? profile.completedSwaps
      : typeof initialOwnerSummary?.completedSwaps === 'number'
      ? initialOwnerSummary.completedSwaps
      : 0;
  const preferredLocation =
    profile?.preferredLocation ||
    profile?.location ||
    initialOwnerSummary?.preferredLocation ||
    'Campus Central • UFRN';
  const role = profile?.role || 'Comunidade Acadêmica • UFRN';
  const bio = profile?.bio || '';
  const badgeLabel =
    profile?.reputationBadge ||
    profile?.badge ||
    getReputationBadge(reputation, completedSwaps, ratingCount);

  const readerAvailableBooks = (allBooks || []).filter(
    (b) => b.ownerId === userId && b.status === 'disponivel'
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Perfil público de ${displayName}`}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-2xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88dvh]"
      >
        {/* Cabeçalho com Identidade do Leitor */}
        <div className="bg-gradient-to-br from-[#0c2f33] via-brand-900 to-[#071d25] p-5 sm:p-6 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil público"
            className="absolute top-4 right-4 p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pr-8">
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-white/15 bg-white shrink-0"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-[11px] font-bold">
                <Award className="w-3.5 h-3.5 text-amber-300" />
                <span>{badgeLabel}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
                {displayName}
              </h2>
              <p className="text-xs text-brand-100 font-medium flex flex-wrap items-center gap-2">
                <span>{role}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                  {preferredLocation}
                </span>
              </p>
            </div>
          </div>

          {bio && (
            <p className="mt-4 text-xs sm:text-sm text-brand-100/90 leading-relaxed bg-white/[0.06] border border-white/10 rounded-xl p-3">
              {bio}
            </p>
          )}

          {/* Métricas de Reputação e Trocas */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 pt-4 border-t border-white/10">
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-lg sm:text-xl font-black text-amber-300">
                <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                <span>{Number(reputation).toFixed(1)}</span>
              </div>
              <div className="text-[11px] text-brand-100 font-medium mt-0.5">
                Nota média ({ratingCount})
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-lg sm:text-xl font-black text-white">
                <ArrowRightLeft className="w-4 h-4 text-emerald-300" />
                <span>{completedSwaps}</span>
              </div>
              <div className="text-[11px] text-brand-100 font-medium mt-0.5">
                Trocas concluídas
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-lg sm:text-xl font-black text-white">
                <BookOpen className="w-4 h-4 text-sky-300" />
                <span>{readerAvailableBooks.length}</span>
              </div>
              <div className="text-[11px] text-brand-100 font-medium mt-0.5">
                Na vitrine agora
              </div>
            </div>
          </div>
        </div>

        {/* Corpo com Outros Livros Disponíveis e Lista de Avaliações */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
              <span>Carregando avaliações e histórico público...</span>
            </div>
          )}

          {/* Outros Livros Disponíveis desse Leitor */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-brand-600" />
                <span>Livros disponíveis deste leitor ({readerAvailableBooks.length})</span>
              </h3>
            </div>

            {readerAvailableBooks.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {readerAvailableBooks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (setSelectedBookForDetail) {
                        setSelectedBookForDetail(item);
                        onClose?.();
                      }
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-left transition-all cursor-pointer"
                  >
                    <div className="w-11 h-15 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      <BookCover book={item} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-slate-900 line-clamp-1">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{item.author}</div>
                      <div className="text-[10px] font-bold text-brand-700 mt-1">
                        {item.category}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-500 text-center">
                Nenhum exemplar disponível na vitrine no momento.
              </div>
            )}
          </section>

          {/* Avaliações e Comentários Recebidos */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MessageSquareQuote className="w-4 h-4 text-brand-600" />
                <span>Avaliações recebidas ({reviews.length})</span>
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                Trocas verificadas
              </span>
            </div>

            {reviews.length > 0 ? (
              <div className="space-y-3">
                {reviews.map((rev, idx) => {
                  const stars = Math.max(1, Math.min(5, Number(rev.rating) || 5));
                  const text = rev.comment || rev.feedback || '';
                  const formattedDate = formatReviewDate(rev.createdAt);

                  return (
                    <div
                      key={rev.id || `${rev.swapId || 'rev'}-${idx}`}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx < stars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                          <span className="ml-1 text-xs font-extrabold text-slate-800">
                            {stars}.0
                          </span>
                        </div>

                        {formattedDate && (
                          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formattedDate}
                          </span>
                        )}
                      </div>

                      {text ? (
                        <p className="text-xs text-slate-700 leading-relaxed">{text}</p>
                      ) : (
                        <p className="text-xs text-slate-400 italic">
                          Avaliação positiva sem comentário adicional.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1">
                <p className="text-xs font-bold text-slate-700">
                  Ainda não há comentários públicos registrados
                </p>
                <p className="text-[11px] text-slate-500">
                  As avaliações aparecem aqui assim que trocas presenciais são concluídas e avaliadas pelos participantes.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Rodapé */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Fechar perfil
          </button>
        </div>
      </div>
    </div>
  );
}
