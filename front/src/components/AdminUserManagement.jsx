import React, { useCallback, useEffect, useRef, useState } from 'react';
import { History, LockKeyhole, UnlockKeyhole, Wallet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const secondary = 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const primary = 'rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50';
const field = 'mt-1 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal';

export default function AdminUserManagement({ member, onChanged, onClose, onBusyChange }) {
  const { api, user, showToast } = useApp();
  const [tab, setTab] = useState('credits');
  const [operation, setOperation] = useState('add');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [retryOnly, setRetryOnly] = useState(false);
  const retry = useRef(null);
  const panel = useRef(null);
  const available = member.credits - (member.heldCredits || 0);
  const amount = Number(quantity);
  const validAmount = Number.isInteger(amount) && amount >= 1 && amount <= 1000000 && (operation === 'add' || amount <= available);
  const self = user.id === member.uid;

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true); setHistoryError('');
    try {
      const page = await api.adminUserHistory(member.uid);
      setHistory(page.items); setCursor(page.nextCursor);
    } catch (err) { setHistoryError(err.message); }
    finally { setHistoryLoading(false); }
  }, [api, member.uid]);

  useEffect(() => { panel.current?.focus(); loadHistory(); }, [loadHistory]);
  const more = async () => {
    setHistoryLoading(true); setHistoryError('');
    try {
      const page = await api.adminUserHistory(member.uid, cursor);
      setHistory(prev => [...new Map([...prev, ...page.items].map(item => [item.id, item])).values()]);
      setCursor(page.nextCursor);
    } catch (err) { setHistoryError(err.message); }
    finally { setHistoryLoading(false); }
  };

  const apply = async (type, data, previousRequestId) => {
    if (busy) return;
    const signature = JSON.stringify({ type, ...data });
    if (!retry.current || retry.current.signature !== signature) retry.current = { signature, requestId: previousRequestId || crypto.randomUUID() };
    const payload = { ...data, requestId: previousRequestId || retry.current.requestId };
    setBusy(true); onBusyChange(true); setError('');
    try {
      const updated = type === 'credits' ? await api.adminAdjustCredits(member.uid, payload) : await api.adminSetAccountDisabled(member.uid, payload);
      onChanged(updated);
      retry.current = null; setRetryOnly(false); setReason('');
      showToast(type === 'credits' ? 'Créditos atualizados e registrados no histórico.' : updated.disabled ? 'Conta bloqueada e sessões invalidadas.' : 'Conta desbloqueada. O usuário já pode entrar novamente.');
      await loadHistory();
    } catch (err) {
      const uncertain = err.code === 'NETWORK_ERROR' || err.statusCode >= 500;
      setRetryOnly(uncertain);
      setError(err.message + (uncertain ? ' Use o mesmo botão para concluir esta tentativa sem duplicar a ação.' : ''));
      if (!uncertain) retry.current = null;
      await loadHistory();
    } finally { setBusy(false); onBusyChange(false); }
  };

  return <section ref={panel} tabIndex={-1} aria-labelledby="admin-manage-user" className="scroll-mt-24 rounded-2xl border border-brand-200 bg-white p-4 sm:p-6 space-y-5 outline-none">
    <div className="flex justify-between gap-3">
      <div><h3 id="admin-manage-user" className="font-bold text-lg text-slate-900">Gerenciar {member.displayName || 'usuário'}</h3><p className="mt-1 text-sm text-slate-500 break-all">{member.email || member.uid}</p></div>
      <button aria-label="Fechar gestão de usuário" onClick={onClose} disabled={busy} className="self-start rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
    </div>
    <div className="flex gap-2 flex-wrap" role="group" aria-label="Ações do usuário">
      {[['credits', 'Créditos', Wallet], ['account', 'Conta', LockKeyhole], ['history', 'Histórico', History]].map(([id, label, Icon]) => <button key={id} type="button" disabled={busy || retryOnly} aria-pressed={tab === id} onClick={() => { setTab(id); setReason(''); setError(''); retry.current = null; }} className={`inline-flex items-center gap-2 ${secondary} ${tab === id ? 'border-brand-300 bg-brand-50 text-brand-800' : ''}`}><Icon className="h-4 w-4" />{label}</button>)}
    </div>
    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs sm:text-sm">
      <div><strong className="block text-lg text-slate-900">{member.credits}</strong>Saldo total</div>
      <div><strong className="block text-lg text-slate-900">{member.heldCredits || 0}</strong>Reservados</div>
      <div><strong className="block text-lg text-brand-800">{available}</strong>Disponíveis</div>
    </div>
    {member.accountUpdatePending && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Há uma alteração de conta aguardando sincronização do login. Abra o histórico para concluir a tentativa pendente.</p>}
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

    {tab === 'credits' && <form onSubmit={e => { e.preventDefault(); if (validAmount && reason.trim().length >= 5) apply('credits', { amount: operation === 'remove' ? -amount : amount, reason: reason.trim() }); }} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm font-semibold text-slate-700">Operação<select disabled={busy || retryOnly} value={operation} onChange={e => setOperation(e.target.value)} className={field}><option value="add">Adicionar créditos</option><option value="remove">Retirar créditos</option></select></label>
        <label className="block text-sm font-semibold text-slate-700">Quantidade<input required type="number" min={1} max={operation === 'remove' ? Math.min(available, 1000000) : 1000000} step={1} value={quantity} disabled={busy || retryOnly} onChange={e => setQuantity(e.target.value)} className={field} /></label>
      </div>
      <label className="block text-sm font-semibold text-slate-700">Justificativa do ajuste<textarea required minLength={5} maxLength={500} rows={3} value={reason} disabled={busy || retryOnly} onChange={e => setReason(e.target.value)} className={field} placeholder="Explique o motivo do ajuste." /></label>
      {validAmount && <p className="text-sm text-slate-600">Saldo após o ajuste: <strong>{member.credits + (operation === 'remove' ? -amount : amount)} créditos</strong>. As reservas serão mantidas.</p>}
      <button disabled={busy || !validAmount || reason.trim().length < 5} className={primary}>{busy ? 'Salvando…' : operation === 'remove' ? 'Retirar créditos' : 'Adicionar créditos'}</button>
    </form>}

    {tab === 'account' && <form onSubmit={e => { e.preventDefault(); if (!self && reason.trim().length >= 5) apply('account', { disabled: !member.disabled, reason: reason.trim() }); }} className="space-y-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">{member.disabled ? <LockKeyhole className="h-4 w-4 text-rose-600" /> : <UnlockKeyhole className="h-4 w-4 text-brand-600" />}Conta {member.disabled ? 'bloqueada' : 'ativa'}</p>
      <p className="text-sm text-slate-600">{member.disabled ? 'Desbloquear permite que a pessoa faça login novamente.' : 'Bloquear impede novos acessos e invalida as sessões existentes. Os livros e o histórico da conta serão preservados.'}</p>
      {self ? <p className="text-sm text-amber-800">Você não pode bloquear sua própria conta.</p> : <>
        <label className="block text-sm font-semibold text-slate-700">Justificativa da alteração<textarea required minLength={5} maxLength={500} rows={3} value={reason} disabled={busy || retryOnly || member.accountUpdatePending} onChange={e => setReason(e.target.value)} className={field} /></label>
        <button disabled={busy || member.accountUpdatePending || reason.trim().length < 5} className={member.disabled ? primary : 'rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-50'}>{busy ? 'Salvando…' : member.disabled ? 'Desbloquear conta' : 'Bloquear conta'}</button>
      </>}
    </form>}

    {tab === 'history' && <div className="space-y-3">
      <div className="flex items-center justify-between gap-3"><h4 className="font-bold text-slate-800">Histórico administrativo</h4><button type="button" className={secondary} onClick={loadHistory} disabled={historyLoading || busy}>Atualizar histórico</button></div>
      {historyError && <p role="alert" className="text-sm text-rose-700">{historyError}</p>}
      {historyLoading && <p role="status" className="text-sm text-slate-500">Carregando histórico…</p>}
      {!historyLoading && !history.length && <p className="text-sm text-slate-500">Nenhuma ação administrativa registrada para esta conta.</p>}
      {history.map(entry => <article key={entry.id} className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
        <p className="font-bold text-slate-800">{entry.type === 'credits' ? `${entry.amount > 0 ? '+' : ''}${entry.amount} crédito(s)` : entry.disabled ? 'Bloqueio de conta' : 'Desbloqueio de conta'}{entry.status === 'pending' && <span className="ml-2 text-xs text-amber-700">Sincronização pendente</span>}</p>
        <p className="text-slate-600 whitespace-pre-wrap break-words">{entry.reason}</p>
        {entry.type === 'credits' && <p className="text-xs text-slate-500">Saldo: {entry.previousCredits} → {entry.credits}</p>}
        <p className="text-xs text-slate-500 break-words">Admin: {entry.adminName || 'Administrador indisponível'} · {new Date(entry.createdAt).toLocaleString('pt-BR')}</p>
        {entry.status === 'pending' && entry.adminId === user.id && <button type="button" disabled={busy} className={secondary} onClick={() => apply('account', { disabled: entry.disabled, reason: entry.reason }, entry.requestId)}>Concluir sincronização</button>}
      </article>)}
      {cursor && <button className={secondary} type="button" onClick={more} disabled={historyLoading || busy}>Carregar mais ações</button>}
    </div>}
  </section>;
}
