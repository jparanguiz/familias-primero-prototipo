import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AttendanceRecord,
  AttendanceStatus,
  Consent,
  EnrollmentChannel,
  Group,
  Guardian,
  License,
  LicenseStatus,
  Organization,
  OrgType,
  ProgramSession,
  ProgramVersion,
  Season,
  StaffAssignment,
  StaffRole,
  Student,
  StudentEnrollmentView,
  Tramo,
  User,
  Zone,
  ZoneContact,
  ZoneKind,
} from '@/domain/types';
import {
  SEED_ATTENDANCE,
  SEED_CONSENTS,
  SEED_GROUPS,
  SEED_ORGS,
  SEED_STAFF_ASSIGNMENTS,
  SEED_STUDENTS,
  SEED_SESSIONS,
  SEED_TRAMOS,
  SEED_USERS,
  SEED_VERSIONS,
  SEED_ZONES,
} from '@/domain/seed';
import { ScheduledSession, conflictMessage, findScheduleConflicts } from '@/domain/scheduleConflicts';
import { formatDate } from '@/domain/format';
import { groupDisplayName, groupForNewStudent, groupOfTutor as findGroupOfTutor, syncGroups } from '@/domain/groups';
import { LoadedState, PersistedState, SCHEMA_VERSION, migrateState } from '@/domain/migration';
import {
  DEFAULT_CLOSE_BUSINESS_DAYS,
  closesAtFor,
  generateSessions,
  isDateKey,
  isTimeText,
  isTramoStarted,
  localDayKey,
  overlappingTramo,
  tramoOfDate,
} from '@/domain/tramos';
import { isPhotoRetained, photoRetentionDeadline } from '@/domain/retention';

const STORAGE_KEY = 'familias-primero/state/v4';

export type InviteResult = (User & { existing?: boolean }) | { error: string };

interface AppStoreValue {
  ready: boolean;
  orgs: Organization[];
  users: User[];
  zones: Zone[];
  versions: ProgramVersion[];
  tramos: Tramo[];
  sessions: ProgramSession[];
  groups: Group[];
  staffAssignments: StaffAssignment[];
  students: Student[];
  consents: Consent[];
  attendance: AttendanceRecord[];

  // Lecturas
  getOrg: (id: string) => Organization | undefined;
  getUser: (id: string) => User | undefined;
  getZone: (id: string) => Zone | undefined;
  getVersion: (id: string) => ProgramVersion | undefined;
  getStudent: (id: string) => Student | undefined;
  getStudentByQr: (qrToken: string) => Student | undefined;
  getActiveConsent: (studentId: string) => Consent | undefined;
  getGroup: (id: string) => Group | undefined;
  /** Grupos de una zona en una versión (activos primero; los archivados al final). */
  groupsOfZone: (versionId: string, zoneId: string) => Group[];
  /** Grupo activo de un tutor en una zona y versión. */
  groupOfTutor: (userId: string, versionId: string, zoneId: string) => Group | undefined;
  /** Nombre para mostrar de un grupo ("Grupo de Lucía Tutora"). */
  groupName: (groupId: string) => string;
  /** Mueve un niño de grupo dentro de su zona (null = sin grupo). Conserva su asistencia anterior. */
  moveStudentToGroup: (studentId: string, groupId: string | null) => void;
  getTramo: (id: string) => Tramo | undefined;
  /** Tramos de una zona en una versión, ordenados por inicio. */
  tramosOf: (versionId: string, zoneId: string) => Tramo[];
  sessionsOfTramo: (tramoId: string) => ProgramSession[];

  /** Versiones de una organización. */
  versionsInOrg: (orgId: string) => ProgramVersion[];
  /** Busca una versión de la organización por temporada y año. */
  findVersion: (orgId: string, season: Season, year: number) => ProgramVersion | undefined;
  /** Zonas (catálogo) de una organización. */
  zonesInOrg: (orgId: string) => Zone[];
  /** Usuarios de una organización. */
  usersInOrg: (orgId: string) => User[];
  /** Organizaciones del usuario con licencia activa. */
  activeOrgIdsOf: (userId: string) => string[];

  zonesInVersion: (versionId: string) => Zone[];
  visibleZonesInVersion: (userId: string | null, role: string | null, versionId: string) => Zone[];
  listStudents: (filter: { versionId?: string; zoneIds?: string[] }) => StudentEnrollmentView[];
  getEnrollmentView: (studentId: string) => StudentEnrollmentView | undefined;

  // Organizaciones (superusuario)
  createOrganization: (name: string, type: OrgType, license: License) => Organization;
  setLicenseStatus: (orgId: string, status: LicenseStatus) => void;

  // Usuarios y autenticación
  getUserByEmail: (email: string) => User | undefined;
  /** El superusuario habilita un correo con un rol (queda 'invitado'). */
  /**
   * Habilita un correo con un rol. Si el correo ya es de un tutor de otra organización y se invita
   * como tutor, se le agrega la membresía (un solo usuario, correo y clave): `existing` = true.
   */
  inviteUser: (orgId: string | null, email: string, role: StaffRole) => InviteResult;
  /** Cambia el rol de un usuario (superusuario). */
  changeUserRole: (userId: string, role: StaffRole) => void;
  /** Cambia el correo de un usuario (valida que no esté en uso). */
  setUserEmail: (userId: string, email: string) => { ok: true } | { error: string };
  /** Cambia el nombre de un usuario. */
  setUserName: (userId: string, name: string) => void;
  /** Cambia la selfie de un usuario. */
  setUserSelfie: (userId: string, selfiePhotoId: string) => void;
  /** Quita un usuario del equipo (y sus asignaciones de zona). */
  /** Quita al usuario del equipo. Con `orgId`, si pertenece a más organizaciones solo se quita de esa. */
  removeUser: (userId: string, orgId?: string) => void;
  /** Reenvía la invitación (simbólico en la demo: deja al usuario como 'invitado'). */
  resendInvite: (userId: string) => void;
  /** Primer ingreso: la persona completa su enrolamiento. */
  completeEnrollment: (userId: string, data: { name: string; passwordHash: string; selfiePhotoId: string }) => void;
  /** Establece/reestablece la clave (hash) de un usuario. */
  setUserPassword: (userId: string, passwordHash: string) => void;

