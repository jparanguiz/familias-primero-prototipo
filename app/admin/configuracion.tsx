import React, { useState } from 'react';
import { Screen, ScreenHeader } from '@/components/Screen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { useAppStore } from '@/store/AppStore';
import { useActiveOrgId } from '@/store/useScope';
import { DEFAULT_CLOSE_BUSINESS_DAYS } from '@/domain/tramos';

/** Ajustes de asistencia de la organización: plazo de cierre en días hábiles. */
export default function AdminConfiguracion() {
  const { getOrg, setCloseBusinessDays } = useAppStore();
  const orgId = useActiveOrgId();
  const org = orgId ? getOrg(orgId) : undefined;
  const [days, setDays] = useState(String(org?.attendanceCloseBusinessDays ?? DEFAULT_CLOSE_BUSINESS_DAYS));
  const [msg, setMsg] = useState<string | null>(null);
  const n = Number(days);
  const valid = days.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 10;

  const save = () => {
    if (!orgId || !valid) return;
    setCloseBusinessDays(orgId, n);
    setMsg('Plazo guardado. Se recalculó el cierre de las sesiones que aún no cerraron.');
  };

  return (
    <Screen footer={<Button label="Guardar" onPress={save} disabled={!valid || !orgId} />}>
      <ScreenHeader showBack backLabel="Inicio" title="Ajustes de asistencia" subtitle={org?.name} />
      <Banner
        tone="info"
        text="Cada sesión cierra al final del día hábil indicado después de la sesión. Con 1 día, una sesión del viernes cierra al final del lunes. No se bloquea pasar asistencia fuera del horario de la sesión."
      />
      <Field
        label="Plazo de cierre (días hábiles después de la sesión)"
        value={days}
        onChangeText={(v) => { setDays(v); setMsg(null); }}
        keyboardType="number-pad"
        placeholder="1"
        hint={valid ? undefined : 'Ingresa un número entero entre 0 y 10.'}
        hintTone="error"
      />
      {msg ? <Banner tone="success" text={msg} /> : null}
    </Screen>
  );
}
