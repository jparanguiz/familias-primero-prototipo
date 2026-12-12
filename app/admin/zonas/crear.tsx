import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Banner } from '@/components/Banner';
import { Select } from '@/components/Select';
import { useAppStore } from '@/store/AppStore';
import { useActiveOrgId } from '@/store/useScope';
import { ZoneKind } from '@/domain/types';
import { suggestedEndDate } from '@/domain/retention';
import {
  downloadZonesTemplate,
  normalizeZoneKind,
  parseVersionText,
  pick,
  pickAndParse,
} from '@/domain/bulkImport';
import { colors, fonts, fontSize, radius, spacing } from '@/theme';

import { DEFAULT_BASE_END, DEFAULT_BASE_START, isDateKey, isTimeText, overlappingTramo } from '@/domain/tramos';
import { REGIONS, findComuna, findRegion, getRegion } from '@/domain/geo';
const KINDS: ZoneKind[] = ['Colegio', 'Municipalidad', 'Biblioteca', 'Otra'];

export default function CrearZona() {
  const params = useLocalSearchParams<{ versionId?: string }>();
  const router = useRouter();
  const { createZone, findVersion, addTramo, tramosOf, zonesInOrg } = useAppStore();
  const orgId = useActiveOrgId();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [regionId, setRegionId] = useState<string | null>(null);
  const [comuna, setComuna] = useState<string | null>(null);
  const [kind, setKind] = useState<ZoneKind>('Colegio');
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cRole, setCRole] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canCreate =
    name.trim().length >= 3 && address.trim().length >= 3 && regionId && comuna && cName.trim() && cPhone.trim() && cEmail.trim() && cRole.trim();

  const handleCreate = () => {
    if (!canCreate) { setError('Completa los datos de la institución y del contacto responsable.'); return; }
    if (!orgId) return;
    createZone(orgId, {
      name: name.trim(),
      address: address.trim(),
      kind,
      regionId: regionId ?? undefined,
      comuna: comuna ?? undefined,
      contact: { name: cName.trim(), phone: cPhone.trim(), email: cEmail.trim(), role: cRole.trim() },
    });
    // Vuelve a "Agregar zona" para sumarla a la versión con sus fechas.
    router.back();
  };

  const handleBulk = async () => {
    setError(null);
    try {
      const file = await pickAndParse();
      if (!file) return;
      if (!orgId) return;
      let created = 0;
      let attached = 0;
      const rejected: string[] = [];
      // Zonas por nombre: si la fila nombra una zona que ya existe, se le agrega un tramo en vez de duplicarla.
      const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const byName = new Map(zonesInOrg(orgId).map((z) => [norm(z.name), z]));
      const addedInImport: { versionId: string; zoneId: string; startDate: string; endDate: string }[] = [];
      file.rows.forEach((row) => {
        const zn = pick(row, 'nombre', 'name', 'institucion');
        const addr = pick(row, 'direccion', 'address');
        if (!zn || !addr) return;
        let zone = byName.get(norm(zn));
        if (!zone) {
          zone = createZone(orgId, {
            name: zn,
            address: addr,
            kind: normalizeZoneKind(pick(row, 'tipo', 'kind')),
            ...(() => {
              const reg = findRegion(pick(row, 'region', 'región'));
              const com = reg ? findComuna(reg.id, pick(row, 'comuna')) : undefined;
              return { regionId: reg?.id, comuna: com };
            })(),
            contact: {
              name: pick(row, 'contacto_nombre', 'contacto', 'responsable'),
              phone: pick(row, 'contacto_telefono', 'telefono', 'fono'),
              email: pick(row, 'contacto_email', 'email', 'correo'),
              role: pick(row, 'contacto_cargo', 'cargo'),
            },
          });
          byName.set(norm(zn), zone);
          created += 1;
        }
        // Columna 'version' opcional: si coincide con una versión existente, la sumamos.
        const vtext = pick(row, 'version', 'versión', 'temporada');
        const parsed = vtext ? parseVersionText(vtext) : null;
        const v = parsed ? findVersion(orgId, parsed.season, parsed.year) : undefined;
        if (!v) return;
        const start = pick(row, 'inicio', 'fecha_inicio', 'startdate');
        // Solo se suma a la versión si el archivo trae una fecha de inicio válida.
        if (!isDateKey(start)) return;
        const end = pick(row, 'fin', 'fecha_fin', 'enddate');
        const candidate = {
          startDate: start,
          endDate: isDateKey(end) ? end : suggestedEndDate(start),
          baseStart: isTimeText(pick(row, 'hora_inicio')) ? pick(row, 'hora_inicio') : DEFAULT_BASE_START,
          baseEnd: isTimeText(pick(row, 'hora_fin')) ? pick(row, 'hora_fin') : DEFAULT_BASE_END,
        };
        // Cruces con tramos existentes y con los agregados antes en este mismo archivo.
        const clash = overlappingTramo(candidate, [
          ...tramosOf(v.id, zone.id),
          ...addedInImport.filter((x) => x.versionId === v.id && x.zoneId === zone!.id).map((x) => ({ ...x, id: 'import', baseStart: '', baseEnd: '' })),
        ]);
        if (clash) {
          rejected.push(`${zn} (${start})`);
          return;
        }
        const res = addTramo(v.id, zone.id, candidate);
        if ('error' in res) {
          rejected.push(`${zn} (${start})`);
          return;
        }
        addedInImport.push({ versionId: v.id, zoneId: zone.id, startDate: candidate.startDate, endDate: candidate.endDate });
        attached += 1;
      });
      setMsg(
        `Carga masiva: ${created} zonas creadas` +
          (attached > 0 ? ` · ${attached} tramos agregados a su versión` : '') +
          (rejected.length > 0 ? ` · ${rejected.length} filas rechazadas por cruce de fechas: ${rejected.join(', ')}` : '') +
          '.'
      );
    } catch {
      setError('No se pudo leer el archivo. Revisa el formato.');
    }
  };

  return (
    <Screen footer={<Button label="Crear zona" onPress={handleCreate} disabled={!canCreate} />}>
      <ScreenHeader showBack backLabel="Agregar zona" title="Crear una zona nueva" subtitle="Institución y contacto responsable" />

      {msg ? <Banner tone="success" text={msg} /> : null}

      <Field label="Nombre de la institución" value={name} onChangeText={setName} placeholder="Colegio Lo Espejo" autoCapitalize="words" />
      <Field label="Dirección" value={address} onChangeText={setAddress} placeholder="Av. Central 123" autoCapitalize="words" />
      <Select
        label="Región"
        placeholder="Elige una región"
        value={regionId}
        onChange={(v) => { setRegionId(v); setComuna(null); }}
        options={REGIONS.map((r) => ({ value: r.id, label: r.name }))}
      />
      {regionId ? (
        <Select
          label="Comuna"
          placeholder="Elige una comuna"
          value={comuna}
          onChange={setComuna}
          options={(getRegion(regionId)?.comunas ?? []).map((c) => ({ value: c, label: c }))}
        />
      ) : null}
      <Select
        label="Tipo"
        value={kind}
        onChange={(v) => setKind(v as ZoneKind)}
        options={KINDS.map((k) => ({ value: k, label: k }))}
        searchable={false}
      />

      <Text style={styles.subhead}>Contacto responsable</Text>
      <Field label="Nombre" value={cName} onChangeText={setCName} placeholder="Rosa Fernández" autoCapitalize="words" />
      <Field label="Teléfono" value={cPhone} onChangeText={setCPhone} placeholder="+56 9 1111 1111" keyboardType="phone-pad" />
      <Field label="Correo" value={cEmail} onChangeText={setCEmail} placeholder="rosa@colegio.cl" keyboardType="email-address" autoCapitalize="none" />
      <Field label="Cargo" value={cRole} onChangeText={setCRole} placeholder="Directora" autoCapitalize="words" />

      {error ? <Banner tone="error" text={error} /> : null}

      <Text style={styles.sectionLabel}>Carga masiva</Text>
      <Banner tone="neutral" text="Importa varias zonas desde .xlsx o .csv. Las columnas 'region' y 'comuna' sirven para sugerir la zona más cercana a cada niño. La columna 'version' (ej. Verano 2027) es opcional: si coincide con una versión existente, la zona se suma a esa versión." />
      <View style={{ gap: spacing.sm }}>
        <Button label="Importar zonas (.xlsx / .csv)" variant="secondary" onPress={handleBulk} />
        <Pressable onPress={downloadZonesTemplate}>
          <Text style={styles.templateLink}>Descargar plantilla de zonas</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  subhead: { fontFamily: fonts.medium, fontSize: fontSize.body, color: colors.textPrimary, marginBottom: spacing.sm, marginTop: spacing.md },
  templateLink: { fontFamily: fonts.medium, fontSize: fontSize.caption, color: colors.blue, textAlign: 'center', paddingVertical: spacing.xs },
});
