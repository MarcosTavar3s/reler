import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AdminUserManagement from './AdminUserManagement';
import AdminAnalytics from './AdminAnalytics';
import AdminMetrics from './AdminMetrics';

const secondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50';

function IncidentCard({ incident, onResolve, disabled }) {
  const [reason, setReason] = useState('');
  const [action, setAction] = useState('resume');
  return (
    <article className="rounded-2xl border border-amber-200 bg-white p-4 sm:p-5 space-y-4">
      <div>
        <span className="text-xs font-bold uppercase tracking-wide text-amber-700">{incident.kind === 'doacao' ? 'Doação' : 'Troca'} em análise</span>
        <h3 className="mt-1 font-bold text-slate-900 break-words">{incident.requestedBookTitle}</h3>
        <p className="mt-1 text-xs text-slate-500 break-all">Pedido {incident.id}</p>
      </div>
      <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950 whitespace-pre-wrap break-words">{incident.reason || 'Sem descrição da denúncia.'}</div>
      <div className="space-y-1 text-xs text-slate-500 break-words">
        <p className="font-semibold text-slate-700">Origem: {incident.source === 'conversa' ? 'Conversa' : incident.source === 'finalizacao' ? 'Finalização da troca' : 'Pedido de troca ou doação'}</p>
        <p>Participantes: {incident.participantNames?.join(' · ') || 'Não informados'}</p>
        <p>Relatado por: {incident.openedByName || 'Não informado'}</p>
        {incident.openedAt && <p>Registro: {new Date(incident.openedAt).toLocaleString('pt-BR')}</p>}
      </div>
      <form className="space-y-3 border-t border-slate-100 pt-4" onSubmit={async e => {
        e.preventDefault();
        await onResolve(incident.id, action, reason.trim());
      }}>
        <label className="block text-sm font-semibold text-slate-700">Decisão
          <select value={action} onChange={e => setAction(e.target.value)} disabled={disabled} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <option value="resume">Retomar o pedido</option>
            <option value="cancel">Cancelar o pedido</option>
          </select>
        </label>
        <p className="text-xs text-slate-500">{action === 'cancel' ? 'O pedido será cancelado, liberando os livros e a reserva de crédito da doação, quando houver.' : 'O pedido voltará à etapa anterior ao incidente para que os participantes continuem.'}</p>
        <label className="block text-sm font-semibold text-slate-700">Justificativa da decisão
          <textarea value={reason} onChange={e => setReason(e.target.value)} required minLength={5} maxLength={1000} disabled={disabled} rows={3}
            placeholder="Descreva o motivo da decisão (mínimo de 5 caracteres)." className="mt-1 block w-full resize-y rounded-xl border border-slate-200 p-3 text-sm font-normal" />
        </label>
        <p className="text-xs text-slate-500">A decisão e o administrador responsável ficam registrados no histórico.</p>
        <button type="submit" disabled={disabled || reason.trim().length < 5} className={primary}>{disabled ? 'Salvando…' : 'Registrar decisão'}</button>
      </form>
    </article>
  );
}

