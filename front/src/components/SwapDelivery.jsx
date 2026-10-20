import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import SwapReportButton from './SwapReportButton';
export default function SwapDelivery({ swap, busy, run }) {
  const { user, api, confirmReceipt } = useApp();
  const [token, setToken] = useState(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [received, setReceived] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [error, setError] = useState('');
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let alive = true;
    setQr('');
    if (token) QRCode.toDataURL(token.code, { width: 220, margin: 2 }).then(url => { if (alive) setQr(url); }).catch(() => {
      if (alive) setError('QR indisponível. Use o código manual.');
    });
    return () => { alive = false; };
  }, [token]);
  const donor = swap.kind === 'doacao' && swap.type === 'recebida';
  const mine = swap.confirmedBy.includes(user.id);
  const theirs = swap.confirmedBy.includes(swap.otherUser.id);
  const remaining = token ? Math.max(0, Math.ceil((Date.parse(token.expiresAt) - clock) / 1000)) : 0;
  const generate = () => run(async () => {
    try { setToken(await api.createDeliveryToken(swap.id)); setError(''); return true; }
    catch (e) { setError(e.message); return false; }
  });
  return (
    <section className="rounded-2xl bg-brand-50 border border-brand-200 p-4 space-y-4">
      <h3 className="font-bold text-brand-950">Confirmar a entrega no encontro</h3>
      <p className="text-sm text-brand-900">Confirme somente depois da entrega presencial. Cada pessoa usa o código da outra; a operação termina após as duas confirmações.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white p-4 border border-brand-100">
          <p className="text-sm font-bold mb-3">1. Mostre seu código para {swap.otherUser.name}</p>
          {theirs ? <p className="text-sm text-brand-700">O outro leitor já confirmou sua parte.</p> : <>
            {token && remaining > 0 && <>
              {qr && <img src={qr} alt="QR com seu código de entrega" width="220" height="220" className="mx-auto" />}
              <p className="font-mono text-xl font-bold text-center tracking-widest select-all">{token.code}</p>
              <p className="text-xs text-slate-500 text-center mt-1">Válido por {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</p>
            </>}
            {token && !remaining && <p className="text-sm text-rose-700">Código expirado. Gere outro.</p>}
            <button type="button" disabled={busy} onClick={generate}
              className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
              {token ? 'Gerar novo código' : 'Gerar QR / código'}
            </button>
          </>}
        </div>
        <div className="rounded-xl bg-white p-4 border border-brand-100">
          {mine ? <p className="text-sm text-brand-800 font-semibold">Você confirmou a entrega. Aguardando {swap.otherUser.name}.</p> : <form onSubmit={e => {
            e.preventDefault();
            run(() => confirmReceipt(swap.id, code.trim().toUpperCase()));
          }} className="space-y-3">
            <p className="text-sm font-bold text-slate-900">2. Use o código do outro leitor</p><label className="block text-sm font-semibold">Código do outro leitor
              <input value={code} onChange={e => setCode(e.target.value.replace(/\s/g, '').toUpperCase())}
                required maxLength={10} pattern="[A-Fa-f0-9]{10}" autoComplete="off"
                className="block w-full mt-2 border border-slate-200 rounded-xl p-3 font-mono tracking-widest focus:ring-2 focus:ring-brand-500 focus:outline-none" placeholder="10 caracteres" />
            </label>
            <p className="text-xs text-slate-500">Você pode ler o QR com a câmera do celular e inserir o código aqui.</p>
            <label className="flex items-start gap-3 text-sm leading-6 text-slate-700 rounded-xl bg-slate-50 border border-slate-200 p-3">
              <input className="mt-1 h-4 w-4 accent-brand-600 shrink-0" type="checkbox" checked={received} onChange={e => setReceived(e.target.checked)} required />
              {donor ? 'Entreguei o livro combinado à outra pessoa.' : 'Recebi e conferi o livro combinado.'}
            </label>
            <button disabled={busy || !received || code.length !== 10}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{donor ? 'Confirmar que entreguei' : 'Confirmar meu recebimento'}</button>
          </form>}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <div className="border-t border-brand-200 pt-4">
        <p className="mb-3 text-sm text-brand-900">Algo deu errado? Envie uma denúncia para análise do administrador antes de finalizar.</p>
        <SwapReportButton swap={swap} source="finalizacao" disabled={busy} run={run} />
      </div>
    </section>
  );
}

