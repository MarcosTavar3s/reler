import { FieldValue, type Firestore } from 'firebase-admin/firestore';

export async function migrateLegacySwap(db: Firestore, id: string, apply = false) {
  const ref = db.collection('swaps').doc(id);
  const original = await ref.get();
  if (!original.exists || original.get('schemaVersion') === 2) return { id, action: 'skip', reason: 'Já atualizado ou inexistente.' };
  const active = ['pendente', 'aceita'].includes(original.get('status'));
  if (apply) {
    const messages = original.get('messages') ?? [];
    // Copiar antes de habilitar o fluxo novo. IDs determinísticos tornam a retomada segura.
    for (let start = 0; start < messages.length; start += 400) {
      const batch = db.batch();
      messages.slice(start, start + 400).forEach((m: { id?: string; senderId: string; text: string; timestamp: string }, index: number) => {
        const mid = m.id && /^[A-Za-z0-9_-]{1,128}$/.test(m.id) ? m.id : 'legacy-' + (start + index);
        batch.set(ref.collection('messages').doc(mid), { senderId: m.senderId, text: m.text, timestamp: m.timestamp, kind: 'text' });
      });
      await batch.commit();
    }
  }
  return db.runTransaction(async tx => {
    const swap = await tx.get(ref);
    if (swap.get('schemaVersion') === 2) return { id, action: 'skip', reason: 'Já atualizado.' };
    if (JSON.stringify(swap.get('messages') ?? []) !== JSON.stringify(original.get('messages') ?? [])
      || swap.get('status') !== original.get('status')) return { id, action: 'blocked', reason: 'Registro mudou durante a migração. Execute novamente em manutenção.' };
    if (!active) {
      if (apply) tx.update(ref, { legacyArchived: true, messages: FieldValue.delete() });
      return { id, action: 'archive', reason: 'Histórico preservado, sem inventar confirmação ou transferir posse.' };
    }
    const requestedId = swap.get('requestedBook')?.id; const offeredId = swap.get('offeredBook')?.id;
    if (!requestedId || !offeredId) return { id, action: 'blocked', reason: 'Exemplares ausentes.' };
    const userRef = db.collection('users').doc(swap.get('proposerId'));
    const ledgerRef = userRef.collection('creditTransactions').doc(id + '-migration');
    const [requested, offered, user, ledger] = await tx.getAll(db.collection('books').doc(requestedId),
      db.collection('books').doc(offeredId), userRef, ledgerRef);
    if (!user.exists || !requested.exists || !offered.exists
      || requested.get('ownerId') !== swap.get('receiverId') || offered.get('ownerId') !== swap.get('proposerId'))
      return { id, action: 'blocked', reason: 'Propriedade ou perfil inconsistente; revisão manual necessária.' };
    const conflicts = await Promise.all(['requestedBook.id', 'offeredBook.id'].map(key => tx.get(
      db.collection('swaps').where(key, 'in', [requestedId, offeredId]).where('status', 'in', ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'em_disputa']))));
    const otherActive = conflicts.some(q => q.docs.some(d => d.id !== id));
    const pair = [requested, offered];
    if (otherActive || pair.some(b => !['disponivel', 'em_negociacao'].includes(b.get('status'))
      || (b.get('reservedBySwapId') && b.get('reservedBySwapId') !== id)))
      return { id, action: 'blocked', reason: 'Reserva ambígua ou outra negociação ativa. Não alterada.' };
    if (apply) {
      const at = new Date().toISOString();
      if (!ledger.exists) {
        tx.update(userRef, { credits: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
        tx.set(ledgerRef, { swapId: id, event: 'migration', amount: 1, createdAt: at });
      }
      for (const book of pair) tx.update(book.ref, { status: swap.get('status') === 'aceita' ? 'em_negociacao' : 'disponivel',
        reservedBySwapId: swap.get('status') === 'aceita' ? id : FieldValue.delete(), updatedAt: at });
      tx.update(ref, { schemaVersion: 2, kind: 'troca', version: 0, meeting: null, confirmations: {}, reviews: {}, readAt: {},
        expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(), messages: FieldValue.delete(), migratedAt: at,
        creditPolicy: 'legacy-proposal-refunded' });
    }
    return { id, action: 'upgrade', reason: 'Troca 1:1; crédito antigo devolvido uma vez, reservas reconstruídas e encontro a reconfirmar.' };
  });
}

