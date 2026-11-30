import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Banknote, Plus, Trash2 } from 'lucide-react-native';
import type { ObraCard } from '../types';
import { useInventory, makeId } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import { businessDate } from '../domain/rules';
import { cobroDe, pagado, pesos, saldo, type MedioPago } from '../domain/extras';
import { formatDate } from '../utils/formatters';
import { fonts } from '../theme/tokens';
import { Button, Chip, Field, Notice, Sheet, StepTitle, useUI } from './ui';

const medios: { value: MedioPago; label: string }[] = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'OTRO', label: 'Otro' },
];
/** «150.000», «150000», «150.000,50» → número. */
export function parseMonto(text: string): number | null {
  const clean = text.replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(clean);
  return clean && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/** Resumen de una línea para el título del panel: lo que importa es cuánto falta cobrar. */
export function cobroResumen(o: ObraCard) {
  const rest = saldo(o);
  if (rest === null) return pagado(o) ? `Cobrado ${pesos(pagado(o))} · sin precio` : 'Sin precio cargado';
  if (rest <= 0) return `Pagado completo (${pesos(cobroDe(o).precio || 0)})`;
  return `Debe ${pesos(rest)} de ${pesos(cobroDe(o).precio || 0)}`;
}

export function CobroPanel({ obra }: { obra: ObraCard }) {
  const { C, s } = useUI();
  const { record } = useInventory();
  const { user } = useAuth();
  const c = cobroDe(obra);
  const rest = saldo(obra);
  const [sheet, setSheet] = useState<'precio' | 'pago' | null>(null);
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState<MedioPago>('EFECTIVO');
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const open = (kind: 'precio' | 'pago') => {
    setMonto(kind === 'precio' && c.precio ? String(c.precio) : kind === 'pago' && rest && rest > 0 ? String(rest) : '');
    setMedio('EFECTIVO');
    setNota('');
    setError('');
    setSheet(kind);
  };
  const save = async () => {
    const n = parseMonto(monto);
    if (!n) return setError('Escribí un monto mayor a cero.');
    if (!record) return setError('Actualizá la app para registrar cobros.');
    if (sheet === 'precio')
      await record(`Fijó el precio de ${obra.clienteNombre} en ${pesos(n)}`, { kind: 'PRECIO', obraId: obra.id, precio: n });
    else
      await record(`Cobró ${pesos(n)} a ${obra.clienteNombre} (${medios.find((m) => m.value === medio)!.label.toLowerCase()})`, {
        kind: 'PAGO',
        obraId: obra.id,
        pago: { id: makeId(), monto: n, fecha: businessDate(), medio, por: user?.nombre || '', ...(nota.trim() ? { nota: nota.trim() } : {}) },
      });
    setSheet(null);
  };
  const tone = rest === null ? C.muted : rest > 0 ? C.warning : C.success;
  return (
    <>
      {/* Tres números alineados: precio, cobrado y lo que falta (el que importa, en color). */}
      <View style={[s.row, { gap: 8 }]}>
        {[
          { label: 'Precio', value: c.precio !== undefined ? pesos(c.precio) : '—', color: C.text },
          { label: 'Cobrado', value: pesos(pagado(obra)), color: C.text },
          { label: 'Falta', value: rest === null ? '—' : pesos(Math.max(rest, 0)), color: tone },
        ].map((x) => (
          <View key={x.label} style={{ flex: 1, padding: 10, borderRadius: 12, backgroundColor: C.panel2 }}>
            <Text style={s.muted}>{x.label}</Text>
            <Text style={{ color: x.color, fontFamily: fonts.display, fontSize: 20 }} numberOfLines={1} adjustsFontSizeToFit>
              {x.value}
            </Text>
          </View>
        ))}
      </View>
      {rest !== null && rest < 0 ? <Notice text={`Se cobró ${pesos(-rest)} de más.`} /> : null}
      <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
        <Button label="Registrar pago" icon={Plus} compact onPress={() => open('pago')} />
        <Button label={c.precio !== undefined ? 'Cambiar precio' : 'Poner precio'} icon={Banknote} variant="secondary" compact onPress={() => open('precio')} />
      </View>
      {c.pagos.length ? (
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden' }}>
          {[...c.pagos].reverse().map((p, i) => (
            <View key={p.id} style={[s.row, { gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: C.hairline }]}>
              <View style={s.grow}>
                <Text style={[s.label, { fontVariant: ['tabular-nums'] }]}>{pesos(p.monto)}</Text>
                <Text style={s.muted}>
                  {formatDate(p.fecha)} · {medios.find((m) => m.value === p.medio)?.label} · {p.por}
                  {p.nota ? ` · ${p.nota}` : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Borrar pago de ${pesos(p.monto)}`}
                onPress={() =>
                  record?.(`Borró un pago de ${pesos(p.monto)} de ${obra.clienteNombre}`, { kind: 'PAGO_BORRADO', obraId: obra.id, pagoId: p.id })
                }
                style={({ pressed }) => ({ padding: 8, borderRadius: 20, backgroundColor: pressed ? C.panel2 : 'transparent' })}
              >
                <Trash2 size={18} color={C.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <Sheet visible={!!sheet} title={sheet === 'precio' ? 'Precio del alquiler' : 'Registrar pago'} onClose={() => setSheet(null)}>
        <StepTitle title={sheet === 'precio' ? '¿Cuánto cobrás por este alquiler?' : '¿Cuánto pagó?'} hint={sheet === 'pago' && rest && rest > 0 ? `Falta cobrar ${pesos(rest)}.` : undefined} />
        <Field label="Monto en pesos" value={monto} onChangeText={setMonto} keyboardType="numeric" placeholder="Ej. 150.000" autoFocus />
        {sheet === 'pago' ? (
          <>
            <View style={s.wrap}>
              {medios.map((m) => (
                <Chip key={m.value} label={m.label} selected={medio === m.value} onPress={() => setMedio(m.value)} />
              ))}
            </View>
            <Field label="Nota (opcional)" value={nota} onChangeText={setNota} placeholder="Ej. seña, saldo final" maxLength={200} />
          </>
        ) : null}
        {error ? <Notice text={error} tone="error" /> : null}
        <Button label={sheet === 'precio' ? 'Guardar precio' : 'Guardar pago'} onPress={save} />
      </Sheet>
    </>
  );
}
