import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('Firestore Rules: privacidade e escrita sensível', () => {
  let env: RulesTestEnvironment;
  beforeAll(async () => {
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(':');
    env = await initializeTestEnvironment({ projectId: 'demo-reler-rules-tests', firestore: {
      host, port: Number(port), rules: await readFile(new URL('../../firestore.rules', import.meta.url), 'utf8'),
    } });
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'users/a'), { credits: 1, phone: 'privado' });
      await setDoc(doc(db, 'users/b'), { credits: 1 });
      await setDoc(doc(db, 'swaps/s1'), { participants: ['a', 'b'], status: 'agendada' });
      await setDoc(doc(db, 'swaps/s1/messages/m1'), { senderId: 'a', text: 'privado' });
      await setDoc(doc(db, 'swaps/s1/deliveryTokens/a'), { hash: 'privado' });
      await setDoc(doc(db, 'books/public'), { ownerId: 'b', status: 'disponivel' });
      await setDoc(doc(db, 'books/paused'), { ownerId: 'b', status: 'pausado' });
      await setDoc(doc(db, 'users/a/notifications/n1'), { text: 'aviso' });
      await setDoc(doc(db, 'users/a/creditTransactions/t1'), { amount: -1 });
    });
  }, 60000);
  afterAll(async () => { if (env) await env.cleanup(); });
  const client = (uid: string, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
  it('participante lê conversa e consulta apenas suas trocas', async () => {
    await assertSucceeds(getDoc(doc(client('a'), 'swaps/s1')));
    await assertSucceeds(getDoc(doc(client('b'), 'swaps/s1/messages/m1')));
    await assertSucceeds(getDocs(query(collection(client('a'), 'swaps'), where('participants', 'array-contains', 'a'))));
  });
  it('terceiro, anônimo e conta não verificada não acessam conversa', async () => {
    await assertFails(getDoc(doc(client('c'), 'swaps/s1/messages/m1')));
    await assertFails(getDoc(doc(client('a', false), 'swaps/s1')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'swaps/s1')));
    await assertFails(getDocs(collection(client('c'), 'swaps')));
  });
  it('nem participante altera status, mensagem, saldo ou proprietário diretamente', async () => {
    const db = client('a');
    await assertFails(updateDoc(doc(db, 'swaps/s1'), { status: 'concluida' }));
    await assertFails(setDoc(doc(db, 'swaps/s1/messages/m2'), { senderId: 'a', text: 'forjado' }));
    await assertFails(updateDoc(doc(db, 'users/a'), { credits: 999 }));
    await assertFails(updateDoc(doc(client('b'), 'books/public'), { ownerId: 'a' }));
    await assertFails(setDoc(doc(db, 'reviews/r1'), { rating: 5 }));
  });
  it('tokens nunca são públicos e perfil privado é acessível só ao titular', async () => {
    await assertFails(getDoc(doc(client('a'), 'swaps/s1/deliveryTokens/a')));
    await assertFails(getDoc(doc(client('b'), 'users/a')));
    await assertSucceeds(getDoc(doc(client('a'), 'users/a')));
    await assertSucceeds(getDoc(doc(client('a'), 'users/a/notifications/n1')));
    await assertFails(getDoc(doc(client('b'), 'users/a/notifications/n1')));
    await assertSucceeds(getDoc(doc(client('a'), 'users/a/creditTransactions/t1')));
    await assertFails(getDoc(doc(client('b'), 'users/a/creditTransactions/t1')));
  });
  it('exemplar pausado só é visível ao dono', async () => {
    await assertSucceeds(getDoc(doc(client('a'), 'books/public')));
    await assertSucceeds(getDoc(doc(client('b'), 'books/paused')));
    await assertFails(getDoc(doc(client('a'), 'books/paused')));
  });
  it('bloqueio impede leituras mesmo quando o token antigo continua válido', async () => {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'users/blocked'), { disabled: true, credits: 2 });
      await setDoc(doc(db, 'swaps/blocked-swap'), { participants: ['blocked', 'b'] });
      await setDoc(doc(db, 'swaps/blocked-swap/messages/m1'), { text: 'privado' });
    });
    const blocked = client('blocked');
    await assertFails(getDoc(doc(blocked, 'users/blocked')));
    await assertFails(getDoc(doc(blocked, 'books/public')));
    await assertFails(getDoc(doc(blocked, 'swaps/blocked-swap')));
    await assertFails(getDoc(doc(blocked, 'swaps/blocked-swap/messages/m1')));
    await assertFails(updateDoc(doc(client('a'), 'users/a'), { disabled: false }));
  });
});

