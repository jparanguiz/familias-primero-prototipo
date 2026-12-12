import {
  AttendanceRecord,
  Consent,
  Organization,
  ProgramSession,
  ProgramVersion,
  StaffAssignment,
  Student,
  Tramo,
  User,
  Zone,
  ZoneAssignment,
} from './types';
import {
  DEFAULT_BASE_END,
  DEFAULT_BASE_START,
  DEFAULT_CLOSE_BUSINESS_DAYS,
  generateSessions,
  localDayKey,
  overlappingTramo,
  tramoOfDate,
} from './tramos';

/**
 * Migración del estado guardado en el navegador. Cada paso sube `schemaVersion`
 * y es idempotente: si el estado ya está en la versión actual, no cambia nada.
 *
 *  v4 → v5: ZoneAssignment (un rango por zona y versión) → Tramo + sesiones;
 *           StaffAssignment pasa a ser por tramo; la asistencia recibe tramoId / sessionId.
 */
export const SCHEMA_VERSION = 5;

export interface PersistedState {
  schemaVersion: number;
  orgs: Organization[];
  users: User[];
  zones: Zone[];
  versions: ProgramVersion[];
  tramos: Tramo[];
  sessions: ProgramSession[];
  staffAssignments: StaffAssignment[];
  students: Student[];
  consents: Consent[];
  attendance: AttendanceRecord[];
}

/** Forma que puede tener lo guardado: del modelo antiguo o del actual. */
export type LoadedState = Omit<PersistedState, 'schemaVersion' | 'tramos' | 'sessions' | 'staffAssignments'> & {
  schemaVersion?: number;
  zoneAssignments?: ZoneAssignment[];
  tramos?: Tramo[];
  sessions?: ProgramSession[];
  staffAssignments?: (Partial<StaffAssignment> & { id: string; userId: string; versionId: string; zoneId: string })[];
};

const closeDaysOf = (orgs: Organization[], versions: ProgramVersion[], versionId: string): number => {
  const orgId = versions.find((v) => v.id === versionId)?.orgId;
  return orgs.find((o) => o.id === orgId)?.attendanceCloseBusinessDays ?? DEFAULT_CLOSE_BUSINESS_DAYS;
};

export function migrateState(raw: LoadedState, seedTramos: Tramo[] = []): PersistedState {
  if ((raw.schemaVersion ?? 4) >= SCHEMA_VERSION && raw.tramos && raw.sessions && raw.staffAssignments) {
    return {
      ...raw,
      schemaVersion: SCHEMA_VERSION,
      tramos: raw.tramos,
      sessions: raw.sessions,
      staffAssignments: raw.staffAssignments as StaffAssignment[],
    };
  }

  const orgs = raw.orgs.map((o) => ({
    ...o,
    attendanceCloseBusinessDays: o.attendanceCloseBusinessDays ?? DEFAULT_CLOSE_BUSINESS_DAYS,
  }));

  // 1) ZoneAssignment → Tramo (mismo id). El modelo antiguo no tenía horario: se usa el base.
  const tramos: Tramo[] = (raw.zoneAssignments ?? []).map((a) => ({
    id: a.id,
    versionId: a.versionId,
    zoneId: a.zoneId,
    startDate: localDayKey(a.startDate),
    endDate: localDayKey(a.endDate),
    baseStart: DEFAULT_BASE_START,
    baseEnd: DEFAULT_BASE_END,
  }));

  // Tramos de ejemplo nuevos (por id), solo si su zona y versión existen y no chocan.
  seedTramos.forEach((t) => {
    if (tramos.some((x) => x.id === t.id)) return;
    if (!raw.zones.some((z) => z.id === t.zoneId) || !raw.versions.some((v) => v.id === t.versionId)) return;
    const same = tramos.filter((x) => x.versionId === t.versionId && x.zoneId === t.zoneId);
    if (same.length === 0) return; // la zona ya debe participar en esa versión
    if (overlappingTramo(t, same)) return;
    tramos.push(t);
  });

  // 2) Sesiones: una por día hábil de cada tramo.
  const sessions = tramos.flatMap((t) => generateSessions(t, closeDaysOf(orgs, raw.versions, t.versionId)));

  // 3) Staff por tramo: una asignación por cada tramo de la zona y versión.
  const staffAssignments: StaffAssignment[] = [];
  (raw.staffAssignments ?? []).forEach((sa) => {
    if (sa.tramoId) {
      staffAssignments.push(sa as StaffAssignment);
      return;
    }
    const mine = tramos.filter((t) => t.versionId === sa.versionId && t.zoneId === sa.zoneId);
    mine.forEach((t, i) =>
      staffAssignments.push({
        id: i === 0 ? sa.id : `${sa.id}_${t.id}`,
        userId: sa.userId,
        tramoId: t.id,
        versionId: sa.versionId,
        zoneId: sa.zoneId,
      })
    );
  });

  // 4) Asistencia: tramo que contiene su día local y sesión de ese día.
  const sessionIds = new Set(sessions.map((s) => s.id));
  const attendance = raw.attendance.map((r) => {
    if (r.tramoId) return r;
    const day = localDayKey(r.date);
    const t = tramoOfDate(
      tramos.filter((x) => x.versionId === r.versionId && x.zoneId === r.zoneId),
      day
    );
    if (!t) return r; // fuera de todo tramo: se conserva tal cual
    const sid = `ses_${t.id}_${day}`;
    return { ...r, tramoId: t.id, sessionId: sessionIds.has(sid) ? sid : undefined };
  });

  const { zoneAssignments: _legacy, ...rest } = raw;
  return {
    ...rest,
    orgs,
    schemaVersion: SCHEMA_VERSION,
    tramos,
    sessions,
    staffAssignments,
    attendance,
  };
}
