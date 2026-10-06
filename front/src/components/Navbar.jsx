import React, { useState } from 'react';
import { 
  BookOpen, 
  Library, 
  ArrowRightLeft, 
  HelpCircle, 
  Plus, 
  Zap, 
  Flame, 
  Star, 
  RotateCcw,
  Sparkles,
  ChevronDown,
  LogOut,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import relerSimbolo from '../assets/REler-simbolo.svg';

export default function Navbar() {
  const { logout } = useAuth();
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
    resetDemoData
  } = useApp();

  const [showCreditsInfo, setShowCreditsInfo] = useState(false);

  const activeSwapsCount = swaps.filter((s) => s.status === 'pendente' || s.status === 'aceita').length;

  const handleOpenAddBook = () => {
    setBookToEdit(null);
    setIsBookFormOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Logo & Identidade com o Símbolo Oficial */}
          <div className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group" onClick={() => setActiveTab('explore')}>
            <img
              src={relerSimbolo}
              alt="REler"
              className="h-10 sm:h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-lg sm:text-xl text-[#304751] tracking-tight">REler</span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-teal-50 text-[#078d87] rounded-full border border-teal-100">
                  UFRN
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-500 font-medium">Trocas diretas 1:1 e Gestão de Acervo</p>
            </div>
          </div>

          {/* Abas Principais de Navegação */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/60">
            <button
              onClick={() => setActiveTab('explore')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'explore'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Explorar & Filtros</span>
            </button>

            <button
              onClick={() => setActiveTab('my_collection')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all relative ${
                activeTab === 'my_collection'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Library className="w-4 h-4" />
              <span>Meu Acervo</span>
              <span className="px-1.5 py-0.2 text-xs font-bold rounded-full bg-slate-200 text-slate-700">
                {myBooks.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('swaps')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all relative ${
                activeTab === 'swaps'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Trocas & Chat</span>
              {activeSwapsCount > 0 && (
                <span className="px-1.5 py-0.2 text-xs font-bold rounded-full bg-amber-500 text-white animate-pulse">
                  {activeSwapsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsHowItWorksOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Regras 1:1</span>
            </button>
          </nav>

          {/* Gamificação & Perfil */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Widget de Créditos de Troca (RF04 - Estilo Duolingo) */}
            <div className="relative">
              <button
                onClick={() => setShowCreditsInfo(!showCreditsInfo)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-xl border border-amber-200/80 transition-all font-bold text-xs sm:text-sm shadow-xs group"
                title="Clique para entender o sistema de créditos"
              >
                <Zap className="w-4 h-4 text-amber-500 fill-amber-400 group-hover:scale-110 transition-transform" />
                <span>{user.credits}</span>
                <span className="hidden sm:inline font-semibold text-amber-800">Créditos</span>
                <ChevronDown className="w-3 h-3 text-amber-600 opacity-60" />
              </button>

              {/* Popover Explicativo do Sistema de Créditos */}
              {showCreditsInfo && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-amber-200 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-sm mb-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Mecânica de Créditos de Permuta</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    Conforme o requisito <strong>RF04</strong> do projeto, as trocas são 1:1 e reguladas por créditos renováveis para manter a comunidade ativa:
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-600">
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span><strong>+1 Crédito</strong> ao cadastrar um livro novo no acervo.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span><strong>+1 Crédito</strong> renovado ao confirmar uma troca com sucesso.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      <span><strong>-1 Crédito</strong> utilizado para propor uma troca 1:1.</span>
                    </li>
                  </ul>
                  <button
                    onClick={() => setShowCreditsInfo(false)}
                    className="mt-3 w-full py-1 text-center text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 rounded-lg hover:bg-amber-100"
                  >
                    Entendido
                  </button>
                </div>
              )}
            </div>

            {/* Streak de Leitura */}
            <div 
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 text-rose-800 rounded-xl border border-rose-200/80 font-bold text-xs"
              title="Streak de dias ativos na comunidade leitora"
            >
              <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>{user.streakDays} dias</span>
            </div>

            {/* Botão de Cadastro de Livro (RF02) */}
            <button
              onClick={handleOpenAddBook}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-indigo-200 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Cadastrar Livro</span>
              <span className="sm:hidden">Novo</span>
            </button>

            {/* Perfil do Usuário com Dropdown e Logout */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 pl-1 sm:pl-2 border-l border-slate-200 hover:opacity-90 transition-opacity cursor-pointer group text-left"
              >
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover ring-2 ring-indigo-500/20 group-hover:ring-indigo-500 transition-all"
                />
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <span className="max-w-[120px] truncate">{user.name}</span>
                    <span className="flex items-center text-amber-500 text-[10px] font-extrabold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {user.reputation}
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
                      src={user.avatar}
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/20"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded-md">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>E-mail verificado</span>
                      </div>
                    </div>
                  </div>

                  <div className="py-2.5 border-b border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Saldo de Créditos:</span>
                      <span className="font-bold text-amber-600 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 fill-amber-500" />
                        {user.credits} ⚡
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Reputação Comunitária:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {user.reputation} / 5.0
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Ponto de Troca:</span>
                      <span className="font-medium text-slate-700 truncate max-w-[130px]" title={user.preferredLocation}>
                        {user.preferredLocation.split('-')[1]?.trim() || 'BCZM / UFRN'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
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

            {/* Botão Reset Demo (útil para avaliadores) */}
            <button
              onClick={resetDemoData}
              className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Restaurar dados iniciais da demonstração"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Barra de Navegação Mobile (RF03, RF02, RF04) */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveTab('explore')}
            className={`flex items-center gap-1 py-1 px-2 rounded-lg font-semibold ${
              activeTab === 'explore' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Explorar</span>
          </button>
          <button
            onClick={() => setActiveTab('my_collection')}
            className={`flex items-center gap-1 py-1 px-2 rounded-lg font-semibold ${
              activeTab === 'my_collection' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600'
            }`}
          >
            <Library className="w-4 h-4" />
            <span>Meu Acervo ({myBooks.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('swaps')}
            className={`flex items-center gap-1 py-1 px-2 rounded-lg font-semibold relative ${
              activeTab === 'swaps' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Trocas</span>
            {activeSwapsCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            )}
          </button>
          <button
            onClick={() => setIsHowItWorksOpen(true)}
            className="flex items-center gap-1 py-1 px-2 text-slate-500"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Ajuda</span>
          </button>
          <button
            onClick={logout}
            className="flex items-center gap-1 py-1 px-2 text-rose-600 font-semibold cursor-pointer"
            title="Sair da conta"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>

      </div>
    </header>
  );
}
