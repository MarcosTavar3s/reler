import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_BOOKS, INITIAL_SWAPS, CURRENT_USER } from '../data/mockData';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  BOOKS: 'livro_livre_books_v1',
  SWAPS: 'livro_livre_swaps_v1',
  USER: 'livro_livre_user_v1',
};

export function AppProvider({ children }) {
  const auth = useAuth();
  const authUser = auth?.user;

  // Estado do Usuário Logado (RF01, RF04)
  const [user, setUser] = useState(() => {
    if (authUser) return authUser;
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    return saved ? JSON.parse(saved) : CURRENT_USER;
  });

  useEffect(() => {
    if (authUser) {
      setUser((prev) => ({
        ...prev,
        ...authUser,
        credits: authUser.credits !== undefined ? authUser.credits : prev.credits,
      }));
    }
  }, [authUser]);

  // Estado dos Livros (RF02 - Gestão de Acervo)
  const [books, setBooks] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BOOKS);
    return saved ? JSON.parse(saved) : INITIAL_BOOKS;
  });

  // Estado das Propostas de Troca e Chat (RF04, RF05, RF06)
  const [swaps, setSwaps] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SWAPS);
    return saved ? JSON.parse(saved) : INITIAL_SWAPS;
  });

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

  const showToast = (message, type = 'success', action = null) => {
    setToast({ id: Date.now(), message, type, action });
  };

  const closeToast = () => setToast(null);

  // Atualização das informações do perfil do usuário
  const updateProfileInfo = async (profileData) => {
    try {
      if (auth?.updateUserData) {
        await auth.updateUserData(profileData);
      }
      setUser((prev) => ({
        ...prev,
        ...profileData,
      }));
      showToast('Informações e perfil atualizados com sucesso!', 'success');
      return true;
    } catch (error) {
      showToast('Erro ao salvar alterações no perfil.', 'error');
      throw error;
    }
  };

  // Persistência no LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
    } catch (e) {
      console.warn('Erro ao salvar livros no localStorage:', e);
    }
  }, [books]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SWAPS, JSON.stringify(swaps));
    } catch (e) {
      console.warn('Erro ao salvar trocas no localStorage:', e);
    }
  }, [swaps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } catch (e) {
      console.warn('Erro ao salvar usuário no localStorage:', e);
    }
  }, [user]);

  // Ações de Gestão de Acervo (RF02)
  const addBook = (newBookData) => {
    const newBook = {
      id: `book-${Date.now()}`,
      ...newBookData,
      ownerId: user.id,
      ownerName: user.name,
      ownerAvatar: user.avatar,
      ownerReputation: user.reputation,
      distanceKm: 0.1,
      status: 'disponivel',
      viewsCount: 0,
      createdAt: new Date().toISOString(),
    };

    setBooks((prev) => [newBook, ...prev]);

    // Recompensa de crédito por adicionar um livro ao acervo.
    setUser((prev) => ({
      ...prev,
      credits: prev.credits + 1,
    }));

    showToast(`Livro "${newBook.title}" cadastrado com sucesso! Você ganhou +1 Crédito de Troca ⚡!`, 'success');
    return newBook;
  };

  const updateBook = (bookId, updatedData) => {
    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, ...updatedData, updatedAt: new Date().toISOString() } : b))
    );
    showToast('Exemplar atualizado com sucesso!', 'info');
  };

  const deleteBook = (bookId) => {
    const bookToDelete = books.find((b) => b.id === bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    if (selectedBookForDetail && selectedBookForDetail.id === bookId) {
      setSelectedBookForDetail(null);
    }
    showToast(`"${bookToDelete ? bookToDelete.title : 'Livro'}" foi removido do seu acervo.`, 'info');
  };

  const toggleBookAvailability = (bookId) => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id === bookId) {
          const nextStatus = b.status === 'disponivel' ? 'pausado' : 'disponivel';
          showToast(
            nextStatus === 'disponivel' ? 'Livro reativado para trocas!' : 'Livro pausado temporariamente.',
            'info'
          );
          return { ...b, status: nextStatus };
        }
        return b;
      })
    );
  };

  // Ações de Proposta de Troca 1:1 e Créditos (RF04, RF05, RF06)
  const proposeSwap = ({ requestedBook, offeredBook, meetingPoint, message }) => {
    if (user.credits < 1) {
      showToast('Você não possui créditos de troca suficientes (necessário 1 ⚡). Cadastre novos livros para ganhar mais!', 'error');
      return false;
    }

    const newSwap = {
      id: `swap-${Date.now()}`,
      type: 'enviada',
      otherUser: {
        id: requestedBook.ownerId,
        name: requestedBook.ownerName,
        avatar: requestedBook.ownerAvatar,
        reputation: requestedBook.ownerReputation,
      },
      requestedBook: {
        id: requestedBook.id,
        title: requestedBook.title,
        coverUrl: requestedBook.coverUrl,
        author: requestedBook.author,
      },
      offeredBook: {
        id: offeredBook.id,
        title: offeredBook.title,
        coverUrl: offeredBook.coverUrl,
        author: offeredBook.author,
      },
      status: 'pendente',
      meetingPoint: meetingPoint || requestedBook.location,
      scheduledDate: null,
      messages: message
        ? [
            {
              id: `msg-${Date.now()}`,
              senderId: user.id,
              senderName: user.name,
              text: message,
              timestamp: new Date().toISOString(),
            },
          ]
        : [],
      createdAt: new Date().toISOString(),
    };

    // Deduz 1 crédito
    setUser((prev) => ({
      ...prev,
      credits: Math.max(0, prev.credits - 1),
    }));

    // Atualiza status do livro do usuário para em_negociacao
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id === offeredBook.id) return { ...b, status: 'em_negociacao' };
        if (b.id === requestedBook.id) return { ...b, status: 'em_negociacao' };
        return b;
      })
    );

    setSwaps((prev) => [newSwap, ...prev]);
    showToast(`Proposta de troca enviada para ${requestedBook.ownerName}! 1 Crédito de troca utilizado.`, 'success');
    return newSwap;
  };

  const acceptSwap = (swapId) => {
    setSwaps((prev) =>
      prev.map((s) => (s.id === swapId ? { ...s, status: 'aceita' } : s))
    );
    showToast('Proposta de troca aceita! Combine o encontro pelo chat.', 'success');
  };

  const cancelSwap = (swapId) => {
    const swap = swaps.find((s) => s.id === swapId);
    if (!swap) return;

    // Devolve o crédito se era proposta enviada
    if (swap.type === 'enviada') {
      setUser((prev) => ({ ...prev, credits: prev.credits + 1 }));
    }

    // Libera os livros
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id === swap.offeredBook.id || b.id === swap.requestedBook.id) {
          return { ...b, status: 'disponivel' };
        }
        return b;
      })
    );

    setSwaps((prev) =>
      prev.map((s) => (s.id === swapId ? { ...s, status: 'recusada' } : s))
    );
    showToast('Troca cancelada.', 'info');
  };

  const completeSwap = (swapId, rating, feedback) => {
    const swap = swaps.find((s) => s.id === swapId);
    if (!swap) return;

    // Marca livros como 'trocado'
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id === swap.offeredBook.id || b.id === swap.requestedBook.id) {
          return { ...b, status: 'trocado' };
        }
        return b;
      })
    );

    // Conclui a troca e premia o usuário com renovação de créditos (RF04, RF06)
    setSwaps((prev) =>
      prev.map((s) => (s.id === swapId ? { ...s, status: 'concluida', rating, feedback } : s))
    );

    setUser((prev) => ({
      ...prev,
      credits: prev.credits + 1, // Renovação do crédito pós-troca concluída!
      completedSwaps: prev.completedSwaps + 1,
    }));

    showToast('Troca concluída com sucesso! +1 Crédito de Troca renovado e avaliação registrada! 🎉', 'success');
  };

  const sendMessageInSwap = (swapId, text) => {
    if (!text || !text.trim()) return;

    const newMessage = {
      id: `msg-${Date.now()}`,
      senderId: user.id,
      senderName: user.name,
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };

    setSwaps((prev) =>
      prev.map((s) => {
        if (s.id === swapId) {
          return {
            ...s,
            messages: [...(s.messages || []), newMessage],
          };
        }
        return s;
      })
    );
  };

  // Reset para estado inicial da demonstração
  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEYS.BOOKS);
    localStorage.removeItem(STORAGE_KEYS.SWAPS);
    localStorage.removeItem(STORAGE_KEYS.USER);
    setBooks(INITIAL_BOOKS);
    setSwaps(INITIAL_SWAPS);
    setUser(CURRENT_USER);
    showToast('Dados de demonstração restaurados com sucesso!', 'info');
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

  // Contadores para o Meu Acervo
  const myBooks = books.filter((b) => b.ownerId === user.id);
  const myAvailableBooks = myBooks.filter((b) => b.status === 'disponivel');
  const myNegotiatingBooks = myBooks.filter((b) => b.status === 'em_negociacao');
  const myCompletedBooks = myBooks.filter((b) => b.status === 'trocado');

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        books,
        myBooks,
        myAvailableBooks,
        myNegotiatingBooks,
        myCompletedBooks,
        swaps,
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
        resetDemoData,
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
