import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowRightLeft, Gift } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MEETING_POINTS } from '../data/constants';
import { calculateDistanceBetweenLocations, formatDistance, estimateWalkingMinutes } from '../utils/geo';
import LocationsMap from './LocationsMap';
import { MapPin } from 'lucide-react';
export default function SwapProposalModal() {
  const { selectedBookForSwap: book, setSelectedBookForSwap, myAvailableBooks, user,
    proposeSwap, setActiveSwapForChat, setActiveTab, setIsBookFormOpen } = useApp();
  const [kind, setKind] = useState('troca');
  const [offeredId, setOfferedId] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [message, setMessage] = useState('');
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const dialog = useRef(null);
  useEffect(() => {
    if (!book) return;
    setKind(book.exchangePreference === 'doacao' ? 'doacao' : 'troca');
    setOfferedId(myAvailableBooks[0]?.id || '');
    setMeetingPoint(book.location || MEETING_POINTS[0]);
    setMessage('');
    request.current = null;
  }, [book?.id]);
  useEffect(() => {
    if (!book) return;
    const previous = document.activeElement;
    dialog.current?.focus();
    const handler = e => {
      if (e.key === 'Escape' && !busy) setSelectedBookForSwap(null);
      if (e.key !== 'Tab') return;
      const elements = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
      const first = elements[0]; const last = elements[elements.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', handler);
    return () => { document.removeEventListener('keydown', handler); previous?.focus(); };
  }, [book?.id, busy, setSelectedBookForSwap]);
  if (!book) return null;
  const offeredBook = myAvailableBooks.find(b => b.id === offeredId);
  const available = Math.max(0, user.credits - (user.heldCredits || 0));
  const allowed = book.exchangePreference || 'ambos';
  const submit = async e => {
    e.preventDefault();
    if (busy || (kind === 'troca' ? !offeredBook : available < 1)) return;
    const payload = { kind, requestedBook: book, offeredBook: kind === 'troca' ? offeredBook : undefined, meetingPoint, message };
    const signature = JSON.stringify([kind, book.id, offeredBook?.id, meetingPoint, message]);
    if (request.current?.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
    setBusy(true);
    try {
      const result = await proposeSwap({ ...payload, requestId: request.current.id });
      if (result) {
        setSelectedBookForSwap(null); setActiveSwapForChat(result.id); setActiveTab('swaps');
      }
    } finally { setBusy(false); }
  };
  return <div className="mobile-modal fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
    <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby="proposal-title" tabIndex={-1}
      className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 space-y-5 my-auto shadow-2xl outline-none max-h-[92dvh] overflow-y-auto">
      <div className="flex justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-brand-700 mb-1">Um novo capítulo</p><h2 id="proposal-title" className="font-extrabold text-2xl text-slate-900">Solicitar livro</h2></div>
        <button disabled={busy} onClick={() => setSelectedBookForSwap(null)} aria-label="Fechar" className="p-2 rounded-xl hover:bg-slate-100 self-start"><X /></button>
      </div>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex gap-4 items-center">
        {book.coverUrl && <img src={book.coverUrl} alt="" className="w-12 h-18 rounded-lg object-cover" />}<div>
        <h3 className="font-bold">{book.title}</h3><p className="text-sm text-slate-500">{book.author}</p><p className="text-xs text-slate-500 mt-1">Disponibilizado por {book.ownerName}</p></div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={busy} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <legend className="text-sm font-bold mb-2">Como você quer receber?</legend>
          {allowed !== 'doacao' && <label className={'flex-1 cursor-pointer rounded-xl border p-3 text-sm ' + (kind === 'troca' ? 'bg-brand-50 border-brand-300' : 'border-slate-200')}>
            <input type="radio" name="kind" aria-label="Trocar um livro" value="troca" checked={kind === 'troca'} onChange={() => setKind('troca')} className="mr-2" />
            <ArrowRightLeft className="inline w-4 h-4 mr-1" /><span className="font-bold">Trocar um livro</span><span className="block text-xs text-slate-600 mt-2">Ofereça um exemplar seu.</span><span className="block text-sm font-extrabold text-brand-800 mt-3">Sem usar créditos</span>
          </label>}
          {allowed !== 'troca' && <label className={'flex-1 cursor-pointer rounded-xl border p-3 text-sm ' + (kind === 'doacao' ? 'bg-brand-50 border-brand-300' : 'border-slate-200')}>
            <input type="radio" name="kind" aria-label="Receber doação" value="doacao" checked={kind === 'doacao'} onChange={() => setKind('doacao')} className="mr-2" />
            <Gift className="inline w-4 h-4 mr-1" /><span className="font-bold">Receber doação</span><span className="block text-xs text-slate-600 mt-2">Receba sem oferecer outro livro.</span><span className="block text-sm font-extrabold text-brand-800 mt-3">1 crédito na conclusão</span>
          </label>}
        </fieldset>
        <p className="text-sm text-brand-900 bg-brand-50 p-3 rounded-xl">
          {kind === 'troca' ? 'Seu saldo permanece igual. Você pode trocar mesmo com zero créditos.' :
            'Ao enviar, 1 crédito fica reservado. Ele só será usado quando vocês dois confirmarem a entrega. Se o pedido não acontecer, a reserva é liberada.'}
        </p>
        {kind === 'troca' ? <div>
          <label className="block text-sm font-bold">Seu livro oferecido
            <select required disabled={busy} value={offeredId} onChange={e => setOfferedId(e.target.value)} className="block w-full mt-2 border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:outline-none rounded-xl p-3">
              <option value="">Selecione um exemplar</option>
              {myAvailableBooks.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
            </select>
          </label>
          {!myAvailableBooks.length && <button type="button" className="text-sm underline text-brand-700 mt-2"
            onClick={() => { setSelectedBookForSwap(null); setIsBookFormOpen(true); }}>Cadastrar um livro para oferecer</button>}
        </div> : <p className={'text-sm ' + (available < 1 ? 'text-rose-700' : 'text-slate-600')}>
          <strong>{available} {available === 1 ? 'crédito disponível' : 'créditos disponíveis'}</strong> · {user.heldCredits || 0} reservados.
          {available < 1 && ' Você precisa de um crédito disponível. Você também pode propor uma troca ou doar um livro.'}
        </p>}
        <label className="block text-sm font-bold">Local público sugerido
          <input required maxLength={200} value={meetingPoint} disabled={busy} onChange={e => setMeetingPoint(e.target.value)}
            className="block w-full mt-2 border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:outline-none rounded-xl p-3 font-normal" list="meeting-points" />
          <datalist id="meeting-points">{MEETING_POINTS.map(p => <option key={p} value={p} />)}</datalist>
        </label>
        <label className="block text-sm font-bold">Mensagem inicial (opcional)
          <textarea maxLength={1000} rows={2} value={message} disabled={busy} onChange={e => setMessage(e.target.value)}
            className="block w-full mt-2 border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:outline-none rounded-xl p-3 font-normal" />
        </label>
        <p className="text-xs leading-5 text-slate-500">Depois do aceite, vocês combinam dia e horário pelo chat. Os livros só ficam reservados quando o pedido é aceito.</p>
        <button disabled={busy || (kind === 'troca' ? !offeredBook : available < 1)}
          className="w-full rounded-xl bg-brand-600 hover:bg-brand-700 text-white p-3 font-bold disabled:opacity-40 transition-colors">
          {busy ? 'Enviando…' : kind === 'doacao' ? 'Solicitar doação' : 'Propor troca'}
        </button>
      </form>
    </section>
  </div>;
}
