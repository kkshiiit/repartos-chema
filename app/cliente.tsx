import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useInventory } from '../src/context/InventoryContext';
import { Empty, Screen, useUI } from '../src/components/ui';
import { CardObra } from '../src/components/CardObra';
import { StatBoard } from '../src/components/StatBoard';
import { alquileresDelCliente, resumenCliente } from '../src/domain/insights';
import { pesos } from '../src/domain/extras';
import { useBusinessClock } from '../src/hooks/useBusinessClock';

/** Historial de un cliente: cuántas veces alquiló, si debe plata y si dejó faltantes. */
export default function Cliente() {
  const { C, s } = useUI();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useInventory();
  const now = useBusinessClock();
  const base = state.obras.find((o) => o.id === id);
  const list = useMemo(
    () =>
      base
        ? [...alquileresDelCliente(state, base)].sort((a, b) => (b.fechaEntrega || '').localeCompare(a.fechaEntrega || ''))
        : [],
    [state, base],
  );
  if (!base) return <Screen title="Cliente" back><Empty title="Alquiler no encontrado" detail="Volvé a la lista." /></Screen>;
  const r = resumenCliente(list);
  return (
    <Screen title={base.clienteNombre} subtitle={base.clienteTelefono || 'Sin teléfono'} back>
      <StatBoard
        items={[
          { key: 'total', label: 'Alquileres', n: r.total, color: C.text },
          { key: 'activos', label: 'Activos', n: r.activos, color: C.success },
          { key: 'faltantes', label: 'Faltantes', n: r.faltantes, color: r.faltantes ? C.danger : C.text },
        ]}
      />
      <Text style={[s.body, { color: r.debe > 0 ? C.warning : C.muted }]}>
        {r.debe > 0 ? `Debe ${pesos(r.debe)} en total` : 'No tiene saldos pendientes'}
      </Text>
      <View style={{ gap: 10 }}>
        {list.map((o) => (
          <CardObra key={o.id} obra={o} materials={state.materiales} now={now} />
        ))}
      </View>
    </Screen>
  );
}
