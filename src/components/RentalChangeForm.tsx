import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import type { ObraCard } from '../types';
import { useInventory } from '../context/InventoryContext';
import { useFeedback } from '../context/FeedbackContext';
import { userError } from '../services/errors';
import { Button, Notice, StepTitle, useUI, usePanelChanges } from './ui';
import { SmartCounter } from './SmartCounter';
import { Drivers } from './OperationForm';

/**
 * Cambios sobre un alquiler ya entregado:
 * - «mas»: llevar más piezas (salen del depósito y se suman a la obra).
 * - «parcial»: retirar sólo una parte; lo demás sigue alquilado.
 */
export function RentalChangeForm({ obra, mode, onDone }: { obra: ObraCard; mode: 'mas' | 'parcial'; onDone: () => void }) {
  const { C, s } = useUI();
  const { state, dispatch } = useInventory();
  const { notifySuccess, notifyError } = useFeedback();
  const { markDirty, setBusy: setPanelBusy } = usePanelChanges();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [drivers, setDrivers] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  useEffect(() => {
    setPanelBusy?.(busy);
    return () => setPanelBusy?.(false);
  }, [busy, setPanelBusy]);

  // Llevar más: lo que hay en el depósito. Retiro parcial: lo que está en la obra.
  const rows =
    mode === 'mas'
      ? state.materiales
          .filter((m) => m.cantidadGalpon > 0)
          .map((m) => ({ id: m.id, nombre: m.nombre, medida: m.medida, max: m.cantidadGalpon, hint: `${m.cantidadGalpon} en depósito · ${obra.saldosEnObra[m.id] || 0} en la obra` }))
      : Object.entries(obra.saldosEnObra)
          .filter(([, n]) => n > 0)
          .map(([id, n]) => {
            const m = state.materiales.find((x) => x.id === id);
            const line = obra.materialesCargados.find((x) => x.materialId === id);
            return { id, nombre: m?.nombre || line?.nombre || id, medida: line?.medida || m?.medida, max: n, hint: `${n} en la obra` };
          });
  const items = Object.entries(qty)
    .filter(([, n]) => n > 0)
    .map(([materialId, cantidad]) => ({ materialId, cantidad }));
  const pieces = items.reduce((t, i) => t + i.cantidad, 0);
  const verb = mode === 'mas' ? 'Llevar' : 'Retirar';

  return (
    <>
      <StepTitle
        n={1}
        title={mode === 'mas' ? 'Qué se lleva además' : 'Qué vuelve al depósito'}
        hint={mode === 'mas' ? 'Sale del depósito y se suma a lo que ya está en la obra.' : 'Lo que no marques sigue alquilado en la obra.'}
      />
      {!rows.length ? (
        <Notice text={mode === 'mas' ? 'No hay piezas en el depósito. Cargalas en Depósito → Ajustar cantidad.' : 'No hay piezas en la obra.'} />
      ) : (
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: C.hairline, backgroundColor: C.panel, overflow: 'hidden' }}>
          {rows.map((r, i) => (
            <View key={r.id} style={[s.row, { gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: C.hairline }]}>
              <View style={s.grow}>
                <Text style={s.label}>
                  {r.nombre}
                  {r.medida ? <Text style={s.muted}>{` · ${r.medida}`}</Text> : null}
                </Text>
                <Text style={s.muted}>{r.hint}</Text>
              </View>
              <SmartCounter
                label={`${verb} ${r.nombre} ${r.medida || ''}`}
                value={qty[r.id] || 0}
                max={r.max}
                onChange={(n) => {
                  markDirty();
                  setQty((q) => ({ ...q, [r.id]: n }));
                }}
              />
            </View>
          ))}
        </View>
      )}
      <Drivers step={2} title={mode === 'mas' ? 'Quién lo lleva' : 'Quién lo retira'} value={drivers} onChange={setDrivers} />
      {error ? <Notice text={error} tone="error" /> : null}
      <Button
        label={mode === 'mas' ? `Confirmar: llevar ${pieces} ${pieces === 1 ? 'pieza' : 'piezas'}` : `Confirmar retiro parcial (${pieces})`}
        loading={busy}
        disabled={!pieces}
        onPress={async () => {
          if (saving.current) return;
          if (!drivers.length) return setError('Elegí quién lo hace (tocá un nombre).');
          saving.current = true;
          setBusy(true);
          setError('');
          try {
            await dispatch({ type: mode === 'mas' ? 'ADD_TO_RENTAL' : 'RETIRE_PARTIAL', obraId: obra.id, items, responsables: drivers });
            notifySuccess(mode === 'mas' ? 'Material agregado al alquiler.' : 'Retiro parcial registrado.');
            onDone();
          } catch (e) {
            notifyError(userError(e));
            setError(userError(e));
          } finally {
            saving.current = false;
            setBusy(false);
          }
        }}
      />
    </>
  );
}
