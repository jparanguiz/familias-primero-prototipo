import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { VersionPicker, useActiveVersion } from '@/components/VersionPicker';
import { useAppStore } from '@/store/AppStore';
import { useSession } from '@/store/SessionStore';
import { useVisibleZoneIds } from '@/store/useScope';
import { groupWarnings } from '@/domain/groups';
import { versionLabel } from '@/domain/retention';
import { Group, Student } from '@/domain/types';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

/**
 * Grupos de cada zona: un grupo por tutor. El coordinador (y el administrador)
 * reparte a los niños entre los grupos. Un niño sin grupo no aparece en ninguna
 * lista de asistencia hasta que se asigne.
 */
export default function Grupos() {
  const { session } = useSession();
  const { active } = useActiveVersion();
  const zones = useVisibleZoneIds(active?.id ?? null);
  const { getZone, groups, groupsOfZone, groupName, listStudents, moveStudentToGroup } = useAppStore();
  const [moving, setMoving] = useState<Student | null>(null);

  const allowed = session?.role === 'coordinador' || session?.role === 'admin' || session?.role === 'superusuario';
  if (!allowed) {
    return (
      <Screen>
        <ScreenHeader showBack backLabel="Inicio" title="Grupos" />
        <Banner tone="warning" text="Solo el coordinador o el administrador pueden repartir los niños en grupos." />
      </Screen>
    );
  }

  const studentsOf = (zoneId: string): Student[] =>
    active ? listStudents({ versionId: active.id, zoneIds: [zoneId] }).map((v) => v.student) : [];
  const movingGroups: Group[] = moving && active ? groupsOfZone(active.id, moving.zoneId).filter((g) => !g.archived) : [];

  return (
    <Screen>
      <ScreenHeader showBack backLabel="Inicio" title="Grupos de mis zonas" subtitle={active ? versionLabel(active) : ''} />
      <VersionPicker />
      <Banner tone="info" text="Cada tutor tiene su grupo en la zona y pasa asistencia solo a sus niños. Toca un niño para cambiarlo de grupo." />
      {zones.length === 0 ? <Banner tone="warning" text="No tienes zonas en esta versión." /> : null}
      {zones.map((zoneId) => (
        <ZoneGroups
          key={zoneId}
          zoneName={getZone(zoneId)?.name ?? zoneId}
          versionId={active!.id}
          zoneId={zoneId}
          groups={groupsOfZone(active!.id, zoneId)}
          students={studentsOf(zoneId)}
          allGroups={groups}
          groupName={groupName}
          defaultOpen={zones.length === 1}
          onPick={setMoving}
        />
      ))}

      <Modal visible={Boolean(moving)} animationType="slide" transparent onRequestClose={() => setMoving(null)}>
        <Pressable style={styles.backdrop} onPress={() => setMoving(null)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Mover a {moving?.name}</Text>
            {movingGroups.map((g) => (
              <Pressable
                key={g.id}
                style={[styles.option, moving?.groupId === g.id && styles.optionActive]}
                onPress={() => { if (moving) moveStudentToGroup(moving.id, g.id); setMoving(null); }}
                accessibilityRole="button"
              >
                <Text style={styles.optionText}>{groupName(g.id)}</Text>
                {moving?.groupId === g.id ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            ))}
            <Pressable
              style={[styles.option, !moving?.groupId && styles.optionActive]}
              onPress={() => { if (moving) moveStudentToGroup(moving.id, null); setMoving(null); }}
              accessibilityRole="button"
            >
              <Text style={styles.optionText}>Sin grupo</Text>
              {!moving?.groupId ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
            <View style={{ marginTop: spacing.md }}>
              <Button label="Cancelar" variant="secondary" onPress={() => setMoving(null)} />
            </View>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function ZoneGroups({
  zoneName,
  versionId,
  zoneId,
  groups,
  students,
  allGroups,
  groupName,
  defaultOpen,
  onPick,
}: {
  zoneName: string;
  versionId: string;
  zoneId: string;
  groups: Group[];
  students: Student[];
  allGroups: Group[];
  groupName: (id: string) => string;
  defaultOpen: boolean;
  onPick: (s: Student) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const active = groups.filter((g) => !g.archived);
  const archived = groups.filter((g) => g.archived);
  const { noGroup, emptyGroups } = groupWarnings(allGroups, students, versionId, zoneId);
  const orphan = students.filter((s) => !s.groupId || !active.some((g) => g.id === s.groupId));
  const warnings = noGroup + emptyGroups.length;

  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.head} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.zoneName}>{zoneName}</Text>
          <Text style={styles.meta}>
            {active.length} {active.length === 1 ? 'grupo' : 'grupos'} · {students.length} niños
          </Text>
          {warnings > 0 ? <Text style={styles.warn}>⚠ {noGroup > 0 ? `${noGroup} sin grupo` : ''}{noGroup > 0 && emptyGroups.length > 0 ? ' · ' : ''}{emptyGroups.length > 0 ? `${emptyGroups.length} grupo${emptyGroups.length === 1 ? '' : 's'} sin niños` : ''}</Text> : null}
        </View>
        <Text style={styles.chev}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open ? (
        <View>
          {active.length === 0 ? (
            <Text style={styles.empty}>Esta zona aún no tiene tutores asignados, por eso no hay grupos.</Text>
          ) : null}
          {active.map((g) => {
            const kids = students.filter((s) => s.groupId === g.id);
            return (
              <View key={g.id} style={styles.group}>
                <Text style={styles.groupName}>{groupName(g.id)} · {kids.length} niños</Text>
                {kids.length === 0 ? <Text style={styles.warn}>Grupo sin niños. Reparte niños desde otro grupo.</Text> : null}
                {kids.map((k) => (
                  <Pressable key={k.id} onPress={() => onPick(k)} style={styles.kid} accessibilityRole="button" accessibilityLabel={`Cambiar de grupo a ${k.name}`}>
                    <Text style={styles.kidName}>{k.name}</Text>
                    <Text style={styles.kidMove}>Mover</Text>
                  </Pressable>
                ))}
              </View>
            );
          })}
          {orphan.length > 0 ? (
            <View style={styles.group}>
              <Text style={[styles.groupName, { color: colors.red }]}>Sin grupo · {orphan.length} niños</Text>
              <Text style={styles.meta}>No aparecen en ninguna lista de asistencia hasta que los asignes.</Text>
              {orphan.map((k) => (
                <Pressable key={k.id} onPress={() => onPick(k)} style={styles.kid} accessibilityRole="button" accessibilityLabel={`Asignar grupo a ${k.name}`}>
                  <Text style={styles.kidName}>{k.name}</Text>
                  <Text style={styles.kidMove}>Asignar</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {archived.length > 0 ? (
            <Text style={styles.empty}>
              Archivados (conservan su historial): {archived.map((g) => groupName(g.id)).join(', ')}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, padding: spacing.lg, marginTop: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center' },
  zoneName: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  warn: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.amber, marginTop: 2 },
  chev: { fontSize: 16, color: colors.textSecondary, marginLeft: spacing.sm },
  empty: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.md },
  group: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  groupName: { fontFamily: fonts.medium, fontSize: fontSize.small, color: colors.primaryDark },
  kid: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  kidName: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textPrimary },
  kidMove: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.primaryDark },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, padding: spacing.xl, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textPrimary, marginBottom: spacing.md },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  optionActive: { backgroundColor: colors.primaryBg },
  optionText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textPrimary },
  check: { color: colors.primary, fontFamily: fonts.semibold },
});
