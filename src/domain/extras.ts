import type { AppState, ObraCard } from '../types';

/**
 * Datos que viajan dentro de una operación NOTE. Un teléfono con una versión anterior sólo
 * registra el texto en la Auditoría; uno con esta versión además aplica el cambio. Así nadie se rompe
 * aunque el equipo tenga versiones mezcladas.
 */
export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO';
export interface Pago {
  id: string;
  monto: number;
  fecha: string;
  medio: MedioPago;
  nota?: string;
  por: string;
}
export interface Cobro {
  precio?: number;
  pagos: Pago[];
}
export type NoteData =
  | { kind: 'PRECIO'; obraId: string; precio: number | null }
  | { kind: 'PAGO'; obraId: string; pago: Pago }
  | { kind: 'PAGO_BORRADO'; obraId: string; pagoId: string }
  | { kind: 'AVISO'; obraId: string; para: 'ENTREGA' | 'RETIRO'; fecha: string }
  | { kind: 'AJUSTE'; fotoEntrega: boolean };

export interface Ajustes {
  /** El equipo pide una foto de lo entregado antes de confirmar la entrega. */
  fotoEntrega?: boolean;
}
type ObraExtra = ObraCard & { cobro?: Cobro; avisos?: { ENTREGA?: string; RETIRO?: string } };
type StateExtra = AppState & { ajustes?: Ajustes };

const MAX = 1_000_000_000;
const money = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= MAX;
const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function cobroDe(o: ObraCard): Cobro {
  return (o as ObraExtra).cobro || { pagos: [] };
}
export function pagado(o: ObraCard) {
  return cobroDe(o).pagos.reduce((sum, p) => sum + p.monto, 0);
}
/** Lo que falta cobrar; `null` si el alquiler todavía no tiene precio. */
export function saldo(o: ObraCard): number | null {
  const c = cobroDe(o);
  return c.precio === undefined ? null : Math.round((c.precio - pagado(o)) * 100) / 100;
}
export function avisoDe(o: ObraCard, para: 'ENTREGA' | 'RETIRO') {
  return (o as ObraExtra).avisos?.[para];
}
export function ajustesDe(s: AppState): Ajustes {
  return (s as StateExtra).ajustes || {};
}
export function pesos(n: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);
}

/** Valida y aplica los datos sobre una copia del estado. Lanza si no son válidos (se rechaza igual en todos). */
export function applyExtra(s: AppState, d: NoteData) {
  if (d.kind === 'AJUSTE') {
    (s as StateExtra).ajustes = { ...ajustesDe(s), fotoEntrega: !!d.fotoEntrega };
    return;
  }
  const o = s.obras.find((x) => x.id === d.obraId) as ObraExtra | undefined;
  if (!o) throw new Error('El alquiler ya no existe.');
  const c: Cobro = { ...cobroDe(o), pagos: [...cobroDe(o).pagos] };
  if (d.kind === 'PRECIO') {
    if (d.precio === null) delete c.precio;
    else if (!money(d.precio)) throw new Error('Precio inválido.');
    else c.precio = d.precio;
  } else if (d.kind === 'PAGO') {
    const p = d.pago;
    if (!p || !money(p.monto) || !day(p.fecha) || !['EFECTIVO', 'TRANSFERENCIA', 'OTRO'].includes(p.medio))
      throw new Error('Pago inválido.');
    if (c.pagos.some((x) => x.id === p.id)) return;
    c.pagos.push({
      id: String(p.id).slice(0, 100),
      monto: p.monto,
      fecha: p.fecha,
      medio: p.medio,
      por: String(p.por || '').slice(0, 60),
      ...(p.nota ? { nota: String(p.nota).slice(0, 200) } : {}),
    });
  } else if (d.kind === 'PAGO_BORRADO') {
    c.pagos = c.pagos.filter((x) => x.id !== d.pagoId);
  } else if (d.kind === 'AVISO') {
    if (!day(d.fecha) || (d.para !== 'ENTREGA' && d.para !== 'RETIRO')) throw new Error('Aviso inválido.');
    o.avisos = { ...o.avisos, [d.para]: d.fecha };
    return;
  } else {
    throw new Error('Dato desconocido.');
  }
  o.cobro = c;
}
