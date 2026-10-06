import React from 'react';
import { useAuth } from '../../context/AuthContext';
import AuthPage from './AuthPage';
import VerifyEmailNotice from './VerifyEmailNotice';
import relerLogo from '../../assets/REler.svg';

/**
 * AuthGuard protege todas as rotas e componentes internos da plataforma.
 * Regras implementadas:
 * 1. Enquanto o estado de autenticação está sendo verificado -> Exibe tela de carregamento suave com logo oficial REler.
 * 2. Se o usuário NÃO estiver logado -> Exibe a tela de login/cadastro (AuthPage).
 * 3. Se o usuário estiver logado mas NÃO tiver verificado o e-mail -> Exibe o bloqueio de confirmação de e-mail (VerifyEmailNotice).
 * 4. Se o usuário estiver logado e verificado -> Permite o acesso pleno à aplicação.
 */
export default function AuthGuard({ children }) {
  const { loading, isAuthenticated, isEmailVerified } = useAuth();

  // Estado de Carregamento Inicial com a identidade visual da REler
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a181d] via-[#12252c] to-[#071317] flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Luzes difusas com a paleta oficial */}
        <div className="absolute w-80 h-80 bg-[#078d87]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute w-60 h-60 bg-[#ffa22b]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center">
          <img
            src={relerLogo}
            alt="REler"
            className="h-24 w-auto object-contain animate-pulse drop-shadow-[0_4px_20px_rgba(7,141,135,0.3)] mb-4"
          />
          <p className="text-xs text-slate-300 font-medium">Carregando sessão...</p>
          <div className="mt-4 w-36 h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-white/10">
            <div className="w-full h-full bg-gradient-to-r from-[#078d87] to-[#31a380] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // Se não estiver autenticado no Firebase, bloqueia acesso e exibe a tela de Login
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  // Se estiver autenticado mas com e-mail não verificado, bloqueia acesso e exige confirmação
  if (!isEmailVerified) {
    return <VerifyEmailNotice />;
  }

  // Acesso autorizado
  return <>{children}</>;
}
