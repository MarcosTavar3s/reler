import React from 'react';
import { AlertTriangle, ArrowRightLeft, BookCheck, BookOpen, CheckCheck, Coins, TrendingUp, Users } from 'lucide-react';

const number = value => value.toLocaleString('pt-BR');

export default function AdminMetrics({ overview }) {
  const analytics = overview.analytics;
  const swaps = analytics?.swapStatuses || {};
  const books = analytics?.bookStatuses || {};
  const completed = swaps.concluida || 0;
  const closed = completed + (swaps.cancelada || 0) + (swaps.recusada || 0) + (swaps.expirada || 0);
  const ongoing = ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao'].reduce((sum, key) => sum + (swaps[key] || 0), 0);
  const metrics = [
    { label: 'Usuários cadastrados', value: number(overview.users), note: analytics ? `${number(analytics.blockedUsers)} contas bloqueadas` : 'Leitores da comunidade', Icon: Users },
    { label: 'Livros no acervo', value: number(overview.books), note: analytics ? `${number(books.pausado || 0)} anúncios pausados` : 'Exemplares cadastrados', Icon: BookOpen },
    { label: 'Trocas e doações', value: number(overview.swaps), note: analytics ? `${number(ongoing)} pedidos em andamento` : 'Todos os pedidos', Icon: ArrowRightLeft },
    { label: 'Denúncias em análise', value: number(overview.disputes), note: overview.disputes ? 'Pedidos aguardando revisão' : 'Nenhuma pendência de análise', Icon: AlertTriangle, attention: overview.disputes > 0 },
    ...(analytics ? [
      { label: 'Pedidos concluídos', value: number(completed), note: 'Trocas e doações finalizadas', Icon: CheckCheck },
      { label: 'Taxa de conclusão', value: closed ? (completed / closed * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '—', note: closed ? `${number(completed)} de ${number(closed)} pedidos encerrados` : 'Sem pedidos encerrados', Icon: TrendingUp },
      { label: 'Livros disponíveis', value: number(books.disponivel || 0), note: `${number(books.em_negociacao || 0)} em negociação`, Icon: BookCheck },
      { label: 'Créditos disponíveis', value: number(analytics.credits - analytics.heldCredits), note: `${number(analytics.heldCredits)} reservados em doações`, Icon: Coins },
    ] : []),
  ];
  return <section aria-labelledby="admin-metrics-title">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="admin-metrics-title" className="text-sm font-bold text-slate-800">Visão geral</h2>
      <p className="text-xs text-slate-500">Indicadores acumulados</p>
    </div>
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200/70 shadow-sm lg:grid-cols-4">
      {metrics.map(({ label, value, note, Icon, attention }) => <div key={label} className="relative min-w-0 bg-white p-4 sm:px-6 sm:py-5">
        <dt className="flex min-h-9 items-center justify-between gap-2">
          <span className="text-xs font-medium leading-5 text-slate-500 sm:text-sm">{label}</span>
          <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl min-[360px]:inline-flex ${attention ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-700'}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
        </dt>
        <dd className={`mt-2 break-words text-3xl font-extrabold tracking-tight tabular-nums sm:text-[2rem] ${attention ? 'text-amber-700' : 'text-slate-900'}`}>{value}</dd>
        <dd className="mt-1.5 text-[11px] leading-5 text-slate-400 sm:text-xs">{note}</dd>
      </div>)}
    </dl>
  </section>;
}
