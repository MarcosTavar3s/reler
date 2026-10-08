import { firestore } from './firebase.js';
import { migrateLegacySwap } from './swaps/migration.js';
const apply = process.argv.includes('--apply');
const snapshot = await firestore.collection('swaps').get();
console.log(apply ? 'APLICAR migração' : 'SIMULAÇÃO: nenhuma escrita');
for (const doc of snapshot.docs) console.log(await migrateLegacySwap(firestore, doc.id, apply));
console.log('Concluído. Registros blocked devem ser revisados, sem alteração automática de posse/saldo.');

