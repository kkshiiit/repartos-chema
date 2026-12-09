import { SHARED_CONFIG } from './config';

export class SyncError extends Error {
  constructor(
    message: string,
    readonly kind: 'offline' | 'not-found' | 'invalid' | 'server' | 'pin',
    /** Código del servidor (p. ej. PIN_INCORRECTO). */
    readonly code = '',
  ) {
    super(message);
  }
}

const messages: Record<string, string> = {
  EQUIPO_NO_ENCONTRADO: 'No existe un equipo con ese código. Revisalo letra por letra.',
  CODIGO_CORTO: 'El código del equipo es demasiado corto.',
  NOMBRE_VACIO: 'Escribí tu nombre.',
  LOTE_INVALIDO: 'No se pudieron enviar los cambios. Se reintentará.',
  OPERACION_GRANDE: 'El cambio es demasiado grande para enviarlo.',
  DEMASIADOS_EQUIPOS: 'Se crearon demasiados equipos en poco tiempo. Probá de nuevo en una hora.',
  LIMITE_EQUIPO: 'El equipo llegó al límite de espacio del servidor. Exportá una copia y avisá al responsable.',
  PIN_REQUERIDO: 'Esta acción necesita el PIN del responsable.',
  PIN_INCORRECTO: 'PIN incorrecto. Probá de nuevo.',
  PIN_BLOQUEADO: 'Demasiados intentos con PIN incorrecto. Esperá 15 minutos y probá de nuevo.',
  PIN_FORMATO: 'El PIN tiene que ser de 4 a 8 números.',
  COPIA_INVALIDA: 'La copia no tiene el formato esperado. No se modificó nada.',
  DEMASIADAS_COPIAS: 'Se hicieron demasiadas restauraciones seguidas. Esperá unos minutos.',
  FOTO_INVALIDA: 'Una foto no se pudo enviar porque el archivo no es válido.',
};

async function photoFn(action: 'put' | 'get', code: string, id: string, data?: string): Promise<string | null> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), 60000);
  let response: Response;
  try {
    response = await fetch(`${SHARED_CONFIG.url}/functions/v1/c2-fotos`, {
      method: 'POST',
      headers: { apikey: SHARED_CONFIG.publicKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, code, id, ...(data ? { data } : {}) }),
      signal: controller?.signal,
    });
  } catch {
    throw new SyncError('Sin conexión. Los cambios quedan guardados en el teléfono.', 'offline');
  } finally {
    clearTimeout(timer);
  }
  const body = (await response.json().catch(() => null)) as { data?: string | null; error?: string } | null;
  if (response.ok) return body?.data ?? null;
  const code_ = body?.error || '';
  if (code_ === 'EQUIPO_NO_ENCONTRADO') throw new SyncError(messages[code_]!, 'not-found');
  if (code_ === 'FOTO_INVALIDA') throw new SyncError(messages[code_]!, 'invalid');
  throw new SyncError('El servidor de fotos no respondió.', 'server');
}

export async function rpc<T>(name: string, body: Record<string, unknown>, timeoutMs = 20000): Promise<T> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${SHARED_CONFIG.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: SHARED_CONFIG.publicKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller?.signal,
    });
  } catch {
    throw new SyncError('Sin conexión. Los cambios quedan guardados en el teléfono.', 'offline');
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const code = (data as { message?: string } | null)?.message || '';
    if (code === 'EQUIPO_NO_ENCONTRADO') throw new SyncError(messages[code]!, 'not-found');
    if (messages[code]) throw new SyncError(messages[code]!, 'invalid');
    if (response.status === 409 || /duplicate/.test(text))
      throw new SyncError('Ese código ya está en uso. Generá otro.', 'invalid');
    throw new SyncError('El servidor no respondió bien. Se reintentará solo.', 'server');
  }
  // Errores que el servidor devuelve como {"error": "..."} (p. ej. PIN) para no perder el conteo de intentos.
  const failure = (data as { error?: unknown } | null)?.error;
  if (data && typeof data === 'object' && !Array.isArray(data) && typeof failure === 'string') {
    const kind = failure.startsWith('PIN_') && failure !== 'PIN_FORMATO' ? 'pin' : 'invalid';
    throw new SyncError(messages[failure] || 'El servidor rechazó la acción.', kind, failure);
  }
  return data as T;
}

