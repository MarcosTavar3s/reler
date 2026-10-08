import React from 'react';
import { ArrowRight, Check, Library, MapPin, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function DiscoveryHero() {
  const { setActiveTab, setBookToEdit, setIsBookFormOpen } = useApp();
  const handleOpenAdd = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };
  return (
            <section className="explore-hero relative overflow-hidden rounded-2xl border border-brand-800 bg-gradient-to-br from-brand-950 via-brand-900 to-[#0b5558] px-5 py-6 text-white shadow-[0_14px_34px_rgba(15,74,76,0.18)] sm:px-8 sm:py-8">
              <div className="pointer-events-none absolute -right-20 top-0 hidden h-72 w-72 rounded-full border border-white/10 bg-white/[0.03] sm:block" />
              <div className="pointer-events-none absolute right-12 top-14 hidden h-40 w-40 rounded-full border border-white/10 sm:block" />

              <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-brand-100">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Comunidade de troca de livros
                  </div>

                  <h1 className="max-w-xl text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    <span className="sm:hidden">Sua próxima leitura está por perto.</span>
                    <span className="hidden sm:inline">Seu próximo livro pode estar mais perto do que você imagina.</span>
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-brand-100 sm:text-base">
                    Doe um livro que você já leu, receba um crédito e encontre novas leituras na sua comunidade.
                  </p>

                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      onClick={handleOpenAdd}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-950 shadow-sm transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Cadastrar um livro
                    </button>
                    <button
                      onClick={() => setActiveTab('my_collection')}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] cursor-pointer"
                    >
                      Ver minha estante
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <aside className="hidden lg:block rounded-2xl border border-white/15 bg-[#063f43]/60 p-4 backdrop-blur-sm lg:p-5" aria-label="Como funciona a troca">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Library className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    Como funciona
                  </div>
                  <ol className="mt-4 space-y-3 text-xs text-brand-100">
                    {[
                      'Cadastre um livro disponível para troca.',
                      'Use seus créditos para solicitar outro título.',
                      'Combine o encontro em um ponto seguro.',
                    ].map((step, index) => (
                      <li className="flex items-start gap-2.5" key={step}>
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white">{index + 1}</span>
                        <span className="pt-0.5 leading-5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </aside>
              </div>

              <div className="relative mt-6 hidden gap-2 border-t border-white/10 pt-4 text-xs text-brand-100 sm:flex sm:flex-wrap sm:flex-row sm:items-center sm:gap-6">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />Trocas gratuitas entre leitores</span>
                <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-300" aria-hidden="true" />Encontros em locais definidos pela comunidade</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />Você decide quando aceitar uma troca</span>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-brand-100 sm:hidden"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />Trocas gratuitas entre leitores da comunidade</p>
            </section>
  );
}