  // Administración (admin / superusuario)
  /** Una sola versión por organización, temporada y año. */
  createVersion: (orgId: string, season: Season, year: number) => ProgramVersion | { error: string };
  createZone: (
    orgId: string,
    data: { name: string; address: string; kind: ZoneKind; contact: ZoneContact; regionId?: string; comuna?: string }
  ) => Zone;
  /** Agrega un tramo (nunca sobrescribe). Rechaza fechas cruzadas indicando con qué tramo choca. */
  addTramo: (
    versionId: string,
    zoneId: string,
    data: { startDate: string; endDate: string; baseStart: string; baseEnd: string }
  ) => Tramo | { error: string; conflictWith?: Tramo };
  /** Edita un tramo que aún no inició (regenera sus sesiones conservando las ya editadas). */
  updateTramo: (
    id: string,
    data: { startDate: string; endDate: string; baseStart: string; baseEnd: string }
  ) => { ok: true } | { error: string; conflictWith?: Tramo };
  /** Elimina un tramo que aún no inició, con sus sesiones y asignaciones de equipo. */
  deleteTramo: (id: string) => { ok: true } | { error: string };
  /** Quita la zona de la versión: elimina todos sus tramos. */
  detachZoneFromVersion: (versionId: string, zoneId: string) => void;
  setSessionTime: (sessionId: string, startTime: string, endTime: string) => { ok: true } | { error: string };
  setSessionCancelled: (sessionId: string, cancelled: boolean) => void;
  /** Plazo de cierre de asistencia de la organización (días hábiles). Recalcula las sesiones abiertas. */
  setCloseBusinessDays: (orgId: string, days: number) => void;
  /**
   * Asigna al tramo. A un tutor se le revisan las sesiones de todas sus zonas (en todas sus
   * organizaciones): si chocan en fecha y horario, no se asigna y `error` explica el choque.
   * `assumedTramoIds` = tramos que se están asignando en la misma operación.
   */
  assignStaff: (tramoId: string, userId: string, assumedTramoIds?: string[]) => { ok: true } | { error: string };
  unassignStaff: (tramoId: string, userId: string) => void;
  /** Copia al tramo los tutores y coordinadores del tramo anterior de la misma zona. Devuelve cuántos agregó. */
  copyStaffFromPreviousTramo: (tramoId: string) => { copied: number; blocked: string[] };
  logZoneContact: (zoneId: string, reason: string, byUserId?: string) => void;

  // Onboarding
  enrollStudent: (args: {
    orgId: string;
    name: string;
    birthDate: string;
    grade: string;
    run: string;
    regionId?: string;
    comuna?: string;
    versionId: string;
    zoneId: string;
    referencePhotoId: string;
    enrollmentChannel: EnrollmentChannel;
    enrolledByUserId?: string;
  }) => Student;

  signConsent: (args: { studentId: string; guardian: Guardian; signaturePng: string }) => Consent;
  revokeConsent: (studentId: string) => void;

  // Asistencia
  confirmAttendance: (args: {
    versionId: string;
    zoneId: string;
    entries: { studentId: string; status: AttendanceStatus }[];
    confirmedBy: string;
    groupPhotoId?: string;
    groupId?: string;
    /** Sesión elegida al pasar asistencia. Si no viene (zona elegida a mano), se calcula por la fecha. */
    sessionId?: string;
  }) => AttendanceRecord;
  listAttendance: (filter: { versionId?: string; zoneIds?: string[] }) => AttendanceRecord[];
  purgeExpiredPhotos: () => number;

