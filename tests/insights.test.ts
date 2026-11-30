import { describe, expect, it } from 'vitest';
import { seed } from '../src/data/seed';
import { alquileresDelCliente, disponibilidad, resumenCliente, resumenSemana } from '../src/domain/insights';

describe('disponibilidad, cliente y resumen', () => {
  it('disponible = hoy + vuelven − salen hasta la fecha', () => {
    const s = seed();
    const m = s.materiales[0]!;
    const far = disponibilidad(s, '2099-12-31', '2026-11-30').find((d) => d.material.id === m.id)!;
    const vuelven = s.obras.filter((o) => o.estadoProceso === 'ENTREGADO').reduce((n, o) => n + (o.saldosEnObra[m.id] || 0), 0);
    const salen = s.obras
      .filter((o) => o.estadoProceso === 'PENDIENTE_ENTREGA')
      .flatMap((o) => o.materialesCargados)
      .filter((i) => i.materialId === m.id)
      .reduce((n, i) => n + i.cantidad, 0);
    expect(far.disponible).toBe(m.cantidadGalpon + vuelven - salen);
    const past = disponibilidad(s, '2000-01-01', '2026-11-30').find((d) => d.material.id === m.id)!;
    expect(past).toMatchObject({ vuelven: 0, salen: 0, disponible: m.cantidadGalpon });
  });
  it('agrupa por nombre sin tildes ni mayúsculas', () => {
    const s = seed();
    const o = s.obras[0]!;
    s.obras.push({ ...o, id: 'otra', clienteNombre: o.clienteNombre.toUpperCase() + ' ', clienteTelefono: '' });
    const list = alquileresDelCliente(s, o);
    expect(list.map((x) => x.id)).toContain('otra');
    expect(resumenCliente(list).total).toBe(list.length);
  });
  it('el resumen semanal cuenta entregas efectivas del rango', () => {
    const s = seed();
    s.obras[0]!.fechaEntregaEfectiva = '2026-11-25';
    const r = resumenSemana(s, '2026-11-23', '2026-11-29');
    expect(r.entregas.map((o) => o.id)).toContain(s.obras[0]!.id);
    expect(r.debeTotal).toBe(0);
  });
});
