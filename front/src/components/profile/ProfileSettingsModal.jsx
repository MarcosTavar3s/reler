import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Camera,
  MapPin,
  GraduationCap,
  Phone,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Star,
  KeyRound,
  Check,
  Send,
  Heart,
  Upload,
  ImageIcon,
  Download,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { MEETING_POINTS, CATEGORIES } from '../../data/constants';
import { uploadAvatar, validateAvatarImage } from '../../services/avatarUpload';
import { auth } from '../../services/firebase';
import { deleteMyAccount } from '../../services/authApi';
import relerSimbolo from '../../assets/REler-simbolo.svg';
import CategorySearch from '../CategorySearch';
import { filterCategories } from '../../utils/categories';

export default function ProfileSettingsModal() {
  const { user, myBooks, swaps, isProfileModalOpen, setIsProfileModalOpen, updateProfileInfo } = useApp();
  const { sendPasswordReset, firebaseUser, logout } = useAuth();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile', 'ufrn', 'genres', 'security'
  const [saving, setSaving] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // Estados de exclusão de conta (LGPD)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Estados dos campos do formulário
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [favoriteGenres, setFavoriteGenres] = useState([]);
  const [categoryQuery, setCategoryQuery] = useState('');
  const matchingCategories = filterCategories(
    CATEGORIES.filter((category) => category !== 'Todos'),
    categoryQuery
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null);
  const [avatarError, setAvatarError] = useState('');

  // Hidrata os campos com as informações do usuário atual quando o modal abrir
  useEffect(() => {
    if (user && isProfileModalOpen) {
      setName(user.name || '');
      setAvatar(user.avatar || '');
      setRole(user.role || 'Estudante • UFRN');
      setBio(user.bio || '');
      setPreferredLocation(
        user.preferredLocation || 'UFRN - Biblioteca Central Zila Mamede (BCZM)'
      );
      setPhone(user.phone || '');
      setFavoriteGenres(user.favoriteGenres || ['Computação & TI', 'Literatura Brasileira']);
      setCategoryQuery('');
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      setAvatarError('');
      setResetSent(false);
      setShowDeleteConfirm(false);
      setDeleteConfirmText('');
      setDeleteError('');
    }
  }, [user, isProfileModalOpen]);

  if (!isProfileModalOpen) return null;

  const handleAvatarFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      await validateAvatarImage(file);
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
      setAvatarFile(file);
      setAvatarPreviewUrl(URL.createObjectURL(file));
      setAvatarError('');
    } catch (error) {
      setAvatarError(error.message || 'Não foi possível validar esta imagem.');
    }
  };

  // Alternar gênero literário favorito
  const toggleGenre = (genre) => {
    setFavoriteGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  // Enviar link de redefinição de senha
  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      setResetLoading(true);
      await sendPasswordReset(user.email);
      setResetSent(true);
    } catch (err) {
      alert(err.message || 'Erro ao enviar e-mail de redefinição.');
    } finally {
      setResetLoading(false);
    }
  };

  // Exportar dados do perfil e resumo da conta em JSON (Portabilidade LGPD)
  const handleExportData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      platform: 'REler — Troca Comunitária de Livros na UFRN e Natal',
      lgpdNotice:
        'Arquivo gerado em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).',
      profile: {
        uid: user?.uid || user?.id || firebaseUser?.uid || null,
        name: user?.name || name || '',
        email: user?.email || firebaseUser?.email || '',
        emailVerified: Boolean(user?.emailVerified ?? firebaseUser?.emailVerified),
        role: user?.role || role || '',
        bio: user?.bio || bio || '',
        preferredLocation: user?.preferredLocation || preferredLocation || '',
        phone: user?.phone || phone || '',
        favoriteGenres: user?.favoriteGenres || favoriteGenres || [],
        avatar: user?.avatar || avatar || null,
      },
      accountSummary: {
        credits: user?.credits ?? 0,
        heldCredits: user?.heldCredits ?? 0,
        availableCredits: Math.max(0, (user?.credits ?? 0) - (user?.heldCredits || 0)),
        reputation: user?.reputation ?? 5.0,
        ratingCount: user?.ratingCount ?? 0,
        completedSwaps: user?.completedSwaps ?? 0,
        completedDonations: user?.completedDonations ?? 0,
        registeredBooksCount: Array.isArray(myBooks) ? myBooks.length : 0,
        totalSwapsCount: Array.isArray(swaps) ? swaps.length : 0,
      },
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reler-meus-dados.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Excluir permanentemente a própria conta (LGPD)
  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'EXCLUIR') {
      setDeleteError('Por favor, digite exatamente EXCLUIR para confirmar a exclusão permanente.');
      return;
    }

    setDeleteLoading(true);
    setDeleteError('');
    try {
      const currentUser = auth.currentUser || firebaseUser;
      const idToken = await currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Sua sessão expirou. Faça login novamente antes de excluir a conta.');
      }

      const res = await deleteMyAccount(idToken);
      if (res && res.success === false) {
        const err = new Error(
          res.error?.message || 'Não foi possível concluir a exclusão da conta.'
        );
        err.status = res.statusCode;
        err.code = res.error?.code;
        throw err;
      }

      setIsProfileModalOpen(false);
      await logout();
    } catch (err) {
      if (err?.status === 409 || err?.statusCode === 409) {
        setDeleteError(
          err.message ||
            'Não é possível excluir sua conta enquanto existirem trocas agendadas ou em andamento pendentes de conclusão. Conclua ou cancele as negociações ativas antes de prosseguir.'
        );
      } else {
        setDeleteError(
          err?.message || 'Ocorreu um erro ao excluir sua conta. Tente novamente em instantes.'
        );
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  // Submissão do formulário
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      let uploadedAvatar;
      if (avatarFile) {
        if (!firebaseUser?.uid) throw new Error('Sua sessão expirou. Entre novamente para enviar uma foto.');
        uploadedAvatar = await uploadAvatar(avatarFile, firebaseUser.uid);
      }

      await updateProfileInfo({
        name: name.trim(),
        ...(uploadedAvatar ? { avatar: uploadedAvatar } : {}),
        role: role.trim(),
        bio: bio.trim(),
        preferredLocation,
        phone: phone.trim(),
        favoriteGenres,
      });
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
      setIsProfileModalOpen(false);
    } catch (error) {
      setAvatarError(error.message || 'Não foi possível salvar as alterações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mobile-modal fixed inset-0 z-50 overflow-y-auto bg-[#071317]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-settings-title"
        className="bg-white w-full max-w-3xl rounded-[28px] shadow-2xl shadow-[#071317]/30 border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="px-5 sm:px-7 py-5 bg-gradient-to-r from-[#071317] via-[#12323a] to-[#0a181d] text-white flex items-center justify-between border-b border-white/10 relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-[#31a380]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#078d87] to-[#31a380] flex items-center justify-center text-white shadow-md shadow-[#078d87]/30">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 id="profile-settings-title" className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span>Configurações do perfil</span>
              </h3>
              <p className="text-xs text-slate-300">
                Gerencie sua identidade e preferências na comunidade REler
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsProfileModalOpen(false)}
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer relative z-10"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas de Navegação Interna */}
        <div className="flex px-4 sm:px-7 pt-3 bg-[#f7faf9] border-b border-slate-200 gap-1 overflow-x-auto text-xs font-bold text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-[#078d87] text-[#078d87]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Dados & Foto</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ufrn')}
            className={`pb-3 px-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'ufrn'
                ? 'border-[#078d87] text-[#078d87]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Campus & Trocas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('genres')}
            className={`pb-3 px-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'genres'
                ? 'border-[#078d87] text-[#078d87]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Gêneros Favoritos</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`pb-3 px-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'security'
                ? 'border-[#078d87] text-[#078d87]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Conta & Segurança</span>
          </button>
        </div>

        {/* Corpo do Formulário */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          
          {/* ABA 1: Dados Pessoais & Foto */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              
              {/* Seção da Foto de Perfil */}
              <section className="p-4 sm:p-5 bg-[#f7faf9] border border-[#dce9e6] rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="relative shrink-0 self-center sm:self-auto">
                    <img
                      src={avatarPreviewUrl || avatar || relerSimbolo}
                      alt="Prévia da foto de perfil"
                      className="w-20 h-20 rounded-2xl object-cover ring-4 ring-[#078d87]/15 shadow-md bg-white p-1"
                    />
                    <div className="absolute -bottom-1 -right-1 p-1.5 bg-[#078d87] text-white rounded-lg shadow-sm">
                      <Camera className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span className="text-sm font-extrabold text-[#304751]">Foto de perfil</span>
                      <span className="text-[10px] bg-white text-[#087c77] font-bold px-2 py-0.5 rounded-full border border-[#b8dcd5]">
                        Visível para leitores
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
                      Envie uma foto sua. Aceitamos JPG, PNG e WebP de até 5 MB; links externos, avatares prontos e imagens SVG não são aceitos.
                    </p>
                    <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#078d87] hover:bg-[#067872] text-white text-xs font-extrabold rounded-xl shadow-sm shadow-[#078d87]/25 transition-colors cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>{avatarFile ? 'Escolher outra foto' : 'Enviar foto'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleAvatarFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-white border border-[#dce9e6] px-3 py-2.5 text-[11px] text-slate-600 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#078d87] mt-0.5" />
                  <span>O arquivo é checado antes do envio e armazenado em uma área privada vinculada à sua conta.</span>
                </div>

                {avatarFile && !avatarError && (
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-[#087c77]">
                    <ImageIcon className="w-4 h-4" />
                    <span>{avatarFile.name} pronto para salvar</span>
                  </div>
                )}
                {avatarError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5" role="alert">
                    {avatarError}
                  </p>
                )}
              </section>

              {/* Nome Completo */}
              <div>
                <label className="block text-xs font-bold text-[#304751] mb-1">
                  Nome Completo ou Nome Social <span className="text-rose-500">*</span>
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
                    placeholder="Ex: Marcos Silva"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87]"
                  />
                </div>
              </div>

              {/* Biografia / Sobre o Leitor */}
              <div>
                <label className="block text-xs font-bold text-[#304751] mb-1">
                  Biografia de Leitor (Opcional)
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Conte um pouco sobre suas leituras preferidas, rotina no campus ou autores favoritos..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] leading-relaxed"
                />
              </div>

            </div>
          )}

          {/* ABA 2: Campus & Encontros UFRN */}
          {activeTab === 'ufrn' && (
            <div className="space-y-4">
              
              {/* Curso ou Vínculo */}
              <div>
                <label className="block text-xs font-bold text-[#304751] mb-1">
                  Curso ou Vínculo Institucional
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Ex: Aluno de Ciência da Computação - UFRN"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87]"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Facilita o reconhecimento por outros leitores do mesmo centro universitário.
                </p>
              </div>

              {/* Ponto de Encontro Preferido */}
              <div>
                <label className="block text-xs font-bold text-[#304751] mb-1">
                  Ponto de Encontro Preferencial para Trocas
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="w-4 h-4 text-[#078d87]" />
                  </div>
                  <select
                    value={preferredLocation}
                    onChange={(e) => setPreferredLocation(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87] cursor-pointer"
                  >
                    {MEETING_POINTS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Este ponto será sugerido automaticamente ao propor novas trocas presenciais.
                </p>
              </div>

              {/* Telefone / WhatsApp */}
              <div>
                <label className="block text-xs font-bold text-[#304751] mb-1">
                  WhatsApp ou Telefone para Contato (Opcional)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(84) 99999-9999"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#078d87]/20 focus:border-[#078d87]"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Apenas parceiros com trocas confirmadas poderão visualizar seu contato se você desejar.
                </p>
              </div>

            </div>
          )}

          {/* ABA 3: Gêneros Favoritos */}
          {activeTab === 'genres' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-[#304751] mb-1">
                  Selecione as categorias que você mais tem interesse em trocar:
                </h4>
                <p className="text-xs text-slate-500">
                  Isso ajuda a plataforma a destacar livros relevantes para você na página de exploração.
                </p>
              </div>

              <CategorySearch value={categoryQuery} onChange={setCategoryQuery} />
              {matchingCategories.length === 0 && (
                <p role="status" className="text-xs text-slate-500">
                  Nenhuma categoria encontrada. Tente outro termo.
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                {matchingCategories.map((genre) => {
                  const isSelected = favoriteGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleGenre(genre)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#078d87] to-[#159b80] text-white shadow-xs scale-102'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{genre}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ABA 4: Conta & Segurança */}
          {activeTab === 'security' && (
            <div className="space-y-5">
              
              {/* Indicadores da conta */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-accent-50 border border-accent-200/80 rounded-2xl text-center">
                  <div className="flex items-center justify-center gap-1 text-accent-800 font-black text-lg">
                    <Zap className="w-4 h-4 fill-accent-500 text-accent-500" />
                    <span>{Math.max(0, (user?.credits ?? 0) - (user?.heldCredits || 0))}</span>
                  </div>
                  <span className="text-[10px] font-bold text-accent-900 uppercase">Créditos disponíveis</span>
                  <p className="text-[10px] text-slate-500 mt-1">{user?.heldCredits || 0} reservados para doações</p>
                </div>

                <div className="p-3 bg-brand-50 border border-brand-200/80 rounded-2xl text-center">
                  <div className="flex items-center justify-center gap-1 text-brand-800 font-black text-lg">
                    <Star className="w-4 h-4 fill-accent-400 text-accent-400" />
                    <span>{user?.ratingCount ? user.reputation : '—'}</span>
                  </div>
                  <span className="text-[10px] font-bold text-brand-900 uppercase">
                    Reputação ({user?.ratingCount || 0} avaliações)
                  </span>
                </div>
              </div>

              {/* Informações de Autenticação */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#304751] block">E-mail Cadastrado</span>
                    <span className="text-xs text-slate-600 font-medium">{user?.email}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 bg-brand-100 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                    <span>Verificado</span>
                  </span>
                </div>
              </div>

              {/* Redefinição de Senha */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#304751]">
                  <KeyRound className="w-4 h-4 text-[#078d87]" />
                  <span>Segurança e Senha de Acesso</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Para alterar sua senha, enviaremos um link seguro para o e-mail cadastrado.
                </p>

                {resetSent ? (
                  <div className="p-3 bg-brand-50 border border-brand-200 text-brand-800 text-xs font-bold rounded-xl flex items-center gap-2">
                    <Check className="w-4 h-4 text-brand-600" />
                    <span>Instruções enviadas para {user?.email}! Verifique sua caixa de entrada.</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={resetLoading}
                    className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 disabled:opacity-60"
                  >
                    {resetLoading ? (
                      <div className="w-4 h-4 border-2 border-slate-400 border-t-slate-700 rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-[#078d87]" />
                        <span>Enviar link de redefinição de senha</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Privacidade, Termos & Dados (LGPD) */}
              <section className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#304751]">
                  <ShieldCheck className="w-4 h-4 text-[#078d87]" />
                  <span>Privacidade, Termos & Dados (LGPD)</span>
                </div>

                {/* 1. Resumo da cláusula de responsabilidade em encontros presenciais e uso de dados */}
                <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl text-xs text-amber-950 space-y-1.5 leading-relaxed">
                  <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Isenção de Responsabilidade em Encontros Presenciais</span>
                  </div>
                  <p>
                    A plataforma REler atua exclusivamente como meio tecnológico de aproximação entre leitores na UFRN e em Natal, <strong>não se responsabilizando por nenhum contratempo, incidente, atraso, cancelamento, divergência quanto ao estado do livro, perda ou dano material/pessoal</strong> antes, durante ou após os encontros presenciais. Priorize sempre pontos seguros, públicos e movimentados do campus.
                  </p>
                  <p className="text-[11px] text-amber-900/90 pt-1 border-t border-amber-200/70">
                    <strong>Uso de dados (LGPD):</strong> seus dados são utilizados estritamente para autenticação, reputação comunitária, chat de combinação de troca e check-in opcional de localização na entrega.
                  </p>
                </div>

                {/* 2. Exportação de dados e 3. Exclusão permanente */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="py-2.5 px-4 bg-white hover:bg-slate-100 text-[#304751] border border-slate-200 text-xs font-extrabold rounded-xl shadow-xs transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4 text-[#078d87]" />
                    <span>Exportar meus dados (JSON)</span>
                  </button>

                  {!showDeleteConfirm && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteConfirm(true);
                        setDeleteConfirmText('');
                        setDeleteError('');
                      }}
                      className="py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold rounded-xl transition-all cursor-pointer inline-flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4 text-rose-600" />
                      <span>Excluir minha conta permanentemente</span>
                    </button>
                  )}
                </div>

                {/* Confirmação em duas etapas para exclusão permanente da conta */}
                {showDeleteConfirm && (
                  <div className="p-4 bg-rose-50/80 border border-rose-200 rounded-2xl space-y-3 animate-in fade-in">
                    <div className="flex items-start gap-2 text-xs text-rose-900">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-1 leading-relaxed">
                        <p className="font-extrabold">
                          Atenção: Esta ação é irreversível!
                        </p>
                        <p>
                          Seus livros disponíveis serão removidos do catálogo, seus dados pessoais serão anonimizados conforme a LGPD e seu acesso será encerrado imediatamente. Caso possua trocas agendadas pendentes de conclusão, finalize-as ou cancele-as antes de excluir a conta.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-delete-account-input"
                        className="block text-xs font-bold text-rose-900 mb-1"
                      >
                        Para confirmar, digite <span className="font-mono font-black">EXCLUIR</span> abaixo:
                      </label>
                      <input
                        id="confirm-delete-account-input"
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => {
                          setDeleteConfirmText(e.target.value);
                          if (deleteError) setDeleteError('');
                        }}
                        placeholder="Digite EXCLUIR"
                        className="w-full px-3.5 py-2 bg-white border border-rose-300 rounded-xl text-xs font-bold text-rose-950 focus:outline-hidden focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                      />
                    </div>

                    {deleteError && (
                      <div
                        role="alert"
                        className="p-3 bg-white border border-rose-300 rounded-xl text-xs font-semibold text-rose-700 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{deleteError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={deleteLoading}
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeleteConfirmText('');
                          setDeleteError('');
                        }}
                        className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>

                      <button
                        type="button"
                        disabled={deleteLoading || deleteConfirmText.trim() !== 'EXCLUIR'}
                        onClick={handleDeleteAccount}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold shadow-xs transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {deleteLoading ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Confirmar exclusão definitiva</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </section>

            </div>
          )}

          {/* Rodapé com Botões de Ação */}
          <div className="sticky bottom-0 z-10 bg-white py-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(false)}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-gradient-to-r from-[#078d87] via-[#09958a] to-[#31a380] hover:from-[#007c78] hover:to-[#159b80] text-white text-xs font-extrabold rounded-xl shadow-md shadow-[#078d87]/25 hover:shadow-lg hover:shadow-[#078d87]/35 transition-all active:scale-95 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-accent-300" />
                  <span>Salvar Alterações</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
