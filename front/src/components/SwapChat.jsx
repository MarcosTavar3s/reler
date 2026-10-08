import React, { useEffect, useRef, useState } from 'react';
import { collection, query, orderBy, documentId, limit, onSnapshot } from 'firebase/firestore';
import { Send, MessageCircle } from 'lucide-react';
import { db } from '../services/firebase';
import { useApp } from '../context/AppContext';

function mergeMessages(old, next) {
  return [...new Map([...old, ...next].map(m => [m.id, m])).values()]
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp) || a.id.localeCompare(b.id));
}
export default function SwapChat({ swap, draft, onDraftChange }) {
  const { user, api, sendMessageInSwap } = useApp();
  const [messages, setMessages] = useState(swap.messages || []);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [connection, setConnection] = useState('Conectando…');
  const scroller = useRef(null);
  const nearBottom = useRef(true);
  const retry = useRef(null);
  const readAt = useRef('');
  const open = ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'em_disputa'].includes(swap.status);

  useEffect(() => {
    let alive = true;
    let fallback;
    const accept = (next) => {
      if (!alive) return;
      setMessages(prev => mergeMessages(prev, next));
      setLoading(false);
    };
    const load = () => api.listMessages(swap.id).then(page => {
      if (!alive) return;
      accept(page.messages);
      setCursor(current => current || page.nextCursor);
      setError('');
    }).catch(e => { if (alive) { setLoading(false); setError(e.message); } });
    load();
    const stop = onSnapshot(query(collection(db, 'swaps', swap.id, 'messages'),
      orderBy('timestamp', 'desc'), orderBy(documentId(), 'desc'), limit(50)),
      { includeMetadataChanges: true },
      snapshot => {
        const next = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        accept(next);
        setConnection(snapshot.metadata.fromCache ? 'Reconectando…' : 'Em tempo real');
        if (!snapshot.metadata.fromCache && fallback) { clearInterval(fallback); fallback = null; }
      }, () => {
        if (!alive) return;
        setConnection('Atualização pela API');
        load();
        fallback = setInterval(load, 5000);
      });
    return () => { alive = false; stop(); clearInterval(fallback); };
  }, [api, swap.id]);

  useEffect(() => {
    if (nearBottom.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
    const latest = messages[messages.length - 1]?.timestamp;
    const mark = () => {
      if (!document.hidden && latest && latest > readAt.current) {
        readAt.current = latest;
        api.markSwapRead(swap.id, latest).catch(() => { readAt.current = ''; });
      }
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [messages, api, swap.id]);

  const older = async () => {
    if (!cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await api.listMessages(swap.id, cursor);
      nearBottom.current = false;
      const panel = scroller.current;
      const height = panel?.scrollHeight || 0;
      const top = panel?.scrollTop || 0;
      setMessages(prev => mergeMessages(prev, page.messages));
      setCursor(page.nextCursor);
      requestAnimationFrame(() => { if (panel) panel.scrollTop = top + panel.scrollHeight - height; });
    } catch (e) { setError(e.message); }
    finally { setLoadingOlder(false); }
  };
  const send = async (e) => {
    e.preventDefault();
    if (sending || !draft.trim() || !open) return;
    const text = draft.trim();
    if (!retry.current || retry.current.text !== text) retry.current = { id: crypto.randomUUID(), text };
    setSending(true);
    const message = await sendMessageInSwap(swap.id, text, retry.current.id);
    if (message) {
      nearBottom.current = true;
      setMessages(prev => mergeMessages(prev, [message]));
      onDraftChange('');
      retry.current = null;
      setError('');
    } else setError('Mensagem não enviada. Seu texto foi preservado; tente novamente.');
    setSending(false);
  };
  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden" aria-label="Conversa da troca">
      <div className="p-4 flex flex-wrap gap-3 items-center justify-between border-b border-slate-100">
        <div><h3 className="font-bold text-slate-900 flex items-center gap-2"><MessageCircle className="w-4 h-4 text-brand-600" />Conversa com {swap.otherUser.name}</h3><p className="text-xs text-slate-500 mt-1">Combine os detalhes e tire suas dúvidas por aqui.</p></div>
        <span className="text-xs text-slate-500 flex items-center gap-1.5" role="status">{connection}</span>
      </div>
      <div ref={scroller} onScroll={e => {
        const el = e.currentTarget;
        nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }} className="h-80 sm:h-96 overflow-y-auto p-4 space-y-3 bg-slate-50/50" role="log" aria-live="polite" aria-relevant="additions">
        {cursor && <button type="button" onClick={older} disabled={loadingOlder}
          className="block mx-auto text-sm text-brand-700 underline disabled:opacity-50">
          {loadingOlder ? 'Carregando…' : 'Carregar mensagens anteriores'}
        </button>}
        {loading && <p className="text-sm text-slate-500">Carregando conversa…</p>}
        {!loading && !messages.length && <p className="text-sm text-slate-500 text-center py-8">Comece a conversa para combinar o encontro.</p>}
        {messages.map(m => m.kind === 'system' ? (
          <div key={m.id} className="text-center text-xs text-slate-500 rounded-xl bg-slate-100 p-2">{m.text}</div>
        ) : (
          <div key={m.id} className={'flex flex-col ' + (m.senderId === user.id ? 'items-end' : 'items-start')}>
            <div className={'max-w-[85%] rounded-2xl px-4 py-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm ' +
              (m.senderId === user.id ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-800')}>
              <span className="block text-xs font-bold opacity-75 mb-1">{m.senderId === user.id ? 'Você' : swap.otherUser.name}</span>
              {m.text}
            </div>
            <time dateTime={m.timestamp} className="text-[11px] text-slate-400 mt-1">
              {new Date(m.timestamp).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </time>
          </div>
        ))}
      </div>
      {error && <p role="alert" className="px-4 py-2 text-sm text-rose-700">{error}</p>}
      {open ? <form onSubmit={send} className="p-3 flex gap-2 border-t border-slate-100">
        <input aria-label="Mensagem" maxLength={1000} value={draft} disabled={sending}
          onChange={e => onDraftChange(e.target.value)} placeholder="Escreva uma mensagem…"
          className="flex-1 min-w-0 rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <button disabled={sending || !draft.trim()} className="rounded-xl bg-brand-600 hover:bg-brand-700 px-4 text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          aria-label={sending ? 'Enviando mensagem' : 'Enviar mensagem'}><Send className="w-5 h-5" /></button>
      </form> : <p className="p-4 text-sm text-slate-500">Conversa encerrada. O histórico continua disponível.</p>}
    </section>
  );
}

