import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import AuthGuard from './components/auth/AuthGuard';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import SearchBarAndFilters from './components/SearchBarAndFilters';
import BookGrid from './components/BookGrid';
import MyCollection from './components/MyCollection';
import SwapsAndChat from './components/SwapsAndChatModal';
import BookDetailModal from './components/BookDetailModal';
import BookFormModal from './components/BookFormModal';
import SwapProposalModal from './components/SwapProposalModal';
import HowItWorksModal from './components/HowItWorksModal';
import ProfileSettingsModal from './components/profile/ProfileSettingsModal';
import ToastNotification from './components/ToastNotification';
import {
  ArrowRight,
  BookOpen,
  Check,
  Library,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

function MainLayout() {
  const { activeTab, setActiveTab, setIsBookFormOpen, setBookToEdit } = useApp();
  const [totalResults, setTotalResults] = useState(0);

  const handleOpenAdd = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Barra de Navegação Superior */}
      <Navbar />

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* Aba 1: Explorar Acervo & Filtros (RF03) */}
        {activeTab === 'explore' && (
          <div className="space-y-6">
            
            {/* Atalho principal para a primeira ação de troca */}
            <section className="relative overflow-hidden rounded-2xl border border-brand-800 bg-gradient-to-br from-brand-950 via-brand-900 to-[#0b5558] px-5 py-6 text-white shadow-[0_14px_34px_rgba(15,74,76,0.18)] sm:px-8 sm:py-8">
              <div className="pointer-events-none absolute -right-20 top-0 hidden h-72 w-72 rounded-full border border-white/10 bg-white/[0.03] sm:block" />
              <div className="pointer-events-none absolute right-12 top-14 hidden h-40 w-40 rounded-full border border-white/10 sm:block" />

              <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-brand-100">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Comunidade de troca de livros
                  </div>

                  <h1 className="max-w-xl text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    Seu próximo livro pode estar mais perto do que você imagina.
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

                <aside className="rounded-2xl border border-white/15 bg-[#063f43]/60 p-4 backdrop-blur-sm lg:p-5" aria-label="Como funciona a troca">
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

              <div className="relative mt-6 flex flex-col gap-2 border-t border-white/10 pt-4 text-xs text-brand-100 sm:flex-row sm:items-center sm:gap-6">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />Trocas gratuitas entre leitores</span>
                <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-300" aria-hidden="true" />Encontros em locais definidos pela comunidade</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />Você decide quando aceitar uma troca</span>
              </div>
            </section>

            {/* Componente de Busca e Filtros Facetados (RF03) */}
            <SearchBarAndFilters totalResults={totalResults} />

            {/* Grid de Livros com Seleção e Ação de Troca */}
            <BookGrid onFilterCountChange={setTotalResults} />
          </div>
        )}

        {/* Aba 2: Gestão de Acervo Pessoal (RF02) */}
        {activeTab === 'my_collection' && <MyCollection />}

        {/* Aba 3: Trocas & Chat de Agendamento (RF04, RF05, RF06) */}
        {activeTab === 'swaps' && <SwapsAndChat />}

      </main>

      {/* Rodapé da Aplicação */}
      <footer className="bg-white border-t border-slate-200 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 space-y-2">
          <div className="flex items-center justify-center gap-2 font-bold text-slate-700 text-sm">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <span>© REler 2026 • Todos os direitos reservados</span>
          </div>
        </div>
      </footer>

      {/* Modais Globais */}
      <BookDetailModal />
      <BookFormModal />
      <SwapProposalModal />
      <HowItWorksModal />
      <ProfileSettingsModal />
      <ToastNotification />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGuard>
        <AppProvider>
          <MainLayout />
        </AppProvider>
      </AuthGuard>
    </AuthProvider>
  );
}
