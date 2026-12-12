import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Banner } from '@/components/Banner';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAppStore } from '@/store/AppStore';
import { useGroupScope, useVisibleZoneIds } from '@/store/useScope';
import { formatDate } from '@/domain/format';
import { getRegion } from '@/domain/geo';
import { telHref } from '@/domain/phone';
import { versionLabel } from '@/domain/retention';
import { colors, fonts, fontSize, spacing } from '@/theme';

/**
 * Ficha del niño con los datos de contacto de su apoderado.
 * El equipo puede llamar al apoderado tocando el teléfono. Solo se ve si el niño
 * está en una zona que la persona tiene asignada (o si es administrador).
 */
export default function Ficha() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { getStudent, getEnrollmentView, getVersion } = useAppStore();
  const student = id ? getStudent(String(id)) : undefined;
  const allowedZones = useVisibleZoneIds(student?.versionId ?? null);
  const { allowStudent } = useGroupScope(student?.versionId ?? null);

  if (!student) {
    return (
      <Screen>
        <ScreenHeader showBack title="Ficha del niño" />
        <Banner tone="warning" text="No se encontró al niño." />
      </Screen>
    );
  }
  if (!allowedZones.includes(student.zoneId) || !allowStudent(student)) {
    return (
      <Screen>
        <ScreenHeader showBack title="Ficha del niño" />
        <Banner tone="warning" text="Este niño no pertenece a tu grupo o a una de tus zonas." />
      </Screen>
    );
  }

  const view = getEnrollmentView(student.id);
  const consent = view?.hasActiveConsent ? view.consent : undefined;
  const guardian = consent?.guardian;
  const version = getVersion(student.versionId);
  const region = getRegion(student.regionId)?.name;
  const place = [student.comuna, region].filter(Boolean).join(', ');

  const call = (phone: string) => {
    Linking.openURL(telHref(phone)).catch(() => undefined);
  };

  return (
    <Screen>
      <ScreenHeader
        showBack
        title={student.name}
        subtitle={[version ? versionLabel(version) : null, view?.zone?.name].filter(Boolean).join(' · ')}
      />

      <Text style={styles.section}>Niño/a</Text>
      <Card>
        <Row label="Nombre" value={student.name} />
        <Row label="RUN" value={student.run} />
        <Row label="Fecha de nacimiento" value={formatDate(student.birthDate)} />
        <Row label="Curso / nivel" value={student.grade} />
        <Row label="Vive en" value={place || 'Sin registrar'} />
        <Row label="Zona" value={view?.zone?.name ?? '—'} />
        <Row label="Inscrito" value={`${formatDate(student.enrolledAt)} · ${student.enrollmentChannel === 'tutor' ? 'por el equipo' : 'por el apoderado'}`} last />
      </Card>

      <Text style={styles.section}>Apoderado/a</Text>
      {guardian ? (
        <Card>
          <Row label="Nombre" value={guardian.fullName} />
          <Row label="Vínculo" value={guardian.relationship} />
          <Row label="RUN" value={guardian.run} />
          <View style={styles.row}>
            <Text style={styles.label}>Teléfono</Text>
            {guardian.phone ? (
              <>
                <Pressable
                  onPress={() => call(guardian.phone!)}
                  accessibilityRole="link"
                  accessibilityLabel={`Llamar a ${guardian.fullName}`}
                >
                  <Text style={styles.phone}>{guardian.phone}</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.value}>Sin teléfono registrado</Text>
            )}
          </View>
          {guardian.email ? (
            <Pressable
              onPress={() => Linking.openURL(`mailto:${guardian.email}`).catch(() => undefined)}
              style={[styles.row, { borderBottomWidth: 0 }]}
              accessibilityRole="link"
            >
              <Text style={styles.label}>Correo</Text>
              <Text style={styles.phone}>{guardian.email}</Text>
            </Pressable>
          ) : null}
          {guardian.phone ? (
            <View style={{ marginTop: spacing.md }}>
              <Button label={`Llamar a ${guardian.fullName.split(' ')[0]}`} onPress={() => call(guardian.phone!)} />
            </View>
          ) : null}
        </Card>
      ) : (
        <Banner
          tone="neutral"
          text="Este niño no tiene un consentimiento vigente, por lo que no hay datos de contacto del apoderado."
        />
      )}
    </Screen>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.medium,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  row: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  label: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary },
  value: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textPrimary, marginTop: 2 },
  phone: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryDark,
    textDecorationLine: 'underline',
    marginTop: 2,
  },
});