export interface TeamInfo {
  teamId: string;
  name: string;
  members: Member[];
  lastSeq: number;
}
export interface Member {
  id: string;
  name: string;
  lastSeen?: string | null;
}
export interface PinStatus {
  hasPin: boolean;
  responsable?: string | null;
  lockedUntil?: string | null;
}
export interface BackupInfo {
  id: number;
  createdAt: string;
  reason: 'auto' | 'antes-de-restaurar';
  lastSeq: number;
  obras: number;
  materiales: number;
  createdBy?: string | null;
}
export interface RemoteOp {
  seq: number;
  op: unknown;
  serverAt: string;
}

export const api = {
  createTeam: (code: string, name: string) =>
    rpc<TeamInfo>('c2_create_team', { p_code: code, p_name: name }),
  join: (code: string) => rpc<TeamInfo>('c2_join', { p_code: code }),
  addMember: (code: string, name: string) =>
    rpc<Member>('c2_member_add', { p_code: code, p_name: name }),
  removeMember: (code: string, id: string, pin?: string) =>
    rpc<Member[]>('c2_member_remove', { p_code: code, p_member: id, p_pin: pin || null }),
  pinVerify: (code: string, pin: string) => rpc<{ ok: boolean }>('c2_pin_verify', { p_code: code, p_pin: pin || null }),
  pinStatus: (code: string) =>
    rpc<PinStatus>('c2_pin_status', { p_code: code }),
  pinSet: (code: string, newPin: string, responsable: string, currentPin?: string) =>
    rpc<PinStatus>('c2_pin_set', { p_code: code, p_new_pin: newPin, p_responsable: responsable, p_current_pin: currentPin || null }),
  protectedPush: (code: string, pin: string, item: unknown) =>
    rpc<{ opId: string; seq: number }>('c2_protected_push', { p_code: code, p_pin: pin || null, p_item: item }, 60000),
  members: (code: string) => rpc<Member[]>('c2_members', { p_code: code }),
  push: (code: string, ops: unknown[]) =>
    rpc<{ opId: string; seq: number }[]>('c2_push', { p_code: code, p_ops: ops }, 45000),
  pull: (code: string, after: number, limit = 300) =>
    rpc<{ ops: RemoteOp[]; lastSeq: number }>('c2_pull', { p_code: code, p_after: after, p_limit: limit }, 45000),
  backupPut: (code: string, seq: number, data: unknown, reason: 'auto' | 'antes-de-restaurar', by?: string) =>
    rpc<{ saved: boolean; id?: number }>('c2_backup_put', { p_code: code, p_seq: seq, p_data: data, p_reason: reason, p_by: by ?? null }, 60000),
  backupList: (code: string) => rpc<BackupInfo[]>('c2_backup_list', { p_code: code }),
  backupGet: (code: string, id: number) => rpc<unknown>('c2_backup_get', { p_code: code, p_id: id }, 60000),
  rotateCode: (code: string, newCode: string, pin?: string) =>
    rpc<{ ok: boolean }>('c2_rotate_code', { p_code: code, p_new_code: newCode, p_pin: pin || null }),
  // Las fotos van a Storage (función c2-fotos). Si la función no responde, se usa la base como antes;
  // al leer, las fotos viejas (o subidas por una versión anterior) siguen saliendo de la base.
  photoPut: async (code: string, id: string, data: string) => {
    try {
      await photoFn('put', code, id, data);
      return true;
    } catch (e) {
      if (e instanceof SyncError && e.kind !== 'server') throw e;
      return rpc<boolean>('c2_photo_put', { p_code: code, p_id: id, p_data: data }, 60000);
    }
  },
  photoGet: async (code: string, id: string) => {
    try {
      const stored = await photoFn('get', code, id);
      if (stored) return stored;
    } catch (e) {
      if (e instanceof SyncError && e.kind === 'offline') throw e;
    }
    return rpc<string | null>('c2_photo_get', { p_code: code, p_id: id }, 60000);
  },
};

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Código legible de 12 caracteres, sin letras confusas (O/0, I/1). */
export function newTeamCode(random: (n: number) => Uint8Array): string {
  const bytes = random(12);
  let out = '';
  for (let i = 0; i < 12; i++) out += ALPHABET[bytes[i]! % ALPHABET.length];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8)}`;
}
export function normalizeCode(code: string) {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.length === 12 ? `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}` : clean;
}
