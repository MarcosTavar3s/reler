import { migrateLegacySwap } from '../src/swaps/migration.js';
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { beforeAll, describe, expect, it } from 'vitest';
import { createUserRepository } from '../src/auth/user-repository.js';
import { createBookRepository } from '../src/books/repository.js';
import { createSwapRepository } from '../src/swaps/repository.js';
import { createAdminRepository } from '../src/admin/repository.js';
import type { BookInput } from '../src/books/types.js';

const baseBook: BookInput = {
  title: 'Código Limpo', author: 'Robert C. Martin', category: 'Computação & TI',
  condition: 'seminovo', conditionNotes: '', isbn: '', publisher: '', coverUrl: '',
  description: '', location: 'UFRN - DIMAp (Departamento de Informática)', exchangePreference: 'ambos',
};
describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('troca e doação em transações Firestore', () => {
  // Projeto isolado: nunca limpa nem modifica dados locais do usuário.
  const db = getFirestore(initializeApp({ projectId: 'demo-reler-domain-tests' }, 'domain-' + randomUUID()));
  const users = createUserRepository(db);
  const books = createBookRepository(db);
  const swaps = createSwapRepository(db);
  const profile = (uid: string) => users.ensureProfile({ uid, email: null, emailVerified: true, displayName: uid, photoURL: null });
  beforeAll(async () => { await db.collection('warmup').limit(1).get(); }, 60000);
  async function fixture(kind: 'troca' | 'doacao' = 'troca') {
    const a = 'a-' + randomUUID(); const b = 'b-' + randomUUID(); const c = 'c-' + randomUUID();
    await Promise.all([profile(a), profile(b), profile(c)]);
    const requested = await books.create(b, baseBook);
    const offered = await books.create(a, baseBook);
    const swap = await swaps.propose(a, { kind, requestedBookId: requested.id, ...(kind === 'troca' ? { offeredBookId: offered.id } : {}) });
    return { a, b, c, requested, offered, swap };
  }
  async function schedule(f: Awaited<ReturnType<typeof fixture>>) {
    const accepted = await swaps.accept(f.b, f.swap.id);
    const proposed = await swaps.meeting(f.a, f.swap.id, {
      scheduledAt: new Date(Date.now() + 3600000).toISOString(), timeZone: 'America/Sao_Paulo',
      meetingPoint: 'Biblioteca pública', version: accepted.version,
    });
    return swaps.acceptMeeting(f.b, f.swap.id, proposed.meeting!.version);
  }
  async function deliver(f: Awaited<ReturnType<typeof fixture>>) {
    await schedule(f);
    const [aCode, bCode] = await Promise.all([swaps.token(f.a, f.swap.id), swaps.token(f.b, f.swap.id)]);
    const first = await swaps.confirm(f.a, f.swap.id, bCode.code);
    expect(first.status).toBe('aguardando_confirmacao');
    expect((await db.collection('books').doc(f.requested.id).get()).get('ownerId')).toBe(f.b);
    await expect(swaps.cancel(f.b, f.swap.id)).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const result = await swaps.confirm(f.b, f.swap.id, aCode.code);
    expect(result.status).toBe('concluida');
    await swaps.confirm(f.b, f.swap.id, aCode.code);
    await swaps.confirm(f.a, f.swap.id, bCode.code);
    return result;
  }
  it('troca com saldo zero não reserva créditos; proposta não reserva livros', async () => {
    const f = await fixture();
    await db.collection('users').doc(f.a).update({ credits: 0 });
    await swaps.cancel(f.a, f.swap.id);
    const s = await swaps.propose(f.a, { requestedBookId: f.requested.id, offeredBookId: f.offered.id });
    expect(s.kind).toBe('troca');
    expect((await profile(f.a)).credits).toBe(0);
    expect((await db.collection('books').doc(f.requested.id).get()).get('status')).toBe('disponivel');
    expect((await profile(f.b)).credits).toBe(1); // Cadastro não gera crédito.
  });
  it('somente destinatário aceita; terceiro não lê nem envia; reserva bloqueia edição', async () => {
    const f = await fixture();
    await expect(swaps.accept(f.a, f.swap.id)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(swaps.get(f.c, f.swap.id)).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
    await expect(swaps.sendMessage(f.c, f.swap.id, 'x')).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
    await expect(swaps.messages(f.c, f.swap.id)).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
    await swaps.accept(f.b, f.swap.id);
    await swaps.accept(f.b, f.swap.id);
    await expect(books.remove(f.a, f.offered.id)).rejects.toMatchObject({ code: 'BOOK_IN_NEGOTIATION' });
    await expect(books.update(f.a, f.offered.id, { title: 'mudou' })).rejects.toMatchObject({ code: 'BOOK_IN_NEGOTIATION' });
    await expect(books.setStatus(f.b, f.requested.id, 'disponivel')).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });
  it('conclusão bilateral transfere posse e contabiliza exatamente uma vez, sem créditos', async () => {
    const f = await fixture();
    await deliver(f);
    expect((await profile(f.a))).toMatchObject({ credits: 1, completedSwaps: 1, heldCredits: 0 });
    expect((await profile(f.b))).toMatchObject({ credits: 1, completedSwaps: 1 });
    expect((await db.collection('books').doc(f.requested.id).get()).data()).toMatchObject({ ownerId: f.a, status: 'pausado' });
    expect((await db.collection('books').doc(f.offered.id).get()).data()).toMatchObject({ ownerId: f.b, status: 'pausado' });
    await books.setStatus(f.a, f.requested.id, 'disponivel');
    expect((await books.list(f.a)).some(b => b.id === f.requested.id)).toBe(true);
  });
  it('doação reserva 1, desconta 1 do receptor e dá 1 ao doador apenas na conclusão', async () => {
    const f = await fixture('doacao');
    expect(f.swap.offeredBook).toBeNull();
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 1 });
    await schedule(f);
    const [aCode, bCode] = await Promise.all([swaps.token(f.a, f.swap.id), swaps.token(f.b, f.swap.id)]);
    await swaps.confirm(f.a, f.swap.id, bCode.code);
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 1 });
    expect((await profile(f.b)).credits).toBe(1);
    await Promise.all([swaps.confirm(f.b, f.swap.id, aCode.code), swaps.confirm(f.b, f.swap.id, aCode.code)]);
    expect(await profile(f.a)).toMatchObject({ credits: 0, heldCredits: 0, completedDonations: 1 });
    expect(await profile(f.b)).toMatchObject({ credits: 2, completedDonations: 1 });
    const entries = await db.collection('users').doc(f.a).collection('creditTransactions').get();
    expect(entries.docs.map(d => d.get('event')).sort()).toEqual(['hold', 'received']);
  });
  it('saldo reservado impede doações simultâneas, mas permite troca; cancelamento libera uma vez', async () => {
    const f = await fixture('doacao');
    const another = await books.create(f.b, baseBook);
    await expect(swaps.propose(f.a, { kind: 'doacao', requestedBookId: another.id })).rejects.toMatchObject({ code: 'INSUFFICIENT_CREDITS' });
    const exchange = await swaps.propose(f.a, { requestedBookId: another.id, offeredBookId: f.offered.id });
    expect(exchange.kind).toBe('troca');
    await swaps.cancel(f.a, f.swap.id);
    await swaps.cancel(f.a, f.swap.id);
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 0 });
    await expect(swaps.propose(f.a, { kind: 'doacao', requestedBookId: f.requested.id })).resolves.toMatchObject({ kind: 'doacao' });
  });
  it('concorrência em duas doações só reserva um crédito', async () => {
    const a = 'a-' + randomUUID(); const b = 'b-' + randomUUID();
    await Promise.all([profile(a), profile(b)]);
    const [one, two] = await Promise.all([books.create(b, baseBook), books.create(b, baseBook)]);
    const results = await Promise.allSettled([one, two].map(book => swaps.propose(a, { kind: 'doacao', requestedBookId: book.id })));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(await profile(a)).toMatchObject({ credits: 1, heldCredits: 1 });
  });
  it('recusa e expiração liberam reservas de crédito sem alterar saldo', async () => {
    const f = await fixture('doacao');
    await swaps.reject(f.b, f.swap.id);
    await swaps.reject(f.b, f.swap.id);
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 0 });
    const s = await swaps.propose(f.a, { kind: 'doacao', requestedBookId: f.requested.id });
    await db.collection('swaps').doc(s.id).update({ expiresAt: '2020-01-01T00:00:00.000Z' });
    expect((await swaps.list(f.a)).find(x => x.id === s.id)?.status).toBe('expirada');
    await swaps.list(f.a);
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 0 });
  });
  it('aceites concorrentes reservam um único exemplar e liberam doação incompatível', async () => {
    const f = await fixture('doacao');
    const offered = await books.create(f.c, baseBook);
    const other = await swaps.propose(f.c, { requestedBookId: f.requested.id, offeredBookId: offered.id });
    const results = await Promise.allSettled([swaps.accept(f.b, f.swap.id), swaps.accept(f.b, other.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const ownerSwap = (await db.collection('books').doc(f.requested.id).get()).get('reservedBySwapId');
    expect([f.swap.id, other.id]).toContain(ownerSwap);
    if (ownerSwap === other.id) expect((await profile(f.a)).heldCredits).toBe(0);
  });
  it('reagendamento invalida concordância antiga e exige o outro participante', async () => {
    const f = await fixture();
    const accepted = await swaps.accept(f.b, f.swap.id);
    const input = { scheduledAt: new Date(Date.now() + 3600000).toISOString(), timeZone: 'America/Sao_Paulo', meetingPoint: 'Biblioteca', version: accepted.version };
    const first = await swaps.meeting(f.a, f.swap.id, input);
    await expect(swaps.acceptMeeting(f.a, f.swap.id, first.meeting!.version)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    const second = await swaps.meeting(f.b, f.swap.id, { ...input, version: first.version });
    await expect(swaps.acceptMeeting(f.b, f.swap.id, first.meeting!.version)).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
    await expect(swaps.meeting(f.a, f.swap.id, input)).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
    await swaps.acceptMeeting(f.a, f.swap.id, second.meeting!.version);
  });
  it('código próprio, vencido e tentativas excessivas não confirmam entrega', async () => {
    const f = await fixture();
    await schedule(f);
    const [aCode, bCode] = await Promise.all([swaps.token(f.a, f.swap.id), swaps.token(f.b, f.swap.id)]);
    await expect(swaps.confirm(f.a, f.swap.id, aCode.code)).rejects.toMatchObject({ code: 'INVALID_CONFIRMATION' });
    const ref = db.collection('swaps').doc(f.swap.id).collection('deliveryTokens').doc(f.b);
    await ref.update({ expiresAt: '2020-01-01T00:00:00.000Z' });
    await expect(swaps.confirm(f.a, f.swap.id, bCode.code)).rejects.toMatchObject({ code: 'INVALID_CONFIRMATION' });
    await ref.update({ expiresAt: new Date(Date.now() + 60000).toISOString(), attempts: 0 });
    for (let i = 0; i < 5; i++) await expect(swaps.confirm(f.a, f.swap.id, '0000000000')).rejects.toMatchObject({ code: 'INVALID_CONFIRMATION' });
    expect((await ref.get()).get('attempts')).toBe(5);
    await expect(swaps.confirm(f.a, f.swap.id, bCode.code)).rejects.toMatchObject({ code: 'INVALID_CONFIRMATION' });
    expect((await swaps.get(f.a, f.swap.id)).confirmedBy).toHaveLength(0);
  });
  it('incidente após confirmação parcial congela livros e crédito até resolução auditada', async () => {
    const f = await fixture('doacao');
    await schedule(f);
    const [aCode, bCode] = await Promise.all([swaps.token(f.a, f.swap.id), swaps.token(f.b, f.swap.id)]);
    await swaps.confirm(f.a, f.swap.id, bCode.code);
    await swaps.incident(f.b, f.swap.id, 'Entrega divergente', 'finalizacao');
    const adminPage = await createAdminRepository(db).incidents();
    expect(adminPage.items.find(item => item.id === f.swap.id)).toMatchObject({
      reason: 'Entrega divergente', source: 'finalizacao', openedBy: f.b, participants: [f.a, f.b],
    });
    await expect(swaps.confirm(f.b, f.swap.id, aCode.code)).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect((await profile(f.a)).heldCredits).toBe(1);
    await swaps.resolve('moderator', f.swap.id, 'cancel', 'Cancelamento acordado presencialmente');
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 0 });
    expect((await db.collection('books').doc(f.requested.id).get()).get('status')).toBe('disponivel');
    expect((await db.collection('swaps').doc(f.swap.id).collection('resolutions').get()).size).toBe(1);
  });
  it('denúncia na conversa antes do aceite fica visível ao admin e pode ser retomada', async () => {
    const f = await fixture();
    await expect(swaps.incident(f.c, f.swap.id, 'Denúncia de terceiro', 'conversa')).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
    const reported = await swaps.incident(f.a, f.swap.id, 'Mensagens ofensivas na conversa', 'conversa');
    expect(reported).toMatchObject({ status: 'em_disputa', incident: { reason: 'Mensagens ofensivas na conversa', source: 'conversa', openedBy: f.a } });
    await expect(swaps.accept(f.b, f.swap.id)).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await swaps.incident(f.a, f.swap.id, 'Mensagens ofensivas na conversa', 'conversa');
    expect((await db.collection('swaps').doc(f.swap.id).collection('incidents').get()).size).toBe(1);
    expect((await createAdminRepository(db).incidents()).items.find(item => item.id === f.swap.id)).toMatchObject({
      source: 'conversa', reason: 'Mensagens ofensivas na conversa', openedBy: f.a,
    });
    await swaps.resolve('admin', f.swap.id, 'resume', 'Análise concluída com os participantes');
    expect((await swaps.get(f.a, f.swap.id)).status).toBe('pendente');
    expect((await createAdminRepository(db).incidents()).items.find(item => item.id === f.swap.id)).toBeUndefined();
    await swaps.accept(f.b, f.swap.id);
  });
  it('cancelar denúncia em doação pendente libera a reserva de crédito apenas uma vez', async () => {
    const f = await fixture('doacao');
    await swaps.incident(f.b, f.swap.id, 'Problema relatado na conversa', 'conversa');
    await swaps.resolve('admin', f.swap.id, 'cancel', 'Cancelamento após análise');
    expect(await profile(f.a)).toMatchObject({ credits: 1, heldCredits: 0 });
    expect((await db.collection('books').doc(f.requested.id).get()).get('status')).toBe('disponivel');
    await expect(swaps.resolve('admin', f.swap.id, 'cancel', 'Cancelamento após análise')).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect((await profile(f.a)).heldCredits).toBe(0);
  });
  it('avaliações são independentes, legítimas e idempotentes', async () => {
    const f = await fixture();
    await expect(swaps.review(f.a, f.swap.id, 3, '')).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await deliver(f);
    await swaps.review(f.a, f.swap.id, 4, 'Bom');
    await swaps.review(f.a, f.swap.id, 4, 'Bom');
    await swaps.review(f.b, f.swap.id, 3, '');
    await expect(swaps.review(f.a, f.swap.id, 1, '')).rejects.toMatchObject({ code: 'ALREADY_REVIEWED' });
    expect((await profile(f.a)).reputation).toBe(3);
    expect((await profile(f.b)).reputation).toBe(4);
    expect((await db.collection('users').doc(f.b).get()).get('ratingCount')).toBe(1);
  });
  it('mensagens repetidas deduplicam, cursor pagina e leitura é privada/monotônica', async () => {
    const f = await fixture();
    const id = randomUUID();
    const first = await swaps.sendMessage(f.a, f.swap.id, 'Olá', id);
    const repeat = await swaps.sendMessage(f.a, f.swap.id, 'Olá', id);
    expect(repeat.id).toBe(first.id);
    await expect(swaps.sendMessage(f.a, f.swap.id, 'Mudou', id)).rejects.toMatchObject({ code: 'MESSAGE_CONFLICT' });
    expect((await swaps.get(f.b, f.swap.id)).unread).toBe(true);
    await swaps.read(f.b, f.swap.id, first.timestamp);
    expect((await swaps.get(f.b, f.swap.id)).unread).toBe(false);
    const batch = db.batch();
    for (let i = 0; i < 60; i++) batch.set(db.collection('swaps').doc(f.swap.id).collection('messages').doc('page-' + i),
      { senderId: f.a, kind: 'text', text: String(i), timestamp: new Date(Date.now() + i).toISOString() });
    await batch.commit();
    const one = await swaps.messages(f.a, f.swap.id);
    const two = await swaps.messages(f.a, f.swap.id, one.nextCursor!);
    expect(one.messages).toHaveLength(50);
    expect(two.messages).toHaveLength(11);
    expect(new Set([...one.messages, ...two.messages].map(m => m.id)).size).toBe(61);
  });
  it('respeita modalidade do dono e bloqueia autoproposta', async () => {
    const f = await fixture();
    await books.update(f.b, f.requested.id, { exchangePreference: 'troca' });
    await expect(swaps.propose(f.c, { kind: 'doacao', requestedBookId: f.requested.id })).rejects.toMatchObject({ code: 'MODE_NOT_ALLOWED' });
    await expect(swaps.propose(f.a, { kind: 'doacao', requestedBookId: f.offered.id })).rejects.toMatchObject({ code: 'OWN_BOOK' });
  });
  it('reenvio de proposta não duplica reservas e legado não conclui pelo novo fluxo', async () => {
    const f = await fixture();
    await swaps.cancel(f.a, f.swap.id);
    const requestId = randomUUID();
    const one = await swaps.propose(f.a, { kind: 'doacao', requestedBookId: f.requested.id, requestId });
    const two = await swaps.propose(f.a, { kind: 'doacao', requestedBookId: f.requested.id, requestId });
    expect(two.id).toBe(one.id);
    expect((await profile(f.a)).heldCredits).toBe(1);
    await db.collection('swaps').doc(one.id).update({ schemaVersion: 1 });
    await expect(swaps.accept(f.b, one.id)).rejects.toMatchObject({ code: 'LEGACY_SWAP' });
  });

  it('avaliação de doação contribui à média ponderada e só altera o destinatário', async () => {
    const f = await fixture('doacao');
    await deliver(f);
    await swaps.review(f.a, f.swap.id, 2, 'Recebido');
    expect(await profile(f.b)).toMatchObject({ reputation: 2, ratingCount: 1 });
    expect(await profile(f.a)).toMatchObject({ reputation: 5, ratingCount: 0 });
    const nextRequested = await books.create(f.b, baseBook);
    const nextOffered = await books.create(f.a, baseBook);
    const nextSwap = await swaps.propose(f.a, { requestedBookId: nextRequested.id, offeredBookId: nextOffered.id });
    const next = { ...f, swap: nextSwap, requested: nextRequested, offered: nextOffered };
    await deliver(next);
    await swaps.review(f.a, nextSwap.id, 5, '');
    expect(await profile(f.b)).toMatchObject({ reputation: 3.5, ratingCount: 2 });
    const views = await swaps.get(f.a, nextSwap.id);
    expect(views.otherUser).toMatchObject({ reputation: 3.5, ratingCount: 2 });
    await expect(swaps.review(f.c, nextSwap.id, 5, '')).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
  });
  it('migração simula sem escrever e devolve crédito legado uma única vez', async () => {
    const f = await fixture();
    await db.collection('swaps').doc(f.swap.id).update({ schemaVersion: 1, messages: [
      { id: 'old-message', senderId: f.a, text: 'Legado', timestamp: new Date().toISOString() },
    ] });
    await db.collection('users').doc(f.a).update({ credits: 0 });
    await Promise.all([f.requested, f.offered].map(book => db.collection('books').doc(book.id).update({ status: 'em_negociacao' })));
    expect((await migrateLegacySwap(db, f.swap.id)).action).toBe('upgrade');
    expect((await profile(f.a)).credits).toBe(0);
    expect((await migrateLegacySwap(db, f.swap.id, true)).action).toBe('upgrade');
    expect((await profile(f.a)).credits).toBe(1);
    expect((await migrateLegacySwap(db, f.swap.id, true)).action).toBe('skip');
    expect((await profile(f.a)).credits).toBe(1);
    expect((await swaps.messages(f.a, f.swap.id)).messages.some(m => m.text === 'Legado')).toBe(true);
  });
  it('migração não inventa entrega bilateral em conclusão antiga', async () => {
    const f = await fixture();
    await db.collection('swaps').doc(f.swap.id).update({ schemaVersion: 1, status: 'concluida' });
    expect((await migrateLegacySwap(db, f.swap.id, true)).action).toBe('archive');
    expect((await swaps.get(f.a, f.swap.id)).legacy).toBe(true);
    expect((await db.collection('books').doc(f.requested.id).get()).get('ownerId')).toBe(f.b);
  });

});
