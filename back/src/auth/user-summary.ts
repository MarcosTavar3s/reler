import type { Firestore } from 'firebase-admin/firestore';

export interface UserSummary {
  id: string;
  name: string;
  avatar: string | null;
  reputation: number;
  ratingCount: number;
  phone: string;
  preferredLocation?: string;
}

/** Média das avaliações recebidas, com uma casa decimal. Sem avaliações, assume 5,0. */
export function computeReputation(ratingSum: unknown, ratingCount: unknown): number {
  const sum = typeof ratingSum === 'number' ? ratingSum : 0;
  const count = typeof ratingCount === 'number' ? ratingCount : 0;
  return count > 0 ? Math.round((sum / count) * 10) / 10 : 5;
}

/**
 * Carrega, em uma única chamada, o resumo público dos usuários informados.
 * Usado para "hidratar" livros e trocas com nome/foto/reputação atuais do dono,
 * em vez de guardar cópias que ficariam desatualizadas.
 */
export async function loadUserSummaries(
  firestore: Firestore,
  ids: string[],
): Promise<Map<string, UserSummary>> {
  const unique = [...new Set(ids.filter(Boolean))];
  const summaries = new Map<string, UserSummary>();
  if (unique.length === 0) return summaries;

  const snapshots = await firestore.getAll(
    ...unique.map((id) => firestore.collection('users').doc(id)),
  );

  for (const snapshot of snapshots) {
    if (!snapshot.exists) continue;
    const data = snapshot.data() ?? {};
    const emailName = typeof data.email === 'string' ? data.email.split('@')[0] : '';

    summaries.set(snapshot.id, {
      id: snapshot.id,
      name: data.displayName || emailName || 'Leitor da Comunidade',
      avatar: data.photoURL ?? null,
      ratingCount: data.ratingCount ?? 0,
      reputation: computeReputation(data.ratingSum, data.ratingCount),
      phone: data.phone ?? '',
      preferredLocation: data.preferredLocation,
    });
  }

  return summaries;
}
