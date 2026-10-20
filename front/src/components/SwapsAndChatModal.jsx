import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRightLeft, Star, CheckCircle2, MapPin, Calendar, Gift, ChevronLeft, ChevronRight, MessageCircle, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import SwapChat from './SwapChat';
import SwapDelivery from './SwapDelivery';
import SwapInbox from './SwapInbox';
import relerSimbolo from '../assets/REler-simbolo.svg';

const labels = {
  pendente: 'Proposta pendente', aceita: 'Combinando encontro', agendada: 'Encontro confirmado',
  aguardando_confirmacao: 'Aguardando confirmação', concluida: 'Concluída',
  recusada: 'Recusada', cancelada: 'Cancelada', expirada: 'Expirada', em_disputa: 'Problema em análise',
};
const active = ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'em_disputa'];
const historyStatuses = ['concluida', 'cancelada', 'recusada', 'expirada'];
const isHistorySwap = s => historyStatuses.includes(s.status) || !active.includes(s.status);
const button = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 transition-colors rounded-xl px-4 py-2 text-sm font-bold bg-brand-600 text-white disabled:opacity-40 hover:bg-brand-700';
const secondary = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 transition-colors rounded-xl px-4 py-2 text-sm font-bold border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-50';
const date = (value, tz) => value ? new Date(value).toLocaleString('pt-BR', {
  timeZone: tz || 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
}) : '';
function nextStep(swap, userId) {
  if (swap.legacy) return ['Histórico preservado', 'Este pedido precisa ser reconciliado pelo administrador.'];
  if (swap.status === 'pendente') return swap.type === 'recebida'
    ? ['Uma proposta para você', 'Confira os livros e aceite se estiver de acordo. Você também pode conversar antes de decidir.']
    : ['Aguardando o aceite', swap.otherUser.name + ' precisa aceitar seu pedido. Aproveite para se apresentar na conversa.'];
  if (swap.status === 'aceita') return !swap.meeting
    ? ['Hora de combinar o encontro', 'Escolham um local público, dia e horário. Os dois precisam concordar.']
    : swap.meeting.proposedBy === userId ? ['Aguardando concordância', 'Sua sugestão de encontro foi enviada. O outro leitor precisa confirmar.']
    : ['Confira o encontro proposto', 'Veja o local e o horário abaixo. Confirme ou proponha outra opção.'];
  if (['agendada', 'aguardando_confirmacao'].includes(swap.status)) return swap.confirmedBy.includes(userId)
    ? ['Sua parte está confirmada', 'Aguardando a confirmação de ' + swap.otherUser.name + ' para concluir.']
    : ['Tudo pronto para a entrega', 'No encontro, confiram o livro e usem o código um do outro para confirmar.'];
  if (swap.status === 'concluida') return ['Um livro, um novo capítulo', 'Entrega concluída. Agora você pode avaliar o outro leitor e consultar seu acervo.'];
  if (swap.status === 'em_disputa') return ['Pedido em análise', 'A conclusão está suspensa. A conversa continua disponível para vocês.'];
  return ['Pedido encerrado', 'Consulte os detalhes e a conversa no histórico. Você pode explorar outros livros.'];
}
function SwapDetail({ swap }) {
  const { user, acceptSwap, rejectSwap, cancelSwap, proposeMeeting, acceptMeeting,
    reviewSwap, setActiveTab, refreshSwap } = useApp();
  useEffect(() => {
    let timer;
    const stop = onSnapshot(doc(db, 'swaps', swap.id), () => {
      clearTimeout(timer); timer = setTimeout(() => { refreshSwap(swap.id).catch(() => {}); }, 150);
    }, () => {});
    return () => { stop(); clearTimeout(timer); };
  }, [swap.id, refreshSwap]);
  const [busy, setBusy] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');
  const [meetingPoint, setMeetingPoint] = useState(swap.meetingPoint || '');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [formError, setFormError] = useState('');
  const run = async action => {
    if (busy) return false;
    setBusy(true);
    try { return await action(); } finally { setBusy(false); }
  };
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  const delivered = swap.type === 'enviada' ? swap.offeredBook : swap.requestedBook;
  const received = swap.type === 'enviada' ? swap.requestedBook : swap.offeredBook;
  const displayBooks = swap.kind === 'doacao' ? [[swap.type === 'enviada' ? 'Você recebe como doação' : 'Você doa', swap.requestedBook]] : [['Você entrega', delivered], ['Você recebe', received]];
  const mutable = !swap.legacy;
  const canCancel = mutable && ['pendente', 'aceita', 'agendada'].includes(swap.status);
  const canSchedule = mutable && ['aceita', 'agendada'].includes(swap.status);
  const [nextTitle, nextDescription] = nextStep(swap, user.id);
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <img src={swap.otherUser.avatar || relerSimbolo} alt="" className="w-11 h-11 rounded-full object-cover border border-slate-200" />
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-slate-900 truncate">{swap.otherUser.name}</h2>
          <p className="text-xs text-slate-500">{swap.kind === 'doacao' ? 'Doação · ' : 'Troca · '}{labels[swap.status]}</p>
        </div>
        <span className="text-xs text-amber-800 bg-amber-50 rounded-lg px-2 py-1 flex gap-1 items-center"><Star className="w-4 h-4" />{swap.otherUser.ratingCount ? swap.otherUser.reputation + ' (' + swap.otherUser.ratingCount + ')' : 'Sem avaliações'}</span>
      </div>
      <div className={swap.kind === 'doacao' ? 'grid gap-3' : 'grid sm:grid-cols-2 gap-3'}>
        {displayBooks.map(([label, book]) => (
          <div key={label} className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500 mb-2">{label}</p>
            <div className="flex gap-2">
              {book.coverUrl && <img src={book.coverUrl} alt="" className="w-9 h-14 object-cover rounded" />}
              <div className="min-w-0"><h3 className="text-sm font-bold break-words">{book.title}</h3><p className="text-xs text-slate-500">{book.author}</p></div>
            </div>
          </div>
        ))}
      </div>
      <ol className="grid grid-cols-5 gap-1 sm:gap-2" aria-label="Etapas da troca">
        {['Proposta', 'Aceite', 'Encontro', 'Entrega', 'Concluída'].map((step, i) => {
          const reached = { pendente: 0, aceita: 1, agendada: 2, aguardando_confirmacao: 3, concluida: 4 }[swap.status] ?? -1;
          return <li key={step} aria-current={i === reached ? "step" : undefined} className="text-center min-w-0">
            <div className={'h-1.5 rounded-full mb-2 ' + (i <= reached ? 'bg-brand-500' : 'bg-slate-200')} />
            <span className={'text-[10px] sm:text-xs ' + (i === reached ? 'font-bold text-brand-800' : 'text-slate-500')}>{step}</span>
          </li>;
        })}
      </ol>
      <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700 mb-1">Próximo passo</p>
        <h3 className="text-base font-bold text-brand-950">{nextTitle}</h3>
        <p className="text-sm leading-6 text-brand-900 mt-1">{nextDescription}</p>
        <p className="text-xs font-semibold text-brand-800 mt-3">{swap.kind === 'troca' ? 'Troca entre livros · seu saldo não muda' : !active.includes(swap.status) && swap.status !== 'concluida' ? 'Pedido encerrado · nenhum crédito movimentado' : swap.type === 'enviada' ? (swap.status === 'concluida' ? '1 crédito utilizado nesta doação' : '1 crédito reservado · utilizado apenas na conclusão') : (swap.status === 'concluida' ? '+1 crédito pela doação concluída' : '+1 crédito quando os dois confirmarem a entrega')}</p>
      </div>
      {swap.legacy && <p role="status" className="text-sm p-3 rounded-xl bg-amber-50 text-amber-800">
        Registro do fluxo anterior. A entrega precisa ser reconciliada pelo administrador antes de continuar; o histórico foi preservado.
      </p>}
      <div className="flex flex-wrap gap-2">
        {mutable && swap.status === 'pendente' && swap.type === 'recebida' && <>
          <button disabled={busy} className={button} onClick={() => run(() => acceptSwap(swap.id))}>Aceitar proposta</button>
          <button disabled={busy} className={secondary} onClick={() => run(() => rejectSwap(swap.id))}>Recusar</button>
        </>}
        {canCancel && <button disabled={busy} className={secondary} onClick={() => {
          if (window.confirm('Cancelar este pedido? Os livros e os créditos reservados serão liberados.')) run(() => cancelSwap(swap.id));
        }}>{swap.kind === 'doacao' ? 'Cancelar pedido' : 'Cancelar troca'}</button>}
        {canSchedule && <button disabled={busy} className={!swap.meeting ? button : secondary} aria-expanded={meetingOpen} onClick={() => setMeetingOpen(!meetingOpen)}>
          {swap.meeting ? 'Propor outro encontro' : 'Combinar encontro'}
        </button>}
      </div>
      {swap.meeting ? <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Seu encontro</h3><p className="text-sm flex items-center gap-2"><Calendar className="w-4 h-4" />{date(swap.meeting.scheduledAt, swap.meeting.timeZone)} ({swap.meeting.timeZone})</p>
        <p className="text-sm flex items-center gap-2"><MapPin className="w-4 h-4" />{swap.meeting.meetingPoint}</p>
        <p className="text-xs text-blue-800">{swap.meeting.confirmedBy.length === 2 ? 'Encontro confirmado por ambos.' : 'Proposta de encontro aguardando concordância.'}</p>
        {mutable && swap.status === 'aceita' && swap.meeting.proposedBy !== user.id &&
          <button disabled={busy} className={button} onClick={() => run(() => acceptMeeting(swap.id, swap.meeting.version))}>Confirmar este encontro</button>}
      </div> : active.includes(swap.status) && <p className="text-sm text-slate-500 flex items-start gap-2"><MapPin className="w-4 h-4 shrink-0 mt-0.5" />Local sugerido: {swap.meetingPoint || 'Ainda não definido'}. Dia e horário a combinar.</p>}
      {meetingOpen && canSchedule && <form className="space-y-3 p-4 border border-slate-200 rounded-xl" onSubmit={e => {
        e.preventDefault();
        const instant = new Date(scheduledAt);
        if (!Number.isFinite(instant.getTime()) || instant.getTime() <= Date.now()) { setFormError('Escolha uma data futura.'); return; }
        setFormError('');
        run(async () => {
          const ok = await proposeMeeting(swap.id, { scheduledAt: instant.toISOString(), timeZone, meetingPoint, version: swap.version });
          if (ok) setMeetingOpen(false);
          return ok;
        });
      }}>
        <label className="block text-sm font-semibold">Dia e horário ({timeZone})
          <input required type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} className="block mt-1 border border-slate-200 rounded-xl p-2 w-full" />
        </label>
        <label className="block text-sm font-semibold">Ponto público de encontro
          <input required minLength={3} maxLength={200} value={meetingPoint} onChange={e => setMeetingPoint(e.target.value)} className="block mt-1 border border-slate-200 rounded-xl p-2 w-full" />
        </label>
        {formError && <p role="alert" className="text-sm text-rose-700">{formError}</p>}
        <button disabled={busy} className={button}>Propor encontro</button>
      </form>}
      {swap.incident && <div className="p-4 rounded-xl bg-amber-50 text-amber-900 text-sm">
        <strong>Denúncia enviada ao administrador. Pedido suspenso para análise.</strong><p className="mt-1 whitespace-pre-wrap break-words">{swap.incident.reason}</p>
        <p className="mt-2 text-xs">Vocês podem continuar conversando; as reservas existentes são mantidas.</p>
      </div>}
      {mutable && ['agendada', 'aguardando_confirmacao'].includes(swap.status) && <SwapDelivery swap={swap} busy={busy} run={run} />}
      {swap.status === 'concluida' && <div className="rounded-xl bg-brand-50 border border-brand-100 p-4 space-y-3">
        <h3 className="font-bold text-brand-900 flex gap-2 items-center"><CheckCircle2 className="w-5 h-5" />{swap.kind === 'doacao' ? 'Doação concluída' : 'Troca concluída'}</h3>
        <p className="text-sm text-brand-900">{swap.legacy ? 'Registro preservado do fluxo anterior.' : swap.kind === 'doacao' && swap.type === 'recebida' ? 'Você doou o exemplar e ganhou 1 crédito. O livro está no acervo de quem recebeu.' : swap.kind === 'doacao' ? 'Você recebeu o exemplar e utilizou 1 crédito. O livro está pausado no seu acervo.' : 'O exemplar recebido está no seu acervo, pausado até você decidir disponibilizá-lo.'}</p>
        {swap.completedAt && <p className="text-xs text-slate-500">{date(swap.completedAt)}</p>}
        <button className={secondary} onClick={() => setActiveTab('my_collection')}>Ver meu acervo</button>
        {mutable && (swap.myReview ? <p className="text-sm text-brand-900">Sua avaliação: {swap.myReview.rating}/5. {swap.myReview.feedback}</p> :
          <form onSubmit={e => { e.preventDefault(); if (rating) run(() => reviewSwap(swap.id, rating, feedback)); }} className="space-y-3 border-t border-brand-200 pt-3">
            <p className="text-sm font-bold">Avaliar {swap.otherUser.name} (opcional)</p>
            <div className="flex gap-1" role="group" aria-label="Nota de um a cinco">
              {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={n + (n === 1 ? ' estrela' : ' estrelas')}
                aria-pressed={rating === n} onClick={() => setRating(n)} className="p-1">
                <Star className={'w-7 h-7 ' + (rating >= n ? 'text-amber-500 fill-amber-400' : 'text-slate-300')} />
              </button>)}
            </div>
            <textarea aria-label="Comentário opcional" maxLength={500} value={feedback} onChange={e => setFeedback(e.target.value)}
              placeholder="Como foi a experiência com este leitor? (opcional)" className="w-full rounded-xl border p-3 text-sm bg-white" rows={2} />
            <button disabled={busy || !rating} className={button}>Enviar avaliação</button>
          </form>)}
      </div>}
      {busy && <p role="status" className="text-sm text-slate-500">Salvando…</p>}
    </section>
  );
}

