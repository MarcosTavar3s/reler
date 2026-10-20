import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createAdminRepository } from '../src/admin/repository.js';

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('painel administrativo no Firestore', () => {
  const db = getFirestore(initializeApp({ projectId: 'demo-reler-admin-' + randomUUID().slice(0, 8) }, 'admin-' + randomUUID()));
  const admin = createAdminRepository(db);
  beforeAll(async () => {
    const batch = db.batch();
    for (let n = 0; n < 51; n++) {
      batch.set(db.collection('users').doc('user-' + String(n).padStart(2, '0')), {
        email: `reader${n}@example.test`, displayName: `Leitor ${n}`, credits: n, completedSwaps: 0, phone: 'privado',
      });
      batch.set(db.collection('swaps').doc('swap-' + String(n).padStart(2, '0')), {
        status: 'em_disputa', kind: 'doacao', requestedBook: { title: 'Livro ' + n }, participants: ['a', 'b'],
        incident: { reason: 'Problema na entrega', openedBy: 'a', openedAt: '2026-10-20T12:00:00.000Z' },
      });
    }
    batch.set(db.collection('books').doc('book-1'), { title: 'Livro' });
    batch.set(db.collection('swaps').doc('closed'), { status: 'concluida' });
    await batch.commit();
  });
  afterAll(async () => { await db.terminate(); });
  it('conta todos os registros e separa apenas incidentes abertos', async () => {
    expect(await admin.overview()).toMatchObject({ users: 51, books: 1, swaps: 52, disputes: 51,
      analytics: { donations: 51, credits: 1275, heldCredits: 0, blockedUsers: 0,
        swapStatuses: { concluida: 1, em_disputa: 51 }, bookStatuses: { disponivel: 0 } } });
  });
  it('pagina usuários e incidentes sem omissões ou duplicatas', async () => {
    for (const resource of ['users', 'incidents'] as const) {
      const first = await admin[resource]();
      expect(first.items).toHaveLength(50);
      expect(first.nextCursor).toBeTruthy();
      const second = await admin[resource](first.nextCursor!);
      expect(second.items).toHaveLength(1);
      expect(second.nextCursor).toBeNull();
      if (resource === 'users') expect(first.items[0]).not.toHaveProperty('phone');
      else expect(first.items[0]).toMatchObject({ requestedBookTitle: 'Livro 0', reason: 'Problema na entrega' });
    }
  });
  it('identifica participantes e autor pelo nome, com fallback para e-mail e perfil ausente', async () => {
    await db.collection('users').doc('a').set({ displayName: 'Ana Leitora', credits: 1 });
    await db.collection('users').doc('b').set({ email: 'bruno@example.test', credits: 1 });
    let incident = (await admin.incidents()).items[0];
    expect(incident).toMatchObject({ participants: ['a', 'b'], participantNames: ['Ana Leitora', 'bruno'], openedBy: 'a', openedByName: 'Ana Leitora' });
    await db.collection('users').doc('a').update({ displayName: 'Ana Silva' });
    expect((await admin.incidents()).items[0].openedByName).toBe('Ana Silva');
    await db.collection('users').doc('b').delete();
    incident = (await admin.incidents()).items[0];
    expect(incident.participantNames).toEqual(['Ana Silva', 'Usuário indisponível']);
  });
  it('identifica o administrador pelo nome no histórico sem alterar o registro de autoria', async () => {
    const uid = 'history-name-' + randomUUID();
    await db.collection('users').doc(uid).set({ credits: 1 });
    await db.collection('users').doc('named-admin').set({ displayName: 'Admin da comunidade', credits: 1 });
    await admin.adjustCredits('named-admin', uid, { amount: 1, requestId: randomUUID(), reason: 'Ajuste de teste para identificar autoria' });
    expect((await admin.history(uid)).items[0]).toMatchObject({ adminId: 'named-admin', adminName: 'Admin da comunidade' });
  });
  async function creditUser(credits = 3, heldCredits = 1) {
    const uid = 'credit-' + randomUUID();
    await db.collection('users').doc(uid).set({ credits, heldCredits });
    return uid;
  }
  const adjustment = (amount: number) => ({ amount, requestId: randomUUID(), reason: 'Ajuste administrativo de teste' });
  it('adiciona e retira créditos com auditoria e extrato do usuário', async () => {
    const uid = await creditUser();
    expect(await admin.adjustCredits('admin', uid, adjustment(5))).toMatchObject({ credits: 8, heldCredits: 1 });
    expect(await admin.adjustCredits('admin', uid, adjustment(-7))).toMatchObject({ credits: 1, heldCredits: 1 });
    const actions = (await admin.history(uid)).items;
    expect(actions).toHaveLength(2);
    expect(actions).toEqual(expect.arrayContaining([expect.objectContaining({ amount: 5, adminId: 'admin', previousCredits: 3, credits: 8, status: 'completed' })]));
    expect((await db.collection('users').doc(uid).collection('creditTransactions').get()).docs.map(doc => doc.get('event'))).toEqual(['admin_adjustment', 'admin_adjustment']);
  });
  it('respeita reservas e não permite saldo negativo, inclusive com retiradas concorrentes', async () => {
    const uid = await creditUser();
    await expect(admin.adjustCredits('admin', uid, adjustment(-3))).rejects.toMatchObject({ code: 'INSUFFICIENT_AVAILABLE_CREDITS' });
    const result = await Promise.allSettled([admin.adjustCredits('a', uid, adjustment(-2)), admin.adjustCredits('b', uid, adjustment(-2))]);
    expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect((await db.collection('users').doc(uid).get()).data()).toMatchObject({ credits: 1, heldCredits: 1 });
    expect((await admin.history(uid)).items).toHaveLength(1);
  });
  it('não duplica ajustes em tentativas repetidas e rejeita reutilização com outro conteúdo', async () => {
    const uid = await creditUser(), input = adjustment(2);
    await Promise.all([admin.adjustCredits('admin', uid, input), admin.adjustCredits('admin', uid, input)]);
    expect((await db.collection('users').doc(uid).get()).get('credits')).toBe(5);
    expect((await admin.history(uid)).items).toHaveLength(1);
    await expect(admin.adjustCredits('admin', uid, { ...input, amount: 3 })).rejects.toMatchObject({ code: 'REQUEST_CONFLICT' });
    await expect(admin.adjustCredits('outro-admin', uid, input)).rejects.toMatchObject({ code: 'REQUEST_CONFLICT' });
  });
  it('retorna erro para perfil ausente ou saldo inconsistente', async () => {
    await expect(admin.adjustCredits('admin', 'missing', adjustment(1))).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    const uid = await creditUser(1, 2);
    await expect(admin.adjustCredits('admin', uid, adjustment(1))).rejects.toMatchObject({ code: 'CREDIT_INTEGRITY' });
  });
  it('bloqueia, desbloqueia e registra o responsável sem alterar os créditos', async () => {
    const uid = await creditUser(), setDisabled = vi.fn(async () => {});
    const service = createAdminRepository(db, { exists: async () => {}, setDisabled });
    const blocked = { requestId: randomUUID(), reason: 'Violação de regras', disabled: true };
    expect(await service.setAccountDisabled('admin', uid, blocked)).toMatchObject({ disabled: true, credits: 3, heldCredits: 1, accountUpdatePending: false });
    expect(setDisabled).toHaveBeenCalledWith(uid, true);
    await service.setAccountDisabled('admin', uid, { ...blocked, requestId: randomUUID(), disabled: false });
    expect((await service.setAccountDisabled('admin', uid, blocked)).disabled).toBe(false);
    expect(setDisabled).toHaveBeenCalledTimes(2); // Repetir um bloqueio antigo não desfaz um desbloqueio posterior.
    expect((await service.history(uid)).items).toHaveLength(2);
    await expect(service.setAccountDisabled(uid, uid, blocked)).rejects.toMatchObject({ code: 'SELF_ACCOUNT_CHANGE' });
  });
  it('mantém bloqueio seguro e permite concluir a mesma ação após falha do Firebase', async () => {
    const uid = await creditUser(), setDisabled = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const service = createAdminRepository(db, { exists: async () => {}, setDisabled });
    const input = { requestId: randomUUID(), reason: 'Bloqueio de teste', disabled: true };
    await expect(service.setAccountDisabled('admin', uid, input)).rejects.toMatchObject({ code: 'ACCOUNT_SYNC_PENDING' });
    expect((await db.collection('users').doc(uid).get()).data()).toMatchObject({ disabled: true, accountUpdatePending: true });
    expect((await service.history(uid)).items[0].status).toBe('pending');
    await expect(service.setAccountDisabled('admin', uid, { ...input, requestId: randomUUID(), disabled: false })).rejects.toMatchObject({ code: 'ACCOUNT_UPDATE_PENDING' });
    expect((await service.setAccountDisabled('admin', uid, input)).accountUpdatePending).toBe(false);
    expect((await service.history(uid)).items).toHaveLength(1);
    expect((await service.history(uid)).items[0].status).toBe('completed');
  });
  it('pagina o histórico administrativo em ordem cronológica', async () => {
    const uid = await creditUser(), batch = db.batch();
    for (let i = 0; i < 51; i++) batch.set(db.collection('users').doc(uid).collection('adminActions').doc('action-' + String(i).padStart(2, '0')),
      { type: 'credits', amount: 1, status: 'completed', createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString() });
    await batch.commit();
    const first = await admin.history(uid), second = await admin.history(uid, first.nextCursor!);
    expect(first.items).toHaveLength(50); expect(first.items[0].id).toBe('action-50');
    expect(second.items).toHaveLength(1); expect(second.items[0].id).toBe('action-00'); expect(second.nextCursor).toBeNull();
    await expect(admin.history(uid, 'missing')).rejects.toMatchObject({ code: 'INVALID_CURSOR' });
  });
});
