import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { FakeStatusBar } from '@/components/Screen';
import { useAppStore } from '@/store/AppStore';
import { useSession, ROLE_LABELS } from '@/store/SessionStore';
import { useActiveOrgId } from '@/store/useScope';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

/** Encabezado con identidad, organización activa y acciones de sesión. */
export function RoleHeader() {
  const router = useRouter();
  const { session, signOut, setActiveOrgId, stopImpersonating } = useSession();
  const { getUser, getOrg, orgs } = useAppStore();
  const orgId = useActiveOrgId();
  const [orgOpen, setOrgOpen] = useState(false);

  if (!session) return <FakeStatusBar />;

  const impersonating = Boolean(session.impersonatorSession);
  const user = session.userId ? getUser(session.userId) : undefined;
  const name = user?.name ?? ROLE_LABELS[session.role];
  const org = orgId ? getOrg(orgId) : undefined;
  // Mientras se impersona, el org chip no debe editarse como superusuario.
  const isSuper = session.role === 'superusuario' && !impersonating;
  // Un tutor con varias organizaciones puede cambiar de organización activa (como el superusuario).
  const ownOrgs = user ? orgs.filter((o) => user.orgIds.includes(o.id)) : [];
  const canSwitchOrg = isSuper || (session.role !== 'superusuario' && ownOrgs.length > 1);
  const switchable = isSuper ? orgs : ownOrgs;

  const handleSwitch = () => {
    signOut();
    router.replace('/login');
  };

  const handleBackToSuper = () => {
    stopImpersonating();
    router.replace('/');
  };

  return (
    <View>
      {/* Banda de identidad con tono teal tenue (incluye la barra de estado) */}
      <View style={styles.band}>
        <FakeStatusBar />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.role}>{ROLE_LABELS[session.role]}</Text>
            <Text style={styles.name}>{name}</Text>
            {org ? (
              <Pressable
                onPress={canSwitchOrg ? () => setOrgOpen(true) : undefined}
                disabled={!canSwitchOrg}
                accessibilityRole={canSwitchOrg ? 'button' : undefined}
                accessibilityLabel={canSwitchOrg ? 'Cambiar organización' : undefined}
                hitSlop={6}
              >
                <Text style={styles.org}>
                  {org.name}
                  {org.license.status === 'suspendida' ? ' · licencia suspendida' : ''}
                  {canSwitchOrg ? '  ▾' : ''}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={handleSwitch} hitSlop={10}>
            <Text style={styles.switch}>Cerrar sesión</Text>
          </Pressable>
        </View>
      </View>

      {impersonating ? (
        <View style={styles.impersonateBar}>
          <Text style={styles.impersonateText} numberOfLines={1}>
            Viendo como {name}
          </Text>
          <Pressable onPress={handleBackToSuper} hitSlop={8}>
            <Text style={styles.impersonateBack}>Volver a mi sesión</Text>
          </Pressable>
        </View>
      ) : null}

      {canSwitchOrg ? (
        <Modal visible={orgOpen} transparent animationType="slide" onRequestClose={() => setOrgOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOrgOpen(false)}>
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>{isSuper ? 'Operar como organización' : 'Cambiar organización'}</Text>
              <ScrollView>
                {switchable.map((o) => (
                  <Pressable
                    key={o.id}
                    style={[styles.orgRow, !isSuper && o.license.status === 'suspendida' && { opacity: 0.45 }]}
                    disabled={!isSuper && o.license.status === 'suspendida'}
                    onPress={() => { setActiveOrgId(o.id); setOrgOpen(false); }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.orgRowName}>{o.name}</Text>
                      <Text style={styles.orgRowMeta}>{isSuper ? `${o.type} · licencia ${o.license.status}` : o.license.status === 'suspendida' ? 'Licencia suspendida' : o.type}</Text>
                    </View>
                    {o.id === orgId ? <Text style={styles.check}>✓</Text> : null}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  impersonateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.amberBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  impersonateText: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.amber },
  impersonateBack: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.amber, marginLeft: spacing.sm },
  // Banda teal tenue: se extiende a los bordes del teléfono (compensa el padding del Screen).
  band: {
    backgroundColor: colors.primaryBg,
    marginHorizontal: -spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.xs },
  role: { fontFamily: fonts.medium, fontSize: 11, color: colors.headerRole, textTransform: 'uppercase', letterSpacing: 0.6 },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.subtitle, color: colors.headerText, marginTop: 2 },
  org: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.headerOrg, marginTop: 2 },
  switch: { fontFamily: fonts.medium, fontSize: fontSize.small, color: colors.primary },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, maxHeight: '70%' },
  sheetTitle: { fontFamily: fonts.medium, fontSize: fontSize.subtitle, color: colors.textPrimary, marginBottom: spacing.md },
  orgRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  orgRowName: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textPrimary },
  orgRowMeta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  check: { color: colors.green, fontFamily: fonts.semibold, fontSize: fontSize.body },
});
