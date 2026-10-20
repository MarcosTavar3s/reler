import React, { useId, useState } from 'react';

const number = value => value.toLocaleString('pt-BR');
const percent = value => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
const series = [
  { key: 'users', label: 'Usuários', color: '#078d87' },
  { key: 'books', label: 'Livros', color: '#6366f1' },
  { key: 'swaps', label: 'Pedidos', color: '#d97706' },
];
const swapLabels = [
  ['pendente', 'Pendentes', '#94a3b8'], ['aceita', 'Aceitos', '#38bdf8'],
  ['agendada', 'Agendados', '#6366f1'], ['aguardando_confirmacao', 'Aguardando confirmação', '#a78bfa'],
  ['concluida', 'Concluídos', '#078d87'], ['recusada', 'Recusados', '#fb7185'],
  ['cancelada', 'Cancelados', '#f59e0b'], ['expirada', 'Expirados', '#cbd5e1'],
  ['em_disputa', 'Em análise', '#e11d48'],
];
const bookLabels = [
  ['disponivel', 'Disponíveis', '#078d87'], ['em_negociacao', 'Em negociação', '#6366f1'],
  ['trocado', 'Trocados / doados', '#d97706'], ['pausado', 'Pausados', '#94a3b8'],
];

function ChartCard({ title, description, children, className = '' }) {
  const id = useId();
  return <section aria-labelledby={id} className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 ${className}`}>
    <h3 id={id} className="font-bold text-slate-900">{title}</h3>
    <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
    {children}
  </section>;
}

function ActivityChart({ activity }) {
  const [days, setDays] = useState(7);
  const [visible, setVisible] = useState(series.map(item => item.key));
  const data = activity.slice(-days);
  const activeSeries = series.filter(item => visible.includes(item.key));
  const max = Math.max(4, ...data.flatMap(item => activeSeries.map(s => item[s.key])));
  const ceiling = Math.ceil(max / 4) * 4;
  const x = index => 48 + index * 536 / Math.max(data.length - 1, 1);
  const y = value => 180 - value / ceiling * 152;
  const dayLabel = date => date.slice(5).split('-').reverse().join('/');
  const hasData = data.some(item => activeSeries.some(s => item[s.key] > 0));
  return <ChartCard title="Evolução da comunidade" description="Novos registros por dia · horário de Brasília. Inclui hoje, com dados parciais." className="lg:col-span-2">
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Séries do gráfico">
        {series.map(item => <button type="button" key={item.key} aria-pressed={visible.includes(item.key)}
          onClick={() => setVisible(prev => prev.includes(item.key) ? prev.length > 1 ? prev.filter(key => key !== item.key) : prev : [...prev, item.key])}
          className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold ${visible.includes(item.key) ? 'border-slate-200 text-slate-700' : 'border-transparent text-slate-400'}`}>
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />{item.label}
        </button>)}
      </div>
      <div role="group" aria-label="Período do gráfico" className="flex rounded-lg bg-slate-100 p-1">
        {[7, 14].map(value => <button type="button" key={value} aria-pressed={days === value} onClick={() => setDays(value)}
          className={`rounded-md px-3 py-1.5 text-xs font-bold ${days === value ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500'}`}>{value} dias</button>)}
      </div>
    </div>
    <svg viewBox="0 0 620 220" role="img" aria-label={`Evolução diária de ${activeSeries.map(s => s.label.toLowerCase()).join(', ')} nos últimos ${days} dias. Valores na tabela abaixo.`} className="mt-5 w-full">
      {[0, 1, 2, 3, 4].map(step => <g key={step}>
        <line x1="48" x2="584" y1={y(ceiling * step / 4)} y2={y(ceiling * step / 4)} stroke="#e2e8f0" strokeDasharray="4 5" />
        <text x="36" y={y(ceiling * step / 4) + 4} textAnchor="end" fontSize="11" fill="#64748b">{number(ceiling * step / 4)}</text>
      </g>)}
      {data.map((item, index) => (days === 7 || index % 2 === 0 || index === data.length - 1) && <text key={item.date} x={x(index)} y="207" textAnchor="middle" fontSize="12" fill="#64748b">{dayLabel(item.date)}</text>)}
      {activeSeries.map(item => <g key={item.key}>
        <polyline points={data.map((entry, index) => `${x(index)},${y(entry[item.key])}`).join(' ')} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((entry, index) => <circle key={entry.date} cx={x(index)} cy={y(entry[item.key])} r="4" stroke="white" strokeWidth="2" fill={item.color}>
          <title>{dayLabel(entry.date)}: {number(entry[item.key])} {item.label.toLowerCase()}</title>
        </circle>)}
      </g>)}
    </svg>
    {!hasData && <p role="status" className="text-center text-xs text-slate-500">Nenhum registro nas séries selecionadas neste período.</p>}
    <details className="mt-3 text-xs text-slate-500">
      <summary className="w-fit cursor-pointer rounded font-semibold text-brand-800">Ver valores do gráfico</summary>
      <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs">
        <caption className="sr-only">Novos registros diários da comunidade</caption>
        <thead><tr><th scope="col" className="py-2">Dia</th>{activeSeries.map(item => <th scope="col" key={item.key} className="py-2 text-right">{item.label}</th>)}</tr></thead>
        <tbody>{data.map(entry => <tr key={entry.date} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium">{entry.date.split('-').reverse().join('/')}</th>{activeSeries.map(item => <td key={item.key} className="py-2 text-right tabular-nums">{number(entry[item.key])}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
    <p className="mt-3 text-[11px] leading-5 text-slate-400">Registros sem data de criação entram nos totais, mas não na evolução diária.</p>
  </ChartCard>;
}

function distribution(labels, counts, total) {
  const items = labels.map(([key, label, color]) => ({ label, color, value: counts[key] || 0 }));
  const other = Math.max(0, total - items.reduce((sum, item) => sum + item.value, 0));
  return other ? [...items, { label: 'Outros / sem status', color: '#475569', value: other }] : items;
}

function Distribution({ items, total, stacked = false }) {
  const largest = Math.max(1, ...items.map(item => item.value));
  return <>
    {stacked && <div className="mt-6 flex h-5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      {items.filter(item => item.value).map(item => <div key={item.label} style={{ width: `${item.value / total * 100}%`, background: item.color }} />)}
    </div>}
    {!total && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">Ainda não há registros para visualizar.</p>}
    <ul className="mt-5 space-y-3">{items.map(item => <li key={item.label}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="flex min-w-0 items-center gap-2 text-slate-600"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color }} />{item.label}</span>
        <span className="shrink-0 font-bold tabular-nums text-slate-800">{number(item.value)} <span className="ml-1 font-normal text-slate-400">{percent(total ? item.value / total * 100 : 0)}</span></span>
      </div>
      {!stacked && <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${item.value / largest * 100}%`, background: item.color }} /></div>}
    </li>)}</ul>
  </>;
}

export default function AdminAnalytics({ overview }) {
  const analytics = overview.analytics;
  if (!analytics) return null;
  const { swapStatuses: swaps, bookStatuses: books } = analytics;
  const donationPercent = overview.swaps ? analytics.donations / overview.swaps * 100 : 0;
  return <section aria-label="Indicadores e gráficos da comunidade" className="space-y-6">
    <div className="grid gap-4 lg:grid-cols-3">
      <ActivityChart activity={analytics.activity} />
      <ChartCard title="Situação dos pedidos" description="Trocas e doações por etapa · todo o histórico.">
        <Distribution items={distribution(swapLabels, swaps, overview.swaps)} total={overview.swaps} />
      </ChartCard>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <ChartCard title="Disponibilidade do acervo" description="Distribuição dos exemplares cadastrados atualmente.">
        <Distribution items={distribution(bookLabels, books, overview.books)} total={overview.books} stacked />
      </ChartCard>
      <ChartCard title="Trocas e doações" description="Participação de cada modalidade em todos os pedidos.">
        <div className="mt-5 flex flex-wrap items-center gap-6">
          <div className="relative h-32 w-32 shrink-0 rounded-full" role="img" aria-label={`${number(analytics.donations)} doações e ${number(overview.swaps - analytics.donations)} trocas`}
            style={{ background: overview.swaps ? `conic-gradient(#078d87 0% ${donationPercent}%, #6366f1 ${donationPercent}% 100%)` : '#f1f5f9' }}>
            <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white"><span className="text-2xl font-extrabold tabular-nums text-slate-900">{number(overview.swaps)}</span><span className="text-xs text-slate-500">pedidos</span></div>
          </div>
          <div className="min-w-0 flex-1"><Distribution total={overview.swaps} stacked items={[
            { label: 'Doações', value: analytics.donations, color: '#078d87' },
            { label: 'Trocas', value: overview.swaps - analytics.donations, color: '#6366f1' },
          ]} /></div>
        </div>
      </ChartCard>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-600">
      <p><strong>{number(analytics.blockedUsers)}</strong> contas bloqueadas · <strong>{number(analytics.pendingAccounts)}</strong> alterações de conta com sincronização pendente</p>
      <p>Atualizado em {new Date(analytics.generatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })} (Brasília)</p>
    </div>
  </section>;
}
