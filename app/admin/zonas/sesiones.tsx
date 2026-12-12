import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { useAppStore } from '@/store/AppStore';
import { formatDate, formatSignedAt } from '@/domain/format';
import { tramoLabel } from '@/domain/tramos';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const weekday = (key: string) => WEEKDAYS[new Date(`${key}T12:00:00`).getDay()];

/** Sesiones de un tramo: horario por día, "sin sesión" y fecha de cierre de la asistencia. */
export default function SesionesTramo() {
  const params = useLocalSearchParams<{ tramoId?: string }>();
  const { getTramo, getZone, sessionsOfTramo, setSessionTime, setSessionCancelled } = useAppStore();
  const tramo = params.tramoId ? getTramo(String(params.tramoId)) : undefined;
  const sessions = tramo ? sessionsOfTramo(tramo.id) : [];
  const [editing, setEditing] = useState<string | null>(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!tramo) {
    return (
      <Screen>
        <ScreenHeader showBack title="Sesiones" />
        <Banner tone="warning" text="No se encontró el tramo." />
      </Screen>
    );
  }

  const open = (id: string, s: string, e: string) => {
    setEditing(id);
    setStart(s);
    setEnd(e);
    setError(null);
  };
  const save = (id: string) => {
    const res = setSessionTime(id, start, end);
    if ('error' in res) return setError(res.error);
    setEditing(null);
  };

  return (
    <Screen>
      <ScreenHeader showBack backLabel="Zonas" title="Sesiones del tramo" subtitle={`${getZone(tramo.zoneId)?.name ?? ''} · ${tramoLabel(tramo)}`} />
      <Banner tone="info" text="La asistencia de cada día se puede registrar hasta su fecha de cierre, aunque se pase en la tarde. El plazo se configura en Ajustes de asistencia." />
      {sessions.length === 0 ? <Banner tone="warning" text="Este tramo no tiene días hábiles." /> : null}
      {sessions.map((s) => (
        <View key={s.id} style={[styles.card, s.cancelled && styles.cancelled]}>
          <View style={styles.top}>
            <View style={{ flex: 1 }}>
              <Text style={styles.day}>{weekday(s.date)} {formatDate(s.date)}</Text>
              <Text style={styles.meta}>
                {s.cancelled ? 'Sin sesión' : `${s.startTime} – ${s.endTime}`} · cierra {formatSignedAt(s.closesAt).replace(/, 23:59$/, '')}
              </Text>
            </View>
            <Pressable onPress={() => setSessionCancelled(s.id, !s.cancelled)} accessibilityRole="button">
              <Text style={styles.link}>{s.cancelled ? 'Reactivar' : 'Sin sesión'}</Text>
            </Pressable>
          </View>
          {!s.cancelled ? (
            editing === s.id ? (
              <View style={{ marginTop: spacing.sm }}>
                <Field label="Inicio (HH:MM)" value={start} onChangeText={setStart} placeholder="09:00" autoCapitalize="none" />
                <Field label="Término (HH:MM)" value={end} onChangeText={setEnd} placeholder="13:00" autoCapitalize="none" />
                {error ? <Banner tone="error" text={error} /> : null}
                <Button label="Guardar horario" onPress={() => save(s.id)} />
                <Pressable onPress={() => setEditing(null)}>
                  <Text style={[styles.link, { textAlign: 'center', paddingTop: spacing.sm }]}>Cancelar</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={() => open(s.id, s.startTime, s.endTime)} accessibilityRole="button">
                <Text style={[styles.link, { marginTop: spacing.xs }]}>Cambiar horario de este día</Text>
              </Pressable>
            )
          ) : null}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  cancelled: { backgroundColor: colors.surface },
  top: { flexDirection: 'row', alignItems: 'center' },
  day: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  link: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.primaryDark },
});
