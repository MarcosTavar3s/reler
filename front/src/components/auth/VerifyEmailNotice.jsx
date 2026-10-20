import React, { useState } from 'react';
import {
  Mail,
  RefreshCw,
  Send,
  LogOut,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import relerLogo from '../../assets/REler.svg';

export default function VerifyEmailNotice() {
  const {
    firebaseUser,
    resendVerificationEmail,
    checkEmailVerification,
    logout,
  } = useAuth();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleCheck = async () => {
    setChecking(true);
    setFeedback(null);
    try {
      const isVerified = await checkEmailVerification();
      if (!isVerified) {
        setFeedback({
          type: 'warning',
          message:
            'Seu e-mail ainda não consta como verificado. Certifique-se de clicar no link enviado para a sua caixa postal e tente novamente.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro ao verificar status. Tente novamente.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setFeedback(null);
    try {
      await resendVerificationEmail();
      setFeedback({
        type: 'success',
        message: 'E-mail de confirmação reenviado com sucesso! Verifique sua caixa de entrada e spam.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Falha ao reenviar e-mail.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a181d] via-[#12252c] to-[#071317] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Luzes difusas com a paleta oficial */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-[#078d87]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#ffa22b]/12 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full mx-auto relative z-10">
        
        {/* Logo oficial da REler no topo */}
        <div className="flex justify-center mb-6">
          <img
            src={relerLogo}
            alt="REler"
            className="h-20 w-auto object-contain drop-shadow-[0_4px_16px_rgba(7,141,135,0.2)]"
          />
        </div>

        <div className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl shadow-[#078d87]/10 border border-white/40 text-center">
          
          <div className="w-16 h-16 mx-auto bg-[#ffa22b]/15 text-[#ff8e1b] rounded-2xl flex items-center justify-center mb-5 ring-8 ring-[#ffa22b]/10">
            <Mail className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-black text-[#304751] tracking-tight">
            Confirme seu E-mail
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
            Para garantir a segurança dos encontros presenciais e trocas comunitárias na UFRN, é obrigatório confirmar seu endereço de e-mail.
          </p>

          {/* Endereço de e-mail em destaque */}
          <div className="my-5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-[#078d87] break-all flex items-center justify-center gap-2">
            <span>{firebaseUser?.email || 'seu-email@exemplo.com'}</span>
          </div>

          {/* Mensagens de Feedback */}
          {feedback && (
            <div
              className={`mb-5 p-3 rounded-xl text-xs font-medium flex items-start gap-2 text-left animate-in fade-in ${
                feedback.type === 'success'
                  ? 'bg-brand-50 text-[#007c78] border border-[#31a380]/40'
                  : feedback.type === 'warning'
                  ? 'bg-accent-50 text-accent-800 border border-accent-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#078d87] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-accent-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">{feedback.message}</div>
            </div>
          )}

          {/* Botões de Ação */}
          <div className="space-y-3">
            <button
              onClick={handleCheck}
              disabled={checking}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#078d87] via-[#09958a] to-[#31a380] hover:from-[#007c78] hover:to-[#159b80] text-white rounded-xl font-extrabold text-sm shadow-md shadow-[#078d87]/25 hover:shadow-lg hover:shadow-[#078d87]/35 transition-all active:scale-98 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {checking ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Já verifiquei meu e-mail</span>
                </>
              )}
            </button>

            <button
              onClick={handleResend}
              disabled={resending}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-[#344c55] rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-98 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {resending ? (
                <div className="w-4 h-4 border-2 border-slate-400 border-t-slate-700 rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4 text-[#078d87]" />
                  <span>Reenviar link de verificação</span>
                </>
              )}
            </button>
          </div>

          {/* Aviso para desenvolvedores usando emuladores */}
          {Boolean(import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST) && (
            <div className="mt-6 pt-5 border-t border-slate-100 text-left">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#304751]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#078d87]" />
                  <span>Ambiente Local & Emuladores</span>
                </div>
                <p>
                  Em ambiente com Firebase Emulator, acesse a interface em{' '}
                  <a
                    href="http://127.0.0.1:4000/auth"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#078d87] underline inline-flex items-center gap-0.5 hover:text-[#007c78]"
                  >
                    http://127.0.0.1:4000/auth <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  para visualizar o link de verificação ou alternar o status do usuário.
                </p>
              </div>
            </div>
          )}

          {/* Sair da conta */}
          <div className="mt-4 text-center">
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair ou entrar com outra conta</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
