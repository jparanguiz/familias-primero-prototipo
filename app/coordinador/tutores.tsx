import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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

  const handleCreate = () => {
    if (!orgId || !active) return;
    if (!isValidEmail(email)) return setMsg({ tone: 'error', text: 'Ingresa un correo válido.' });
    if (!zoneForNew || !myZones.includes(zoneForNew) || lockedZone(zoneForNew)) {
      return setMsg({ tone: 'error', text: 'Elige una de tus zonas que aún no haya iniciado.' });
    }
    const res = inviteUser(orgId, email.trim(), 'tutor');
    if ('error' in res) return setMsg({ tone: 'error', text: res.error });
    assignStaff(active.id, res.id, zoneForNew);
    setMsg({ tone: 'success', text: `Tutor habilitado y asignado a ${getZone(zoneForNew)?.name}. Crea su cuenta en su primer ingreso.` });
    setEmail('');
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

      {myZones.map((zoneId) => {
        const locked = lockedZone(zoneId);
        const assignment = active ? getZoneAssignment(active.id, zoneId) : undefined;
        const assigned = assignedTo(zoneId);
        const candidates = tutors.filter((t) => !assigned.some((a) => a.id === t.id));
        return (
          <View key={zoneId} style={styles.card}>
            <Text style={styles.zoneName}>{getZone(zoneId)?.name ?? zoneId}</Text>
            <Text style={styles.meta}>
              {assignment ? `Inicia el ${formatDate(assignment.startDate)}` : 'Sin fechas'}
              {locked ? ' · ya inició: asignación bloqueada' : ''}
            </Text>
            {assigned.length === 0 ? (
              <Text style={styles.empty}>Sin tutores asignados.</Text>
            ) : (
              assigned.map((t) => (
                <View key={t.id} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tName}>{t.name || t.email}</Text>
                    <Text style={styles.meta}>{t.email}{t.status === 'invitado' ? ' · invitado' : ''}</Text>
                  </View>
                  {locked ? (
                    <Text style={styles.lock}>🔒</Text>
                  ) : (
                    <Pressable onPress={() => active && unassignStaff(active.id, t.id, zoneId)} accessibilityRole="button">
                      <Text style={styles.remove}>Quitar</Text>
                    </Pressable>
                  )}
                </View>
              ))
            )}
            {!locked && candidates.length > 0 ? (
              <View style={{ marginTop: spacing.sm }}>
                <Select
                  label="Asignar un tutor existente"
                  placeholder="Elige un tutor"
                  value={null}
                  onChange={(id) => active && assignStaff(active.id, id, zoneId)}
                  options={candidates.map((t) => ({ value: t.id, label: t.name || t.email, sublabel: t.name ? t.email : undefined }))}
                />
              </View>
            ) : null}
          </View>
        );
      })}

      <Text style={styles.sectionLabel}>Crear un tutor</Text>
      {openZones.length === 0 ? (
        <Banner tone="neutral" text="No hay zonas a tu cargo donde la versión aún no haya iniciado." />
      ) : (
        <>
          {msg ? <Banner tone={msg.tone} text={msg.text} /> : null}
          <Field label="Correo del tutor" value={email} onChangeText={setEmail} placeholder="tutor@organizacion.cl" keyboardType="email-address" autoCapitalize="none" />
          <Select
            label="Zona"
            placeholder="Elige una zona"
            value={zoneForNew}
            onChange={setZoneForNew}
            options={openZones.map((z) => ({ value: z, label: getZone(z)?.name ?? z }))}
          />
          <Button label="Habilitar y asignar tutor" onPress={handleCreate} disabled={!isValidEmail(email) || !zoneForNew} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, padding: spacing.lg, marginTop: spacing.md },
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
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
});
