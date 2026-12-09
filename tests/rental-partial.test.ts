import { describe, expect, it } from 'vitest';
import { seed, demoProfile } from '../src/data/seed';
import { applyOperation } from '../src/domain/engine';
import type { Action, AppState } from '../src/types';

const now = new Date('2026-10-10T12:00:00Z');
let n = 0;
const apply = (s: AppState, action: Action) =>
  applyOperation(s, { id: `p_${++n}`, createdAt: now.toISOString(), actor: demoProfile('ADMIN'), action }, now);
const total = (s: AppState) => s.materiales.reduce((t, m) => t + m.cantidadGalpon + m.cantidadEnObra + m.cantidadEnTaller + m.cantidadPerdido, 0);

describe('alquiler entregado: llevar más y retiro parcial', () => {
  const base = seed();
  const o = base.obras.find((x) => x.estadoProceso === 'ENTREGADO')!;
  const [mid, saldo] = Object.entries(o.saldosEnObra).find(([, q]) => q > 1)!;
  const driver = base.responsables[0]!;

  it('llevar más saca del depósito y suma a la obra y a la carga', () => {
    const m0 = base.materiales.find((m) => m.id === mid)!;
    const s = apply(base, { type: 'ADD_TO_RENTAL', obraId: o.id, items: [{ materialId: mid, cantidad: 2 }], responsables: [driver] });
    const m = s.materiales.find((x) => x.id === mid)!;
    const obra = s.obras.find((x) => x.id === o.id)!;
    expect(m.cantidadGalpon).toBe(m0.cantidadGalpon - 2);
    expect(obra.saldosEnObra[mid]).toBe(saldo + 2);
    expect(obra.estadoProceso).toBe('ENTREGADO');
    expect(total(s)).toBe(total(base));
    expect(s.logs[0]!.accion).toContain('Llevó más material');
  });
  it('no deja llevar más de lo que hay en el depósito', () => {
    const m0 = base.materiales.find((m) => m.id === mid)!;
    expect(() => apply(base, { type: 'ADD_TO_RENTAL', obraId: o.id, items: [{ materialId: mid, cantidad: m0.cantidadGalpon + 1 }], responsables: [driver] })).toThrow();
  });
  it('retiro parcial devuelve una parte y el alquiler sigue entregado', () => {
    const s = apply(base, { type: 'RETIRE_PARTIAL', obraId: o.id, items: [{ materialId: mid, cantidad: 1 }], responsables: [driver] });
    const obra = s.obras.find((x) => x.id === o.id)!;
    expect(obra.saldosEnObra[mid]).toBe(saldo - 1);
    expect(obra.estadoProceso).toBe('ENTREGADO');
    expect(total(s)).toBe(total(base));
  });
  it('si se retira todo, pide usar el retiro completo; no se puede retirar de más', () => {
    const items = Object.entries(o.saldosEnObra).filter(([, q]) => q > 0).map(([materialId, cantidad]) => ({ materialId, cantidad }));
    expect(() => apply(base, { type: 'RETIRE_PARTIAL', obraId: o.id, items, responsables: [driver] })).toThrow(/Registrar retiro/);
    expect(() => apply(base, { type: 'RETIRE_PARTIAL', obraId: o.id, items: [{ materialId: mid, cantidad: saldo + 1 }], responsables: [driver] })).toThrow();
  });
});
