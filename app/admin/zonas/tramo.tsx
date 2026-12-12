import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Banner } from '@/components/Banner';
import { useAppStore } from '@/store/AppStore';
import { suggestedEndDate, versionLabel } from '@/domain/retention';
import { DEFAULT_BASE_END, DEFAULT_BASE_START, isDateKey, isTimeText } from '@/domain/tramos';
import { colors, fonts, fontSize, spacing } from '@/theme';

/**
 * Agregar o editar un tramo de una zona en una versión.
 * Al guardar se genera una sesión por cada día hábil del tramo, con el horario base.
 */
export default function TramoForm() {
  const params = useLocalSearchParams<{ versionId?: string; zoneId?: string; tramoId?: string }>();
  const router = useRouter();
  const { getVersion, getZone, getTramo, addTramo, updateTramo } = useAppStore();
  const editing = params.tramoId ? getTramo(String(params.tramoId)) : undefined;
  const versionId = editing?.versionId ?? (params.versionId ? String(params.versionId) : null);
  const zoneId = editing?.zoneId ?? (params.zoneId ? String(params.zoneId) : null);
  const version = versionId ? getVersion(versionId) : undefined;
  const zone = zoneId ? getZone(zoneId) : undefined;

  const [start, setStart] = useState(editing?.startDate ?? '');
  const [end, setEnd] = useState(editing?.endDate ?? '');
  const [baseStart, setBaseStart] = useState(editing?.baseStart ?? DEFAULT_BASE_START);
  const [baseEnd, setBaseEnd] = useState(editing?.baseEnd ?? DEFAULT_BASE_END);
  const [error, setError] = useState<string | null>(null);

  const onStartChange = (v: string) => {
    setStart(v);
    if (isDateKey(v) && !end) setEnd(suggestedEndDate(v));
  };
  const valid = isDateKey(start) && isDateKey(end) && isTimeText(baseStart) && isTimeText(baseEnd);

  const save = () => {
    if (!versionId || !zoneId) return;
    const data = { startDate: start, endDate: end, baseStart, baseEnd };
    const res = editing ? updateTramo(editing.id, data) : addTramo(versionId, zoneId, data);
    if ('error' in res) return setError(res.error);
    router.back();
  };

  return (
    <Screen footer={<Button label={editing ? 'Guardar tramo' : 'Agregar tramo'} onPress={save} disabled={!valid} />}>
      <ScreenHeader
        showBack
        backLabel="Zonas"
        title={editing ? 'Editar tramo' : 'Agregar tramo'}
        subtitle={[zone?.name, version ? versionLabel(version) : null].filter(Boolean).join(' · ')}
      />
      <Field label="Fecha de inicio (AAAA-MM-DD)" value={start} onChangeText={onStartChange} placeholder="2027-01-11" autoCapitalize="none" />
      <Field label="Fecha de fin (sugerida: 10 días hábiles)" value={end} onChangeText={setEnd} placeholder="2027-01-22" autoCapitalize="none" />
      <Text style={styles.section}>Horario base de las sesiones</Text>
      <Field label="Hora de inicio (HH:MM)" value={baseStart} onChangeText={setBaseStart} placeholder="09:00" autoCapitalize="none" />
      <Field label="Hora de término (HH:MM)" value={baseEnd} onChangeText={setBaseEnd} placeholder="13:00" autoCapitalize="none" />
      <Banner tone="info" text="Se crea una sesión por cada día hábil (lunes a viernes) del tramo. Después puedes cambiar el horario de un día o marcarlo como “sin sesión”." />
      {error ? <Banner tone="error" text={error} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.medium,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
});
