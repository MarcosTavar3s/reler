import React from 'react';
import { ArrowRightLeft, Gift, BookOpen, Info } from 'lucide-react';

const rules = [
  { icon: ArrowRightLeft, title: 'Trocar um livro', value: '0', description: 'Um livro por outro. Seu saldo não muda.', tone: 'bg-brand-50 text-brand-800' },
  { icon: BookOpen, title: 'Receber doação', value: '−1', description: 'Você recebe sem oferecer outro livro.', tone: 'bg-amber-50 text-amber-800' },
  { icon: Gift, title: 'Doar um livro', value: '+1', description: 'Você entrega sem receber outro livro.', tone: 'bg-blue-50 text-blue-800' },
];
export default function CreditExplanation({ compact = false }) {
  return <div>
    <div className={compact ? 'space-y-2' : 'grid gap-3 sm:grid-cols-3'}>
      {rules.map(({ icon: Icon, title, value, description, tone }) => <div key={title}
        className={'rounded-xl border border-slate-200 bg-white p-3 ' + (compact ? 'flex items-center gap-3' : '')}>
        <div className={'flex items-center justify-center rounded-lg h-9 w-9 shrink-0 ' + tone}><Icon className="h-4 w-4" aria-hidden="true" /></div>
        <div className={compact ? 'flex-1 min-w-0' : 'mt-3'}>
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="text-xs leading-5 text-slate-600 mt-1">{description}</p>
        </div>
        <p className={'font-extrabold whitespace-nowrap ' + (compact ? 'text-lg' : 'text-2xl mt-2')}>
          {value}<span className="text-xs font-medium text-slate-500 ml-1">crédito{value === '0' ? 's' : ''}</span>
        </p>
      </div>)}
    </div>
    <p className="mt-3 flex gap-2 text-xs leading-5 text-slate-600"><Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>Os créditos de uma doação só mudam após os dois confirmarem a entrega. Trocas funcionam mesmo com saldo zero. Cadastrar um livro não gera crédito.</span></p>
  </div>;
}
