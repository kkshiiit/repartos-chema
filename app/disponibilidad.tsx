import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useInventory } from '../src/context/InventoryContext';
import { Chip, Empty, Screen, useUI } from '../src/components/ui';
import { CalendarField } from '../src/components/DateTimeFields';
import { businessDate } from '../src/domain/rules';
import { disponibilidad } from '../src/domain/insights';
import { addCalendarDays } from '../src/utils/retirementCalendar';
import { formatDate } from '../src/utils/formatters';
import { fonts } from '../src/theme/tokens';

/**
 * «¿Tengo 30 marcos para el viernes?». Lo que falta va primero y en rojo (atención selectiva);
 * cada número trae debajo de dónde sale, para poder confiar en él.
 */
export default function Disponibilidad() {
  const { C, s } = useUI();
  const { state } = useInventory();
  const today = businessDate();
  const [fecha, setFecha] = useState(addCalendarDays(today, 1) || today);
  const list = useMemo(() => disponibilidad(state, fecha || today, today), [state, fecha, today]);
  const quick = [
    { label: 'Mañana', days: 1 },
    { label: 'En 7 días', days: 7 },
    { label: 'En 15 días', days: 15 },
    { label: 'En 30 días', days: 30 },
  ];
  const faltan = list.filter((d) => d.disponible < 0).length;
  return (
    <Screen title="¿Qué hay para una fecha?" back>
      <View style={{ gap: 10 }}>
        <View style={s.wrap}>
          {quick.map((q) => {
            const d = addCalendarDays(today, q.days) || today;
            return <Chip key={q.label} label={q.label} selected={fecha === d} onPress={() => setFecha(d)} />;
          })}
        </View>
        <CalendarField label="Fecha" value={fecha} onChange={setFecha} />
        <Text style={s.muted}>
          Cuenta lo que hay hoy, lo que vuelve de las obras con retiro hasta el {formatDate(fecha || today)} y resta las
          cargas por entregar hasta ese día.
        </Text>
      </View>
      {faltan ? (
        <Text style={{ color: C.danger, fontFamily: fonts.semibold, fontSize: 16 }}>
          {faltan} {faltan === 1 ? 'pieza no alcanza' : 'piezas no alcanzan'} para esa fecha
        </Text>
      ) : null}
      {!list.length ? (
        <Empty title="Todavía no hay piezas" detail="Cargá el depósito para ver la disponibilidad." />
      ) : (
        <View style={{ borderRadius: 14, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden', backgroundColor: C.panel }}>
          {list.map((d, i) => {
            const short = d.disponible < 0;
            return (
              <View key={d.material.id} style={[s.row, { gap: 12, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: C.hairline }]}>
                <View style={s.grow}>
                  <Text style={s.label}>
                    {d.material.nombre}
                    {d.material.medida ? <Text style={s.muted}>{` · ${d.material.medida}`}</Text> : null}
                  </Text>
                  <Text style={s.muted}>
                    Hoy {d.hoy} · vuelven {d.vuelven}
                    {d.vuelvenAtrasados ? ` (${d.vuelvenAtrasados} de retiros atrasados)` : ''} · salen {d.salen}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: short ? C.danger : C.text, fontFamily: fonts.display, fontSize: 26, fontVariant: ['tabular-nums'] }}>
                    {short ? -d.disponible : d.disponible}
                  </Text>
                  <Text style={[s.muted, short && { color: C.danger }]}>{short ? 'faltan' : 'disponibles'}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
