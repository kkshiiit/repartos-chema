import { FeedbackSettings } from '../src/components/FeedbackSettings';
import { RetirementReminderSettings } from '../src/components/RetirementReminderSettings';
import { DepotSettings } from '../src/components/DepotSettings';
import { LocalBackupActions } from '../src/components/LocalBackupActions';
import { BackupImport } from '../src/components/BackupImport';
import { ToolGroup, ToolRow } from '../src/components/ToolsLayout';
import { userError } from '../src/services/errors';
import { openLink } from '../src/services/links';
import { useTheme } from '../src/context/ThemeContext';
import React, { useEffect, useState } from 'react';
import { View, Text, Share, Pressable, Switch } from 'react-native';
import {
  ArchiveRestore,
  Camera,
  ChartColumn,
  Bell,
  ClipboardList,
  FileSpreadsheet,
  Truck,
  BookOpen,
  FileDown,
  KeyRound,
  Layers,
  MapPin,
  Moon,
  Share2,
  ShieldCheck,
  SunMedium,
  SmartphoneNfc,
  UserRoundCog,
  UsersRound,
  X,
} from 'lucide-react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useAuth } from '../src/context/AuthContext';
import { useInventory } from '../src/context/InventoryContext';
import {
  Button,
  ConfirmButton,
  Field,
  Notice,
  Screen,
  Sheet,
  StepTitle,
  useUI,
  usePanelChanges,
  initials,
} from '../src/components/ui';
import { loadDepot } from '../src/services/depotSettings';
import { DEFAULT_DEPOT } from '../src/utils/trip';
import { fonts } from '../src/theme/tokens';
import { ResponsableCard } from '../src/components/ResponsableCard';
import { usePin } from '../src/context/PinContext';
import { api } from '../src/sync/api';
import { ajustesDe } from '../src/domain/extras';

type Panel = 'feedback' | 'responsables' | 'copies' | 'depot' | 'members' | 'rotate' | 'privacy';
/** Política completa, pública (Google Play pide poder abrirla desde la app). */
const PRIVACY_URL = 'https://github.com/kkshiiit/repartos-chema/blob/main/docs/PRIVACIDAD.md';
const titles: Record<Panel, string> = {
  feedback: 'Avisos y sonidos',
  responsables: 'Responsables de reparto',
  copies: 'Exportar e importar',
  depot: 'Depósito',
  members: 'Personas del equipo',
  rotate: 'Cambiar el código del equipo',
  privacy: 'Privacidad',
};

function ResponsibleEditor({
  names,
  setNames,
  busy,
  save,
}: {
  names: string;
  setNames: (value: string) => void;
  busy: boolean;
  save: () => Promise<boolean>;
}) {
  const panel = usePanelChanges();
  return (
    <>
      <Text style={{ fontSize: 15 }}>
        Son los nombres que aparecen al confirmar una entrega o un retiro (fleteros, ayudantes).
      </Text>
      <Field
        label="Un nombre por línea"
        value={names}
        onChangeText={setNames}
        multiline
        style={{ minHeight: 160, textAlignVertical: 'top' }}
      />
      <Button
        loading={busy}
        label="Guardar responsables"
        onPress={async () => {
          if (await save()) panel.resetDirty();
        }}
      />
    </>
  );
}

function ThemeOption({
  label,
  detail,
  icon: Icon,
  selected,
  onPress,
}: {
  label: string;
  detail: string;
  icon: React.ComponentType<{ size: number; color: string }>;
  selected: boolean;
  onPress: () => void;
}) {
  const { C } = useUI();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${label}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 96,
        minHeight: 96,
        borderRadius: 16,
        borderWidth: selected ? 2.5 : 1,
        borderColor: selected ? C.accent : C.hairline,
        backgroundColor: pressed || selected ? C.selection : C.panel,
        padding: 12,
        gap: 6,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Icon size={26} color={selected ? C.accent : C.text} />
      <Text style={{ color: C.text, fontFamily: fonts.semibold, fontSize: 15, fontWeight: '700' }}>
        {label}
      </Text>
      <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center' }}>{detail}</Text>
    </Pressable>
  );
}

