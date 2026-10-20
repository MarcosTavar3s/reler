import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Bell, Wallet, LockKeyhole, ChevronDown } from 'lucide-react';
import { db } from '../services/firebase';
import { useApp } from '../context/AppContext';
import CreditExplanation from './CreditExplanation';

const descriptions = { hold: 'Crédito reservado para receber doação', release: 'Reserva liberada',
  received: 'Livro recebido por doação', donated: 'Livro doado', migration: 'Estorno de crédito do fluxo anterior', admin_adjustment: 'Ajuste de créditos pelo administrador' };
export default function SwapInbox() {
  const { user, openConversation } = useApp();
  const [alerts, setAlerts] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const stops = [
      onSnapshot(query(collection(db, 'users', user.id, 'notifications'), orderBy('createdAt', 'desc'), limit(20)),
        snap => setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
        () => setError('Não foi possível sincronizar avisos. Suas trocas continuam disponíveis abaixo.')),
      onSnapshot(query(collection(db, 'users', user.id, 'creditTransactions'), orderBy('createdAt', 'desc'), limit(20)),
        snap => setLedger(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
        () => setError('Não foi possível sincronizar o histórico de créditos.')),
    ];
    return () => stops.forEach(stop => stop());
  }, [user.id]);
  const held = user.heldCredits || 0;
  const available = Math.max(0, user.credits - held);
  const unread = alerts.filter(a => !a.read).length;
  return <section aria-label="Créditos e avisos" className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
    <div className="grid sm:grid-cols-2">
      <div className="p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><Wallet className="w-4 h-4" />Seus créditos</p>
        <div className="flex gap-8 mt-3">
          <div><p className="text-3xl font-extrabold text-brand-800">{available}</p><p className="text-sm font-semibold text-slate-700">Disponíveis</p><p className="text-xs text-slate-500 mt-1">Para receber doações</p></div>
          <div><p className="text-3xl font-extrabold text-slate-500">{held}</p><p className="text-sm font-semibold text-slate-700 flex gap-1 items-center"><LockKeyhole className="w-3 h-3" />Reservados</p><p className="text-xs text-slate-500 mt-1">Em pedidos de doação</p></div>
        </div>
      </div>
      <div className="p-5 sm:p-6 bg-slate-50 border-t sm:border-t-0 sm:border-l border-slate-200">
        <h2 className="text-sm font-bold text-slate-900">Reserva não é gasto</h2>
        <p className="text-sm leading-6 text-slate-600 mt-2">Ao pedir uma doação, 1 crédito fica reservado. Na conclusão, ele sai do seu saldo e quem doa ganha 1.</p>
        <p className="text-xs leading-5 text-slate-500 mt-2">Se o pedido for recusado, cancelado ou expirar, a reserva volta a ficar disponível.</p>
      </div>
    </div>
    <details className="group border-t border-slate-200">
      <summary className="flex items-center justify-between cursor-pointer px-5 py-4 text-sm font-bold text-brand-800 hover:bg-brand-50">
        Entenda como ganhar e usar créditos<ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform" />
      </summary>
      <div className="px-5 pb-5"><CreditExplanation /></div>
    </details>
    <div className="grid sm:grid-cols-2 border-t border-slate-200">
      <details className="group px-5 py-4">
        <summary className="text-sm font-semibold cursor-pointer flex items-center gap-2"><Bell className="w-4 h-4 text-slate-500" />Avisos
          {unread > 0 && <span className="bg-brand-100 text-brand-800 px-2 py-0.5 rounded-full text-xs">{unread} novos</span>}
          <ChevronDown className="w-4 h-4 ml-auto group-open:rotate-180" />
        </summary>
        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
          {!alerts.length && <p className="text-sm text-slate-500 py-2">Você está em dia. Novidades sobre seus pedidos aparecem aqui.</p>}
          {alerts.map(a => <button key={a.id} onClick={() => openConversation(a.swapId)}
            className={'block w-full text-left p-3 rounded-lg text-sm hover:bg-slate-100 ' + (a.read ? 'text-slate-600' : 'bg-brand-50 text-brand-900 font-semibold')}>
            {a.text}<span className="block mt-1 text-xs font-normal text-slate-500">{new Date(a.createdAt).toLocaleString('pt-BR')}</span>
          </button>)}
        </div>
      </details>
      <details className="group px-5 py-4 border-t sm:border-t-0 sm:border-l border-slate-200">
        <summary className="text-sm font-semibold cursor-pointer flex items-center justify-between">Histórico de créditos<ChevronDown className="w-4 h-4 group-open:rotate-180" /></summary>
        <ul className="mt-3 text-sm space-y-3 max-h-64 overflow-y-auto">
          {!ledger.length && <li className="text-slate-500 py-2">Suas reservas e doações aparecerão aqui.</li>}
          {ledger.map(entry => <li key={entry.id} className="flex justify-between border-t border-slate-100 pt-3 gap-3">
            <span className="text-slate-700">{descriptions[entry.event] || entry.event}{entry.event === 'admin_adjustment' && <span className="block mt-1 text-xs text-slate-500 break-words">{entry.reason}</span>}<time className="block text-xs text-slate-500 mt-1">{new Date(entry.createdAt).toLocaleString('pt-BR')}</time></span>
            <strong className={'shrink-0 text-xs rounded-lg px-2 py-1 self-start ' + (entry.amount > 0 ? 'bg-brand-50 text-brand-800' : 'bg-slate-100 text-slate-600')}>
              {entry.event === 'hold' ? 'Reserva' : entry.event === 'release' ? 'Liberado' : (entry.amount > 0 ? '+' : '') + entry.amount}
            </strong>
          </li>)}
        </ul>
      </details>
    </div>
    {error && <p role="status" className="px-5 pb-4 text-sm text-amber-700">{error}</p>}
  </section>;
}