export default function SwapsAndChat() {
  const { swaps, swapCursor, loadMoreSwaps, loadingMoreSwaps, isDataLoading, activeSwapForChat, setActiveSwapForChat, user, setActiveTab } = useApp();
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('active');
  const [drafts, setDrafts] = useState({});
  const workspace = useRef(null);
  const selectSwap = id => { setSelectedId(id); requestAnimationFrame(() => { if (window.innerWidth < 1024) workspace.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); workspace.current?.querySelector('[data-swap-detail]')?.focus({ preventScroll: true }); }); };
  useEffect(() => {
    if (activeSwapForChat) {
      const targetId = typeof activeSwapForChat === 'string' ? activeSwapForChat : activeSwapForChat.id;
      const targetSwap = swaps.find(s => s.id === targetId) || (typeof activeSwapForChat === 'object' ? activeSwapForChat : null);
      selectSwap(targetId);
      if (targetSwap && isHistorySwap(targetSwap)) {
        setFilter('history');
      } else if (targetSwap && active.includes(targetSwap.status)) {
        setFilter('active');
      } else {
        setFilter('all');
      }
      setActiveSwapForChat(null);
    }
  }, [activeSwapForChat, setActiveSwapForChat, swaps]);

  const activeCount = swaps.filter(s => active.includes(s.status)).length;
  const historyCount = swaps.filter(s => isHistorySwap(s)).length;
  const filtered = swaps.filter(s => filter === 'all' || (filter === 'active' ? active.includes(s.status)
    : filter === 'history' ? isHistorySwap(s) : s.type === filter));
  const selectedSwap = swaps.find(s => s.id === selectedId) || null;
  const visible = selectedSwap && !filtered.some(s => s.id === selectedSwap.id)
    ? [selectedSwap, ...filtered]
    : filtered;
  const current = visible.find(s => s.id === selectedId) || selectedSwap || visible[0] || swaps[0];
  return (
    <div className="space-y-6">
      <header className="bg-white rounded-3xl p-6 border border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2"><ArrowRightLeft className="w-6 h-6 shrink-0 text-brand-600" />Trocas, doações e conversas</h1>
        <p className="text-sm leading-6 text-slate-500 mt-2">Um lugar para acompanhar seus pedidos, combinar encontros e conversar com outros leitores.</p>
        <div className="flex gap-2 flex-wrap mt-4" role="group" aria-label="Filtrar trocas">
          {[['all', 'Todas'], ['active', 'Em andamento'], ['recebida', 'Recebidas'], ['enviada', 'Enviadas'], ['history', 'Histórico']].map(([id, label]) =>
            <button key={id} onClick={() => { setFilter(id); setSelectedId(null); }} aria-pressed={filter === id}
              className={'text-sm font-semibold px-3 py-2 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 ' + (filter === id ? 'bg-brand-100 border-brand-200 text-brand-800' : 'border-slate-200 text-slate-600')}>{label}</button>)}
        </div>
      </header>
      <SwapInbox />
      {isDataLoading && !swaps.length ? <p role="status" className="text-slate-500">Carregando trocas…</p> :
      !swaps.length ? <div className="p-10 text-center bg-white rounded-2xl border border-slate-200">
        <BookOpen className="w-10 h-10 text-brand-600 mx-auto mb-4" /><h2 className="text-lg font-bold">Nenhum pedido neste filtro</h2><p className="text-sm text-slate-500 mt-2 mb-5">Encontre sua próxima leitura. Troque um livro seu ou receba uma doação.</p><button className={button} onClick={() => setActiveTab('explore')}>Explorar livros</button>
      </div> : <div ref={workspace} className="grid lg:grid-cols-12 gap-5 scroll-mt-24">
        <nav className={(selectedId ? 'hidden lg:block ' : '') + 'lg:col-span-4 space-y-3 self-start'} aria-label="Suas trocas">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">Negociações</h2>
              <span className="text-xs font-bold text-slate-500">{activeCount} em andamento</span>
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Abas de negociações">
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'active'}
                onClick={() => { setFilter('active'); setSelectedId(null); }}
                className={'flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ' + (filter === 'active' ? 'bg-white text-brand-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900')}
              >
                <span>Ativas</span>
                <span className={'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ' + (filter === 'active' ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-700')}>
                  {activeCount}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'history'}
                onClick={() => { setFilter('history'); setSelectedId(null); }}
                className={'flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ' + (filter === 'history' ? 'bg-white text-brand-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900')}
              >
                <span>Histórico</span>
                {historyCount > 0 && (
                  <span className="text-[10px] font-semibold opacity-75">({historyCount})</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                onClick={() => { setFilter('all'); setSelectedId(null); }}
                className={'flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ' + (filter === 'all' ? 'bg-white text-brand-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900')}
              >
                <span>Todas</span>
              </button>
            </div>
          </div>
          {!visible.length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">Nenhum pedido neste filtro</p>
              <p className="text-xs text-slate-500">
                {filter === 'active' && historyCount > 0
                  ? 'Suas trocas anteriores estão disponíveis na aba Histórico.'
                  : 'Alterne entre as abas acima para consultar outras negociações.'}
              </p>
              {filter === 'active' && historyCount > 0 && (
                <button type="button" onClick={() => setFilter('history')} className={secondary + ' mt-2 text-xs'}>
                  Ver histórico ({historyCount})
                </button>
              )}
            </div>
          ) : visible.map(s => <button key={s.id} onClick={() => selectSwap(s.id)}
            aria-current={current?.id === s.id ? 'true' : undefined}
            className={'w-full text-left rounded-2xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ' + (current?.id === s.id ? 'bg-brand-50 border-brand-400 shadow-sm' : 'bg-white border-slate-200 hover:border-brand-300')}>
            <span className="text-[11px] uppercase tracking-wide text-slate-500 font-bold flex items-center gap-1.5">{s.kind === 'doacao' ? <Gift className="w-3.5 h-3.5" /> : <ArrowRightLeft className="w-3.5 h-3.5" />}{s.kind === 'doacao' ? 'Doação' : 'Troca'}<ChevronRight className="w-4 h-4 ml-auto" /></span><span className="inline-block mt-2 text-xs rounded-md bg-slate-100 px-2 py-1 text-slate-700 font-semibold">{labels[s.status]}</span>
            {s.unread && <span className="ml-2 text-xs bg-brand-600 text-white px-2 py-1 rounded-full">Nova mensagem</span>}
            <strong className="block text-sm mt-2">{s.otherUser.name}</strong>
            <span className="block text-xs text-slate-500 mt-1">{s.kind === 'doacao' ? 'Doação: ' + s.requestedBook.title : s.requestedBook.title + ' ⇄ ' + s.offeredBook?.title}</span>
            <span className="block text-xs text-slate-500 mt-3">{nextStep(s, user.id)[0]}</span>
          </button>)}
          {swapCursor && <button onClick={loadMoreSwaps} disabled={loadingMoreSwaps} className={secondary}>{loadingMoreSwaps ? 'Carregando…' : 'Carregar mais trocas e doações'}</button>}
        </nav>
        {current && <div data-swap-detail tabIndex={-1} className={(selectedId ? '' : 'hidden lg:block ') + 'lg:col-span-8 space-y-4 min-w-0 outline-none'}>
          <div className="flex items-center justify-between gap-2"><button onClick={() => setSelectedId(null)} className={secondary + ' lg:hidden flex items-center gap-1'}><ChevronLeft className="w-4 h-4" />Voltar aos pedidos</button><a href="#swap-conversation" className="text-sm font-bold text-brand-700 flex items-center gap-2 ml-auto hover:underline"><MessageCircle className="w-4 h-4" />Ir para conversa</a></div>
          <SwapDetail key={current.id} swap={current} />
          <div id="swap-conversation" className="scroll-mt-24"><SwapChat key={current.id} swap={current} draft={drafts[current.id] || ''}
            onDraftChange={text => setDrafts(prev => ({ ...prev, [current.id]: text }))} /></div>
        </div>}
      </div>}
    </div>
  );
}
