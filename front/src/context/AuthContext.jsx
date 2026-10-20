import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import { fetchUserProfile, updateUserProfile } from '../services/authApi';

const AuthContext = createContext(null);

/**
 * Tradução de mensagens de erro comuns do Firebase Auth para o Português.
 */
export function getFirebaseErrorMessage(errorCode) {
  switch (errorCode) {
    case 'auth/invalid-email':
      return 'O formato do e-mail informado é inválido.';
    case 'auth/user-disabled':
      return 'Esta conta de usuário foi desativada.';
    case 'auth/user-not-found':
      return 'Nenhuma conta encontrada com este e-mail.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos. Verifique suas credenciais.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta cadastrada com este endereço de e-mail.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Ela deve conter pelo menos 6 caracteres.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login com o Google foi fechada antes da conclusão.';
    case 'auth/popup-blocked':
      return 'A janela de autenticação foi bloqueada pelo navegador. Permita popups.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas sem sucesso. Aguarde alguns minutos antes de tentar novamente.';
    case 'auth/network-request-failed':
      return 'Falha na conexão de rede. Verifique se o serviço de autenticação está acessível.';
    case 'auth/operation-not-allowed':
      return 'Este método de autenticação não está habilitado no projeto Firebase.';
    default:
      return 'Ocorreu um erro durante a autenticação. Tente novamente.';
  }
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [backendProfile, setBackendProfile] = useState(null);
  const [unifiedUser, setUnifiedUser] = useState(null);
  const [idToken, setIdToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Monta o usuário unificado (Firebase Auth + perfil do Firestore devolvido pela API)
  const buildUnifiedUser = (currentFbUser, profileData) => ({
    id: currentFbUser.uid,
    uid: currentFbUser.uid,
    name:
      profileData?.displayName ||
      currentFbUser.displayName ||
      currentFbUser.email?.split('@')[0] ||
      'Leitor da Comunidade',
    email: currentFbUser.email,
    avatar: profileData?.photoURL || null,
    credits: profileData?.credits ?? 0,
    heldCredits: profileData?.heldCredits ?? 0,
    completedDonations: profileData?.completedDonations ?? 0,
    reputation: profileData?.reputation ?? 5.0,
    ratingCount: profileData?.ratingCount ?? 0,
    completedSwaps: profileData?.completedSwaps ?? 0,
    preferredLocation:
      profileData?.preferredLocation || 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
    role: profileData?.role || 'Membro Universitário • UFRN',
    isAdmin: profileData?.admin === true,
    bio: profileData?.bio || '',
    phone: profileData?.phone || '',
    favoriteGenres: profileData?.favoriteGenres || [],
    emailVerified: true,
  });

  // Sincroniza o perfil do usuário chamando o backend /auth/me
  const syncWithBackend = useCallback(async (currentFbUser, token) => {
    if (!currentFbUser) return null;

    const currentToken = token || (await currentFbUser.getIdToken(false));
    setIdToken(currentToken);

    // Se o e-mail não estiver verificado, não podemos chamar /auth/me (retornará 403)
    if (!currentFbUser.emailVerified) {
      const unverifiedUser = {
        id: currentFbUser.uid,
        uid: currentFbUser.uid,
        name: currentFbUser.displayName || currentFbUser.email?.split('@')[0] || 'Usuário',
        email: currentFbUser.email,
        avatar: null,
        credits: 0,
        reputation: 5.0,
        completedSwaps: 0,
        preferredLocation: 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
        role: 'Comunidade UFRN',
        emailVerified: false,
      };
      setUnifiedUser(unverifiedUser);
      return unverifiedUser;
    }

    // Chama o backend Fastify para validar token e sincronizar créditos/perfil
    const backendRes = await fetchUserProfile(currentToken);
    if (backendRes.error?.code === 'ACCOUNT_DISABLED') {
      await signOut(auth);
      setAuthError(backendRes.error.message);
      throw Object.assign(new Error(backendRes.error.message), { code: 'auth/user-disabled' });
    }

    const profileData = backendRes.success ? backendRes.user : null;
    if (profileData) {
      setBackendProfile(profileData);
    }

    const mergedUser = buildUnifiedUser(currentFbUser, profileData);

    setUnifiedUser(mergedUser);
    return mergedUser;
  }, []);

  // Atualiza o perfil/saldo a partir do backend sem tocar no estado se a API estiver indisponível
  const refreshProfile = useCallback(async () => {
    const currentFbUser = auth.currentUser;
    if (!currentFbUser?.emailVerified) return null;

    const token = await currentFbUser.getIdToken(false);
    const backendRes = await fetchUserProfile(token);
    if (backendRes.error?.code === 'ACCOUNT_DISABLED') {
      await signOut(auth);
      setAuthError(backendRes.error.message);
      return null;
    }
    if (!backendRes.success) return null;

    setBackendProfile(backendRes.user);
    const refreshed = buildUnifiedUser(currentFbUser, backendRes.user);
    setUnifiedUser(refreshed);
    return refreshed;
  }, []);

  // Monitora alterações de estado de autenticação do Firebase
  useEffect(() => {
    const blocked = async () => {
      await signOut(auth);
      setAuthError('Sua conta foi bloqueada por um administrador.');
    };
    window.addEventListener('reler:account-disabled', blocked);
    return () => window.removeEventListener('reler:account-disabled', blocked);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentFbUser) => {
      setLoading(true);
      setAuthError(null);

      if (currentFbUser) {
        setFirebaseUser(currentFbUser);
        try {
          const token = await currentFbUser.getIdToken();
          await syncWithBackend(currentFbUser, token);
        } catch (err) {
          console.error('[AuthContext] Erro ao sincronizar usuário:', err);
        }
      } else {
        setFirebaseUser(null);
        setBackendProfile(null);
        setUnifiedUser(null);
        setIdToken(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [syncWithBackend]);

  // Login com E-mail e Senha
  const loginWithEmail = async (email, password) => {
    setAuthError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const token = await userCredential.user.getIdToken();
      await syncWithBackend(userCredential.user, token);
      return { success: true, user: userCredential.user };
    } catch (error) {
      const friendlyMessage = getFirebaseErrorMessage(error.code);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    }
  };

  // Cadastro de Novo Usuário com E-mail e Senha
  const signupWithEmail = async ({ name, email, password }) => {
    setAuthError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      
      // Atualiza o nome exibido no perfil do Firebase
      if (name && name.trim()) {
        await updateProfile(userCredential.user, {
          displayName: name.trim(),
        });
      }

      // Envia e-mail de confirmação obrigatório
      await sendEmailVerification(userCredential.user);

      // Recarrega os dados atualizados
      await userCredential.user.reload();
      setFirebaseUser(auth.currentUser);

      const token = await auth.currentUser?.getIdToken();
      await syncWithBackend(auth.currentUser, token);

      return {
        success: true,
        user: auth.currentUser,
        requiresVerification: true,
      };
    } catch (error) {
      const friendlyMessage = getFirebaseErrorMessage(error.code);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    }
  };

  // Login com Conta Google
  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      const token = await userCredential.user.getIdToken();
      await syncWithBackend(userCredential.user, token);
      return { success: true, user: userCredential.user };
    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        return { success: false, cancelled: true };
      }
      const friendlyMessage = getFirebaseErrorMessage(error.code);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    }
  };

  // Envio de e-mail para redefinição de senha
  const sendPasswordReset = async (email) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (error) {
      const friendlyMessage = getFirebaseErrorMessage(error.code);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    }
  };

  // Reenviar e-mail de verificação
  const resendVerificationEmail = async () => {
    if (!auth.currentUser) {
      throw new Error('Nenhum usuário conectado para reenviar verificação.');
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { success: true };
    } catch (error) {
      const friendlyMessage = getFirebaseErrorMessage(error.code);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    }
  };

  // Checa se o usuário já verificou o e-mail após clicar no link
  const checkEmailVerification = async () => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      const reloadedUser = auth.currentUser;
      setFirebaseUser(reloadedUser);

      if (reloadedUser.emailVerified) {
        const freshToken = await reloadedUser.getIdToken(true);
        await syncWithBackend(reloadedUser, freshToken);
        return true;
      }
      return false;
    } catch (error) {
      console.error('[AuthContext] Falha ao recarregar status do usuário:', error);
      return false;
    }
  };

  // Logout seguro
  const logout = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setFirebaseUser(null);
      setBackendProfile(null);
      setUnifiedUser(null);
      setIdToken(null);
    } catch (error) {
      console.error('[AuthContext] Erro ao encerrar sessão:', error);
    }
  };

  // Atualizar saldo de créditos no estado local e sincronizar
  const updateUserCredits = (newCredits) => {
    setUnifiedUser((prev) => (prev ? { ...prev, credits: newCredits } : prev));
    setBackendProfile((prev) => (prev ? { ...prev, credits: newCredits } : prev));
  };

  // Atualizar informações de perfil (nome, avatar, bio, local preferido, contato, etc.)
  const updateUserData = async (newFields) => {
    try {
      const patchPayload = {
        displayName: newFields.name ?? unifiedUser?.name,
        preferredLocation: newFields.preferredLocation ?? unifiedUser?.preferredLocation,
        role: newFields.role ?? unifiedUser?.role,
        bio: newFields.bio ?? unifiedUser?.bio,
        phone: newFields.phone ?? unifiedUser?.phone,
        favoriteGenres: newFields.favoriteGenres ?? unifiedUser?.favoriteGenres,
      };
      if (newFields.avatar !== undefined) {
        patchPayload.photoURL = newFields.avatar;
      }

      const token = idToken || (await auth.currentUser?.getIdToken());
      if (token) {
        const response = await updateUserProfile(token, patchPayload);
        if (!response.success) {
          throw new Error(response.error?.message || 'Não foi possível salvar o perfil.');
        }
      }

      const fbUpdates = {};
      if (newFields.name && newFields.name !== auth.currentUser?.displayName) {
        fbUpdates.displayName = newFields.name;
      }
      if (newFields.avatar && newFields.avatar !== auth.currentUser?.photoURL) {
        fbUpdates.photoURL = newFields.avatar;
      }
      if (Object.keys(fbUpdates).length > 0 && auth.currentUser) {
        await updateProfile(auth.currentUser, fbUpdates);
        await auth.currentUser.reload();
        setFirebaseUser(auth.currentUser);
      }

      const updated = {
        ...unifiedUser,
        name: patchPayload.displayName,
        avatar: patchPayload.photoURL ?? unifiedUser?.avatar,
        preferredLocation: patchPayload.preferredLocation,
        role: patchPayload.role,
        bio: patchPayload.bio,
        phone: patchPayload.phone,
        favoriteGenres: patchPayload.favoriteGenres,
      };

      setUnifiedUser(updated);
      setBackendProfile((prev) => (prev ? { ...prev, ...patchPayload } : patchPayload));
      return { success: true, user: updated };
    } catch (error) {
      console.error('[AuthContext] Erro ao atualizar perfil:', error);
      throw error;
    }
  };

  const isEmailVerified = Boolean(firebaseUser?.emailVerified);
  const isAuthenticated = Boolean(firebaseUser);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        backendProfile,
        user: unifiedUser,
        idToken,
        loading,
        authError,
        isAuthenticated,
        isEmailVerified,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        sendPasswordReset,
        resendVerificationEmail,
        checkEmailVerification,
        logout,
        updateUserCredits,
        updateUserData,
        syncWithBackend,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
}
