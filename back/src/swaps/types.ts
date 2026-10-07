export type SwapStatus = 'pendente' | 'aceita' | 'concluida' | 'recusada';

export interface SwapBookSummary {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
}

export interface SwapMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface SwapOtherUser {
  id: string;
  name: string;
  avatar: string | null;
  reputation: number;
  /** Só é revelado depois que a troca é aceita. */
  phone?: string;
}

/** Troca do ponto de vista de quem consulta (`type` e `otherUser` dependem do usuário autenticado). */
export interface SwapView {
  id: string;
  type: 'enviada' | 'recebida';
  otherUser: SwapOtherUser;
  requestedBook: SwapBookSummary;
  offeredBook: SwapBookSummary;
  status: SwapStatus;
  meetingPoint: string;
  scheduledDate: string | null;
  messages: SwapMessage[];
  rating?: number;
  feedback?: string;
  createdAt: string;
}

export interface ProposeSwapInput {
  requestedBookId: string;
  offeredBookId: string;
  meetingPoint?: string;
  message?: string;
}

export interface SwapService {
  list(uid: string): Promise<SwapView[]>;
  propose(uid: string, input: ProposeSwapInput): Promise<SwapView>;
  accept(uid: string, swapId: string): Promise<SwapView>;
  cancel(uid: string, swapId: string): Promise<SwapView>;
  complete(uid: string, swapId: string, rating: number, feedback: string): Promise<SwapView>;
  sendMessage(uid: string, swapId: string, text: string): Promise<SwapMessage>;
}