export default function Configuracion() {
  return <SettingsScreen />;
}
/** Ajustes. En la pestaña «Más» se muestra sin flecha de volver y con la Auditoría arriba. */
export function SettingsScreen({ tab = false }: { tab?: boolean }) {
  const { C, s } = useUI();
  const theme = useTheme();
  const {
    user,
    session,
    members,
    refreshMembers,
    removeMember,
    switchUser,
    leaveTeam,
    rotateCode,
  } = useAuth();
  const { state, dispatch, note, retry } = useInventory();
  const { withPin } = usePin();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [depot, setDepot] = useState(DEFAULT_DEPOT);
  const [names, setNames] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  useEffect(() => {
    void loadDepot()
      .then(setDepot)
      .catch(() => undefined);
  }, [panel]);
  useEffect(() => {
    refreshMembers().catch(() => undefined);
  }, [refreshMembers]);
  const open = (value: Panel) => {
    setError('');
    setSuccess('');
    setPanel(value);
  };
  const run = async (f: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await f();
      setError('');
      setSuccess('Guardado.');
      return true;
    } catch (e) {
      setError(userError(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const close = () => {
    setPanel(null);
    setNames(null);
  };
  const shareCode = () =>
    Share.share({
      message: `Sumate al equipo "${session?.teamName}" en Chema Andamios.\n\n1. Instalá la app.\n2. Tocá "Unirme a un equipo".\n3. Escribí este código: ${session?.code}\n4. Ingresá con tu nombre.`,
    })
      .then(() => undefined)
      .catch(() => undefined);
  const version = Constants.expoConfig?.version || '1.0.0';
  return (
    <Screen title={tab ? 'Más' : 'Ajustes'} back={!tab}>
      {/* Quién está usando este teléfono: lo primero que hay que confirmar. */}
      <View style={[s.row, { gap: 14, paddingVertical: 4 }]}>
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: C.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: C.onPrimary, fontSize: 24, fontFamily: fonts.display }}>
            {initials(user?.nombre)}
          </Text>
        </View>
        <View style={s.grow}>
          <Text style={s.h2}>{user?.nombre}</Text>
          <Text style={s.muted}>
            {session?.teamName} · todo queda en la Auditoría con tu nombre
          </Text>
        </View>
      </View>

      <ToolGroup title="Registro">
        <ToolRow
          label="Resumen de la semana"
          detail="Qué salió, qué volvió, cobros y quién debe"
          icon={ChartColumn}
          onPress={() => router.push('/resumen')}
        />
        <ToolRow
          label="Auditoría"
          detail="Quién hizo cada cambio y cuándo"
          icon={ClipboardList}
          onPress={() => router.push('/historial')}
        />
        <ToolRow
          label="Copias y volver atrás"
          detail="Copia semanal automática"
          icon={ArchiveRestore}
          onPress={() => router.push('/copias')}
          last
        />
      </ToolGroup>

      <ToolGroup title="Trabajo">
        <ToolRow
          label="Combos de carga"
          detail="Cargas armadas para elegir rápido"
          icon={Layers}
          onPress={() => router.push('/combos')}
        />
        <ToolRow
          label="Responsables de reparto"
          value={String(state.responsables.length)}
          icon={Truck}
          onPress={() => open('responsables')}
        />
        <ToolRow
          label="Dirección del depósito"
          detail={depot.direccion}
          icon={MapPin}
          onPress={() => open('depot')}
        />
        <ToolRow
          label="Planillas Word y Excel"
          detail="Remitos y reportes"
          icon={FileSpreadsheet}
          onPress={() => router.push('/exportar')}
        />
        <ToolRow label="Avisos y sonidos" icon={Bell} onPress={() => open('feedback')} />
        <PhotoRule />
      </ToolGroup>

      <ToolGroup title="Equipo">
        <ToolRow
          label="Compartir código del equipo"
          detail={session?.code}
          icon={Share2}
          onPress={shareCode}
        />
        <ToolRow
          label="Personas del equipo"
          value={String(members.length)}
          icon={UsersRound}
          onPress={() => open('members')}
        />
        <ResponsableCard />
        <ToolRow
          label="Cambiar código"
          detail="Si llegó a alguien que no debía tenerlo"
          icon={KeyRound}
          onPress={() => open('rotate')}
        />
        <ToolRow
          label="Cambiar de persona"
          detail="Para usar este teléfono con otro nombre"
          icon={UserRoundCog}
          onPress={switchUser}
          last
        />
      </ToolGroup>

      <View style={{ gap: 8 }}>
        <Text
          accessibilityRole="header"
          style={{ color: C.muted, fontFamily: fonts.semibold, fontSize: 15, paddingLeft: 4 }}
        >
          Apariencia
        </Text>
        <View accessibilityRole="radiogroup" style={[s.row, { gap: 8, alignItems: 'stretch' }]}>
          <ThemeOption
            label="Sol"
            detail="Para la calle"
            icon={SunMedium}
            selected={theme.preference === 'light'}
            onPress={() => theme.setPreference('light')}
          />
          <ThemeOption
            label="Noche"
            detail="No encandila"
            icon={Moon}
            selected={theme.preference === 'dark'}
            onPress={() => theme.setPreference('dark')}
          />
          <ThemeOption
            label="Auto"
            detail="Como el teléfono"
            icon={SmartphoneNfc}
            selected={theme.preference === 'system'}
            onPress={() => theme.setPreference('system')}
          />
        </View>
        {theme.error ? <Notice text={theme.error} tone="error" /> : null}
      </View>

      <ToolGroup title="Datos">
        <ToolRow
          label="Exportar e importar copia"
          detail="Todo en un archivo JSON"
          icon={FileDown}
          onPress={() => open('copies')}
          last
        />
      </ToolGroup>

      <ToolGroup title="Ayuda">
        <ToolRow
          label="Guía de uso"
          detail="Cada parte de la app, explicada"
          icon={BookOpen}
          onPress={() => router.push('/guia')}
        />
        <ToolRow
          label="Privacidad"
          detail="Qué datos guarda la app y cómo borrarlos"
          icon={ShieldCheck}
          onPress={() => open('privacy')}
          last
        />
      </ToolGroup>

      <ConfirmButton
        label="Salir del equipo en este teléfono"
        variant="secondary"
        title="Salir del equipo"
        confirmLabel="Salir del equipo"
        description="Este teléfono deja de ver los datos del equipo. Los datos no se borran: siguen en los demás teléfonos y podés volver a entrar con el código."
        onConfirm={leaveTeam}
      />
      <Text style={[s.muted, { textAlign: 'center', fontSize: 13 }]}>Chema Andamios {version}</Text>

      <Sheet
        visible={panel !== null}
        title={panel ? titles[panel] : 'Ajustes'}
        onClose={close}
        busy={busy}
        protectChanges={panel === 'depot' || panel === 'responsables' || panel === 'feedback'}
        hasChanges={
          panel === 'responsables' && names !== null && names !== state.responsables.join('\n')
        }
      >
        {panel === 'rotate' ? (
          <>
            <Text style={s.body}>
              Se genera un código nuevo y el anterior deja de funcionar al instante. Los demás
              teléfonos van a tener que entrar de nuevo con el código nuevo (no pierden nada).
              Después compartí el código nuevo.
            </Text>
            <Button
              label="Cambiar código"
              variant="danger"
              loading={busy}
              onPress={() =>
                run(() =>
                  withPin(
                    'Cambiar el código saca del equipo a todos los teléfonos hasta que usen el nuevo.',
                    async (pin) => {
                      await api.pinVerify(session!.code, pin);
                      await note?.('Cambió el código del equipo');
                      await retry();
                      await rotateCode(pin);
                    },
                  ),
                ).then((ok) => {
                  if (ok) close();
                })
              }
            />
          </>
        ) : null}
        {panel === 'members' ? (
          <>
            {members.map((m) => (
              <View
                key={m.id}
                style={[s.row, { minHeight: 56, borderBottomWidth: 1, borderColor: C.hairline }]}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: C.panel2,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: C.text, fontFamily: fonts.semibold }}>
                    {initials(m.name)}
                  </Text>
                </View>
                <View style={s.grow}>
                  <Text style={s.body}>
                    {m.name}
                    {m.id === user?.uid ? ' (vos)' : ''}
                  </Text>
                  {m.lastSeen ? (
                    <Text style={s.muted}>
                      Última actividad{' '}
                      {new Date(m.lastSeen).toLocaleString('es-AR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </Text>
                  ) : null}
                </View>
                {m.id !== user?.uid ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar a ${m.name} de la lista`}
                    onPress={() =>
                      void run(() =>
                        withPin(`Sacar a ${m.name} de la lista del equipo.`, (pin) =>
                          removeMember(m.id, pin),
                        ),
                      )
                    }
                    style={{
                      minWidth: 48,
                      minHeight: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={20} color={C.danger} />
                  </Pressable>
                ) : null}
              </View>
            ))}
            <Text style={s.muted}>
              Quitar a alguien solo lo saca de la lista de nombres. Su historial queda en la
              Auditoría.
            </Text>
            <Button label="Invitar con el código" icon={Share2} onPress={shareCode} />
          </>
        ) : null}
        {panel === 'feedback' ? (
          <>
            <RetirementReminderSettings />
            <FeedbackSettings showError={false} />
          </>
        ) : null}
        {panel === 'depot' ? <DepotSettings /> : null}
        {panel === 'responsables' ? (
          <ResponsibleEditor
            names={names ?? state.responsables.join('\n')}
            setNames={setNames}
            busy={busy}
            save={async () => {
              const ok = await run(() =>
                dispatch({
                  type: 'RESPONSABLES',
                  nombres: (names ?? state.responsables.join('\n'))
                    .split('\n')
                    .map((n) => n.trim())
                    .filter(Boolean),
                }),
              );
              if (ok) setNames(null);
              return ok;
            }}
          />
        ) : null}
        {panel === 'privacy' ? (
          <>
            <Text style={s.body}>
              Los datos del equipo (personas, clientes, alquileres, materiales, cobros y fotos) se
              guardan en el servidor del equipo y solo los ven los teléfonos con el código.
            </Text>
            <Text style={s.body}>
              La ubicación de una obra se guarda solo si alguien la carga: con «Usar mi GPS», un
              link de Google Maps o coordenadas. La del viaje del día queda en este teléfono. Las
              fotos se guardan sin los datos ocultos de ubicación.
            </Text>
            <Text style={s.body}>
              No hay publicidad, estadísticas ni rastreadores, y no se venden datos.
            </Text>
            <Text style={s.body}>
              Salir del equipo desvincula este teléfono, pero no borra los datos. Para borrar todo
              el equipo, el responsable lo pide por correo, como explica la política.
            </Text>
            <Button
              label="Ver la política completa"
              variant="secondary"
              onPress={() => openLink(PRIVACY_URL).catch((e) => setError(userError(e)))}
            />
          </>
        ) : null}
        {panel === 'copies' ? (
          <>
            <Notice text="Exportar guarda TODO (alquileres, depósito, combos, auditoría y fotos) en un archivo JSON. Importar reemplaza los datos del equipo por los del archivo, en todos los teléfonos, y queda registrado en la Auditoría." />
            <StepTitle
              title="Exportar"
              hint="Guarda un archivo con todo, para tener afuera del teléfono."
            />
            <LocalBackupActions part="safe" />
            <StepTitle
              title="Importar"
              hint="Reemplaza los datos del equipo por los del archivo."
            />
            <BackupImport />
            <View style={s.divider} />
            <StepTitle
              title="Empezar de cero"
              hint="Deja el inventario vacío. Antes se guarda una copia para poder volver."
            />
            <LocalBackupActions part="danger" />
          </>
        ) : null}
        {error ? <Notice text={error} tone="error" /> : null}
        {success ? <Notice text={success} tone="success" /> : null}
      </Sheet>
    </Screen>
  );
}

/** Regla del equipo: pedir una foto de lo entregado antes de confirmar la entrega (prueba ante reclamos). */
function PhotoRule() {
  const { C, s } = useUI();
  const { state, record } = useInventory();
  const on = !!ajustesDe(state).fotoEntrega;
  const [busy, setBusy] = useState(false);
  const cambiar = async (value: boolean) => {
    setBusy(true);
    try {
      await record?.(
        value
          ? 'Activó «pedir foto al entregar» para el equipo'
          : 'Desactivó «pedir foto al entregar»',
        { kind: 'AJUSTE', fotoEntrega: value },
      );
    } finally {
      setBusy(false);
    }
  };
  // Ley de Fitts: se toca toda la fila, no solo el interruptor chiquito.
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Pedir foto al entregar"
      accessibilityState={{ checked: on, disabled: busy || !record }}
      disabled={busy || !record}
      onPress={() => void cambiar(!on)}
      style={[s.row, { gap: 12, minHeight: 64, paddingVertical: 12 }]}
    >
      <Camera size={22} color={C.accent} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.body, { fontFamily: fonts.medium }]}>Pedir foto al entregar</Text>
        <Text style={s.muted}>
          Para todo el equipo. Prueba de cómo quedó el material ante un reclamo.
        </Text>
      </View>
      {/* El interruptor solo muestra el estado: el toque lo maneja la fila, así un toque cambia una sola vez. */}
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Switch
          value={on}
          disabled={busy || !record}
          trackColor={{ false: C.line, true: C.primary }}
        />
      </View>
    </Pressable>
  );
}
