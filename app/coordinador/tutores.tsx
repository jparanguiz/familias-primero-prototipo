import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Banner } from '@/components/Banner';
import { Select } from '@/components/Select';
import { VersionPicker, useActiveVersion } from '@/components/VersionPicker';
import { useAppStore } from '@/store/AppStore';
import { useActiveOrgId, useVisibleZoneIds } from '@/store/useScope';
import { isValidEmail } from '@/domain/auth';
import { versionLabel } from '@/domain/retention';
import { isTramoStarted, tramoLabel } from '@/domain/tramos';
import { Tramo } from '@/domain/types';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

/**
 * El coordinador crea tutores y los asigna a sus zonas, por tramo.
 * Cada tramo se bloquea por separado: una vez que inicia, solo un administrador
 * o superusuario puede cambiar sus tutores (en "Usuarios del equipo").
 */
export default function CoordinadorTutores() {
  const {
    inviteUser, usersInOrg, getZone, tramosOf, staffAssignments,
    assignStaff, unassignStaff, copyStaffFromPreviousTramo,
  } = useAppStore();
  const orgId = useActiveOrgId();
  const { active } = useActiveVersion();
  const myZones = useVisibleZoneIds(active?.id ?? null);
  const tutors = (orgId ? usersInOrg(orgId) : []).filter((u) => u.role === 'tutor');

  const [showCreate, setShowCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [tramoForNew, setTramoForNew] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const tramosOfZone = (zoneId: string): Tramo[] => (active ? tramosOf(active.id, zoneId) : []);
  const assignedTo = (tramoId: string) =>
    staffAssignments
      .filter((a) => a.tramoId === tramoId)
      .map((a) => tutors.find((t) => t.id === a.userId))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

  // Tramos de mis zonas que aún no inician (los únicos donde puedo asignar).
  const openTramos = myZones.flatMap((z) => tramosOfZone(z)).filter((t) => !isTramoStarted(t));
  const tramoOption = (t: Tramo) => ({
    value: t.id,
    label: getZone(t.zoneId)?.name ?? t.zoneId,
    sublabel: tramoLabel(t),
  });

  /** Invita (o suma a la organización) al tutor y lo asigna al tramo. `error` ≠ null si algo falló. */
  const createAndAssign = (tramoId: string, mail: string): { error: string | null; existing: boolean } => {
    const t = openTramos.find((x) => x.id === tramoId);
    if (!orgId || !t) return { error: 'Elige un tramo de tus zonas que aún no haya iniciado.', existing: false };
    if (!isValidEmail(mail)) return { error: 'Ingresa un correo válido.', existing: false };
    const res = inviteUser(orgId, mail.trim(), 'tutor');
    if ('error' in res) return { error: res.error, existing: false };
    const assigned = assignStaff(t.id, res.id);
    // Choque de horario con otra zona del tutor (en cualquiera de sus organizaciones): no se asigna.
    if ('error' in assigned) return { error: `${assigned.error} La invitación quedó enviada, sin asignación.`, existing: Boolean(res.existing) };
    return { error: null, existing: Boolean(res.existing) };
  };

  const openCreate = (tramoId: string | null) => {
    setMsg(null);
    setEmail('');
    setTramoForNew(tramoId ?? (openTramos.length === 1 ? openTramos[0].id : null));
    setShowCreate(true);
  };
  const closeCreate = () => {
    setShowCreate(false);
    setMsg((m) => (m?.tone === 'error' ? null : m));
  };
  const handleCreate = () => {
    if (!tramoForNew) return setMsg({ tone: 'error', text: 'Elige una zona y tramo que aún no haya iniciado.' });
    const { error: err, existing: existingAccount } = createAndAssign(tramoForNew, email);
    if (err) return setMsg({ tone: 'error', text: err });
    const t = openTramos.find((x) => x.id === tramoForNew)!;
    setMsg({
      tone: 'success',
      text: `${existingAccount ? `Este correo ya tiene cuenta: se agregó a tu organización (${email.trim()})` : `Invitación enviada a ${email.trim()}`} y tutor asignado a ${getZone(t.zoneId)?.name} (${tramoLabel(t)}). Completa su registro en su primer ingreso.`,
    });
    setEmail('');
    setShowCreate(false);
  };

  return (
    <Screen>
      <ScreenHeader showBack backLabel="Inicio" title="Tutores de mis zonas" subtitle={active ? versionLabel(active) : ''} />
      <VersionPicker />
      <Banner
        tone="info"
        text="Puedes crear y asignar tutores en cada tramo mientras no haya iniciado. Después, solo un administrador puede cambiarlo."
      />
      {myZones.length === 0 ? <Banner tone="warning" text="No tienes zonas a cargo en esta versión." /> : null}

      {myZones.length > 0 ? (
        <>
          <View style={{ marginTop: spacing.lg }}>
            <Button label="Crear tutor" onPress={() => openCreate(null)} disabled={openTramos.length === 0} />
          </View>
          {openTramos.length === 0 ? (
            <Banner tone="neutral" text="No hay tramos de tus zonas que aún no hayan iniciado." />
          ) : null}
          {msg && !showCreate ? <Banner tone={msg.tone} text={msg.text} /> : null}
          <Text style={styles.sectionLabel}>Zonas y tutores</Text>
        </>
      ) : null}

      {myZones.map((zoneId) => (
        <ZoneCard
          key={zoneId}
          name={getZone(zoneId)?.name ?? zoneId}
          tramos={tramosOfZone(zoneId)}
          tutors={tutors}
          assignedTo={assignedTo}
          defaultOpen={myZones.length === 1}
          onAssign={(tramoId, userId) => {
            const res = assignStaff(tramoId, userId);
            setMsg('error' in res ? { tone: 'error', text: res.error } : null);
          }}
          onRemove={(tramoId, userId) => unassignStaff(tramoId, userId)}
          onRequestCreate={openCreate}
          onCopy={(tramoId) => {
            const { copied, blocked } = copyStaffFromPreviousTramo(tramoId);
            const base = copied > 0 ? `Se copiaron ${copied} tutor${copied === 1 ? '' : 'es'} del tramo anterior.` : 'No hay tutores nuevos para copiar del tramo anterior.';
            const skipped = blocked.length > 0 ? ` No se copió a ${blocked.join(', ')} por choque de horario.` : '';
            setMsg({ tone: copied > 0 && blocked.length === 0 ? 'success' : 'error', text: base + skipped });
          }}
        />
      ))}

      <Modal visible={showCreate} animationType="slide" onRequestClose={closeCreate}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Crear tutor</Text>
            <Pressable onPress={closeCreate} hitSlop={10} accessibilityRole="button">
              <Text style={styles.modalClose}>Cerrar</Text>
            </Pressable>
          </View>
          <View style={styles.modalBody}>
            {msg && msg.tone === 'error' ? <Banner tone="error" text={msg.text} /> : null}
            <Field label="Correo del tutor" value={email} onChangeText={setEmail} placeholder="tutor@organizacion.cl" keyboardType="email-address" autoCapitalize="none" />
            <Select
              label="Zona y tramo"
              placeholder="Elige una zona y tramo"
              value={tramoForNew}
              onChange={setTramoForNew}
              options={openTramos.map(tramoOption)}
            />
            <Button label="Enviar invitación" onPress={handleCreate} disabled={!isValidEmail(email) || !tramoForNew} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const NEW = '__new__';
type TutorUser = { id: string; name: string; email: string; status?: string };

function ZoneCard({
  name,
  tramos,
  tutors,
  assignedTo,
  defaultOpen,
  onAssign,
  onRemove,
  onRequestCreate,
  onCopy,
}: {
  name: string;
  tramos: Tramo[];
  tutors: TutorUser[];
  assignedTo: (tramoId: string) => TutorUser[];
  defaultOpen: boolean;
  onAssign: (tramoId: string, userId: string) => void;
  onRemove: (tramoId: string, userId: string) => void;
  onRequestCreate: (tramoId: string) => void;
  onCopy: (tramoId: string) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const uniqueTutors = new Set(tramos.flatMap((t) => assignedTo(t.id).map((u) => u.id))).size;

  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.head} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.zoneName}>{name}</Text>
          <Text style={styles.meta}>
            {tramos.length} {tramos.length === 1 ? 'tramo' : 'tramos'} · {uniqueTutors} {uniqueTutors === 1 ? 'tutor' : 'tutores'}
          </Text>
        </View>
        <Text style={styles.chev}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>

      {open
        ? tramos.map((t) => {
            const locked = isTramoStarted(t);
            const assigned = assignedTo(t.id);
            const candidates = tutors.filter((u) => !assigned.some((a) => a.id === u.id));
            return (
              <View key={t.id} style={styles.tramo}>
                <Text style={styles.tramoTitle}>
                  {tramoLabel(t)}{locked ? ' · bloqueado 🔒' : ''}
                </Text>
                {assigned.length === 0 ? (
                  <Text style={styles.empty}>Sin tutores asignados.</Text>
                ) : (
                  assigned.map((u) => (
                    <View key={u.id} style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.tName}>{u.name || u.email}</Text>
                        {u.status === 'invitado' || !u.name ? <Text style={styles.meta}>Invitación pendiente</Text> : null}
                      </View>
                      {locked ? (
                        <Text style={styles.lock}>🔒</Text>
                      ) : (
                        <Pressable onPress={() => onRemove(t.id, u.id)} accessibilityRole="button">
                          <Text style={styles.remove}>Quitar</Text>
                        </Pressable>
                      )}
                    </View>
                  ))
                )}
                {locked ? (
                  <Text style={styles.empty}>Este tramo ya inició. Solo un administrador puede cambiar sus tutores.</Text>
                ) : (
                  <View style={{ marginTop: spacing.sm }}>
                    <Select
                      label="Asignar tutor"
                      placeholder="Elige un tutor o crea uno nuevo"
                      value={null}
                      onChange={(id) => {
                        if (id === NEW) onRequestCreate(t.id);
                        else onAssign(t.id, id);
                      }}
                      options={[
                        { value: NEW, label: '+ Crear tutor nuevo', sublabel: 'Abre el formulario con este tramo' },
                        ...candidates.map((u) => ({ value: u.id, label: u.name || u.email, sublabel: u.name ? undefined : 'Invitación pendiente' })),
                      ]}
                    />
                    {tramos.length > 1 ? (
                      <Pressable onPress={() => onCopy(t.id)} accessibilityRole="button">
                        <Text style={styles.copy}>Copiar tutores del tramo anterior</Text>
                      </Pressable>
                    ) : null}
                  </View>
                )}
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, padding: spacing.lg, marginTop: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center' },
  chev: { fontSize: 16, color: colors.textSecondary, marginLeft: spacing.sm },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.md, backgroundColor: colors.primaryBg },
  modalTitle: { fontFamily: fonts.semibold, fontSize: fontSize.subtitle, color: colors.textPrimary },
  modalClose: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.primaryDark },
  modalBody: { padding: spacing.xl },
  tramo: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  tramoTitle: { fontFamily: fonts.medium, fontSize: fontSize.small, color: colors.primaryDark },
  copy: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.primaryDark, paddingTop: spacing.sm },
  newBox: { marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md },
  cancel: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.textSecondary, textAlign: 'center', paddingTop: spacing.sm },
  zoneName: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  empty: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.sm, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  tName: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.textPrimary },
  remove: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.red, paddingHorizontal: spacing.sm },
  lock: { fontSize: 14, paddingHorizontal: spacing.sm },
  sectionLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
});
