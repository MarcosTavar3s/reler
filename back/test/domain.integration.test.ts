import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { beforeAll, describe, expect, it } from 'vitest';
import { createUserRepository } from '../src/auth/user-repository.js';
import { createBookRepository } from '../src/books/repository.js';
import { createSwapRepository } from '../src/swaps/repository.js';
import type { BookInput } from '../src/books/types.js';

// Estes testes exercitam o Firestore de verdade. Rode com o emulador:
//   firebase emulators:exec --only firestore --project demo-reler "npm --prefix back test"
const emulatorAvailable = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

const baseBook: BookInput = {
  title: 'Código Limpo',
  author: 'Robert C. Martin',
  category: 'Computação & TI',
  condition: 'seminovo',
  conditionNotes: '',
  isbn: '',
  publisher: '',
  coverUrl: 'https://example.com/capa.jpg',
  description: '',
  location: 'UFRN - DIMAp (Departamento de Informática)',
};

describe.skipIf(!emulatorAvailable)('livros e trocas no Firestore', () => {
  const firestore = getFirestore(initializeApp({ projectId: 'demo-reler' }, `it-${randomUUID()}`));
  const userRepository = createUserRepository(firestore);
  const books = createBookRepository(firestore);
  const swaps = createSwapRepository(firestore);

  // A primeira chamada do Admin SDK procura credenciais no servidor de metadados do GCP e pode
  // demorar vários segundos fora do Google Cloud; aquece a conexão antes dos testes.
  beforeAll(async () => {
    await firestore.collection('warmup').limit(1).get();
  }, 60_000);

  async function newUser(name: string, location = 'UFRN - Biblioteca Central Zila Mamede (BCZM)') {
    const uid = `user-${randomUUID()}`;
    await userRepository.ensureProfile({
      uid,
      email: `${uid}@example.com`,
      emailVerified: true,
      displayName: name,
      photoURL: null,
    });
    await userRepository.updateProfile(uid, { preferredLocation: location, phone: '(84) 99999-0000' });
    return uid;
  }

  const credits = async (uid: string) =>
    (await userRepository.ensureProfile({
      uid,
      email: null,
      emailVerified: true,
      displayName: null,
      photoURL: null,
    })).credits;

  it('cadastra livro ligado ao dono, concede crédito e calcula distância por quem consulta', async () => {
    const alice = await newUser('Alice');
    const bruno = await newUser('Bruno', 'UFRN - Escola de Ciências e Tecnologia (ECT)');

    const book = await books.create(alice, baseBook);

    expect(book).toMatchObject({ ownerId: alice, ownerName: 'Alice', status: 'disponivel', ownerReputation: 5 });
    expect(await credits(alice)).toBe(2);

    const visibleToBruno = (await books.list(bruno)).find((b) => b.id === book.id);
    expect(visibleToBruno?.distanceKm).toBeGreaterThan(0);
    expect(visibleToBruno?.ownerName).toBe('Alice');
  });

  it('só o dono edita, pausa ou remove; livros pausados somem para os outros', async () => {
    const alice = await newUser('Alice');
    const bruno = await newUser('Bruno');
    const book = await books.create(alice, baseBook);

    await expect(books.update(bruno, book.id, { title: 'X' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(books.remove(bruno, book.id)).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const edited = await books.update(alice, book.id, { title: 'Código Limpo 2' });
    expect(edited.title).toBe('Código Limpo 2');
    expect(edited.author).toBe(baseBook.author);

    await books.setStatus(alice, book.id, 'pausado');
    expect((await books.list(bruno)).some((b) => b.id === book.id)).toBe(false);
    expect((await books.list(alice)).some((b) => b.id === book.id)).toBe(true);

    await books.remove(alice, book.id);
    expect((await books.list(alice)).some((b) => b.id === book.id)).toBe(false);
  });

  it('percorre proposta → aceite → conclusão movimentando créditos e reputação', async () => {
    const alice = await newUser('Alice');
    const bruno = await newUser('Bruno');
    const aliceBook = await books.create(alice, baseBook);
    const brunoBook = await books.create(bruno, { ...baseBook, title: 'Dom Casmurro' });
    expect(await credits(bruno)).toBe(2);

    const swap = await swaps.propose(bruno, {
      requestedBookId: aliceBook.id,
      offeredBookId: brunoBook.id,
      message: 'Vamos trocar?',
    });

    expect(swap).toMatchObject({ type: 'enviada', status: 'pendente', otherUser: { id: alice } });
    expect(swap.otherUser.phone).toBeUndefined();
    expect(swap.messages).toHaveLength(1);
    expect(await credits(bruno)).toBe(1);
    expect((await books.list(alice)).find((b) => b.id === aliceBook.id)?.status).toBe('em_negociacao');
    await expect(books.remove(alice, aliceBook.id)).rejects.toMatchObject({ code: 'BOOK_IN_NEGOTIATION' });

    const aliceSwaps = await swaps.list(alice);
    expect(aliceSwaps).toHaveLength(1);
    expect(aliceSwaps[0]).toMatchObject({ type: 'recebida', otherUser: { id: bruno, name: 'Bruno' } });

    const stranger = await newUser('Carla');
    expect(await swaps.list(stranger)).toHaveLength(0);
    await expect(swaps.accept(stranger, swap.id)).rejects.toMatchObject({ code: 'SWAP_NOT_FOUND' });
    await expect(swaps.accept(bruno, swap.id)).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const accepted = await swaps.accept(alice, swap.id);
    expect(accepted.status).toBe('aceita');
    expect(accepted.otherUser.phone).toBe('(84) 99999-0000');

    const message = await swaps.sendMessage(alice, swap.id, 'Sexta às 15h?');
    expect(message).toMatchObject({ senderId: alice, senderName: 'Alice' });

    await expect(swaps.complete(bruno, swap.id, 4, 'ok')).resolves.toMatchObject({ status: 'concluida' });
    await expect(swaps.complete(bruno, swap.id, 4, 'ok')).rejects.toMatchObject({ code: 'INVALID_STATE' });

    // O crédito gasto por Bruno volta; ambos somam uma troca; Alice recebe a nota de Bruno.
    expect(await credits(bruno)).toBe(2);
    expect(await credits(alice)).toBe(2);
    const profileOf = async (uid: string) =>
      userRepository.ensureProfile({ uid, email: null, emailVerified: true, displayName: null, photoURL: null });
    expect(await profileOf(alice)).toMatchObject({ completedSwaps: 1, reputation: 4 });
    expect(await profileOf(bruno)).toMatchObject({ completedSwaps: 1, reputation: 5 });
    expect((await books.list(alice)).find((b) => b.id === aliceBook.id)?.status).toBe('trocado');
  });

  it('cancelar devolve crédito e libera os livros; sem crédito não há proposta', async () => {
    const alice = await newUser('Alice');
    const bruno = await newUser('Bruno');
    const aliceBook = await books.create(alice, baseBook);
    const brunoBook = await books.create(bruno, baseBook);

    const swap = await swaps.propose(bruno, { requestedBookId: aliceBook.id, offeredBookId: brunoBook.id });
    expect(await credits(bruno)).toBe(1);

    await expect(swaps.cancel(alice, swap.id)).resolves.toMatchObject({ status: 'recusada' });
    expect(await credits(bruno)).toBe(2);
    const listed = await books.list(bruno);
    expect(listed.find((b) => b.id === aliceBook.id)?.status).toBe('disponivel');
    expect(listed.find((b) => b.id === brunoBook.id)?.status).toBe('disponivel');

    // Esgota o crédito de Bruno e tenta propor de novo.
    await firestore.collection('users').doc(bruno).update({ credits: 0 });
    await expect(
      swaps.propose(bruno, { requestedBookId: aliceBook.id, offeredBookId: brunoBook.id }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_CREDITS' });
  });

  it('impede propor pelo próprio livro ou oferecer livro de outra pessoa', async () => {
    const alice = await newUser('Alice');
    const bruno = await newUser('Bruno');
    const aliceBook = await books.create(alice, baseBook);
    const aliceBook2 = await books.create(alice, baseBook);
    const brunoBook = await books.create(bruno, baseBook);

    await expect(
      swaps.propose(alice, { requestedBookId: aliceBook.id, offeredBookId: aliceBook2.id }),
    ).rejects.toMatchObject({ code: 'OWN_BOOK' });
    await expect(
      swaps.propose(bruno, { requestedBookId: brunoBook.id, offeredBookId: aliceBook.id }),
    ).rejects.toMatchObject({ code: 'OWN_BOOK' });
    await expect(
      swaps.propose(bruno, { requestedBookId: aliceBook.id, offeredBookId: aliceBook2.id }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