export default function AdminDashboard() {
  const { api, showToast, user, refreshData } = useApp();
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [managing, setManaging] = useState(false);
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [userCursor, setUserCursor] = useState(null);
  const [incidentCursor, setIncidentCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paging, setPaging] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextOverview, userPage, incidentPage] = await Promise.all([api.adminOverview(), api.adminUsers(), api.adminIncidents()]);
      setOverview(nextOverview);
      setUsers(userPage.items); setUserCursor(userPage.nextCursor);
      setIncidents(incidentPage.items); setIncidentCursor(incidentPage.nextCursor);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  const loadMore = async resource => {
    setPaging(resource);
    try {
      const page = resource === 'users' ? await api.adminUsers(userCursor) : await api.adminIncidents(incidentCursor);
      const append = prev => [...new Map([...prev, ...page.items].map(item => [item.uid || item.id, item])).values()];
      if (resource === 'users') { setUsers(append); setUserCursor(page.nextCursor); }
      else { setIncidents(append); setIncidentCursor(page.nextCursor); }
    } catch (err) { showToast(err.message, 'error'); }
    finally { setPaging(null); }
  };

  const resolve = async (id, action, reason) => {
    setResolving(true);
    try {
      await api.resolveIncident(id, action, reason);
      showToast('Decisão registrada com sucesso.');
      await load();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setResolving(false); }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800"><ShieldCheck className="h-3.5 w-3.5" />Administrador</span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Painel administrativo</h1>
          <p className="mt-2 text-sm text-slate-500">Acompanhe o crescimento da comunidade, a circulação de livros e os pedidos que precisam de atenção.</p>
        </div>
        <button onClick={load} disabled={loading || resolving || managing || Boolean(paging)} className={secondary}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Atualizar painel</button>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error} Use “Atualizar painel” para tentar novamente.</div>}
      {loading && <p role="status" className="text-sm text-slate-500">Carregando dados administrativos…</p>}

      {!loading && !error && overview && <>
        <AdminMetrics overview={overview} />

        <AdminAnalytics overview={overview} />

        <section aria-labelledby="admin-incidents" className="space-y-4">
          <h2 id="admin-incidents" className="text-lg font-bold text-slate-900">Denúncias para análise</h2>
          {incidents.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-brand-600" />
            <p className="mt-3 font-semibold text-slate-700">Nenhuma denúncia aberta</p>
            <p className="mt-1 text-sm text-slate-500">Denúncias enviadas pela conversa ou pela finalização da troca aparecerão aqui.</p>
          </div> : <div className="grid gap-4 lg:grid-cols-2">{incidents.map(incident => <IncidentCard key={incident.id} incident={incident} onResolve={resolve} disabled={resolving || managing || Boolean(paging)} />)}</div>}
          {incidentCursor && <button className={secondary} disabled={Boolean(paging) || resolving} onClick={() => loadMore('incidents')}>{paging === 'incidents' ? 'Carregando…' : 'Carregar mais denúncias'}</button>}
        </section>

        <section aria-labelledby="admin-users" className="space-y-4">
          <div className="flex items-center justify-between gap-3"><h2 id="admin-users" className="text-lg font-bold text-slate-900">Usuários da comunidade</h2><span className="text-xs text-slate-500">{users.length} exibidos</span></div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500"><tr><th scope="col" className="p-4">Usuário</th><th scope="col" className="p-4">Créditos</th><th scope="col" className="p-4">Trocas concluídas</th><th scope="col" className="p-4">Conta</th><th scope="col" className="p-4">Ações</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{users.map(member => <tr key={member.uid}>
                <td className="p-4 max-w-[15rem] sm:max-w-none break-words"><p className="font-semibold text-slate-800">{member.displayName || 'Sem nome'}</p><p className="mt-1 text-xs text-slate-500 break-all">{member.email || member.uid}</p></td>
                <td className="p-4 text-slate-700"><span className="font-semibold">{member.credits - (member.heldCredits || 0)} disponíveis</span><span className="block mt-1 text-xs text-slate-500">{member.heldCredits || 0} reservados</span></td>
                <td className="p-4 text-slate-600">{member.completedSwaps}</td>
                <td className="p-4 text-xs font-semibold"><span className={member.disabled ? 'text-rose-700' : 'text-brand-700'}>{member.disabled ? 'Bloqueada' : 'Ativa'}</span>{member.accountUpdatePending && <span className="block text-amber-700">Sincronização pendente</span>}</td>
                <td className="p-4"><button className={secondary} disabled={managing || resolving || Boolean(paging)} onClick={() => setSelectedUserId(member.uid)} aria-label={`Gerenciar ${member.displayName || member.email || member.uid}`}>Gerenciar</button></td>
              </tr>)}</tbody>
            </table>
            {users.length === 0 && <p className="p-6 text-sm text-slate-500">Nenhum usuário cadastrado.</p>}
          </div>
          {userCursor && <button className={secondary} disabled={Boolean(paging) || resolving || managing} onClick={() => loadMore('users')}>{paging === 'users' ? 'Carregando…' : 'Carregar mais usuários'}</button>}
          {selectedUserId && users.some(member => member.uid === selectedUserId) && <AdminUserManagement key={selectedUserId}
            member={users.find(member => member.uid === selectedUserId)} onBusyChange={setManaging} onClose={() => setSelectedUserId(null)}
            onChanged={updated => {
              setUsers(prev => prev.map(member => member.uid === updated.uid ? updated : member));
              if (updated.uid === user.id) refreshData();
              api.adminOverview().then(setOverview).catch(() => showToast('A conta foi atualizada. Atualize o painel para recarregar os indicadores.', 'info'));
            }} />}
        </section>
      </>}
    </div>
  );
}
