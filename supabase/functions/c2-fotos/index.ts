// Fotos de los alquileres en Supabase Storage (bucket privado «fotos»), fuera de la base de datos.
// La app manda el código del equipo; acá se valida con c2_team y se guarda en <equipo>/<foto>.jpg.
// Sin JWT (verify_jwt = false): el acceso lo da el código del equipo, igual que el resto de la API.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { decodeBase64, encodeBase64 } from 'jsr:@std/encoding@1/base64';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const MAX_BYTES = 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'METODO' }, 405);
  let body: { action?: string; code?: string; id?: string; data?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'PEDIDO_INVALIDO' }, 400);
  }
  const { action, code, id, data } = body;
  if (typeof code !== 'string' || typeof id !== 'string' || !/^[A-Za-z0-9_-]{4,100}$/.test(id))
    return json({ error: 'PEDIDO_INVALIDO' }, 400);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const team = await db.rpc('c2_team', { p_code: code });
  if (team.error || !team.data) return json({ error: 'EQUIPO_NO_ENCONTRADO' }, 404);
  const path = `${team.data}/${id}.jpg`;
  const bucket = db.storage.from('fotos');

  if (action === 'put') {
    if (typeof data !== 'string' || data.length > Math.ceil((MAX_BYTES * 4) / 3) + 8)
      return json({ error: 'FOTO_INVALIDA' }, 400);
    let bytes: Uint8Array;
    try {
      bytes = decodeBase64(data.replace(/^data:image\/jpeg;base64,/, ''));
    } catch {
      return json({ error: 'FOTO_INVALIDA' }, 400);
    }
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return json({ error: 'FOTO_INVALIDA' }, 400);
    const up = await bucket.upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
    // Reintentos de la app: si la foto ya está, es un éxito.
    if (up.error && !/exists|duplicate/i.test(up.error.message)) return json({ error: 'SERVIDOR' }, 500);
    return json({ ok: true });
  }
  if (action === 'get') {
    const down = await bucket.download(path);
    if (down.error || !down.data) return json({ data: null });
    return json({ data: encodeBase64(new Uint8Array(await down.data.arrayBuffer())) });
  }
  return json({ error: 'PEDIDO_INVALIDO' }, 400);
});
