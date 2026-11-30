import type { ObraCard } from '../types';
import { isCalendarDate } from './retirementCalendar';
export function remitoText(o: ObraCard): string {
  return [
    'REMITO · GRUPO CHEMA CONSTRUCCIONES',
    `Cliente: ${o.clienteNombre}`,
    `Destino: ${o.direccion} · ${o.localidadBarrio}`,
    `Entrega prevista: ${o.fechaEntrega}`,
    `Entrega efectiva: ${o.fechaEntregaEfectiva || 'Sin registro separado'}`,
    `Retiro estimado: ${isCalendarDate(o.fechaRetiroEstimada) ? o.fechaRetiroEstimada : 'Sin fecha de retiro'}`,
    '',
    'Andamios y accesorios:',
    ...o.materialesCargados.map(
      (m) =>
        `• ${m.cantidad} × ${m.nombre}${m.medida ? ` · ${m.medida}` : ''}${m.apodo ? ` (${m.apodo})` : ''}`,
    ),
    '',
    `Recibió: ${o.recibidoPor || 'Sin registrar'}`,
    `Entrega: ${o.entregadoPor?.join(', ') || 'Por asignar'}`,
    `Retiro: ${o.retiradoPor?.join(', ') || 'Por asignar'}`,
    'Chema Andamios · Remito informativo',
  ].join('\n');
}
export function whatsappUrl(o: ObraCard): string {
  const phone = o.clienteTelefono.replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(phone)) throw new Error('Completa el teléfono con código de país.');
  return `https://wa.me/${phone}?text=${encodeURIComponent(remitoText(o))}`;
}
export function mapsUrl(o: Pick<ObraCard, 'coordenadas' | 'direccion' | 'localidadBarrio'>) {
  const query = o.coordenadas
    ? `${o.coordenadas.lat},${o.coordenadas.lng}`
    : `${o.direccion} ${o.localidadBarrio}`.trim();
  if (!query) throw new Error('Falta ubicación.');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

/** Aviso al cliente un día antes: texto corto, con la fecha y la dirección. */
export function avisoText(o: Pick<ObraCard, 'clienteNombre' | 'direccion' | 'localidadBarrio'>, para: 'ENTREGA' | 'RETIRO', fecha: string, negocio: string) {
  const [y, m, d] = fecha.split('-');
  void y;
  const cuando = `mañana ${d}/${m}`;
  return para === 'RETIRO'
    ? `Hola ${o.clienteNombre}, te escribimos de ${negocio}. ${cuando.charAt(0).toUpperCase() + cuando.slice(1)} pasamos a retirar los andamios de ${o.direccion}, ${o.localidadBarrio}. ¿Queda todo desarmado y a mano? Gracias.`
    : `Hola ${o.clienteNombre}, te escribimos de ${negocio}. ${cuando.charAt(0).toUpperCase() + cuando.slice(1)} llevamos los andamios a ${o.direccion}, ${o.localidadBarrio}. ¿Va a haber alguien para recibirlos? Gracias.`;
}
export function avisoUrl(telefono: string, texto: string) {
  const phone = telefono.replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(phone)) throw new Error('El cliente no tiene teléfono con código de país.');
  return `https://wa.me/${phone}?text=${encodeURIComponent(texto)}`;
}
