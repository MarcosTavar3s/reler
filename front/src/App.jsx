import React, { useEffect, useState } from 'react';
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
import { BookOpen } from 'lucide-react';
import DiscoveryHero from './components/DiscoveryHero';
import AdminDashboard from './components/AdminDashboard';
import LegalDocumentsModal from './components/LegalDocumentsModal';

function MainLayout() {
  const [legalDocument, setLegalDocument] = useState(null);
  const { user, activeTab, isBookFormOpen, selectedBookForDetail, selectedBookForSwap, isHowItWorksOpen, isProfileModalOpen } = useApp();
  const modalOpen = Boolean(isBookFormOpen || selectedBookForDetail || selectedBookForSwap || isHowItWorksOpen || isProfileModalOpen);
  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [modalOpen]);


  return (
    <div className="app-shell min-h-dvh bg-[#f7f8f5] flex flex-col">
      <a href="#main-content" className="skip-link">Pular para o conteúdo</a>
      {/* Barra de Navegação Superior */}
      <Navbar />

      {/* Conteúdo Principal */}
      <main id="main-content" className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-7">
        
        {/* Aba 1: Explorar Acervo & Filtros (RF03) */}
        {activeTab === 'explore' && (
          <div className="space-y-5 sm:space-y-7">
            
            <DiscoveryHero />

            {/* Componente de Busca e Filtros Facetados (RF03) */}
            <SearchBarAndFilters />

            {/* Grid de Livros com Seleção e Ação de Troca */}
            <BookGrid />
          </div>
        )}

        {/* Aba 2: Gestão de Acervo Pessoal (RF02) */}
        {activeTab === 'my_collection' && <MyCollection />}

        {/* Aba 3: Trocas & Chat de Agendamento (RF04, RF05, RF06) */}
        {activeTab === 'swaps' && <SwapsAndChat />}
        {activeTab === 'admin' && (user.isAdmin ? <AdminDashboard /> : <p role="alert" className="p-6 text-slate-600">Acesso exclusivo para administradores.</p>)}

      </main>

      {/* Rodapé da Aplicação */}
      <footer className="bg-white border-t border-slate-200 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 space-y-2">
          <div className="flex items-center justify-center gap-2 font-bold text-slate-700 text-sm">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <span>© REler 2026 • Todos os direitos reservados</span>
          </div>
          <nav aria-label="Informações legais" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2">
            <button type="button" onClick={() => setLegalDocument('terms')} className="underline underline-offset-4 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 cursor-pointer">Termos de Uso</button>
            <button type="button" onClick={() => setLegalDocument('privacy')} className="underline underline-offset-4 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 cursor-pointer">Política de Privacidade</button>
          </nav>
        </div>
      </footer>

      {/* Modais Globais */}
      <BookDetailModal />
      <BookFormModal />
      <SwapProposalModal />
      <HowItWorksModal />
      <ProfileSettingsModal />
      <ToastNotification />
      {legalDocument && <LegalDocumentsModal initialDocument={legalDocument} onClose={() => setLegalDocument(null)} />}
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
