import {
  AttendanceRecord,
  Consent,
  Group,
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
import { syncGroups } from './groups';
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
 *  v6 → v7: User.orgId → User.orgIds (un usuario puede pertenecer a varias organizaciones).
 *  v5 → v6: grupos por tutor (D3): un grupo por tutor asignado a cada zona y versión;
 *           los niños y la asistencia reciben groupId.
 *  v4 → v5: ZoneAssignment (un rango por zona y versión) → Tramo + sesiones;
 *           StaffAssignment pasa a ser por tramo; la asistencia recibe tramoId / sessionId.
 */
export const SCHEMA_VERSION = 7;

export interface PersistedState {
  schemaVersion: number;
  orgs: Organization[];
  users: User[];
  zones: Zone[];
  versions: ProgramVersion[];
  tramos: Tramo[];
  sessions: ProgramSession[];
  staffAssignments: StaffAssignment[];
  groups: Group[];
  students: Student[];
  consents: Consent[];
  attendance: AttendanceRecord[];
}

type PersistedV5 = Omit<PersistedState, 'groups'> & { groups?: Group[] };

/** Forma que puede tener lo guardado: del modelo antiguo o del actual. */
export type LoadedState = Omit<PersistedState, 'schemaVersion' | 'tramos' | 'sessions' | 'staffAssignments' | 'groups'> & {
  groups?: Group[];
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
  const v6 = migrateToV6(raw, seedTramos);
  if ((raw.schemaVersion ?? 4) < 7 || v6.users.some((u) => !Array.isArray((u as { orgIds?: string[] }).orgIds))) return toV7(v6);
  return { ...v6, schemaVersion: SCHEMA_VERSION };
}

/** v6 → v7: cada usuario pasa de una organización a una lista de organizaciones. */
function toV7(st: PersistedState): PersistedState {
  const users = st.users.map((u) => {
    const legacy = u as User & { orgId?: string | null };
    if (Array.isArray(legacy.orgIds)) return u;
    const { orgId, ...rest } = legacy;
    return { ...rest, orgIds: orgId ? [orgId] : [] } as User;
  });
  return { ...st, users, schemaVersion: SCHEMA_VERSION };
}

function migrateToV6(raw: LoadedState, seedTramos: Tramo[] = []): PersistedState {
  const v5 = (raw.schemaVersion ?? 4) < 5 || !raw.tramos || !raw.sessions || !raw.staffAssignments ? toV5(raw, seedTramos) : (raw as unknown as PersistedV5);
  if ((v5.schemaVersion ?? 5) < 6 || !v5.groups) return toV6(v5);
  return { ...v5, groups: v5.groups, schemaVersion: v5.schemaVersion ?? 6 };
}

/** v5 → v6: crea los grupos con las reglas D3 y asigna groupId a niños y registros. */
function toV6(st: PersistedV5): PersistedState {
  const slice = syncGroups(
    { users: st.users, staffAssignments: [] },
    {
      users: st.users,
      staffAssignments: st.staffAssignments,
      groups: [],
      students: st.students,
      attendance: st.attendance,
    }
  );
  const groupOfStudent = new Map(slice.students.map((s) => [s.id, s.groupId ?? undefined]));
  const attendance = st.attendance.map((r) => {
    if (r.groupId) return r;
    const gid = r.entries.map((e) => groupOfStudent.get(e.studentId)).find(Boolean);
    return gid ? { ...r, groupId: gid } : r;
  });
  return { ...st, schemaVersion: 6, groups: slice.groups, students: slice.students, attendance };
}

function toV5(raw: LoadedState, seedTramos: Tramo[]): PersistedV5 {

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
    schemaVersion: 5,
    tramos,
    sessions,
    staffAssignments,
    attendance,
  };
}