  resetDemo: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Une lo guardado con los datos de ejemplo, agregando solo los ids que no existan. */
function mergeSeed<T extends { id: string }>(saved: T[] | undefined, seed: T[]): T[] {
  const base = saved ?? seed;
  const ids = new Set(base.map((x) => x.id));
  return [...base, ...seed.filter((x) => !ids.has(x.id))];
}

/** Consentimientos de ejemplo guardados antes de existir el contacto: se les completa teléfono y correo. */
function withSeedContacts(consents: Consent[]): Consent[] {
  return consents.map((c) => {
    if (c.guardian.phone) return c;
    const seed = SEED_CONSENTS.find((x) => x.id === c.id);
    return seed ? { ...c, guardian: { ...c.guardian, phone: seed.guardian.phone, email: seed.guardian.email } } : c;
  });
}

/** Zonas de ejemplo guardadas antes de existir la ubicación: se les completa región y comuna. */
function withSeedLocation(zones: Zone[]): Zone[] {
  return zones.map((z) => {
    if (z.regionId) return z;
    const seed = SEED_ZONES.find((s) => s.id === z.id);
    return seed?.regionId ? { ...z, regionId: seed.regionId, comuna: seed.comuna } : z;
  });
}

/**
 * Une versiones repetidas (misma organización, temporada y año) que pudieron crearse antes de
 * existir la validación. Se conserva la primera y se reasignan zonas, equipo, niños y asistencia.
 */
function dedupeVersions(st: PersistedState): PersistedState {
  const keep = new Map<string, string>();
  const remap = new Map<string, string>();
  st.versions.forEach((v) => {
    const key = `${v.orgId}|${v.season}|${v.year}`;
    const first = keep.get(key);
    if (first) remap.set(v.id, first);
    else keep.set(key, v.id);
  });
  if (remap.size === 0) return st;
  const re = <T extends { versionId: string }>(x: T): T => ({ ...x, versionId: remap.get(x.versionId) ?? x.versionId });
  const uniq = <T,>(items: T[], keyOf: (t: T) => string): T[] => {
    const seen = new Set<string>();
    return items.filter((i) => {
      const k = keyOf(i);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  // Tramos repetidos (misma zona y fechas) tras unir versiones: se conserva el primero y se reasigna lo que lo usaba.
  const tramoRemap = new Map<string, string>();
  const seenTramo = new Map<string, string>();
  const tramos: Tramo[] = [];
  st.tramos.map(re).forEach((t) => {
    const key = `${t.versionId}|${t.zoneId}|${t.startDate}|${t.endDate}`;
    const first = seenTramo.get(key);
    if (first) tramoRemap.set(t.id, first);
    else {
      seenTramo.set(key, t.id);
      tramos.push(t);
    }
  });
  const reTramo = <T extends { tramoId?: string }>(x: T): T =>
    x.tramoId && tramoRemap.has(x.tramoId) ? { ...x, tramoId: tramoRemap.get(x.tramoId) } : x;
  // Grupos repetidos (mismo tutor, zona y versión) tras unir versiones.
  const groupRemap = new Map<string, string>();
  const seenGroup = new Map<string, string>();
  const groups: Group[] = [];
  st.groups.map(re).forEach((g) => {
    const key = `${g.versionId}|${g.zoneId}|${g.tutorId}`;
    const first = seenGroup.get(key);
    if (first) groupRemap.set(g.id, first);
    else {
      seenGroup.set(key, g.id);
      groups.push(g);
    }
  });
  const reGroup = <T extends { groupId?: string | null }>(x: T): T =>
    x.groupId && groupRemap.has(x.groupId) ? { ...x, groupId: groupRemap.get(x.groupId) } : x;
  return {
    ...st,
    versions: st.versions.filter((v) => !remap.has(v.id)),
    groups,
    tramos,
    sessions: uniq(st.sessions.map(re).map(reTramo), (x) => x.id),
    staffAssignments: uniq(st.staffAssignments.map(re).map(reTramo), (a) => `${a.tramoId}|${a.userId}`),
    students: st.students.map(re).map(reGroup),
    attendance: st.attendance.map(re).map(reTramo).map(reGroup),
  };
}

const initialState: PersistedState = {
  orgs: SEED_ORGS,
  users: SEED_USERS,
  zones: SEED_ZONES,
  versions: SEED_VERSIONS,
  schemaVersion: SCHEMA_VERSION,
  tramos: SEED_TRAMOS,
  sessions: SEED_SESSIONS,
  groups: SEED_GROUPS,
  staffAssignments: SEED_STAFF_ASSIGNMENTS,
  students: SEED_STUDENTS,
  consents: SEED_CONSENTS,
  attendance: SEED_ATTENDANCE,
};

/** Pone los grupos al día tras un cambio en las asignaciones de equipo (reglas D3). */
function withGroups(prev: PersistedState, next: PersistedState): PersistedState {
  const slice = syncGroups(
    { users: prev.users, staffAssignments: prev.staffAssignments },
    { users: next.users, staffAssignments: next.staffAssignments, groups: next.groups, students: next.students, attendance: next.attendance }
  );
  return slice.groups === next.groups && slice.students === next.students ? next : { ...next, groups: slice.groups, students: slice.students };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PersistedState>(initialState);
  /** setState para cambios que pueden alterar quién atiende cada zona: reajusta los grupos. */
  const setStateG = useCallback(
    (fn: (prev: PersistedState) => PersistedState) => setState((prev) => withGroups(prev, fn(prev))),
    []
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted && raw) {
          const parsed = JSON.parse(raw) as LoadedState;
          // Se suman los ejemplos nuevos que falten (por id) sin tocar lo ya guardado.
          const merged: LoadedState = {
            ...parsed,
            orgs: parsed.orgs?.length ? parsed.orgs : SEED_ORGS,
            users: parsed.users?.length ? parsed.users : SEED_USERS,
            zones: parsed.zones?.length ? withSeedLocation(parsed.zones) : SEED_ZONES,
            versions: parsed.versions?.length ? parsed.versions : SEED_VERSIONS,
            students: mergeSeed(parsed.students, SEED_STUDENTS),
            consents: withSeedContacts(mergeSeed(parsed.consents, SEED_CONSENTS)),
            attendance: mergeSeed(parsed.attendance, SEED_ATTENDANCE),
            zoneAssignments: parsed.zoneAssignments,
            staffAssignments: parsed.staffAssignments ?? (parsed.schemaVersion ? [] : (SEED_STAFF_ASSIGNMENTS as LoadedState['staffAssignments'])),
          };
          if (mounted) setState(dedupeVersions(migrateState(merged, SEED_TRAMOS)));
        }
      } catch {
        // mantener inicial
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  useEffect(() => {
    if (!ready) return;
    setState((prev) => {
      const now = new Date();
      let changed = false;
      const attendance = prev.attendance.map((r) => {
        if (r.groupPhotoId && r.photoRetainedUntil && !isPhotoRetained(r.photoRetainedUntil, now)) {
          changed = true;
          return { ...r, groupPhotoId: undefined };
        }
        return r;
      });
      return changed ? { ...prev, attendance } : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // ---- Lecturas ----
  const getOrg = useCallback((id: string) => state.orgs.find((o) => o.id === id), [state.orgs]);
  const getUser = useCallback((id: string) => state.users.find((u) => u.id === id), [state.users]);
  const getZone = useCallback((id: string) => state.zones.find((z) => z.id === id), [state.zones]);
  const getVersion = useCallback((id: string) => state.versions.find((v) => v.id === id), [state.versions]);
  const getStudent = useCallback((id: string) => state.students.find((s) => s.id === id), [state.students]);
  const getStudentByQr = useCallback(
    (qrToken: string) => state.students.find((s) => s.qrToken.toUpperCase() === qrToken.trim().toUpperCase()),
    [state.students]
  );
  const getActiveConsent = useCallback(
    (studentId: string) => state.consents.find((c) => c.studentId === studentId && !c.revokedAt),
    [state.consents]
  );
  const getGroup = useCallback((id: string) => state.groups.find((g) => g.id === id), [state.groups]);
  const groupsOfZone = useCallback(
    (versionId: string, zoneId: string) =>
      state.groups
        .filter((g) => g.versionId === versionId && g.zoneId === zoneId)
        .sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name, 'es')),
    [state.groups]
  );
  const groupOfTutor = useCallback(
    (userId: string, versionId: string, zoneId: string) => findGroupOfTutor(state.groups, versionId, zoneId, userId),
    [state.groups]
  );
  const groupName = useCallback(
    (groupId: string) => {
      const g = state.groups.find((x) => x.id === groupId);
      return g ? groupDisplayName(g, state.users) : 'Sin grupo';
    },
    [state.groups, state.users]
  );
  const moveStudentToGroup = useCallback((studentId: string, groupId: string | null) => {
    setState((prev) => {
      const student = prev.students.find((x) => x.id === studentId);
      if (!student) return prev;
      // Solo a un grupo activo de la misma zona y versión del niño.
      if (groupId) {
        const g = prev.groups.find((x) => x.id === groupId);
        if (!g || g.archived || g.zoneId !== student.zoneId || g.versionId !== student.versionId) return prev;
      }
      return { ...prev, students: prev.students.map((x) => (x.id === studentId ? { ...x, groupId } : x)) };
    });
  }, []);
  const getTramo = useCallback((id: string) => state.tramos.find((t) => t.id === id), [state.tramos]);
  const tramosOf = useCallback(
    (versionId: string, zoneId: string) =>
      state.tramos
        .filter((t) => t.versionId === versionId && t.zoneId === zoneId)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [state.tramos]
  );
  const sessionsOfTramo = useCallback(
    (tramoId: string) => state.sessions.filter((x) => x.tramoId === tramoId).sort((a, b) => a.date.localeCompare(b.date)),
    [state.sessions]
  );
  const versionsInOrg = useCallback(
    (orgId: string) => state.versions.filter((v) => v.orgId === orgId),
    [state.versions]
  );
  const findVersion = useCallback(
    (orgId: string, season: Season, year: number) =>
      state.versions.find((v) => v.orgId === orgId && v.season === season && v.year === year),
    [state.versions]
  );
  const zonesInOrg = useCallback((orgId: string) => state.zones.filter((z) => z.orgId === orgId), [state.zones]);
  const usersInOrg = useCallback((orgId: string) => state.users.filter((u) => u.orgIds.includes(orgId)), [state.users]);
  const activeOrgIdsOf = useCallback(
    (userId: string) => {
      const u = state.users.find((x) => x.id === userId);
      return (u?.orgIds ?? []).filter((id) => state.orgs.find((o) => o.id === id)?.license.status !== 'suspendida');
    },
    [state.users, state.orgs]
  );

  const zonesInVersion = useCallback(
    (versionId: string) => {
      const ids = state.tramos.filter((t) => t.versionId === versionId).map((t) => t.zoneId);
      return state.zones.filter((z) => ids.includes(z.id));
    },
    [state.tramos, state.zones]
  );

  const visibleZonesInVersion = useCallback(
    (userId: string | null, role: string | null, versionId: string): Zone[] => {
      const participating = zonesInVersion(versionId);
      if (role === 'admin' || role === 'superusuario') return participating;
      if (!userId) return [];
      const myZoneIds = state.staffAssignments
        .filter((a) => a.versionId === versionId && a.userId === userId)
        .map((a) => a.zoneId);
      return participating.filter((z) => myZoneIds.includes(z.id));
    },
    [zonesInVersion, state.staffAssignments]
  );

  const buildView = useCallback(
    (student: Student): StudentEnrollmentView => {
      const consent = state.consents.find((c) => c.studentId === student.id && !c.revokedAt);
      return {
        student,
        zone: state.zones.find((z) => z.id === student.zoneId),
        consent,
        hasActiveConsent: Boolean(consent),
        isEnrolled: Boolean(student.referencePhotoId),
      };
    },
    [state.consents, state.zones]
  );

  const listStudents = useCallback(
    ({ versionId, zoneIds }: { versionId?: string; zoneIds?: string[] }) =>
      state.students
        .filter((s) => (versionId ? s.versionId === versionId : true))
        .filter((s) => (zoneIds ? zoneIds.includes(s.zoneId) : true))
        .map(buildView),
    [state.students, buildView]
  );

  const getEnrollmentView = useCallback(
    (studentId: string) => {
      const s = state.students.find((x) => x.id === studentId);
      return s ? buildView(s) : undefined;
    },
    [state.students, buildView]
  );

  // ---- Organizaciones ----
  const createOrganization: AppStoreValue['createOrganization'] = useCallback((name, type, license) => {
    const org: Organization = { id: uid('org'), name, type, license };
    setState((prev) => ({ ...prev, orgs: [...prev.orgs, org] }));
    return org;
  }, []);

  const setLicenseStatus = useCallback((orgId: string, status: LicenseStatus) => {
    setState((prev) => ({
      ...prev,
      orgs: prev.orgs.map((o) => (o.id === orgId ? { ...o, license: { ...o.license, status } } : o)),
    }));
  }, []);

  // ---- Administración ----
  const createVersion: AppStoreValue['createVersion'] = useCallback((orgId, season, year) => {
    const existing = state.versions.find((v) => v.orgId === orgId && v.season === season && v.year === year);
    if (existing) return { error: `Ya existe la versión ${season} ${year}. Solo se puede crear una vez.` };
    const version: ProgramVersion = { id: uid('v'), orgId, season, year };
    setState((prev) => ({ ...prev, versions: [...prev.versions, version] }));
    return version;
  }, []);

  const createZone: AppStoreValue['createZone'] = useCallback((orgId, { name, address, kind, contact, regionId, comuna }) => {
    const zone: Zone = { id: uid('z'), orgId, name, address, kind, regionId, comuna, contact, contactLog: [] };
    setState((prev) => ({ ...prev, zones: [...prev.zones, zone] }));
    return zone;
  }, []);

  const getUserByEmail = useCallback(
    (email: string) => {
      const e = email.trim().toLowerCase();
      return state.users.find((u) => u.email.trim().toLowerCase() === e);
    },
    [state.users]
  );

  const inviteUser: AppStoreValue['inviteUser'] = useCallback(
    (orgId, email, role) => {
      const e = email.trim().toLowerCase();
      const existing = state.users.find((u) => u.email.trim().toLowerCase() === e);
      if (existing) {
        // Un tutor que ya existe en otra organización: se le suma esta (un solo usuario).
        if (orgId && existing.role === 'tutor' && role === 'tutor') {
          if (existing.orgIds.includes(orgId)) return { error: 'Este correo ya pertenece a tu organización.' };
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === existing.id ? { ...u, orgIds: [...u.orgIds, orgId] } : u)),
          }));
          return { ...existing, orgIds: [...existing.orgIds, orgId], existing: true };
        }
        return { error: 'Ya existe un usuario con ese correo.' };
      }
      const user: User = { id: uid('u'), orgIds: orgId ? [orgId] : [], name: '', role, email: email.trim(), status: 'invitado' };
      setState((prev) => ({ ...prev, users: [...prev.users, user] }));
      return user;
    },
    [state.users]
  );

  const changeUserRole = useCallback((userId: string, role: StaffRole) => {
    setStateG((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
    }));
  }, []);

