export interface AdminUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  credits: number;
  heldCredits: number;
  disabled: boolean;
  accountUpdatePending: boolean;
  completedSwaps: number;
}

export interface AdminIncident {
  id: string;
  kind: string;
  requestedBookTitle: string;
  participants: string[];
  participantNames: string[];
  reason: string;
  openedBy: string | null;
  openedByName: string | null;
  openedAt: string | null;
  source: 'conversa' | 'finalizacao' | 'troca';
}

export interface AdminPage<T> { items: T[]; nextCursor: string | null }
export interface AdminActionInput { requestId: string; reason: string }
export interface AdminAction extends AdminActionInput {
  id: string;
  adminId: string;
  adminName?: string;
  type: 'credits' | 'account';
  status: 'pending' | 'completed';
  createdAt: string;
  amount?: number;
  previousCredits?: number;
  credits?: number;
  disabled?: boolean;
}
export interface AdminAccountAccess {
  exists(uid: string): Promise<void>;
  setDisabled(uid: string, disabled: boolean): Promise<void>;
}
export interface AdminOverview {
  users: number;
  books: number;
  swaps: number;
  disputes: number;
  analytics: {
    generatedAt: string;
    swapStatuses: Record<string, number>;
    bookStatuses: Record<string, number>;
    donations: number;
    blockedUsers: number;
    pendingAccounts: number;
    credits: number;
    heldCredits: number;
    activity: { date: string; users: number; books: number; swaps: number }[];
  };
}
export interface AdminService {
  overview(): Promise<AdminOverview>;
  users(cursor?: string): Promise<AdminPage<AdminUser>>;
  incidents(cursor?: string): Promise<AdminPage<AdminIncident>>;
  adjustCredits(adminId: string, uid: string, input: AdminActionInput & { amount: number }): Promise<AdminUser>;
  setAccountDisabled(adminId: string, uid: string, input: AdminActionInput & { disabled: boolean }): Promise<AdminUser>;
  history(uid: string, cursor?: string): Promise<AdminPage<AdminAction>>;
}
