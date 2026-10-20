import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CHAT_REASONS = [
  'Mensagens ofensivas ou assédio',
  'Spam ou propaganda',
  'Golpe ou tentativa de fraude',
  'Comportamento inadequado',
];
const DELIVERY_REASONS = [
  'Livro diferente do combinado',
  'Estado do livro diferente do anunciado',
  'Não compareceu ao encontro',
  'Comportamento inadequado no encontro',
];

export default function SwapReportButton({ swap, source, disabled = false, run }) {
  const { reportIncident } = useApp();
  const [expanded, setExpanded] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const trigger = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const pending = disabled || sending;
  const conversation = source === 'conversa';
  const canReport = !swap.legacy && ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao'].includes(swap.status);
  const customReason = !selectedReason || selectedReason === 'other';
  const text = details.trim();
  const reason = customReason ? text : selectedReason + (text ? `\n\nDetalhes: ${text}` : '');
  const valid = (!customReason || text.length >= 5) && reason.length >= 5 && reason.length <= 1000;

  useEffect(() => {
    if (!canReport) { setExpanded(false); return; }
    if (!expanded) return;
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [expanded, canReport]);

  const close = () => { if (!pending) setExpanded(false); };
  const submit = async e => {
    e.preventDefault();
    if (pending || !valid) return;
    setSending(true);
    setError('');
    try {
      const action = () => reportIncident(swap.id, reason, source);
      const ok = await (run ? run(action) : action());
      if (ok) { setExpanded(false); setSelectedReason(''); setDetails(''); }
      else setError('Não foi possível enviar a denúncia. Seu relato foi preservado; tente novamente.');
    } catch {
      setError('Não foi possível enviar a denúncia. Seu relato foi preservado; tente novamente.');
    } finally { setSending(false); }
  };

  if (swap.legacy) return null;
  if (swap.status === 'em_disputa') return <span role="status" aria-label="Denúncia em análise pelo administrador" className="inline-flex shrink-0 items-center gap-1.5 text-xs text-slate-500"><Flag className="h-3.5 w-3.5" aria-hidden="true" />Em análise</span>;
  if (!canReport) return null;

  return <>
    <button ref={trigger} type="button" disabled={pending} aria-haspopup="dialog" aria-expanded={expanded}
      aria-label={conversation ? 'Denunciar conversa' : 'Denunciar problema na entrega'}
      onClick={() => { setError(''); setExpanded(true); }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
      <Flag className="h-3.5 w-3.5" aria-hidden="true" />{conversation ? 'Denunciar' : 'Denunciar problema'}
    </button>
    {expanded && createPortal(
      <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
        onCancel={e => { e.preventDefault(); close(); }}
        onClose={() => setExpanded(false)}
        onClick={e => {
          if (e.target !== e.currentTarget) return;
          const bounds = e.currentTarget.getBoundingClientRect();
          if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) close();
        }}
        className="m-auto w-[92vw] max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-[2px]">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white p-4 sm:p-5">
          <div>
            <h2 id={titleId} className="text-lg font-bold">{conversation ? 'Denunciar conversa' : 'Denunciar problema na entrega'}</h2>
            <p id={descriptionId} className="mt-1 text-sm text-slate-500">Escolha um motivo ou descreva o que aconteceu.</p>
          </div>
          <button type="button" onClick={close} disabled={pending} aria-label="Fechar denúncia" className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4 p-4 sm:p-5">
          <fieldset disabled={pending} className="space-y-1.5">
            <legend className="mb-2 text-sm font-semibold text-slate-800">Motivo da denúncia</legend>
            {[...(conversation ? CHAT_REASONS : DELIVERY_REASONS), 'other'].map(option => <label key={option}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${selectedReason === option ? 'border-brand-300 bg-brand-50 text-brand-900' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
              <input type="radio" name={titleId + '-reason'} value={option} checked={selectedReason === option}
                onChange={() => setSelectedReason(option)} className="h-4 w-4 shrink-0 accent-brand-600" />
              {option === 'other' ? 'Outro motivo' : option}
            </label>)}
          </fieldset>
          <label className="block text-sm font-semibold text-slate-800">{customReason ? 'Descreva o que aconteceu' : 'Informações adicionais (opcional)'}
            <textarea aria-label={customReason ? 'Descreva o que aconteceu' : 'Informações adicionais (opcional)'} required={customReason} minLength={customReason ? 5 : undefined} maxLength={900} rows={2} value={details} disabled={pending}
              onChange={e => setDetails(e.target.value)} placeholder="Escreva seu relato aqui…"
              className="mt-2 block w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">{details.length}/900</span>
          </label>
          <p className="text-xs leading-5 text-slate-500">A denúncia será enviada ao administrador e suspenderá o pedido para análise. O motivo também ficará visível aos participantes.</p>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-100 bg-white pt-3">
            <button type="button" disabled={pending} onClick={close} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
            <button type="submit" disabled={pending || !valid} className="rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50">{sending ? 'Enviando…' : 'Enviar denúncia'}</button>
          </div>
        </form>
      </dialog>, document.body,
    )}
  </>;
}