  const setUserEmail: AppStoreValue['setUserEmail'] = useCallback(
    (userId, email) => {
      const e = email.trim().toLowerCase();
      if (state.users.some((u) => u.id !== userId && u.email.trim().toLowerCase() === e)) {
        return { error: 'Ya existe un usuario con ese correo.' };
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, email: email.trim() } : u)),
      }));
      return { ok: true };
    },
    [state.users]
  );

  const setUserName = useCallback((userId: string, name: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, name } : u)),
    }));
  }, []);

  const setUserSelfie = useCallback((userId: string, selfiePhotoId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, selfiePhotoId } : u)),
    }));
  }, []);

  const removeUser = useCallback((userId: string, orgId?: string) => {
    setStateG((prev) => {
      const u = prev.users.find((x) => x.id === userId);
      if (u && orgId && u.orgIds.length > 1 && u.orgIds.includes(orgId)) {
        // Pertenece a otras organizaciones: solo se quita de esta y de sus tramos.
        const orgVersionIds = new Set(prev.versions.filter((v) => v.orgId === orgId).map((v) => v.id));
        return {
          ...prev,
          users: prev.users.map((x) => (x.id === userId ? { ...x, orgIds: x.orgIds.filter((id) => id !== orgId) } : x)),
          staffAssignments: prev.staffAssignments.filter((a) => !(a.userId === userId && orgVersionIds.has(a.versionId))),
        };
      }
      return {
        ...prev,
        users: prev.users.filter((x) => x.id !== userId),
        staffAssignments: prev.staffAssignments.filter((a) => a.userId !== userId),
      };
    });
  }, []);

  const resendInvite = useCallback((userId: string) => {
    // En la demo, reponer el estado 'invitado' y limpiar clave (simbólico).
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, status: 'invitado', passwordHash: undefined } : u
      ),
    }));
  }, []);

  const completeEnrollment: AppStoreValue['completeEnrollment'] = useCallback(
    (userId, { name, passwordHash, selfiePhotoId }) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, name, passwordHash, selfiePhotoId, status: 'activo' } : u
        ),
      }));
    },
    []
  );

  const setUserPassword = useCallback((userId: string, passwordHash: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, passwordHash } : u)),
    }));
  }, []);

  const orgCloseDays = (st: PersistedState, versionId: string): number => {
    const orgId = st.versions.find((v) => v.id === versionId)?.orgId;
    return st.orgs.find((o) => o.id === orgId)?.attendanceCloseBusinessDays ?? DEFAULT_CLOSE_BUSINESS_DAYS;
  };

  const validateTramoData = (d: { startDate: string; endDate: string; baseStart: string; baseEnd: string }): string | null => {
    if (!isDateKey(d.startDate) || !isDateKey(d.endDate)) return 'Usa fechas con formato AAAA-MM-DD.';
    if (d.endDate < d.startDate) return 'La fecha de término no puede ser anterior al inicio.';
    if (!isTimeText(d.baseStart) || !isTimeText(d.baseEnd)) return 'Usa horas con formato HH:MM.';
    if (d.baseEnd <= d.baseStart) return 'La hora de término debe ser posterior al inicio.';
    return null;
  };

  const addTramo: AppStoreValue['addTramo'] = useCallback(
    (versionId, zoneId, data) => {
      const invalid = validateTramoData(data);
      if (invalid) return { error: invalid };
      const conflict = overlappingTramo(data, state.tramos.filter((t) => t.versionId === versionId && t.zoneId === zoneId));
      if (conflict) {
        return { error: `Se cruza con otro tramo de esta zona (${conflict.startDate} a ${conflict.endDate}).`, conflictWith: conflict };
      }
      const tramo: Tramo = { id: uid('tr'), versionId, zoneId, ...data };
      setState((prev) => ({
        ...prev,
        tramos: [...prev.tramos, tramo],
        sessions: [...prev.sessions, ...generateSessions(tramo, orgCloseDays(prev, versionId))],
      }));
      return tramo;
    },
    [state.tramos]
  );

  const updateTramo: AppStoreValue['updateTramo'] = useCallback(
    (id, data) => {
      const current = state.tramos.find((t) => t.id === id);
      if (!current) return { error: 'No se encontró el tramo.' };
      if (isTramoStarted(current)) return { error: 'El tramo ya inició: no se pueden cambiar sus fechas.' };
      const invalid = validateTramoData(data);
      if (invalid) return { error: invalid };
      const conflict = overlappingTramo(
        data,
        state.tramos.filter((t) => t.versionId === current.versionId && t.zoneId === current.zoneId),
        id
      );
      if (conflict) {
        return { error: `Se cruza con otro tramo de esta zona (${conflict.startDate} a ${conflict.endDate}).`, conflictWith: conflict };
      }
      setState((prev) => {
        const updated: Tramo = { ...current, ...data };
        const old = new Map(prev.sessions.filter((x) => x.tramoId === id).map((x) => [x.date, x]));
        // Los días que se mantienen conservan lo editado (horario, "sin sesión").
        const regenerated = generateSessions(updated, orgCloseDays(prev, updated.versionId)).map((x) => {
          const prevSession = old.get(x.date);
          return prevSession ? { ...x, startTime: prevSession.startTime, endTime: prevSession.endTime, cancelled: prevSession.cancelled } : x;
        });
        return {
          ...prev,
          tramos: prev.tramos.map((t) => (t.id === id ? updated : t)),
          sessions: [...prev.sessions.filter((x) => x.tramoId !== id), ...regenerated],
        };
      });
      return { ok: true };
    },
    [state.tramos]
  );

  const deleteTramo: AppStoreValue['deleteTramo'] = useCallback(
    (id) => {
      const current = state.tramos.find((t) => t.id === id);
      if (!current) return { error: 'No se encontró el tramo.' };
      if (isTramoStarted(current)) return { error: 'El tramo ya inició: no se puede eliminar.' };
      setStateG((prev) => ({
        ...prev,
        tramos: prev.tramos.filter((t) => t.id !== id),
        sessions: prev.sessions.filter((x) => x.tramoId !== id),
        staffAssignments: prev.staffAssignments.filter((a) => a.tramoId !== id),
      }));
      return { ok: true };
    },
    [state.tramos]
  );

  const detachZoneFromVersion = useCallback((versionId: string, zoneId: string) => {
    setStateG((prev) => {
      const ids = new Set(prev.tramos.filter((t) => t.versionId === versionId && t.zoneId === zoneId).map((t) => t.id));
      return {
        ...prev,
        tramos: prev.tramos.filter((t) => !ids.has(t.id)),
        sessions: prev.sessions.filter((x) => !ids.has(x.tramoId)),
        staffAssignments: prev.staffAssignments.filter((a) => !ids.has(a.tramoId)),
      };
    });
  }, []);

  const setSessionTime: AppStoreValue['setSessionTime'] = useCallback((sessionId, startTime, endTime) => {
    if (!isTimeText(startTime) || !isTimeText(endTime)) return { error: 'Usa horas con formato HH:MM.' };
    if (endTime <= startTime) return { error: 'La hora de término debe ser posterior al inicio.' };
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((x) => (x.id === sessionId ? { ...x, startTime, endTime } : x)),
    }));
    return { ok: true };
  }, []);

  const setSessionCancelled = useCallback((sessionId: string, cancelled: boolean) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((x) => (x.id === sessionId ? { ...x, cancelled } : x)),
    }));
  }, []);

  const setCloseBusinessDays = useCallback((orgId: string, days: number) => {
    const n = Math.max(0, Math.min(10, Math.round(days)));
    setState((prev) => {
      const orgVersionIds = new Set(prev.versions.filter((v) => v.orgId === orgId).map((v) => v.id));
      const now = Date.now();
      return {
        ...prev,
        orgs: prev.orgs.map((o) => (o.id === orgId ? { ...o, attendanceCloseBusinessDays: n } : o)),
        // Solo se recalculan las sesiones que aún no cerraron.
        sessions: prev.sessions.map((x) =>
          orgVersionIds.has(x.versionId) && new Date(x.closesAt).getTime() > now
            ? { ...x, closesAt: closesAtFor(x.date, n) }
            : x
        ),
      };
    });
  }, []);

  /** Sesiones (con su organización) de los tramos dados, para revisar choques de horario. */
  const scheduledOf = useCallback(
    (tramoIds: Set<string>): ScheduledSession[] =>
      state.sessions
        .filter((x) => tramoIds.has(x.tramoId))
        .map((x) => ({
          id: x.id,
          date: x.date,
          startTime: x.startTime,
          endTime: x.endTime,
          cancelled: x.cancelled,
          orgId: state.versions.find((v) => v.id === x.versionId)?.orgId ?? '',
          zoneId: x.zoneId,
        })),
    [state.sessions, state.versions]
  );

  /** Mensaje de choque entre el tramo y las demás asignaciones del tutor (todas sus organizaciones), o null. */
  const conflictFor = useCallback(
    (userId: string, tramoId: string, assumedTramoIds: string[] = []): string | null => {
      const user = state.users.find((u) => u.id === userId);
      const tramo = state.tramos.find((t) => t.id === tramoId);
      if (!user || user.role !== 'tutor' || !tramo) return null;
      const others = new Set([
        ...state.staffAssignments.filter((a) => a.userId === userId).map((a) => a.tramoId),
        ...assumedTramoIds,
      ]);
      others.delete(tramoId);
      const candidateOrg = state.versions.find((v) => v.id === tramo.versionId)?.orgId ?? '';
      const conflicts = findScheduleConflicts(scheduledOf(new Set([tramoId])), scheduledOf(others), candidateOrg);
      if (conflicts.length === 0) return null;
      return conflictMessage(conflicts, (zid) => state.zones.find((z) => z.id === zid)?.name ?? zid, formatDate);
    },
    [state.users, state.tramos, state.staffAssignments, state.versions, state.zones, scheduledOf]
  );

  const assignStaff: AppStoreValue['assignStaff'] = useCallback(
    (tramoId, userId, assumedTramoIds = []) => {
      const t = state.tramos.find((x) => x.id === tramoId);
      if (!t) return { error: 'No se encontró el tramo.' };
      const conflict = conflictFor(userId, tramoId, assumedTramoIds);
      if (conflict) return { error: conflict };
      setStateG((prev) => {
        if (prev.staffAssignments.some((a) => a.tramoId === tramoId && a.userId === userId)) return prev;
        return {
          ...prev,
          staffAssignments: [
            ...prev.staffAssignments,
            { id: uid('sa'), userId, tramoId, versionId: t.versionId, zoneId: t.zoneId },
          ],
        };
      });
      return { ok: true };
    },
    [state.tramos, conflictFor]
  );

  const unassignStaff = useCallback((tramoId: string, userId: string) => {
    setStateG((prev) => ({
      ...prev,
      staffAssignments: prev.staffAssignments.filter((a) => !(a.tramoId === tramoId && a.userId === userId)),
    }));
  }, []);

  const copyStaffFromPreviousTramo: AppStoreValue['copyStaffFromPreviousTramo'] = useCallback(
    (tramoId) => {
      const none = { copied: 0, blocked: [] as string[] };
      const t = state.tramos.find((x) => x.id === tramoId);
      if (!t) return none;
      const previous = state.tramos
        .filter((x) => x.versionId === t.versionId && x.zoneId === t.zoneId && x.endDate < t.startDate)
        .sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
      if (!previous) return none;
      const candidates = state.staffAssignments.filter(
        (a) => a.tramoId === previous.id && !state.staffAssignments.some((b) => b.tramoId === tramoId && b.userId === a.userId)
      );
      // Cada tutor pasa por la revisión de cruces; los que chocan se omiten.
      const toCopy = candidates.filter((a) => !conflictFor(a.userId, tramoId));
      const blocked = candidates
        .filter((a) => !toCopy.includes(a))
        .map((a) => state.users.find((u) => u.id === a.userId)?.name || state.users.find((u) => u.id === a.userId)?.email || a.userId);
      if (toCopy.length > 0) {
        setStateG((prev) => ({
          ...prev,
          staffAssignments: [
            ...prev.staffAssignments,
            ...toCopy.map((a) => ({ id: uid('sa'), userId: a.userId, tramoId, versionId: t.versionId, zoneId: t.zoneId })),
          ],
        }));
      }
      return { copied: toCopy.length, blocked };
    },
    [state.tramos, state.staffAssignments, state.users, conflictFor]
  );

  const logZoneContact = useCallback((zoneId: string, reason: string, byUserId?: string) => {
    setState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) =>
        z.id === zoneId
          ? { ...z, contactLog: [{ id: uid('log'), at: new Date().toISOString(), reason, byUserId }, ...z.contactLog] }
          : z
      ),
    }));
  }, []);

  // ---- Onboarding ----
  const enrollStudent: AppStoreValue['enrollStudent'] = useCallback((args) => {
    const student: Student = {
      id: uid('s'),
      orgId: args.orgId,
      name: args.name,
      birthDate: args.birthDate,
      grade: args.grade,
      run: args.run,
      regionId: args.regionId,
      comuna: args.comuna,
      versionId: args.versionId,
      zoneId: args.zoneId,
      qrToken: `FP-${args.versionId}-${uid('S')}`,
      groupId: groupForNewStudent(state.groups, args.versionId, args.zoneId, args.enrolledByUserId),
      referencePhotoId: args.referencePhotoId,
      enrollmentChannel: args.enrollmentChannel,
      enrolledByUserId: args.enrolledByUserId,
      enrolledAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, students: [...prev.students, student] }));
    return student;
  }, [state.groups]);

  const signConsent: AppStoreValue['signConsent'] = useCallback(({ studentId, guardian, signaturePng }) => {
    const consent: Consent = {
      id: uid('consent'),
      studentId,
      guardian: { ...guardian, verified: true },
      signaturePng,
      documentHash: uid('hash'),
      signedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      consents: [
        ...prev.consents.map((c) =>
          c.studentId === studentId && !c.revokedAt ? { ...c, revokedAt: new Date().toISOString() } : c
        ),
        consent,
      ],
    }));
    return consent;
  }, []);

  const revokeConsent = useCallback((studentId: string) => {
    setState((prev) => ({
      ...prev,
      consents: prev.consents.map((c) =>
        c.studentId === studentId && !c.revokedAt ? { ...c, revokedAt: new Date().toISOString() } : c
      ),
      students: prev.students.map((s) => (s.id === studentId ? { ...s, referencePhotoId: undefined } : s)),
    }));
  }, []);

  // ---- Asistencia ----
  const confirmAttendance: AppStoreValue['confirmAttendance'] = useCallback(
    ({ versionId, zoneId, entries, confirmedBy, groupPhotoId, groupId, sessionId }) => {
      const now = new Date().toISOString();
      const day = localDayKey(now);
      // Con sesión elegida se usa esa sesión y su tramo; solo sin ella se calcula por la fecha.
      const chosen = sessionId
        ? state.sessions.find((x) => x.id === sessionId && x.versionId === versionId && x.zoneId === zoneId)
        : undefined;
      const tramo = chosen
        ? state.tramos.find((t) => t.id === chosen.tramoId)
        : tramoOfDate(state.tramos.filter((t) => t.versionId === versionId && t.zoneId === zoneId), day);
      const session = chosen ?? (tramo ? state.sessions.find((x) => x.tramoId === tramo.id && x.date === day) : undefined);
      const record: AttendanceRecord = {
        id: uid('att'),
        date: now,
        versionId,
        zoneId,
        tramoId: tramo?.id,
        sessionId: session?.id,
        groupId,
        entries,
        confirmedBy,
        confirmedAt: now,
        groupPhotoId: groupPhotoId ?? uid('groupphoto'),
        photoRetainedUntil: photoRetentionDeadline(now, tramo),
      };
      setState((prev) => ({ ...prev, attendance: [record, ...prev.attendance] }));
      return record;
    },
    [state.tramos, state.sessions]
  );

  const listAttendance = useCallback(
    ({ versionId, zoneIds }: { versionId?: string; zoneIds?: string[] }) =>
      state.attendance
        .filter((r) => (versionId ? r.versionId === versionId : true))
        .filter((r) => (zoneIds ? zoneIds.includes(r.zoneId) : true)),
    [state.attendance]
  );

  const purgeExpiredPhotos: AppStoreValue['purgeExpiredPhotos'] = useCallback(() => {
    const now = new Date();
    let purged = 0;
    setState((prev) => {
      const attendance = prev.attendance.map((r) => {
        if (r.groupPhotoId && r.photoRetainedUntil && !isPhotoRetained(r.photoRetainedUntil, now)) {
          purged += 1;
          return { ...r, groupPhotoId: undefined };
        }
        return r;
      });
      return purged > 0 ? { ...prev, attendance } : prev;
    });
    return purged;
  }, []);

  const resetDemo = useCallback(() => setState(initialState), []);

  const value = useMemo<AppStoreValue>(
    () => ({
      ready,
      orgs: state.orgs,
      users: state.users,
      zones: state.zones,
      versions: state.versions,
      tramos: state.tramos,
      sessions: state.sessions,
      groups: state.groups,
      staffAssignments: state.staffAssignments,
      students: state.students,
      consents: state.consents,
      attendance: state.attendance,
      getOrg,
      getUser,
      getZone,
      getVersion,
      getStudent,
      getStudentByQr,
      getActiveConsent,
      getGroup,
      groupsOfZone,
      groupOfTutor,
      groupName,
      moveStudentToGroup,
      getTramo,
      tramosOf,
      sessionsOfTramo,
      versionsInOrg,
      findVersion,
      zonesInOrg,
      usersInOrg,
      activeOrgIdsOf,
      zonesInVersion,
      visibleZonesInVersion,
      listStudents,
      getEnrollmentView,
      createOrganization,
      setLicenseStatus,
      getUserByEmail,
      inviteUser,
      changeUserRole,
      setUserEmail,
      setUserName,
      setUserSelfie,
      removeUser,
      resendInvite,
      completeEnrollment,
      setUserPassword,
      createVersion,
      createZone,
      addTramo,
      updateTramo,
      deleteTramo,
      detachZoneFromVersion,
      setSessionTime,
      setSessionCancelled,
      setCloseBusinessDays,
      assignStaff,
      unassignStaff,
      copyStaffFromPreviousTramo,
      logZoneContact,
      enrollStudent,
      signConsent,
      revokeConsent,
      confirmAttendance,
      listAttendance,
      purgeExpiredPhotos,
      resetDemo,
    }),
    [
      ready,
      state,
      getOrg,
      getUser,
      getZone,
      getVersion,
      getStudent,
      getStudentByQr,
      getActiveConsent,
      getGroup,
      groupsOfZone,
      groupOfTutor,
      groupName,
      moveStudentToGroup,
      getTramo,
      tramosOf,
      sessionsOfTramo,
      versionsInOrg,
      findVersion,
      zonesInOrg,
      usersInOrg,
      activeOrgIdsOf,
      zonesInVersion,
      visibleZonesInVersion,
      listStudents,
      getEnrollmentView,
      createOrganization,
      setLicenseStatus,
      getUserByEmail,
      inviteUser,
      changeUserRole,
      setUserEmail,
      setUserName,
      setUserSelfie,
      removeUser,
      resendInvite,
      completeEnrollment,
      setUserPassword,
      createVersion,
      createZone,
      addTramo,
      updateTramo,
      deleteTramo,
      detachZoneFromVersion,
      setSessionTime,
      setSessionCancelled,
      setCloseBusinessDays,
      assignStaff,
      unassignStaff,
      copyStaffFromPreviousTramo,
      logZoneContact,
      enrollStudent,
      signConsent,
      revokeConsent,
      confirmAttendance,
      listAttendance,
      purgeExpiredPhotos,
      resetDemo,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore debe usarse dentro de <AppStoreProvider>');
  return ctx;
}
