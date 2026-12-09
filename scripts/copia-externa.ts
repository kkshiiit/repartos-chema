// Copia semanal fuera de Supabase (la corre .github/workflows/copia-externa.yml).
// Baja todas las operaciones del equipo, rearma el estado con el mismo motor de la app y lo guarda en el
// formato de «Exportar copia» (se importa desde Más → Exportar e importar copia). El archivo sale cifrado.
// Uso: CHEMA_CODIGO=XXXX-XXXX-XXXX npx tsx scripts/copia-externa.ts salida.json
import { writeFileSync } from 'node:fs';
import { Buffer } from 'buffer';
import { api } from '../src/sync/api';
import { applySync, type SyncOperation } from '../src/sync/ops';
import { emptyLocalState } from '../src/data/localInitialState';
import { backupData } from '../src/services/backupService';
import type { AppState, Envelope } from '../src/types';

const code = process.env.CHEMA_CODIGO || '';
const out = process.argv[2] || 'chema-copia.json';
if (!code) throw new Error('Falta CHEMA_CODIGO (código del equipo).');

let state = emptyLocalState() as AppState;
let after = 0;
for (let guard = 0; guard < 10000; guard++) {
  const page = await api.pull(code, after, 300);
  for (const item of page.ops) {
    try {
      state = applySync(state, item.op as SyncOperation);
    } catch {
      /* rechazada: tampoco se aplicó en los teléfonos */
    }
    after = item.seq;
  }
  if (!page.ops.length || after >= page.lastSeq) break;
}
const envelope: Envelope = { schema: 1, confirmed: state, state, queue: [] };
const file = await backupData(JSON.stringify(envelope), async (id) => {
  const data = await api.photoGet(code, id);
  return data ? new Uint8Array(Buffer.from(data, 'base64')) : null;
});
writeFileSync(out, file.bytes);
console.log(`Copia lista: ${state.obras.length} alquileres, ${state.materiales.length} materiales, ${state.logs.length} registros.`);
