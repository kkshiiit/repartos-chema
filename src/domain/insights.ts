import type { AppState, MaterialItem, ObraCard } from '../types';
import { cobroDe, saldo } from './extras';

/**
 * Disponibilidad para una fecha: lo que hay hoy en el depósito, más lo que vuelve de las obras
 * con retiro hasta esa fecha, menos las cargas por entregar hasta esa fecha.
 * Los retiros atrasados se cuentan como «vuelven», pero se marcan aparte porque no son seguros.
 */
export interface Disponible {
  material: MaterialItem;
  hoy: number;
  vuelven: number;
  vuelvenAtrasados: number;
  salen: number;
  disponible: number;
}
export function disponibilidad(state: AppState, fecha: string, today: string): Disponible[] {
  return state.materiales
    .map((m) => {
      let vuelven = 0,
        vuelvenAtrasados = 0,
        salen = 0;
      for (const o of state.obras) {
        if (o.estadoProceso === 'ENTREGADO' && o.fechaRetiroEstimada && o.fechaRetiroEstimada <= fecha) {
          const n = o.saldosEnObra[m.id] || 0;
          vuelven += n;
          if (o.fechaRetiroEstimada < today) vuelvenAtrasados += n;
        }
        if (o.estadoProceso === 'PENDIENTE_ENTREGA' && o.fechaEntrega <= fecha)
          salen += o.materialesCargados.filter((i) => i.materialId === m.id).reduce((s, i) => s + i.cantidad, 0);
      }
      return { material: m, hoy: m.cantidadGalpon, vuelven, vuelvenAtrasados, salen, disponible: m.cantidadGalpon + vuelven - salen };
    })
    .sort((a, b) => a.disponible - b.disponible || a.material.nombre.localeCompare(b.material.nombre));
}

const norm = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('es-AR')
    .replace(/\s+/g, ' ')
    .trim();
const digits = (v: string) => v.replace(/\D/g, '');

/** Alquileres del mismo cliente: mismo nombre (sin tildes ni mayúsculas) o mismo teléfono. */
export function alquileresDelCliente(state: AppState, o: Pick<ObraCard, 'clienteNombre' | 'clienteTelefono'>) {
  const name = norm(o.clienteNombre);
  const phone = digits(o.clienteTelefono || '');
  return state.obras.filter(
    (x) => (name && norm(x.clienteNombre) === name) || (phone.length >= 8 && digits(x.clienteTelefono || '') === phone),
  );
}
export function resumenCliente(obras: ObraCard[]) {
  const faltantes = obras.reduce(
    (n, o) => n + (o.faltantesRegistrados || []).reduce((s, f) => s + Math.max(0, f.cantidad - f.recuperado), 0),
    0,
  );
  const debe = obras.reduce((n, o) => n + Math.max(0, saldo(o) ?? 0), 0);
  const activos = obras.filter((o) => o.estadoProceso === 'ENTREGADO' || o.estadoProceso === 'PENDIENTE_ENTREGA').length;
  return { total: obras.length, activos, faltantes, debe };
}

/** Resumen de una semana (lunes a domingo) a partir de las fechas efectivas, la auditoría y los pagos. */
export function resumenSemana(state: AppState, desde: string, hasta: string) {
  const inRange = (d?: string) => !!d && d >= desde && d <= hasta;
  const entregas = state.obras.filter((o) => inRange(o.fechaEntregaEfectiva));
  const retiros = state.obras.filter((o) => inRange(o.fechaRetiroEfectiva));
  const piezas = (list: ObraCard[], key: 'carga' | 'saldo') =>
    list.reduce(
      (n, o) =>
        n +
        (key === 'carga'
          ? o.materialesCargados.reduce((s, i) => s + i.cantidad, 0)
          : o.materialesCargados.reduce((s, i) => s + i.cantidad, 0)),
      0,
    );
  let rotas = 0,
    perdidas = 0;
  const porPersona = new Map<string, number>();
  for (const l of state.logs) {
    const day = l.timestamp.slice(0, 10);
    if (!inRange(day)) continue;
    porPersona.set(l.usuarioNombre, (porPersona.get(l.usuarioNombre) || 0) + 1);
    for (const m of l.movimientos) {
      if (/taller/i.test(m.destino)) rotas += m.cantidad;
      else if (/perdid/i.test(m.destino)) perdidas += m.cantidad;
    }
  }
  let cobrado = 0;
  for (const o of state.obras) for (const p of cobroDe(o).pagos) if (inRange(p.fecha)) cobrado += p.monto;
  const deudores = state.obras
    .map((o) => ({ obra: o, debe: saldo(o) ?? 0 }))
    .filter((x) => x.debe > 0)
    .sort((a, b) => b.debe - a.debe);
  return {
    entregas,
    retiros,
    piezasEntregadas: piezas(entregas, 'carga'),
    piezasRetiradas: piezas(retiros, 'saldo'),
    rotas,
    perdidas,
    cobrado,
    deudores,
    debeTotal: deudores.reduce((n, d) => n + d.debe, 0),
    porPersona: [...porPersona.entries()].sort((a, b) => b[1] - a[1]),
  };
}
