import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { createBackendApi } from '../services/backendApi';

const AppContext = createContext(null);

// Intervalos de sincronização com o backend (ms)
const BACKGROUND_REFRESH_MS = 30000;
const CHAT_REFRESH_MS = 5000;

export function AppProvider({ children }) {
  const auth = useAuth();
  // O usuário vem do backend (Firestore) via AuthContext; nada é guardado localmente.
  const user = auth?.user;
  const firebaseUser = auth?.firebaseUser;
  const refreshProfile = auth?.refreshProfile;

  // Todas as chamadas são feitas em nome do usuário logado, com o ID token do Firebase.
  const api = useMemo(
    () => createBackendApi(() => firebaseUser?.getIdToken()),
    [firebaseUser]
  );

  // Limpa resquícios da versão anterior, que guardava dados fictícios no navegador.
  useEffect(() => {
    ['livro_livre_books_v1', 'livro_livre_swaps_v1', 'livro_livre_user_v1'].forEach((key) =>
      localStorage.removeItem(key)
    );
  }, []);

  // Estado dos Livros (RF02 - Gestão de Acervo) e Trocas/Chat (RF04, RF05, RF06) vindos do Firestore
  const [books, setBooks] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // Navegação Principal ('explore', 'my_collection', 'swaps', 'about')
  const [activeTab, setActiveTab] = useState('explore');

  // Filtros de Busca (RF03 - Busca e Filtros)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [maxDistance, setMaxDistance] = useState(10); // km
  const [sortBy, setSortBy] = useState('recent'); // 'recent', 'distance', 'title', 'reputation'
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  // Modais
  const [selectedBookForDetail, setSelectedBookForDetail] = useState(null);
  const [isBookFormOpen, setIsBookFormOpen] = useState(false);
  const [bookToEdit, setBookToEdit] = useState(null);
  const [selectedBookForSwap, setSelectedBookForSwap] = useState(null);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [activeSwapForChat, setActiveSwapForChat] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Notificações Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success', action = null) => {
    setToast({ id: Date.now(), message, type, action });
  }, []);

  const closeToast = () => setToast(null);

  // Evita repetir o aviso de "servidor indisponível" a cada ciclo de sincronização
  const syncErrorShown = useRef(false);

  const loadBooks = useCallback(async () => {
    const nextBooks = await api.listBooks();
    setBooks(nextBooks);
    // Mantém o modal de detalhes coerente com o estado mais recente do livro
    setSelectedBookForDetail((prev) =>
      prev ? nextBooks.find((b) => b.id === prev.id) || null : prev
    );
  }, [api]);

  const loadSwaps = useCallback(async () => {
    setSwaps(await api.listSwaps());
  }, [api]);

  // Recarrega livros, trocas e saldo/reputação do usuário a partir do backend
  const refreshData = useCallback(async () => {
    try {
      await Promise.all([loadBooks(), loadSwaps()]);
      if (refreshProfile) await refreshProfile();
      syncErrorShown.current = false;
    } catch (error) {
      if (!syncErrorShown.current) {
        syncErrorShown.current = true;
        showToast(error.message || 'Não foi possível sincronizar com o servidor.', 'error');
      }
    } finally {
      setIsDataLoading(false);
    }
  }, [loadBooks, loadSwaps, refreshProfile, showToast]);

  // Carga inicial + sincronização periódica (e ao voltar para a aba do navegador)
  useEffect(() => {
    refreshData();

    const interval = setInterval(() => {
      if (!document.hidden) refreshData();
    }, BACKGROUND_REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) refreshData();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshData]);

  // Na aba de trocas, atualiza as conversas com mais frequência
  useEffect(() => {
    if (activeTab !== 'swaps') return undefined;

    const interval = setInterval(() => {
      if (!document.hidden) loadSwaps().catch(() => {});
    }, CHAT_REFRESH_MS);

    return () => clearInterval(interval);
  }, [activeTab, loadSwaps]);

  // Atualização das informações do perfil do usuário
  const updateProfileInfo = async (profileData) => {
    try {
      if (auth?.updateUserData) {
        await auth.updateUserData(profileData);
      }
      showToast('Informações e perfil atualizados com sucesso!', 'success');
      return true;
    } catch (error) {
      showToast('Erro ao salvar alterações no perfil.', 'error');
      throw error;
    }
  };

  // Ações de Gestão de Acervo (RF02). O backend aplica as regras (dono, créditos, status).
  const addBook = async (newBookData) => {
    try {
      const newBook = await api.createBook(newBookData);
      await refreshData();
      showToast(`Livro "${newBook.title}" cadastrado com sucesso! Você ganhou +1 Crédito de Troca ⚡!`, 'success');
      return newBook;
    } catch (error) {
      showToast(error.message, 'error');
      return null;
    }
  };

  const updateBook = async (bookId, updatedData) => {
    try {
      await api.updateBook(bookId, updatedData);
      await loadBooks();
      showToast('Exemplar atualizado com sucesso!', 'info');
      return true;
    } catch (error) {
      showToast(error.message, 'error');
      return false;
    }
  };

  const deleteBook = async (bookId) => {
    const bookToDelete = books.find((b) => b.id === bookId);
    try {
      await api.deleteBook(bookId);
      await loadBooks();
      if (selectedBookForDetail && selectedBookForDetail.id === bookId) {
        setSelectedBookForDetail(null);
      }
      showToast(`"${bookToDelete ? bookToDelete.title : 'Livro'}" foi removido do seu acervo.`, 'info');
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const toggleBookAvailability = async (bookId) => {
    const book = books.find((b) => b.id === bookId);
    if (!book) return;

    const nextStatus = book.status === 'disponivel' ? 'pausado' : 'disponivel';
    try {
      await api.setBookStatus(bookId, nextStatus);
      await loadBooks();
      showToast(
        nextStatus === 'disponivel' ? 'Livro reativado para trocas!' : 'Livro pausado temporariamente.',
        'info'
      );
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  // Ações de Proposta de Troca 1:1 e Créditos (RF04, RF05, RF06)
  const proposeSwap = async ({ requestedBook, offeredBook, meetingPoint, message }) => {
    try {
      const newSwap = await api.proposeSwap({
        requestedBookId: requestedBook.id,
        offeredBookId: offeredBook.id,
        meetingPoint,
        message,
      });
      await refreshData();
      showToast(`Proposta de troca enviada para ${requestedBook.ownerName}! 1 Crédito de troca utilizado.`, 'success');
      return newSwap;
    } catch (error) {
      showToast(error.message, 'error');
      return false;
    }
  };

  // Executa uma transição de estado da troca no backend e ressincroniza tudo
  // (livros e créditos de ambos os lados mudam junto com a troca).
  const runSwapAction = async (action, successMessage, successType) => {
    try {
      await action();
      await refreshData();
      showToast(successMessage, successType);
      return true;
    } catch (error) {
      showToast(error.message, 'error');
      // O estado pode ter mudado do outro lado; atualiza para refletir a realidade.
      refreshData();
      return false;
    }
  };

  const acceptSwap = (swapId) =>
    runSwapAction(
      () => api.acceptSwap(swapId),
      'Proposta de troca aceita! Combine o encontro pelo chat.',
      'success'
    );

  const cancelSwap = (swapId) =>
    runSwapAction(() => api.cancelSwap(swapId), 'Troca cancelada.', 'info');

  const completeSwap = (swapId, rating, feedback) =>
    runSwapAction(
      () => api.completeSwap(swapId, rating, feedback),
      'Troca concluída com sucesso! Avaliação registrada! 🎉',
      'success'
    );

  const sendMessageInSwap = async (swapId, text) => {
    if (!text || !text.trim()) return false;

    try {
      const message = await api.sendSwapMessage(swapId, text.trim());
      setSwaps((prev) =>
        prev.map((s) =>
          s.id === swapId && !(s.messages || []).some((m) => m.id === message.id)
            ? { ...s, messages: [...(s.messages || []), message] }
            : s
        )
      );
      return true;
    } catch (error) {
      showToast(error.message, 'error');
      return false;
    }
  };

  // Limpar filtros de busca
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Todos');
    setSelectedCondition('all');
    setSelectedLocation('all');
    setMaxDistance(10);
    setSortBy('recent');
    setOnlyAvailable(true);
  };

  if (!user) return null;

  // Contadores para o Meu Acervo
  const myBooks = books.filter((b) => b.ownerId === user.id);
  const myAvailableBooks = myBooks.filter((b) => b.status === 'disponivel');
  const myNegotiatingBooks = myBooks.filter((b) => b.status === 'em_negociacao');
  const myCompletedBooks = myBooks.filter((b) => b.status === 'trocado');

  return (
    <AppContext.Provider
      value={{
        user,
        books,
        myBooks,
        myAvailableBooks,
        myNegotiatingBooks,
        myCompletedBooks,
        swaps,
        isDataLoading,
        refreshData,
        activeTab,
        setActiveTab,
        // Filtros
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        selectedCondition,
        setSelectedCondition,
        selectedLocation,
        setSelectedLocation,
        maxDistance,
        setMaxDistance,
        sortBy,
        setSortBy,
        onlyAvailable,
        setOnlyAvailable,
        clearFilters,
        // Ações de Livros
        addBook,
        updateBook,
        deleteBook,
        toggleBookAvailability,
        // Ações de Trocas
        proposeSwap,
        acceptSwap,
        cancelSwap,
        completeSwap,
        sendMessageInSwap,
        // Modais
        selectedBookForDetail,
        setSelectedBookForDetail,
        isBookFormOpen,
        setIsBookFormOpen,
        bookToEdit,
        setBookToEdit,
        selectedBookForSwap,
        setSelectedBookForSwap,
        isHowItWorksOpen,
        setIsHowItWorksOpen,
        activeSwapForChat,
        setActiveSwapForChat,
        isProfileModalOpen,
        setIsProfileModalOpen,
        updateProfileInfo,
        // Notificações
        toast,
        showToast,
        closeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de um AppProvider');
  }
  return context;
}
