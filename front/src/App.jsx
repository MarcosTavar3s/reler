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
import { BookOpen, Sparkles, ArrowRight, ShieldCheck, Leaf, HeartHandshake } from 'lucide-react';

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
            
            {/* Banner de Boas-vindas Comunitário */}
            <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl pointer-events-none"></div>

              <div className="relative z-10 max-w-2xl">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 bg-white/10 backdrop-blur-md text-brand-200 text-xs font-extrabold uppercase tracking-wider rounded-full border border-white/10">
                    Comunidade Universitária • UFRN
                  </span>
                  <span className="px-3 py-1 bg-accent-400 text-accent-950 text-xs font-black rounded-full flex items-center gap-1 shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 fill-accent-950" />
                    Permuta 1:1 Direta
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                  Dê uma nova vida aos seus livros. Troque sem custos na sua comunidade.
                </h1>

                <p className="text-brand-100/90 text-sm sm:text-base mt-2.5 leading-relaxed">
                  Cadastre exemplares que você já leu, ganhe créditos de troca e combine encontros presenciais seguros na BCZM, Centro de Convivência e polos de Natal.
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    onClick={handleOpenAdd}
                    className="px-5 py-2.5 bg-white text-brand-900 hover:bg-brand-50 font-extrabold text-xs sm:text-sm rounded-xl shadow-lg transition-all active:scale-95 cursor-pointer"
                  >
                    + Adicionar Livro ao Acervo (+1 Crédito ⚡)
                  </button>
                  <button
                    onClick={() => setActiveTab('my_collection')}
                    className="px-4 py-2.5 bg-brand-700/60 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm rounded-xl border border-brand-500/30 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Ver Minha Estante Virtual</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Badges de Destaque no Rodapé do Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8 pt-6 border-t border-brand-700/40 text-xs text-brand-200">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-400 shrink-0" />
                  <span>Encontros seguros no campus</span>
                </div>
                <div className="flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-brand-400 shrink-0" />
                  <span>Economia circular sem embalagens</span>
                </div>
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-accent-300 shrink-0" />
                  <span>100% gratuito e comunitário</span>
                </div>
              </div>
            </div>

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
            <span>Livro Livre • Protótipo Tecnológico CTA3</span>
          </div>
          <p>
            Desenvolvido conforme os requisitos descritos em <strong className="text-slate-700">solucao_explicado.pdf</strong>. Foco em Gestão de Acervo (RF02) e Buscas & Filtros (RF03).
          </p>
          <p className="text-[11px] text-slate-400">
            Ambiente Acadêmico UFRN • Integração com Google Books API e Open Library API
          </p>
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
