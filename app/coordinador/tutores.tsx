import React, { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Banner } from '@/components/Banner';
import { Select } from '@/components/Select';
import { Pressable } from 'react-native';
import { VersionPicker, useActiveVersion } from '@/components/VersionPicker';
import { useAppStore } from '@/store/AppStore';
import { useActiveOrgId, useVisibleZoneIds } from '@/store/useScope';
import { isValidEmail } from '@/domain/auth';
import { formatDate } from '@/domain/format';
import { isZoneStarted, versionLabel } from '@/domain/retention';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

/**
 * El coordinador crea tutores y los asigna a sus zonas en una versión.
 * Una vez que la versión inicia en la zona, la asignación queda bloqueada:
 * solo un administrador o superusuario puede cambiarla (en "Usuarios del equipo").
 */
export default function CoordinadorTutores() {
  const { inviteUser, usersInOrg, getZone, getZoneAssignment, staffAssignments, assignStaff, unassignStaff } = useAppStore();
  const orgId = useActiveOrgId();
  const { active } = useActiveVersion();
  const myZones = useVisibleZoneIds(active?.id ?? null);
  const tutors = (orgId ? usersInOrg(orgId) : []).filter((u) => u.role === 'tutor');

  const [showCreate, setShowCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [zoneForNew, setZoneForNew] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const assignedTo = (zoneId: string) =>
    active
      ? staffAssignments
          .filter((a) => a.versionId === active.id && a.zoneId === zoneId)
          .map((a) => tutors.find((t) => t.id === a.userId))
          .filter((t): t is NonNullable<typeof t> => Boolean(t))
      : [];

  const lockedZone = (zoneId: string) => (active ? isZoneStarted(getZoneAssignment(active.id, zoneId)) : true);
  // Zonas donde aún se puede asignar (la versión no ha iniciado).
  const openZones = myZones.filter((z) => !lockedZone(z));

  const createAndAssign = (zoneId: string, mail: string): string | null => {
    if (!orgId || !active) return 'No hay versión activa.';
    if (!isValidEmail(mail)) return 'Ingresa un correo válido.';
    if (!myZones.includes(zoneId) || lockedZone(zoneId)) return 'La versión ya inició en esta zona.';
    const res = inviteUser(orgId, mail.trim(), 'tutor');
    if ('error' in res) return res.error;
    assignStaff(active.id, res.id, zoneId);
    return null;
  };

  const openCreate = (zoneId: string | null) => {
    setMsg(null);
    setEmail('');
    setZoneForNew(zoneId);
    setShowCreate(true);
  };
  const closeCreate = () => {
    setShowCreate(false);
    setMsg((m) => (m?.tone === 'error' ? null : m));
  };

  const handleCreate = () => {
    if (!zoneForNew) return setMsg({ tone: 'error', text: 'Elige una de tus zonas que aún no haya iniciado.' });
    const err = createAndAssign(zoneForNew, email);
    if (err) return setMsg({ tone: 'error', text: err });
    setMsg({ tone: 'success', text: `Invitación enviada a ${email.trim()} y tutor asignado a ${getZone(zoneForNew)?.name}. Completa su registro en su primer ingreso.` });
    setEmail('');
    setShowCreate(false);
  };

  return (
    <Screen>
      <ScreenHeader showBack backLabel="Inicio" title="Tutores de mis zonas" subtitle={active ? versionLabel(active) : ''} />
      <VersionPicker />
      <Banner
        tone="info"
        text="Puedes crear y asignar tutores mientras la versión no haya iniciado en la zona. Después, solo un administrador puede cambiarlo."
      />
      {myZones.length === 0 ? <Banner tone="warning" text="No tienes zonas a cargo en esta versión." /> : null}

      {myZones.length > 0 ? (
        <>
          <View style={{ marginTop: spacing.lg }}>
            <Button label="Crear tutor" onPress={() => openCreate(null)} disabled={openZones.length === 0} />
          </View>
          {openZones.length === 0 ? (
            <Banner tone="neutral" text="No hay zonas a tu cargo donde la versión aún no haya iniciado." />
          ) : null}
          {msg && !showCreate ? <Banner tone={msg.tone} text={msg.text} /> : null}

          <Text style={styles.sectionLabel}>Zonas y tutores</Text>
        </>
      ) : null}

      {myZones.map((zoneId) => {
        const assignment = active ? getZoneAssignment(active.id, zoneId) : undefined;
        const assigned = assignedTo(zoneId);
        return (
          <ZoneCard
            key={zoneId}
            name={getZone(zoneId)?.name ?? zoneId}
            startText={assignment ? `Inicia el ${formatDate(assignment.startDate)}` : 'Sin fechas'}
            locked={lockedZone(zoneId)}
            assigned={assigned}
            candidates={tutors.filter((t) => !assigned.some((a) => a.id === t.id))}
            defaultOpen={myZones.length === 1}
            onAssign={(id) => active && assignStaff(active.id, id, zoneId)}
            onRemove={(id) => active && unassignStaff(active.id, id, zoneId)}
            onRequestCreate={() => openCreate(zoneId)}
          />
        );
      })}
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
              label="Zona"
              placeholder="Elige una zona"
              value={zoneForNew}
              onChange={setZoneForNew}
              options={openZones.map((z) => ({ value: z, label: getZone(z)?.name ?? z }))}
            />
            <Button label="Enviar invitación" onPress={handleCreate} disabled={!isValidEmail(email) || !zoneForNew} />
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
  startText,
  locked,
  assigned,
  candidates,
  defaultOpen,
  onAssign,
  onRemove,
  onRequestCreate,
}: {
  name: string;
  startText: string;
  locked: boolean;
  assigned: TutorUser[];
  candidates: TutorUser[];
  defaultOpen: boolean;
  onAssign: (userId: string) => void;
  onRemove: (userId: string) => void;
  onRequestCreate: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.head} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.zoneName}>{name}</Text>
          <Text style={styles.meta}>
            {startText}{locked ? ' · bloqueada 🔒' : ''}
          </Text>
          <Text style={styles.meta}>{assigned.length} {assigned.length === 1 ? 'tutor' : 'tutores'}</Text>
        </View>
        <Text style={styles.chev}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>

      {open ? (
        <View>
          {assigned.length === 0 ? (
            <Text style={styles.empty}>Sin tutores asignados.</Text>
          ) : (
            assigned.map((t) => (
              <View key={t.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tName}>{t.name || t.email}</Text>
                  {/* Con el registro completo se muestra nombre y apellido; antes, el correo invitado. */}
                  {t.status === 'invitado' || !t.name ? <Text style={styles.meta}>Invitación pendiente</Text> : null}
                </View>
                {locked ? (
                  <Text style={styles.lock}>🔒</Text>
                ) : (
                  <Pressable onPress={() => onRemove(t.id)} accessibilityRole="button">
                    <Text style={styles.remove}>Quitar</Text>
                  </Pressable>
                )}
              </View>
            ))
          )}
          {locked ? (
            <Text style={styles.empty}>La versión ya inició en esta zona. Solo un administrador puede cambiar los tutores.</Text>
          ) : (
            <View style={{ marginTop: spacing.sm }}>
              <Select
                label="Asignar tutor"
                placeholder="Elige un tutor o crea uno nuevo"
                value={null}
                onChange={(id) => {
                  if (id === NEW) onRequestCreate();
                  else onAssign(id);
                }}
                options={[
                  { value: NEW, label: '+ Crear tutor nuevo', sublabel: 'Abre el formulario con esta zona' },
                  ...candidates.map((t) => ({ value: t.id, label: t.name || t.email, sublabel: t.name ? undefined : 'Invitación pendiente' })),
                ]}
              />
            </View>
          )}
        </View>
      ) : null}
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
