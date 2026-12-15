/**
 * Cruces de horario de un tutor.
 *
 * SIMULACIÓN: en el prototipo se revisan los datos del navegador, que contienen
 * todas las organizaciones. En producción esta función se reemplaza por una consulta
 * al backend, que es el único que ve las sesiones de todas las organizaciones del
 * tutor sin exponerlas a las demás (ver "Qué está simulado" en el README).
 */

export interface ScheduledSession {
  id: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:MM'
  endTime: string; // 'HH:MM'
  cancelled: boolean;
  orgId: string;
  zoneId: string;
}

export interface ScheduleConflict {
  date: string;
  /** true si el cruce es con una zona de la misma organización que asigna. */
  sameOrg: boolean;
  /** Solo si sameOrg: zona y horario con los que choca. Nunca se informan de otra organización. */
  zoneId?: string;
  startTime?: string;
  endTime?: string;
}

/**
 * Sesiones del tramo candidato que chocan con otras sesiones del tutor: misma fecha y
 * horarios que se traslapan. Terminar justo cuando empieza otra no es choque.
 * Las sesiones canceladas ("sin sesión") no cuentan.
 */
export function findScheduleConflicts(
  candidate: ScheduledSession[],
  existing: ScheduledSession[],
  candidateOrgId: string
): ScheduleConflict[] {
  const out: ScheduleConflict[] = [];
  const byDate = new Map<string, ScheduledSession[]>();
  existing
    .filter((e) => !e.cancelled)
    .forEach((e) => byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]));

  candidate
    .filter((c) => !c.cancelled)
    .forEach((c) => {
      const clash = (byDate.get(c.date) ?? []).find((e) => c.startTime < e.endTime && e.startTime < c.endTime);
      if (!clash) return;
      const sameOrg = clash.orgId === candidateOrgId;
      out.push(
        sameOrg
          ? { date: c.date, sameOrg, zoneId: clash.zoneId, startTime: clash.startTime, endTime: clash.endTime }
          : { date: c.date, sameOrg }
      );
    });
  return out;
}

/** Mensaje para el usuario. De otra organización solo dice que hay un choque de horario. */
export function conflictMessage(
  conflicts: ScheduleConflict[],
  zoneNameOf: (zoneId: string) => string,
  formatDay: (dateKey: string) => string
): string {
  const shown = conflicts.slice(0, 3).map((c) =>
    c.sameOrg && c.zoneId
      ? `${formatDay(c.date)} con ${zoneNameOf(c.zoneId)} (${c.startTime}–${c.endTime})`
      : formatDay(c.date)
  );
  const more = conflicts.length > 3 ? ` y ${conflicts.length - 3} día${conflicts.length - 3 === 1 ? '' : 's'} más` : '';
  return `No se puede asignar: hay un choque de horario el ${shown.join('; ')}${more}.`;
}
