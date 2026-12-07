import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { PRIVACY_POLICY, PRIVACY_POLICY_VERSION, PolicyBlock } from '@/domain/privacyPolicy';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

/**
 * Botón que abre la Política de Privacidad en una ventana aparte.
 * El texto no se muestra en la pantalla: solo al tocar el botón.
 */
export function PrivacyPolicyButton({ label = 'Ver política de privacidad' }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label={label} variant="secondary" onPress={() => setOpen(true)} />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Política de privacidad</Text>
              <Text style={styles.headerSub}>Versión {PRIVACY_POLICY_VERSION}</Text>
            </View>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar política de privacidad">
              <Text style={styles.close}>Cerrar</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            {PRIVACY_POLICY.map((b, i) => (
              <Block key={i} block={b} />
            ))}
            <View style={{ marginTop: spacing.lg }}>
              <Button label="Cerrar" onPress={() => setOpen(false)} />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

function Block({ block }: { block: PolicyBlock }) {
  switch (block.t) {
    case 'h1':
      return <Text style={styles.h1}>{block.x}</Text>;
    case 'h2':
      return <Text style={styles.h2}>{block.x}</Text>;
    case 'h3':
      return <Text style={styles.h3}>{block.x}</Text>;
    case 'li':
      return (
        <View style={styles.li}>
          <Text style={styles.bullet}>•</Text>
          <Text style={[styles.p, { flex: 1, marginBottom: 0 }]}>{block.x}</Text>
        </View>
      );
    case 'table':
      return (
        <View style={styles.table}>
          {block.rows.map((row, r) => (
            <View key={r} style={[styles.tr, r === 0 && styles.th, r === block.rows.length - 1 && { borderBottomWidth: 0 }]}>
              {row.map((cell, c) => (
                <Text key={c} style={[styles.td, r === 0 && styles.thText]}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
    default:
      return <Text style={styles.p}>{block.x}</Text>;
  }
}

const styles = StyleSheet.create({
  modal: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    backgroundColor: colors.primaryBg,
  },
  headerTitle: { fontFamily: fonts.semibold, fontSize: fontSize.subtitle, color: colors.textPrimary },
  headerSub: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  close: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.primaryDark },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl },
  h1: { fontFamily: fonts.semibold, fontSize: 22, color: colors.textPrimary, marginBottom: spacing.sm },
  h2: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.primaryDark, marginTop: spacing.lg, marginBottom: spacing.sm },
  h3: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary, marginTop: spacing.md, marginBottom: spacing.xs },
  p: { fontFamily: fonts.regular, fontSize: fontSize.small, color: colors.textPrimary, lineHeight: 21, marginBottom: spacing.sm },
  li: { flexDirection: 'row', paddingLeft: spacing.sm, marginBottom: spacing.xs },
  bullet: { width: 16, fontSize: fontSize.small, color: colors.textSecondary },
  table: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, overflow: 'hidden', marginVertical: spacing.sm },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  th: { backgroundColor: colors.surface },
  td: { flex: 1, padding: spacing.sm, fontFamily: fonts.regular, fontSize: 12, color: colors.textPrimary, lineHeight: 17 },
  thText: { fontFamily: fonts.medium, color: colors.textSecondary },
});
