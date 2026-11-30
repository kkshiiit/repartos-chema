import { describe, expect, it } from 'vitest';
import { seed } from '../src/data/seed';
import { applySync, type SyncOperation } from '../src/sync/ops';
import { ajustesDe, avisoDe, cobroDe, pagado, saldo, type NoteData } from '../src/domain/extras';
import type { AppState } from '../src/types';

const actor = { uid: 'u1', nombre: 'Ana', email: '', role: 'ADMIN' as const, createdAt: '2026-01-01T00:00:00.000Z' };
let n = 0;
const op = (data: NoteData, accion = 'x'): SyncOperation => ({
  id: `op_${++n}`,
  createdAt: '2026-11-30T12:00:00.000Z',
  actor,
  action: { type: 'NOTE', accion, data },
});
const run = (s: AppState, ...ds: NoteData[]) => ds.reduce((acc, d) => applySync(acc, op(d)), s);

describe('cobros, avisos y ajustes viajan en operaciones NOTE', () => {
  it('precio, pagos y saldo', () => {
    const s0 = seed();
    const id = s0.obras[0]!.id;
    const s = run(
      s0,
      { kind: 'PRECIO', obraId: id, precio: 100000 },
      { kind: 'PAGO', obraId: id, pago: { id: 'p1', monto: 30000, fecha: '2026-11-30', medio: 'EFECTIVO', por: 'Ana' } },
      { kind: 'PAGO', obraId: id, pago: { id: 'p2', monto: 20000, fecha: '2026-11-30', medio: 'TRANSFERENCIA', por: 'Ana' } },
    );
    const o = s.obras.find((x) => x.id === id)!;
    expect(pagado(o)).toBe(50000);
    expect(saldo(o)).toBe(50000);
    const s2 = run(s, { kind: 'PAGO_BORRADO', obraId: id, pagoId: 'p1' });
    expect(saldo(s2.obras.find((x) => x.id === id)!)).toBe(80000);
    expect(s2.logs[0]!.accion).toBe('x');
  });
  it('sin precio el saldo es null; un pago repetido no se suma dos veces', () => {
    const s0 = seed();
    const id = s0.obras[1]!.id;
    const pago = { id: 'p9', monto: 5000, fecha: '2026-11-30', medio: 'OTRO' as const, por: 'Ana' };
    const s = run(s0, { kind: 'PAGO', obraId: id, pago }, { kind: 'PAGO', obraId: id, pago });
    const o = s.obras.find((x) => x.id === id)!;
    expect(saldo(o)).toBeNull();
    expect(cobroDe(o).pagos).toHaveLength(1);
  });
  it('rechaza datos inválidos de la misma forma en todos los teléfonos', () => {
    const s0 = seed();
    const id = s0.obras[0]!.id;
    expect(() => run(s0, { kind: 'PRECIO', obraId: id, precio: -1 })).toThrow();
    expect(() => run(s0, { kind: 'PAGO', obraId: 'no', pago: { id: 'a', monto: 1, fecha: '2026-11-30', medio: 'EFECTIVO', por: '' } })).toThrow();
  });
  it('avisos y ajuste de foto al entregar', () => {
    const s0 = seed();
    const id = s0.obras[0]!.id;
    const s = run(s0, { kind: 'AVISO', obraId: id, para: 'RETIRO', fecha: '2026-11-30' }, { kind: 'AJUSTE', fotoEntrega: true });
    expect(avisoDe(s.obras.find((x) => x.id === id)!, 'RETIRO')).toBe('2026-11-30');
    expect(ajustesDe(s).fotoEntrega).toBe(true);
  });
  it('un teléfono con versión anterior sólo registra el texto (compatibilidad)', () => {
    const s0 = seed();
    const legacy = applySync(s0, { ...op({ kind: 'AJUSTE', fotoEntrega: true }, 'Activó la foto al entregar'), action: { type: 'NOTE', accion: 'Activó la foto al entregar' } });
    expect(legacy.logs[0]!.accion).toBe('Activó la foto al entregar');
    expect(ajustesDe(legacy).fotoEntrega).toBeUndefined();
  });
});
