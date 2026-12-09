import { Disclosure } from '../../src/components/Editorial';
import { RentalReminderPanel } from '../../src/components/RentalReminderPanel';
import { userError } from '../../src/services/errors';
import React, { useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Bell,
  Camera,
  FileText,
  ImagePlus,
  MapPin,
  Pencil,
  Package,
  Truck,
  ArrowRightLeft,
  CalendarDays,
  ArrowRight,
  MoreVertical,
  TriangleAlert,
  LocateFixed,
  Wallet,
  History,
  ChevronRight,
  PackageCheck,
  RotateCcw,
  Trash2,
  PackagePlus,
  PackageMinus,
} from 'lucide-react-native';
import { coordsFromText } from '../../src/utils/coords';
import { CobroPanel, cobroResumen } from '../../src/components/CobroPanel';
import { RentalChangeForm } from '../../src/components/RentalChangeForm';
import { pesos, saldo } from '../../src/domain/extras';
import { alquileresDelCliente, resumenCliente } from '../../src/domain/insights';
import type { ObraCard } from '../../src/types';
import { ToolGroup, ToolRow } from '../../src/components/ToolsLayout';
import * as Location from 'expo-location';
import { useInventory, makeId } from '../../src/context/InventoryContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  Button,
  IconButton,
  ConfirmButton,
  Empty,
  Field,
  Notice,
  Screen,
  Sheet,
  Select,
  useUI,
} from '../../src/components/ui';
import { PhotoImage } from '../../src/components/PhotoImage';
import { ContactBar, NextStep } from '../../src/components/RentalHeader';
import { rentalTaskForDate } from '../../src/utils/listPresentation';
import { fonts } from '../../src/theme/tokens';
import { DeleteRentalButton } from '../../src/components/DeleteRentalButton';
import { StatusChip } from '../../src/components/StatusChip';
import { SmartCounter } from '../../src/components/SmartCounter';
import { LoadEditor } from '../../src/components/LoadEditor';
import { OperationForm } from '../../src/components/OperationForm';
import { selectPhoto } from '../../src/services/storageService';
import { businessDate } from '../../src/domain/rules';
import { useBusinessClock } from '../../src/hooks/useBusinessClock';
import { retirementCountdown } from '../../src/utils/retirementCalendar';
import { formatDate } from '../../src/utils/formatters';
export default function Detail() {
  const { id, accion } = useLocalSearchParams<{ id: string; accion?: string }>();
  return <RentalDetail key={id} id={id} accion={accion} />;
}
/** Detalle de un alquiler. En tablet se muestra al lado de la lista (`embedded`). */
export function RentalDetail({ id, accion, embedded = false }: { id: string; accion?: string; embedded?: boolean }) {
  const { C, s } = useUI();
  const now = useBusinessClock();
  const { state, dispatch } = useInventory(),
    { user } = useAuth();
  const o = state.obras.find((o) => o.id === id);
  const [modal, setModal] = useState(accion === 'entrega' || accion === 'retiro' || accion === 'carga' ? accion : ''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [recoveryDestination, setRecoveryDestination] = useState('galpon'),
    [recoverId, setRecoverId] = useState(''),
    [n, setN] = useState(1),
    [reason, setReason] = useState(''),
    [lat, setLat] = useState(''),
    [mapsText, setMapsText] = useState(''),
    [lng, setLng] = useState('');
  const running = useRef(false);
  const run = async (f: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await f();
    } catch (e) {
      setError(userError(e));
      setModal((current) => current || 'error');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  if (!o)
    return (
      <Screen title="Detalle del alquiler" back={!embedded} embedded={embedded}>
        <Empty title="Alquiler no encontrado" detail="Volvé a Alquileres." />
      </Screen>
    );
  const incident = o.faltantesRegistrados?.find((i) => i.id === recoverId);
  const countdown = retirementCountdown(o, now);
  const task = rentalTaskForDate(o, businessDate(now));
  const stepColor =
    task.group === 'overdue'
      ? C.danger
      : task.group === 'today'
        ? C.warning
        : task.kind === 'DELIVER'
          ? C.purple
          : task.kind === 'RETIRE'
            ? C.success
            : C.muted;
  const stepBackground =
    task.group === 'overdue'
      ? C.dangerBackground
      : task.group === 'today'
        ? C.warningBackground
        : task.kind === 'DELIVER'
          ? C.infoBackground
          : task.kind === 'RETIRE'
            ? C.successBackground
            : C.panel2;
  const materialIds = [
    ...new Set([
      ...o.materialesCargados.map((m) => m.materialId),
      ...Object.keys(o.saldosEnObra).filter((materialId) => (o.saldosEnObra[materialId] || 0) > 0),
    ]),
  ];
  return (
    <Screen
      title="Alquiler"
      back={!embedded}
      embedded={embedded}
      footer={
        o.estadoProceso === 'PENDIENTE_ENTREGA' ? (
          <Button label="Registrar entrega" icon={Truck} onPress={() => setModal('entrega')} />
        ) : o.estadoProceso === 'ENTREGADO' ? (
          <Button label="Registrar retiro" icon={Truck} onPress={() => setModal('retiro')} />
        ) : o.estadoProceso === 'RETIRADO' ? (
          <ConfirmButton
            label="Cerrar reingreso"
            variant="primary"
            title="Cerrar revisión del retiro"
            description="El retiro ya distribuyó el inventario. Cerrar la revisión no vuelve a sumar materiales."
            onConfirm={async () => {
              await dispatch({ type: 'REENTER', obraId: o.id });
            }}
          />
        ) : undefined
      }
    >
      <View style={{ maxWidth: 760, width: '100%', alignSelf: 'center', gap: 16 }}>
        <View style={{ gap: 8 }}>
          <View style={[s.row, { alignItems: 'flex-start', gap: 4 }]}>
            <Text accessibilityRole="header" style={[s.title, s.grow]}>
              {o.clienteNombre}
            </Text>
            {user?.role === 'ADMIN' ? (
              <IconButton
                label="Editar alquiler"
                icon={Pencil}
                onPress={() => router.push(`/obra/editar?id=${o.id}`)}
              />
            ) : null}
            <IconButton
              label="Más acciones"
              icon={MoreVertical}
              onPress={() => setModal('acciones')}
            />
            <DeleteRentalButton obra={o} onDeleted={() => router.replace('/alquileres')} />
          </View>
          <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
            <StatusChip obra={o} today={businessDate(now)} />
            <View style={[s.row, { gap: 4, flexShrink: 1 }]}>
              <MapPin size={16} color={C.muted} />
              <Text style={[s.muted, { color: C.text, flexShrink: 1 }]}>
                {o.direccion}
                <Text style={{ color: C.muted }}>{`, ${o.localidadBarrio}`}</Text>
              </Text>
            </View>
          </View>
        </View>
        <ContactBar
          obra={o}
          onError={(e) => {
            setError(userError(e));
            setModal('error');
          }}
        />
        <NextStep
          title={
            task.kind === 'FINISHED'
              ? o.estadoProceso === 'RETIRADO'
                ? 'Cerrar el reingreso'
                : 'Alquiler terminado'
              : task.kind === 'DELIVER'
                ? 'Entregar el material'
                : 'Retirar el material'
          }
          detail={
            task.kind === 'FINISHED'
              ? o.estadoProceso === 'RETIRADO'
                ? 'El material ya volvió: revisalo y cerrá el reingreso.'
                : `Retirado el ${formatDate(o.fechaRetiroEfectiva || o.fechaRetiroEstimada)}.`
              : `${task.label}${task.date ? ` (${formatDate(task.date)})` : ''}.`
          }
          color={stepColor}
          background={stepBackground}
        />
        <View
          style={[
            s.row,
            {
              backgroundColor: C.panel,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: C.hairline,
              paddingVertical: 14,
              paddingHorizontal: 16,
              gap: 12,
            },
          ]}
        >
          <CalendarDays size={22} color={C.muted} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.muted}>Entrega prevista</Text>
            <Text
              style={{
                color: C.text,
                fontFamily: fonts.displaySemi,
                fontSize: 20,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formatDate(o.fechaEntrega)}
            </Text>
          </View>
          <ArrowRight size={18} color={C.subtle} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.muted}>Alquilado hasta</Text>
            <Text
              style={{
                color: C.text,
                fontFamily: fonts.displaySemi,
                fontSize: 20,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formatDate(o.fechaRetiroEstimada, false, 'Sin fecha de retiro')}
            </Text>
            {!countdown.finished && countdown.days !== null ? (
              <Text accessibilityLiveRegion="polite" style={[s.muted, { fontSize: 14 }]}>
                {countdown.label}
              </Text>
            ) : null}
          </View>
        </View>
        {o.fechaEntregaEfectiva || o.fechaRetiroEfectiva ? (
          <Text style={[s.muted, { marginTop: -6, paddingHorizontal: 4 }]}>
            {[
              o.fechaEntregaEfectiva
                ? `Entrega efectiva: ${formatDate(o.fechaEntregaEfectiva)}`
                : '',
              o.fechaRetiroEfectiva ? `Retiro efectivo: ${formatDate(o.fechaRetiroEfectiva)}` : '',
            ]
              .filter(Boolean)
              .join('   ')}
          </Text>
        ) : null}
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={s.h2}>
            {o.estadoProceso === 'PENDIENTE_ENTREGA'
              ? 'Carga preparada'
              : ['RETIRADO', 'REINGRESADO'].includes(o.estadoProceso)
                ? 'Saldo retirado'
                : 'Materiales alquilados'}
          </Text>
          {materialIds.length ? (
            materialIds.map((materialId) => {
              const load = o.materialesCargados.find((m) => m.materialId === materialId);
              const master = state.materiales.find((m) => m.id === materialId);
              const pending = o.estadoProceso === 'PENDIENTE_ENTREGA';
              return (
                <View
                  key={materialId}
                  style={[
                    s.row,
                    {
                      gap: 16,
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: C.hairline,
                    },
                  ]}
                >
                  <Package size={24} color={C.muted} />
                  <View style={[s.grow, { gap: 4 }]}>
                    <Text style={s.label}>
                      {load?.nombre || master?.nombre || 'Material sin referencia'}
                    </Text>
                    <Text style={s.muted}>
                      {load?.medida || master?.medida || 'Sin medida'}
                      {load?.apodo ? ` · ${load.apodo}` : ''}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2, maxWidth: '40%' }}>
                    <Text style={[s.h2, { fontVariant: ['tabular-nums'] }]}>
                      {pending ? load?.cantidad || 0 : o.saldosEnObra[materialId] || 0}
                    </Text>
                    <Text style={s.muted}>
                      {pending
                        ? 'Preparadas'
                        : ['RETIRADO', 'REINGRESADO'].includes(o.estadoProceso)
                          ? 'Pendientes'
                          : 'Alquiladas'}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={s.muted}>Prepara una carga o recibe una triangulación.</Text>
          )}
          {user?.role === 'ADMIN' && o.estadoProceso === 'PENDIENTE_ENTREGA' ? (
            <Button
              label="Preparar carga"
              icon={Package}
              variant="secondary"
              onPress={() => setModal('carga')}
            />
          ) : null}
        </View>
        <Disclosure title="Cobro" icon={Wallet} detail={cobroResumen(o)} initiallyOpen={(saldo(o) ?? 0) > 0}>
          <CobroPanel obra={o} />
        </Disclosure>
        <ClientLink obra={o} />
        <Disclosure
          key={o.faltantesRegistrados?.length || 0}
          title="Faltantes y recuperaciones"
          icon={TriangleAlert}
          detail={
            o.faltantesRegistrados?.length
              ? `${o.faltantesRegistrados.filter((i) => i.recuperado < i.cantidad).length} sin recuperar`
              : 'Ninguno'
          }
          initiallyOpen={!!o.faltantesRegistrados?.some((i) => i.recuperado < i.cantidad)}
        >
          {o.faltantesRegistrados?.length ? (
            o.faltantesRegistrados.map((i) => (
              <View key={i.id} style={{ gap: 8 }}>
                <Text style={s.body}>
                  {i.itemNombre} · {i.tipo === 'DANADO' ? 'Dañado' : 'Perdido'}
                </Text>
                <Text style={s.muted}>
                  {i.cantidad} registrados · {i.recuperado} recuperados · {i.notas || 'Sin notas'}
                </Text>
                {i.recuperado < i.cantidad ? (
                  <Button
                    label="Recuperar material"
                    variant="secondary"
                    onPress={() => {
                      setRecoverId(i.id);
                      setN(1);
                      setReason('');
                      setModal('recuperar');
                    }}
                  />
                ) : null}
              </View>
            ))
          ) : (
            <Text style={s.muted}>Sin faltantes registrados.</Text>
          )}
          {state.notificaciones
            .filter((n) => n.obraId === o.id)
            .map((n) => (
              <Notice
                key={n.id}
                text={`Aviso a administración: ${n.status === 'SENT' ? 'aceptado por FCM (entrega al dispositivo no garantizada)' : n.status === 'EXHAUSTED' ? 'reintentos agotados; solicita revisión administrativa' : n.status === 'FAILED' ? `fallido · ${n.error || 'reintento pendiente'}` : 'pendiente; no enviado'}`}
              />
            ))}
        </Disclosure>
        <Disclosure
          title="Fotos"
          icon={Camera}
          detail={
            o.fotos?.length || o.fotosUrls?.length
              ? `${o.fotos?.length || o.fotosUrls?.length} guardadas`
              : 'Sin fotos'
          }
        >
          <Text style={s.muted}>Las fotos se comparten con todo el equipo al sincronizar.</Text>
          <View style={s.wrap}>
            <Button
              label="Tomar foto"
              icon={Camera}
              loading={busy}
              variant="secondary"
              onPress={() =>
                run(async () => {
                  const photo = await selectPhoto(makeId(), user!.uid, true);
                  if (photo) await dispatch({ type: 'PHOTO', obraId: o.id, photo });
                })
              }
            />
            <Button
              label="Elegir foto"
              icon={ImagePlus}
              disabled={busy}
              variant="secondary"
              onPress={() =>
                run(async () => {
                  const photo = await selectPhoto(makeId(), user!.uid);
                  if (photo) await dispatch({ type: 'PHOTO', obraId: o.id, photo });
                })
              }
            />
          </View>
          <View style={s.wrap}>
            {o.fotos?.map((p) => (
              <View key={p.id} style={{ width: 150 }}>
                <PhotoImage photo={p} />
                {user?.role === 'ADMIN' || p.usuarioUid === user?.uid ? (
                  <ConfirmButton
                    label="Borrar foto"
                    title="Eliminar foto"
                    confirmLabel="Borrar foto"
                    description="Se quitará del alquiler para todo el equipo. Queda registrado en la auditoría."
                    onConfirm={async () => {
                      await dispatch({ type: 'DELETE_PHOTO', obraId: o.id, photoId: p.id });
                    }}
                    trigger={(openConfirm) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Borrar foto"
                        onPress={openConfirm}
                        style={({ pressed }) => ({
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: pressed ? '#000000CC' : '#00000099',
                        })}
                      >
                        <Trash2 size={20} color="#FFFFFF" />
                      </Pressable>
                    )}
                  />
                ) : null}
              </View>
            ))}
          </View>
        </Disclosure>
        <Disclosure
          title="Datos del alquiler"
          icon={FileText}
          detail="Fechas, quién recibió, quién entregó"
        >
          {o.estadoProceso !== 'PENDIENTE_ENTREGA' && o.materialesCargados.length ? (
            <View style={{ gap: 8 }}>
              <Text style={s.label}>Carga original</Text>
              {o.materialesCargados.map((m) => (
                <Text key={m.materialId} style={s.body}>
                  {m.cantidad} × {m.nombre} · {m.medida || 'Sin medida'}
                  {m.apodo ? ` · ${m.apodo}` : ''}
                </Text>
              ))}
            </View>
          ) : null}
          <View>
            <Info label="Teléfono" value={o.clienteTelefono || 'Sin teléfono'} />
            <Info label="Entrega prevista" value={formatDate(o.fechaEntrega)} />
            <Info
              label="Entrega efectiva"
              value={formatDate(
                o.fechaEntregaEfectiva,
                false,
                o.estadoProceso === 'PENDIENTE_ENTREGA' ? 'Todavía no' : 'Sin registrar',
              )}
            />
            <Info
              label="Retiro estimado"
              value={formatDate(o.fechaRetiroEstimada, false, 'Sin fecha de retiro')}
            />
            {o.fechaRetiroEfectiva ? (
              <Info label="Retiro efectivo" value={formatDate(o.fechaRetiroEfectiva)} />
            ) : null}
            <Info label="Recibió" value={o.recibidoPor || 'Sin registrar'} />
            <Info label="Entregó" value={o.entregadoPor?.join(', ') || 'Por asignar'} />
            <Info label="Retiró" value={o.retiradoPor?.join(', ') || 'Por asignar'} />
            {o.observaciones ? <Info label="Notas" value={o.observaciones} last /> : null}
          </View>
        </Disclosure>
        <Disclosure title="Recordatorios" icon={Bell} detail="Avisos antes del retiro">
          <RentalReminderPanel obra={o} />
        </Disclosure>
      </View>
      <Sheet
        visible={!!modal}
        title={
          {
            acciones: 'Más acciones',
            error: 'No se pudo completar la acción',
            carga: 'Preparar carga',
            entrega: 'Registrar entrega',
            retiro: 'Registrar retiro',
            faltante: 'Faltante o daño en obra',
            transferencia: 'Pasar material a otra obra',
            mas: 'Llevar más material',
            parcial: 'Retiro parcial',
            recuperar: 'Devolver al depósito',
            ubicacion: 'Ubicación del alquiler',
          }[modal] || 'Operación'
        }
        protectChanges
        hasChanges={
          modal === 'ubicacion' &&
          (lat !== String(o.coordenadas?.lat ?? '') || lng !== String(o.coordenadas?.lng ?? ''))
        }
        busy={busy}
        onClose={() => setModal('')}
      >
        {error ? <Notice text={error} tone="error" /> : null}
        {modal === 'acciones' ? (
          <>
            <ToolGroup>
              {o.estadoProceso === 'ENTREGADO' ? (
                <>
                  <ToolRow
                    label="Llevar más material"
                    detail="Nos pidieron más piezas para esta obra"
                    icon={PackagePlus}
                    onPress={() => setModal('mas')}
                  />
                  <ToolRow
                    label="Retiro parcial"
                    detail="Retirar una parte; lo demás sigue alquilado"
                    icon={PackageMinus}
                    onPress={() => setModal('parcial')}
                  />
                  <ToolRow
                    label="Faltante o daño en obra"
                    detail="Algo se perdió o se rompió sin retirar todo"
                    icon={TriangleAlert}
                    onPress={() => setModal('faltante')}
                  />
                  <ToolRow
                    label="Pasar material a otra obra"
                    detail="Llevarlo directo, sin pasar por el depósito"
                    icon={ArrowRightLeft}
                    onPress={() => setModal('transferencia')}
                  />
                </>
              ) : null}
              {o.estadoProceso === 'RETIRADO' ? (
                <ConfirmButton
                  label="Reingresar"
                  confirmLabel="Cerrar reingreso"
                  trigger={(openConfirm) => (
                    <ToolRow
                      label="Cerrar reingreso"
                      detail="El material ya volvió: cerrar la revisión"
                      icon={PackageCheck}
                      onPress={openConfirm}
                    />
                  )}
                  title="Cerrar reingreso"
                  description="El inventario ya se distribuyó al confirmar el retiro. Este paso cierra la revisión, sin volver a sumar material."
                  variant="secondary"
                  onConfirm={async () => {
                    await dispatch({ type: 'REENTER', obraId: o.id });
                    setModal('');
                  }}
                />
              ) : null}
              {user?.role === 'ADMIN' && ['RETIRADO', 'REINGRESADO'].includes(o.estadoProceso) ? (
                <ConfirmButton
                  label="Reactivar"
                  confirmLabel="Volver a pendiente"
                  trigger={(openConfirm) => (
                    <ToolRow
                      label="Reactivar"
                      detail="Volver a pendiente para entregar de nuevo"
                      icon={RotateCcw}
                      onPress={openConfirm}
                    />
                  )}
                  title="Preparar nueva entrega"
                  description="El alquiler volverá a pendiente. Revisa fechas y carga antes de entregar de nuevo."
                  variant="secondary"
                  onConfirm={async () => {
                    await dispatch({ type: 'REACTIVATE', obraId: o.id });
                    setModal('');
                  }}
                />
              ) : null}
              <ToolRow
                label="Ubicación en el mapa"
                detail={
                  o.coordenadas
                    ? 'Ya tiene ubicación · cambiarla'
                    : 'Para ordenar el viaje por cercanía'
                }
                icon={MapPin}
                last
                onPress={() => {
                  setLat(String(o.coordenadas?.lat ?? ''));
                  setLng(String(o.coordenadas?.lng ?? ''));
                  setMapsText('');
                  setModal('ubicacion');
                }}
              />
            </ToolGroup>
          </>
        ) : null}
        {modal === 'mas' || modal === 'parcial' ? (
          <RentalChangeForm obra={o} mode={modal} onDone={() => setModal('')} />
        ) : null}
        {modal === 'carga' ? <LoadEditor obra={o} onDone={() => setModal('')} /> : null}
        {['entrega', 'retiro', 'faltante', 'transferencia'].includes(modal) ? (
          <OperationForm obra={o} mode={modal as 'entrega'} onDone={() => setModal('')} />
        ) : null}
        {modal === 'recuperar' && incident ? (
          <>
            <Text style={s.body}>
              {incident.itemNombre} · {incident.cantidad - incident.recuperado} pendientes
            </Text>
            <SmartCounter value={n} max={incident.cantidad - incident.recuperado} onChange={setN} />
            {user?.role === 'ADMIN' && incident.materialId ? (
              <Select
                label="Ubicación real"
                value={recoveryDestination}
                onChange={setRecoveryDestination}
                options={[
                  { value: 'galpon', label: 'Recuperado al depósito' },
                  ...(o.estadoProceso === 'ENTREGADO'
                    ? [{ value: 'obra', label: 'Sigue alquiladas · corregir error' }]
                    : []),
                  { value: 'taller', label: 'En taller · corregir tipo' },
                  { value: 'perdido', label: 'Perdido · corregir tipo' },
                ]}
              />
            ) : null}
            <Field label="Motivo de recuperación" value={reason} onChangeText={setReason} />
            <Button
              label="Confirmar devolución"
              loading={busy}
              onPress={() =>
                run(async () => {
                  await dispatch({
                    ...(recoveryDestination === 'galpon'
                      ? { type: 'RECOVER' as const }
                      : {
                          type: 'CORRECT_INCIDENT' as const,
                          destino: recoveryDestination as 'obra' | 'taller' | 'perdido',
                        }),
                    obraId: o.id,
                    incidentId: recoverId,
                    cantidad: n,
                    motivo: reason,
                  });
                  setModal('');
                })
              }
            />
          </>
        ) : null}
        {modal === 'ubicacion' ? (
          <>
            <Text style={s.muted}>
              {lat && lng
                ? `Ubicación cargada: ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`
                : 'Todavía sin ubicación.'}
            </Text>
            <Button
              label="Usar mi GPS"
              icon={LocateFixed}
              loading={busy}
              variant="secondary"
              onPress={() =>
                run(async () => {
                  const permission = await Location.requestForegroundPermissionsAsync();
                  if (!permission.granted)
                    throw new Error('Sin permiso de ubicación. Ingresa coordenadas manualmente.');
                  const p = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                  });
                  setLat(String(p.coords.latitude));
                  setLng(String(p.coords.longitude));
                })
              }
            />
            <Text style={s.muted}>Sólo si estás parado en la obra.</Text>
            <Field
              label="O pegá el enlace de Google Maps"
              placeholder="https://maps.google.com/… o -34.60, -58.38"
              value={mapsText}
              onChangeText={(value) => {
                setMapsText(value);
                const found = coordsFromText(value);
                if (found) {
                  setLat(String(found.lat));
                  setLng(String(found.lng));
                }
              }}
              autoCapitalize="none"
            />
            {mapsText && !coordsFromText(mapsText) ? (
              <Notice
                text="No encontré coordenadas en ese texto. En Google Maps tocá el punto y copiá el enlace o los números."
                tone="error"
              />
            ) : null}
            <Disclosure title="Escribir latitud y longitud" compact initiallyOpen={false}>
              <Field
                label="Latitud"
                value={lat}
                onChangeText={setLat}
                keyboardType="numbers-and-punctuation"
              />
              <Field
                label="Longitud"
                value={lng}
                onChangeText={setLng}
                keyboardType="numbers-and-punctuation"
              />
            </Disclosure>
            <Button
              label="Guardar ubicación"
              loading={busy}
              onPress={() =>
                run(async () => {
                  if (!lat.trim() || !lng.trim()) throw new Error('Completa ambas coordenadas.');
                  await dispatch({
                    type: 'LOCATION',
                    obraId: o.id,
                    coordenadas: { lat: Number(lat), lng: Number(lng) },
                  });
                  setModal('');
                })
              }
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
/** Ficha de dos columnas: el dato a la derecha, alineado, fácil de recorrer con la vista. */
function Info({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const { s, C } = useUI();
  return (
    <View
      style={[
        s.row,
        {
          gap: 12,
          paddingVertical: 9,
          alignItems: 'flex-start',
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: C.hairline,
        },
      ]}
    >
      <Text style={[s.muted, { width: 130 }]}>{label}</Text>
      <Text style={[s.body, s.grow, { fontFamily: fonts.medium }]}>{value}</Text>
    </View>
  );
}

/** Acceso al historial del cliente, con el dato que importa a la vista (cuántos alquileres y si debe). */
function ClientLink({ obra }: { obra: ObraCard }) {
  const { C, s } = useUI();
  const { state } = useInventory();
  const list = alquileresDelCliente(state, obra);
  const r = resumenCliente(list);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Historial de ${obra.clienteNombre}`}
      onPress={() => router.push(`/cliente?id=${obra.id}`)}
      style={({ pressed }) => [s.card, s.row, { gap: 12, backgroundColor: pressed ? C.panel2 : C.panel }]}
    >
      <History size={22} color={C.accent} />
      <View style={s.grow}>
        <Text style={[s.body, { fontFamily: fonts.semibold }]}>Historial del cliente</Text>
        <Text style={s.muted}>
          {r.total} {r.total === 1 ? 'alquiler' : 'alquileres'}
          {r.faltantes ? ` · ${r.faltantes} faltantes` : ''}
          {r.debe > 0 ? ` · debe ${pesos(r.debe)}` : ''}
        </Text>
      </View>
      <ChevronRight size={20} color={C.muted} />
    </Pressable>
  );
}
