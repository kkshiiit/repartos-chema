import React, { useMemo, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react-native';
import { useInventory } from '../src/context/InventoryContext';
import { useAuth } from '../src/context/AuthContext';
import { Button, IconButton, Screen, StepTitle, useUI } from '../src/components/ui';
import { StatBoard } from '../src/components/StatBoard';
import { businessDate } from '../src/domain/rules';
import { resumenSemana } from '../src/domain/insights';
import { pesos } from '../src/domain/extras';
import { addCalendarDays } from '../src/utils/retirementCalendar';
import { formatDate } from '../src/utils/formatters';
import { fonts } from '../src/theme/tokens';

/** Lunes de la semana de una fecha AAAA-MM-DD. */
function monday(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  const wd = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
  return addCalendarDays(day, -((wd + 6) % 7)) || day;
}

/** Resumen semanal: qué salió, qué volvió, qué se rompió o perdió, cuánto se cobró y quién debe. */
export default function Resumen() {
  const { C, s } = useUI();
  const { state } = useInventory();
  const { session } = useAuth();
  const [desde, setDesde] = useState(() => monday(businessDate()));
  const hasta = addCalendarDays(desde, 6) || desde;
  const r = useMemo(() => resumenSemana(state, desde, hasta), [state, desde, hasta]);
  const esta = desde === monday(businessDate());
  const texto = [
    `*${session?.teamName || 'Chema Andamios'} · semana del ${formatDate(desde)} al ${formatDate(hasta)}*`,
    `Entregas: ${r.entregas.length} (${r.piezasEntregadas} piezas)`,
    `Retiros: ${r.retiros.length}`,
    `A reparar: ${r.rotas} · Perdidas: ${r.perdidas}`,
    `Cobrado: ${pesos(r.cobrado)}`,
    `Saldos pendientes: ${pesos(r.debeTotal)}`,
    ...r.deudores.slice(0, 10).map((d) => `• ${d.obra.clienteNombre}: ${pesos(d.debe)}`),
  ].join('\n');
  return (
    <Screen title="Resumen de la semana" back>
      <View style={[s.row, { gap: 4 }]}>
        <IconButton label="Semana anterior" icon={ChevronLeft} onPress={() => setDesde(addCalendarDays(desde, -7) || desde)} />
        <Text style={[s.label, { flex: 1, textAlign: 'center' }]}>
          {esta ? 'Esta semana' : `Del ${formatDate(desde)} al ${formatDate(hasta)}`}
        </Text>
        <IconButton label="Semana siguiente" icon={ChevronRight} onPress={() => !esta && setDesde(addCalendarDays(desde, 7) || desde)} />
      </View>
      <StatBoard
        items={[
          { key: 'e', label: 'Entregas', n: r.entregas.length, color: C.text },
          { key: 'r', label: 'Retiros', n: r.retiros.length, color: C.text },
          { key: 't', label: 'A reparar', n: r.rotas, color: r.rotas ? C.warning : C.text },
          { key: 'p', label: 'Perdidas', n: r.perdidas, color: r.perdidas ? C.danger : C.text },
        ]}
      />
      <View style={[s.row, { gap: 8 }]}>
        <View style={{ flex: 1, padding: 14, borderRadius: 14, backgroundColor: C.panel, borderWidth: 1, borderColor: C.hairline }}>
          <Text style={s.muted}>Cobrado</Text>
          <Text style={{ color: C.success, fontFamily: fonts.display, fontSize: 26 }} numberOfLines={1} adjustsFontSizeToFit>
            {pesos(r.cobrado)}
          </Text>
        </View>
        <View style={{ flex: 1, padding: 14, borderRadius: 14, backgroundColor: C.panel, borderWidth: 1, borderColor: C.hairline }}>
          <Text style={s.muted}>Falta cobrar (todo)</Text>
          <Text style={{ color: r.debeTotal ? C.warning : C.text, fontFamily: fonts.display, fontSize: 26 }} numberOfLines={1} adjustsFontSizeToFit>
            {pesos(r.debeTotal)}
          </Text>
        </View>
      </View>
      {r.deudores.length ? (
        <>
          <StepTitle title="Quién debe" hint="De mayor a menor. Tocá para abrir el alquiler." />
          <View style={{ borderRadius: 14, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden', backgroundColor: C.panel }}>
            {r.deudores.map((d, i) => (
              <Pressable
                key={d.obra.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir ${d.obra.clienteNombre}, debe ${pesos(d.debe)}`}
                onPress={() => router.push(`/obra/${d.obra.id}`)}
                style={({ pressed }) => [s.row, { gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: C.hairline, backgroundColor: pressed ? C.panel2 : C.panel }]}
              >
                <Text style={[s.body, s.grow]} numberOfLines={1}>{d.obra.clienteNombre}</Text>
                <Text style={{ color: C.warning, fontFamily: fonts.semibold, fontSize: 16 }}>{pesos(d.debe)}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      {r.porPersona.length ? (
        <>
          <StepTitle title="Movimientos por persona" />
          <Text style={s.muted}>{r.porPersona.map(([n, c]) => `${n}: ${c}`).join(' · ')}</Text>
        </>
      ) : null}
      <Button label="Compartir por WhatsApp" icon={Share2} variant="secondary" onPress={() => Share.share({ message: texto }).then(() => undefined)} />
    </Screen>
  );
}
