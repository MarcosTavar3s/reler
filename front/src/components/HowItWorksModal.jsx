import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Library,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const steps = [
  {
    icon: Library,
    title: 'Adicione um livro',
    description: 'Cadastre um exemplar que você deseja disponibilizar, informando o estado de conservação e o local de encontro que prefere.',
  },
  {
    icon: Search,
    title: 'Encontre uma leitura',
    description: 'Use a busca e os filtros para localizar títulos, categorias e livros próximos de você.',
  },
  {
    icon: MessageSquare,
    title: 'Proponha a troca',
    description: 'Escolha um livro da sua estante e envie uma proposta. A outra pessoa decide se quer aceitar.',
  },
  {
    icon: MapPin,
    title: 'Combine e confirme',
    description: 'Conversem pelo chat, definam um ponto de encontro e confirmem a troca quando ela acontecer.',
  },
];

export default function HowItWorksModal() {
  const { isHowItWorksOpen, setIsHowItWorksOpen } = useApp();

  if (!isHowItWorksOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm animate-in fade-in sm:p-6">
      <section
        className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-it-works-title"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-700">Guia rápido</p>
              <h2 id="how-it-works-title" className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                Como funciona a REler
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Uma forma simples de colocar livros em circulação na comunidade.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsHowItWorksOpen(false)}
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 cursor-pointer"
            aria-label="Fechar guia"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-7 overflow-y-auto px-5 py-6 text-sm sm:px-7">
          <section>
            <h3 className="text-sm font-bold text-slate-900">Troque em quatro passos</h3>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <li key={title} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-xs font-bold text-brand-800">
                    {index + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                      <Icon className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                      {title}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-950">
              <Zap className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Créditos de troca
            </div>
            <p className="mt-1.5 text-xs leading-5 text-brand-900/80">
              Créditos permitem iniciar propostas e mantêm a circulação de livros equilibrada entre os leitores.
            </p>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-slate-700"><strong className="block text-brand-800">+1 crédito</strong> ao cadastrar um livro</div>
              <div className="rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-slate-700"><strong className="block text-brand-800">−1 crédito</strong> ao enviar uma proposta</div>
              <div className="rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-slate-700"><strong className="block text-brand-800">+1 crédito</strong> ao concluir uma troca</div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-slate-900">Para uma troca tranquila</h3>
            <ul className="mt-3 grid gap-2.5 text-xs leading-5 text-slate-600 sm:grid-cols-2">
              <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /><span>Descreva com honestidade marcas, grifos e o estado físico do livro.</span></li>
              <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /><span>Confira as informações do exemplar antes de aceitar uma proposta.</span></li>
              <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /><span>Prefira pontos de encontro movimentados e definidos pela comunidade.</span></li>
              <li className="flex gap-2.5"><MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /><span>Use o chat para alinhar dia, horário e os detalhes da entrega.</span></li>
            </ul>
          </section>

          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">O que você precisa saber</h3>
            <div className="mt-3 space-y-2 text-xs leading-5 text-slate-600">
              <p><strong className="text-slate-800">A REler não é uma loja:</strong> as trocas são gratuitas e acontecem diretamente entre leitores.</p>
              <p><strong className="text-slate-800">Cada proposta é voluntária:</strong> ninguém é obrigado a aceitar, e você mantém o controle sobre os livros da sua estante.</p>
              <p><strong className="text-slate-800">O encontro é presencial:</strong> confirme a troca apenas depois de conferir os livros combinados.</p>
            </div>
          </section>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
          <button
            onClick={() => setIsHowItWorksOpen(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 cursor-pointer"
          >
            Entendi
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </footer>
      </section>
    </div>
  );
}
