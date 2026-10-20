import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import relerLogo from '../../assets/REler.svg';
import LegalDocumentsModal from '../LegalDocumentsModal';

export default function AuthPage() {
  const {
    loginWithEmail,
    signupWithEmail,
    loginWithGoogle,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState('login'); // 'login', 'signup' | 'register', 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Formulário
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  const isRegisterMode = mode === 'signup' || mode === 'register';

  const clearMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleModeChange = (newMode) => {
    clearMessages();
    setMode(newMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearMessages();

    if (!email.trim()) {
      setErrorMsg('Por favor, informe seu endereço de e-mail.');
      return;
    }

    // Modo Esqueci a Senha
    if (mode === 'forgot') {
      try {
        setLoading(true);
        await sendPasswordReset(email);
        setSuccessMsg(
          'Enviamos um link de redefinição para seu e-mail. Verifique sua caixa de entrada e spam.'
        );
      } catch (err) {
        setErrorMsg(err.message || 'Erro ao enviar e-mail de redefinição.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg('Por favor, digite sua senha.');
      return;
    }

    // Modo Cadastro
    if (isRegisterMode) {
      if (!name.trim()) {
        setErrorMsg('Por favor, digite seu nome completo ou como deseja ser chamado(a).');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve conter no mínimo 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('As senhas digitadas não coincidem.');
        return;
      }
      if (!acceptedTerms) {
        setErrorMsg(
          'Para criar sua conta, aceite os Termos de Uso e declare que leu a Política de Privacidade.'
        );
        return;
      }

      try {
        setLoading(true);
        await signupWithEmail({ name, email, password });
      } catch (err) {
        setErrorMsg(err.message || 'Falha ao criar conta. Tente novamente.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Modo Login
    if (mode === 'login') {
      try {
        setLoading(true);
        await loginWithEmail(email, password);
      } catch (err) {
        setErrorMsg(err.message || 'Credenciais inválidas. Verifique os dados.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleLogin = async () => {
    clearMessages();
    if (isRegisterMode && !acceptedTerms) {
      setErrorMsg('Para criar sua conta, aceite os Termos de Uso e declare que leu a Política de Privacidade.');
      return;
    }
    try {
      setLoading(true);
      await loginWithGoogle();
    } catch (err) {
      setErrorMsg(err.message || 'Falha ao autenticar com a conta Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a181d] via-[#12252c] to-[#071317] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Orbes de luz de fundo inspirados na paleta da marca REler (Teal & Laranja) */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-[#078d87]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#ffa22b]/12 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#31a380]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        
        {/* Identidade Visual da Plataforma com a Logo Oficial REler */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative group cursor-pointer transition-transform duration-300 hover:scale-105">
            {/* Halo sutil iluminado atrás da logo para realce e contraste ideal */}
            <div className="absolute inset-0 bg-[#078d87]/20 rounded-full blur-xl scale-95 group-hover:bg-[#078d87]/30 transition-all pointer-events-none" />
            
            <img
              src={relerLogo}
              alt="REler - Plataforma Comunitária de Trocas de Livros"
              className="relative z-10 h-40 sm:h-80 w-auto object-contain drop-shadow-[0_8px_20px_rgba(7,141,135,0.25)]"
            />
          </div>
        </div>

        {/* Card do Formulário */}
        <div className="bg-white/95 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-2xl shadow-[#078d87]/10 rounded-3xl border border-white/40">
          
          {/* Seletor de Modo (Entrar vs Criar Conta) */}
          {mode !== 'forgot' && (
            <div className="flex p-1 bg-slate-100/90 rounded-2xl mb-6 border border-slate-200/80">
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#078d87] shadow-sm font-extrabold'
                    : 'text-[#344c55]/80 hover:text-[#344c55]'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('signup')}
                className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  isRegisterMode
                    ? 'bg-white text-[#078d87] shadow-sm font-extrabold'
                    : 'text-[#344c55]/80 hover:text-[#344c55]'
                }`}
              >
                Criar Conta
              </button>
            </div>
          )}

          {/* Cabeçalho do modo 'forgot' */}
          {mode === 'forgot' && (
            <div className="mb-6 text-center">
              <h2 className="text-xl font-extrabold text-[#304751]">Recuperação de Senha</h2>
              <p className="text-xs text-slate-500 mt-1">
                Informe o e-mail cadastrado para receber as instruções de redefinição.
              </p>
            </div>
          )}

          {/* Mensagens de Feedback */}
          {errorMsg && (
            <div role="alert" className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{errorMsg}</div>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-brand-50 border border-[#31a380]/40 text-[#007c78] text-xs flex items-start gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-[#078d87] shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successMsg}</div>
            </div>
          )}

          {/* Formulário Principal */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Campo Nome (Apenas em Cadastro) */}
            {isRegisterMode && (
              <div>
                <label className="block text-xs font-bold text-[#344c55] mb-1">
                  Nome Completo
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Maria Fernandes"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#304751] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] transition-all placeholder:text-slate-400 font-medium"
                  />
                </div>
              </div>
            )}

            {/* Campo E-mail */}
            <div>
              <label className="block text-xs font-bold text-[#344c55] mb-1">
                Endereço de E-mail
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@ufrn.edu.br ou pessoal"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#304751] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] transition-all placeholder:text-slate-400 font-medium"
                />
              </div>
            </div>

            {/* Campo Senha (se não for 'forgot') */}
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#344c55]">
                    Senha
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => handleModeChange('forgot')}
                      className="text-xs font-semibold text-[#078d87] hover:text-[#007c78] cursor-pointer transition-colors"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isRegisterMode ? 'Mínimo de 6 caracteres' : '••••••••'}
                    className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#304751] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] transition-all placeholder:text-slate-400 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Campo Confirmar Senha (apenas em cadastro) */}
            {isRegisterMode && (
              <div>
                <label className="block text-xs font-bold text-[#344c55] mb-1">
                  Confirmação de Senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita sua senha"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#304751] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] transition-all placeholder:text-slate-400 font-medium"
                  />
                </div>
              </div>
            )}

            {/* Aceite dos termos e ciência da política de privacidade */}
            {isRegisterMode && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
                <label
                  htmlFor="accept-terms-checkbox"
                  className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer select-none"
                >
                  <input
                    id="accept-terms-checkbox"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (e.target.checked) clearMessages();
                    }}
                    aria-required="true"
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#078d87] focus:ring-[#078d87] cursor-pointer shrink-0"
                  />
                  <span className="font-medium">
                    Aceito os Termos de Uso e declaro que li a Política de Privacidade.
                  </span>
                </label>

                <div className="pl-6">
                  <button
                    type="button"
                    onClick={() => setIsTermsModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#078d87] hover:text-[#007c78] underline cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Ler Termos de Uso e Política de Privacidade</span>
                  </button>
                </div>
              </div>
            )}

            {/* Botão Principal de Envio com a paleta da logo REler */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#078d87] via-[#09958a] to-[#31a380] hover:from-[#007c78] hover:via-[#078d87] hover:to-[#159b80] text-white rounded-xl font-extrabold text-sm shadow-md shadow-[#078d87]/25 hover:shadow-lg hover:shadow-[#078d87]/35 transition-all active:scale-98 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : mode === 'login' ? (
                <>
                  <span>Entrar na Plataforma</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : isRegisterMode ? (
                <>
                  <span>Criar Conta</span>
                </>
              ) : (
                <>
                  <span>Enviar E-mail de Recuperação</span>
                  <Mail className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Opção de Voltar para Login quando em 'forgot' */}
          {mode === 'forgot' && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className="text-xs font-bold text-slate-600 hover:text-[#078d87] cursor-pointer transition-colors"
              >
                ← Voltar para a tela de login
              </button>
            </div>
          )}

          {/* Divisor "ou" para Google (apenas em login e signup) */}
          {mode !== 'forgot' && (
            <>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-400 font-bold">
                    Ou acesse com
                  </span>
                </div>
              </div>

              {/* Botão Google Oficial */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-[#344c55] font-bold text-xs sm:text-sm rounded-xl border border-slate-200 shadow-xs flex items-center justify-center gap-3 transition-all active:scale-98 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continuar com o Google</span>
              </button>
            </>
          )}

        </div>

        {!isRegisterMode && (
          <div className="mt-5 text-center">
            <button type="button" onClick={() => setIsTermsModalOpen(true)} className="text-xs font-semibold text-slate-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200 cursor-pointer">
              Termos de Uso e Política de Privacidade
            </button>
          </div>
        )}
      </div>

      {isTermsModalOpen && (
        <LegalDocumentsModal
          onClose={() => setIsTermsModalOpen(false)}
          onAccept={isRegisterMode ? () => {
            setAcceptedTerms(true);
            clearMessages();
            setIsTermsModalOpen(false);
          } : undefined}
        />
      )}
    </div>
  );
}
