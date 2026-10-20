import CreditExplanation from './CreditExplanation';
import React, { useEffect, useRef, useState } from 'react';
import { 
  BookOpen, 
  Library, 
  ArrowRightLeft, 
  HelpCircle, 
  Plus, 
  Zap, 
  Star, 
  Sparkles,
  ChevronDown,
  LogOut,
  CheckCircle2,
  UserCog,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import relerSimbolo from '../assets/REler-simbolo.svg';

export default function Navbar() {
  const { logout } = useAuth();
  const headerRef = useRef(null);
  useEffect(() => {
    const dismiss = e => {
      if (e.type === 'keydown' && e.key !== 'Escape') return;
      if (e.type === 'keydown' || !headerRef.current?.contains(e.target)) {
        setShowProfileMenu(false);
        setShowCreditsInfo(false);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, []);
  const navigate = tab => {
    setActiveTab(tab);
    setShowProfileMenu(false);
    setShowCreditsInfo(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { 
    user, 
    activeTab, 
    setActiveTab, 
    myBooks, 
    swaps, 
    setIsBookFormOpen, 
    setBookToEdit,
    setIsHowItWorksOpen,
    setIsProfileModalOpen
  } = useApp();

  const [showCreditsInfo, setShowCreditsInfo] = useState(false);

  const activeSwapsCount = swaps.filter((s) => ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'em_disputa'].includes(s.status)).length;

  const handleOpenAddBook = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Logo & Identidade com o Símbolo Oficial */}
          <button aria-label="REler, ir para explorar" className="flex shrink-0 items-center gap-2 sm:gap-3 cursor-pointer group" onClick={() => navigate('explore')}>
            <img
              src={relerSimbolo}
              alt="REler"
              className="h-10 sm:h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-2xl sm:text-3xl text-[#304751] tracking-tight leading-none">
                  REler
                </span>
              </div>
            </div>
          </button>

          {/* Abas Principais de Navegação */}
          <nav className="hidden xl:flex shrink-0 whitespace-nowrap items-center gap-1 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/60">
            <button
              onClick={() => navigate('explore')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'explore'
                  ? 'bg-white text-brand-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Explorar</span>
            </button>

            <button
              onClick={() => navigate('my_collection')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all relative ${
                activeTab === 'my_collection'
                  ? 'bg-white text-brand-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Library className="w-4 h-4" />
              <span>Estante</span>
              <span className="px-1.5 py-0.2 text-xs font-bold rounded-full bg-slate-200 text-slate-700">
                {myBooks.length}
              </span>
            </button>

            <button
              onClick={() => navigate('swaps')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all relative ${
                activeTab === 'swaps'
                  ? 'bg-white text-brand-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Trocas</span>
              {activeSwapsCount > 0 && (
                <span className="px-1.5 py-0.2 text-xs font-bold rounded-full bg-accent-500 text-white animate-pulse">
                  {activeSwapsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsHowItWorksOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Como funciona</span>
            </button>
          </nav>

          {/* Créditos & Perfil */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Widget de Créditos de Troca (RF04 - Estilo Duolingo) */}
            <div className="relative">
              <button
                onClick={() => { setShowCreditsInfo(!showCreditsInfo); setShowProfileMenu(false); }}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-accent-50 hover:bg-accent-100 text-accent-900 rounded-xl border border-accent-200/80 transition-all font-bold text-xs sm:text-sm shadow-xs group"
                aria-expanded={showCreditsInfo} aria-label={"Créditos: " + Math.max(0, user.credits - (user.heldCredits || 0)) + " disponíveis. Entenda como funciona"} title="Créditos disponíveis para receber doações"
              >
                <Zap className="w-4 h-4 text-accent-500 fill-accent-400 group-hover:scale-110 transition-transform" />
                <span>{Math.max(0, user.credits - (user.heldCredits || 0))}</span>
                <span className="hidden sm:inline font-semibold text-accent-800">Créditos</span>
                <ChevronDown className="w-3 h-3 text-accent-600 opacity-60" />
              </button>

              {/* Popover Explicativo do Sistema de Créditos */}
              {showCreditsInfo && (
                <div data-credit-popover="true" className="fixed left-4 right-4 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 max-h-[calc(100dvh-6rem)] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-accent-200 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-2 text-accent-800 font-bold text-sm mb-2">
                    <Sparkles className="w-4 h-4 text-accent-500" />
                    <span>Seus créditos para doações</span>
                  </div>
                  <p className="text-xs text-slate-600 mb-3"><strong>{Math.max(0, user.credits - (user.heldCredits || 0))} disponíveis</strong> · {user.heldCredits || 0} reservados em pedidos de doação.</p>
                  <CreditExplanation compact />
                  <p className="text-xs text-slate-500 leading-5 mt-2">Reservas voltam a ficar disponíveis se o pedido for recusado, cancelado ou expirar.</p>

                  <button
                    onClick={() => setShowCreditsInfo(false)}
                    className="mt-3 w-full py-1 text-center text-xs font-semibold text-accent-700 hover:text-accent-800 bg-accent-50 rounded-lg hover:bg-accent-100"
                  >
                    Entendido
                  </button>
                </div>
              )}
            </div>

            {/* Botão de Cadastro de Livro (RF02) */}
            <button
              onClick={handleOpenAddBook}
              aria-label="Cadastrar livro"
              className="hidden sm:flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-brand-200 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Cadastrar Livro</span>
              <span className="sm:hidden">Novo</span>
            </button>

            {/* Perfil do Usuário com Dropdown e Logout */}
            <div className="relative">
              <button
                aria-label="Menu da conta"
                aria-expanded={showProfileMenu}
                onClick={() => { setShowProfileMenu(!showProfileMenu); setShowCreditsInfo(false); }}
                className="flex items-center gap-2 pl-1 sm:pl-2 border-l border-slate-200 hover:opacity-90 transition-opacity cursor-pointer group text-left"
              >
                <img
                  src={user.avatar || relerSimbolo}
                  alt={user.name}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover ring-2 ring-brand-500/20 group-hover:ring-brand-500 transition-all"
                />
                <div className="hidden 2xl:block text-left">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <span className="max-w-[120px] truncate">{user.name}</span>
                    <span className="flex items-center text-accent-500 text-[10px] font-extrabold">
                      <Star className="w-3 h-3 fill-accent-400 text-accent-400" />
                      {user.ratingCount ? user.reputation : '—'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[120px]">
                    {user.email || 'Conta Verificada'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors" />
              </button>

              {/* Popover / Dropdown de Perfil & Logout */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <img
                      src={user.avatar || relerSimbolo}
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-brand-500/20"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-brand-600 bg-brand-50 px-1.5 py-0.2 rounded-md">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>E-mail verificado</span>
                      </div>
                    </div>
                  </div>

                  <div className="py-2.5 border-b border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Créditos disponíveis:</span>
                      <span className="font-bold text-accent-600 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 fill-accent-500" />
                        {Math.max(0, user.credits - (user.heldCredits || 0))} ⚡
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Reputação Comunitária:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-accent-400 text-accent-400" />
                        {user.ratingCount ? user.reputation + ' / 5 (' + user.ratingCount + ' avaliações)' : 'Sem avaliações'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Ponto de Troca:</span>
                      <span className="font-medium text-slate-700 truncate max-w-[130px]" title={user.preferredLocation}>
                        {user.preferredLocation.split('-')[1]?.trim() || 'BCZM / UFRN'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-1">
                    {user.isAdmin && (
                      <button onClick={() => navigate('admin')} aria-current={activeTab === 'admin' ? 'page' : undefined}
                        className="w-full py-2 px-3 text-left text-xs font-bold text-brand-700 hover:bg-brand-50 rounded-xl flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4" /><span>Painel administrativo</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="w-full py-2 px-3 text-left text-xs font-bold text-[#078d87] hover:text-[#007c78] hover:bg-brand-50 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-[#078d87]" />
                      <span>Editar Meu Perfil & Foto</span>
                    </button>

                    <button onClick={() => { setShowProfileMenu(false); setIsHowItWorksOpen(true); }} className="w-full py-2 px-3 text-left text-xs font-bold text-slate-600 hover:bg-slate-50 rounded-xl flex items-center gap-2">
                      <HelpCircle className="w-4 h-4" /><span>Como funciona</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full py-2 px-3 text-left text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair da Conta (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        <nav aria-label="Navegação principal mobile" className="mobile-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pt-2 backdrop-blur-md xl:hidden">
          {[
            { id: 'explore', label: 'Explorar', Icon: BookOpen },
            { id: 'my_collection', label: 'Estante', Icon: Library },
            { id: 'swaps', label: 'Trocas', Icon: ArrowRightLeft },
          ].map(({ id, label, Icon }) => (
            <button key={id} onClick={() => navigate(id)} aria-current={activeTab === id ? 'page' : undefined}
              className={`relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition-colors ${activeTab === id ? 'bg-brand-50 text-brand-800' : 'text-slate-500 hover:bg-slate-50'}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
              {id === 'swaps' && activeSwapsCount > 0 && <span aria-label={`${activeSwapsCount} trocas em andamento`} className="absolute right-[20%] top-1 rounded-full bg-accent-500 px-1.5 text-[10px] text-white">{activeSwapsCount > 99 ? '99+' : activeSwapsCount}</span>}
            </button>
          ))}
          <button onClick={handleOpenAddBook} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold text-brand-800 hover:bg-brand-50">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-white"><Plus className="h-5 w-5" aria-hidden="true" /></span>
            <span>Cadastrar</span>
          </button>
        </nav>

      </div>
    </header>
  );
}
