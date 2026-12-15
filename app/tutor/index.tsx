import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Pressable } from 'react-native';
import { Screen } from '@/components/Screen';
import { RoleHeader } from '@/components/RoleHeader';
import { VersionPicker, useActiveVersion } from '@/components/VersionPicker';
import { Tile } from '@/components/Tile';
import { Card } from '@/components/Card';
import { Banner } from '@/components/Banner';
import { useAppStore } from '@/store/AppStore';
import { useSession } from '@/store/SessionStore';
import { useVisibleZoneIds } from '@/store/useScope';
import { useOpenTutorSession, useTutorSessionsToday } from '@/store/useTutorSessions';
import { formatDate } from '@/domain/format';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

export default function TutorHome() {
  const router = useRouter();
  const { session } = useSession();
  const { getZone, listStudents, getUser } = useAppStore();
  const { sessions: todaySessions, today } = useTutorSessionsToday();
  const openSession = useOpenTutorSession();
  const manyOrgs = (session?.userId ? getUser(session.userId)?.orgIds.length ?? 0 : 0) > 1;
  const { activeVersionId } = useActiveVersion();
  const myZones = useVisibleZoneIds(activeVersionId);

  const students =
    activeVersionId && myZones.length
      ? listStudents({ versionId: activeVersionId, zoneIds: myZones })
      : [];
  const enrolled = students.filter((s) => s.isEnrolled).length;

  return (
    <Screen>
      <RoleHeader />
      <VersionPicker />

      <Card style={styles.summary}>
        <Text style={styles.zonesTitle}>Mis zonas</Text>
        <Text style={styles.zonesList}>
          {myZones.length ? myZones.map((z) => getZone(z)?.name).filter(Boolean).join(', ') : 'Sin zonas asignadas'}
        </Text>
        <View style={styles.summaryRow}>
          <Summary value={students.length} label="Niños" />
          <Summary value={enrolled} label="Con foto" />
        </View>
      </Card>

      {myZones.length === 0 ? (
        <Banner tone="warning" text="No tienes zonas asignadas. Pídele al administrador que te asigne una." />
      ) : null}

      <Text style={styles.sectionLabel}>Sesiones de hoy · {formatDate(today)}</Text>
      {todaySessions.length === 0 ? (
        <Text style={styles.noSessions}>No tienes sesiones hoy. Puedes pasar asistencia eligiendo la zona manualmente.</Text>
      ) : (
        todaySessions.map((s) => (
          <Pressable
            key={s.sessionId}
            onPress={() => openSession(s)}
            style={styles.sessionCard}
            accessibilityRole="button"
            accessibilityLabel={`Pasar asistencia: ${s.zoneName}, ${s.startTime} a ${s.endTime}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.sessionTime}>{s.startTime} – {s.endTime}</Text>
              <Text style={styles.sessionZone}>{s.zoneName}</Text>
              <Text style={styles.sessionMeta}>
                {[s.groupName, manyOrgs ? s.orgName : null].filter(Boolean).join(' · ') || 'Sin grupo asignado'}
              </Text>
            </View>
            <Text style={[styles.sessionStatus, s.status === 'registrada' ? styles.statusDone : styles.statusPending]}>
              {s.status === 'registrada' ? 'Registrada' : 'Pendiente'}
            </Text>
          </Pressable>
        ))
      )}
      <Text style={styles.sectionLabel}>Inscripción</Text>
      <Tile title="Iniciar inscripción (QR)" description="Comparte el QR al apoderado" onPress={() => router.push('/tutor/qr')} />
      <Tile
        title="Inscribir yo mismo"
        description="Onboarding directo de un niño"
        onPress={() =>
          router.push({ pathname: '/onboarding', params: { channel: 'tutor', by: session?.userId ?? '' } })
        }
      />

      <Text style={styles.sectionLabel}>Asistencia</Text>
      <Tile title="Pasar asistencia (foto)" description="Reconocimiento del grupo" onPress={() => router.push('/asistencia/foto')} />
      <Tile title="Seguimiento de asistencia" description="Resumen visual y % por zona" onPress={() => router.push('/seguimiento')} />
      <Tile title="Monitoreo de asistencia" description="Detalle por niño · exportar CSV" onPress={() => router.push('/monitoreo')} />

      <Text style={styles.sectionLabel}>Programa</Text>
      <Tile title="Inscritos de mis zonas" onPress={() => router.push('/inscritos')} />
    </Screen>
  );
}

function Summary({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryItemLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  noSessions: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginBottom: spacing.sm },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  sessionTime: { fontFamily: fonts.semibold, fontSize: fontSize.small, color: colors.primaryDark },
  sessionZone: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary, marginTop: 2 },
  sessionMeta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  sessionStatus: { fontFamily: fonts.medium, fontSize: 11, overflow: 'hidden', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm },
  statusPending: { backgroundColor: colors.amberBg, color: colors.amber },
  statusDone: { backgroundColor: colors.greenBg, color: colors.green },
  summary: { marginTop: spacing.md, marginBottom: spacing.lg },
  zonesTitle: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary },
  zonesList: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary, marginTop: 2, marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row' },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontFamily: fonts.semibold, fontSize: 22, color: colors.textPrimary },
  summaryItemLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  sectionLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
});
