import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Screen } from '@/components/Screen';
import { RoleHeader } from '@/components/RoleHeader';
import { VersionPicker, useActiveVersion } from '@/components/VersionPicker';
import { Tile } from '@/components/Tile';
import { Card } from '@/components/Card';
import { Banner } from '@/components/Banner';
import { useSession } from '@/store/SessionStore';
import { useAppStore } from '@/store/AppStore';
import { useVisibleZoneIds } from '@/store/useScope';
import { groupWarnings } from '@/domain/groups';
import { colors, fonts, fontSize, spacing } from '@/theme';

export default function CoordinadorHome() {
  const router = useRouter();
  const { session } = useSession();
  const { getZone, listStudents, groups } = useAppStore();
  const { activeVersionId } = useActiveVersion();
  const myZones = useVisibleZoneIds(activeVersionId);

  const students =
    activeVersionId && myZones.length
      ? listStudents({ versionId: activeVersionId, zoneIds: myZones })
      : [];
  const enrolled = students.filter((s) => s.isEnrolled).length;
  // Avisos de grupos: niños sin grupo y grupos sin niños en mis zonas.
  const groupIssues = activeVersionId
    ? myZones.reduce((acc, z) => {
        const w = groupWarnings(groups, students.map((v) => v.student), activeVersionId, z);
        return { noGroup: acc.noGroup + w.noGroup, empty: acc.empty + w.emptyGroups.length };
      }, { noGroup: 0, empty: 0 })
    : { noGroup: 0, empty: 0 };

  return (
    <Screen>
      <RoleHeader />
      <VersionPicker />

      <Card style={styles.summary}>
        <Text style={styles.zonesTitle}>Zonas a cargo</Text>
        <Text style={styles.zonesList}>
          {myZones.length ? myZones.map((z) => getZone(z)?.name).filter(Boolean).join(', ') : 'Sin zonas asignadas'}
        </Text>
        <View style={styles.summaryRow}>
          <Summary value={myZones.length} label="Zonas" />
          <Summary value={students.length} label="Niños" />
          <Summary value={enrolled} label="Con foto" />
        </View>
      </Card>

      {myZones.length === 0 ? (
        <Banner tone="warning" text="No tienes zonas a cargo. Pídele al administrador que te asigne." />
      ) : null}

      {groupIssues.noGroup > 0 || groupIssues.empty > 0 ? (
        <Banner
          tone="warning"
          text={[
            groupIssues.noGroup > 0 ? `${groupIssues.noGroup} niño${groupIssues.noGroup === 1 ? '' : 's'} sin grupo` : '',
            groupIssues.empty > 0 ? `${groupIssues.empty} grupo${groupIssues.empty === 1 ? '' : 's'} sin niños` : '',
          ].filter(Boolean).join(' · ') + '. Repártelos en Grupos de mis zonas.'}
        />
      ) : null}
      <Text style={styles.sectionLabel}>Seguimiento</Text>
      <Tile title="Seguimiento de asistencia" description="Resumen visual y % por zona" onPress={() => router.push('/seguimiento')} />
      <Tile title="Monitoreo de asistencia" description="Detalle por niño · exportar CSV" onPress={() => router.push('/monitoreo')} />
      <Tile title="Inscritos de mis zonas" onPress={() => router.push('/inscritos')} />

      <Text style={styles.sectionLabel}>Inscripción</Text>
      <Tile title="Iniciar inscripción (QR)" description="Comparte el QR al apoderado" disabled={myZones.length === 0} onPress={() => router.push('/tutor/qr')} />
      <Tile
        title="Inscribir yo mismo"
        description="Onboarding directo de un niño"
        disabled={myZones.length === 0}
        onPress={() =>
          router.push({ pathname: '/onboarding', params: { channel: 'tutor', by: session?.userId ?? '' } })
        }
      />

      <Text style={styles.sectionLabel}>Equipo</Text>
      <Tile title="Grupos de mis zonas" description="Repartir niños entre los tutores" disabled={myZones.length === 0} onPress={() => router.push('/coordinador/grupos')} />
      <Tile title="Tutores de mis zonas" description="Crear y asignar tutores" disabled={myZones.length === 0} onPress={() => router.push('/coordinador/tutores')} />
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
