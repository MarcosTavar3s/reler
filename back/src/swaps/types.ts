export type SwapStatus = 'pendente' | 'aceita' | 'agendada' | 'aguardando_confirmacao'
  | 'concluida' | 'recusada' | 'cancelada' | 'expirada' | 'em_disputa';
export type IncidentSource = 'conversa' | 'finalizacao' | 'troca';
export interface SwapBookSummary { id: string; title: string; author: string; coverUrl: string }
export interface SwapMessage {
  id: string; senderId: string; senderName: string; text: string; timestamp: string; kind?: 'text' | 'system';
}
export interface MeetingInput { scheduledAt: string; timeZone: string; meetingPoint: string; version: number }
export interface SwapMeeting {
  version: number; proposedBy: string; scheduledAt: string; timeZone: string;
  meetingPoint: string; confirmedBy: string[];
}
export interface SwapReview { rating: number; feedback: string; createdAt: string }
export interface SwapView {
  id: string; type: 'enviada' | 'recebida';
  otherUser: { id: string; name: string; avatar: string | null; reputation: number; ratingCount: number; phone?: string };
  kind: 'troca' | 'doacao'; requestedBook: SwapBookSummary; offeredBook: SwapBookSummary | null; status: SwapStatus;
  meetingPoint: string; scheduledDate: string | null; meeting: SwapMeeting | null;
  messages: SwapMessage[]; version: number; legacy: boolean;
  confirmedBy: string[]; myReview: SwapReview | null; unread: boolean;
  incident: { reason: string; openedBy: string; openedAt: string; source?: IncidentSource } | null;
  completedAt: string | null; createdAt: string;
}
export interface ProposeSwapInput {
  kind?: 'troca' | 'doacao'; requestedBookId: string; offeredBookId?: string; meetingPoint?: string; message?: string; requestId?: string;
}
export interface MessagePage { messages: SwapMessage[]; nextCursor: string | null }
export interface SwapService {
  list(uid: string, cursor?: string): Promise<SwapView[]>;
  get(uid: string, swapId: string): Promise<SwapView>;
  propose(uid: string, input: ProposeSwapInput): Promise<SwapView>;
  accept(uid: string, swapId: string): Promise<SwapView>;
  cancel(uid: string, swapId: string): Promise<SwapView>;
  reject(uid: string, swapId: string): Promise<SwapView>;
  meeting(uid: string, swapId: string, input: MeetingInput): Promise<SwapView>;
  acceptMeeting(uid: string, swapId: string, version: number): Promise<SwapView>;
  token(uid: string, swapId: string): Promise<{ code: string; expiresAt: string }>;
  confirm(uid: string, swapId: string, code: string): Promise<SwapView>;
  review(uid: string, swapId: string, rating: number, feedback: string): Promise<SwapView>;
  incident(uid: string, swapId: string, reason: string, source?: IncidentSource): Promise<SwapView>;
  resolve(moderatorId: string, swapId: string, action: 'resume' | 'cancel', reason: string): Promise<void>;
  sendMessage(uid: string, swapId: string, text: string, messageId?: string): Promise<SwapMessage>;
  messages(uid: string, swapId: string, cursor?: string): Promise<MessagePage>;
  read(uid: string, swapId: string, timestamp: string): Promise<void>;
}
