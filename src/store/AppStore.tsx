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
  Guardian,
  License,
  LicenseStatus,
  Organization,
  OrgType,
  ProgramVersion,
  Season,
  StaffAssignment,
  StaffRole,
  Student,
  StudentEnrollmentView,
  User,
  Zone,
  ZoneAssignment,
  ZoneContact,
  ZoneKind,
} from '@/domain/types';
import {
  SEED_ATTENDANCE,
  SEED_CONSENTS,
  SEED_ORGS,
  SEED_STAFF_ASSIGNMENTS,
  SEED_STUDENTS,
  SEED_USERS,
  SEED_VERSIONS,
  SEED_ZONES,
  SEED_ZONE_ASSIGNMENTS,
} from '@/domain/seed';
import { isPhotoRetained, photoRetentionDeadline } from '@/domain/retention';

const STORAGE_KEY = 'familias-primero/state/v4';

interface PersistedState {
  orgs: Organization[];
  users: User[];
  zones: Zone[];
  versions: ProgramVersion[];
  zoneAssignments: ZoneAssignment[];
  staffAssignments: StaffAssignment[];
  students: Student[];
  consents: Consent[];
  attendance: AttendanceRecord[];
}

interface AppStoreValue {
  ready: boolean;
  orgs: Organization[];
  users: User[];
  zones: Zone[];
  versions: ProgramVersion[];
  zoneAssignments: ZoneAssignment[];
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
  getZoneAssignment: (versionId: string, zoneId: string) => ZoneAssignment | undefined;

  /** Versiones de una organización. */
  versionsInOrg: (orgId: string) => ProgramVersion[];
  /** Busca una versión de la organización por temporada y año. */
  findVersion: (orgId: string, season: Season, year: number) => ProgramVersion | undefined;
  /** Zonas (catálogo) de una organización. */
  zonesInOrg: (orgId: string) => Zone[];
  /** Usuarios de una organización. */
  usersInOrg: (orgId: string) => User[];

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
  inviteUser: (orgId: string | null, email: string, role: StaffRole) => User | { error: string };
  /** Cambia el rol de un usuario (superusuario). */
  changeUserRole: (userId: string, role: StaffRole) => void;
  /** Cambia el correo de un usuario (valida que no esté en uso). */
  setUserEmail: (userId: string, email: string) => { ok: true } | { error: string };
  /** Cambia el nombre de un usuario. */
  setUserName: (userId: string, name: string) => void;
  /** Cambia la selfie de un usuario. */
  setUserSelfie: (userId: string, selfiePhotoId: string) => void;
  /** Quita un usuario del equipo (y sus asignaciones de zona). */
  removeUser: (userId: string) => void;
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
  attachZoneToVersion: (versionId: string, zoneId: string, startDate: string, endDate: string) => ZoneAssignment;
  detachZoneFromVersion: (versionId: string, zoneId: string) => void;
  assignStaff: (versionId: string, userId: string, zoneId: string) => void;
  unassignStaff: (versionId: string, userId: string, zoneId: string) => void;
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
  return {
    ...st,
    versions: st.versions.filter((v) => !remap.has(v.id)),
    zoneAssignments: uniq(st.zoneAssignments.map(re), (a) => `${a.versionId}|${a.zoneId}`),
    staffAssignments: uniq(st.staffAssignments.map(re), (a) => `${a.versionId}|${a.userId}|${a.zoneId}`),
    students: st.students.map(re),
    attendance: st.attendance.map(re),
  };
}

const initialState: PersistedState = {
  orgs: SEED_ORGS,
  users: SEED_USERS,
  zones: SEED_ZONES,
  versions: SEED_VERSIONS,
  zoneAssignments: SEED_ZONE_ASSIGNMENTS,
  staffAssignments: SEED_STAFF_ASSIGNMENTS,
  students: SEED_STUDENTS,
  consents: SEED_CONSENTS,
  attendance: SEED_ATTENDANCE,
};

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PersistedState>(initialState);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted && raw) {
          const parsed = JSON.parse(raw) as PersistedState;
          setState(dedupeVersions({
            orgs: parsed.orgs?.length ? parsed.orgs : SEED_ORGS,
            users: parsed.users?.length ? parsed.users : SEED_USERS,
            zones: parsed.zones?.length ? withSeedLocation(parsed.zones) : SEED_ZONES,
            versions: parsed.versions?.length ? parsed.versions : SEED_VERSIONS,
            zoneAssignments: parsed.zoneAssignments ?? SEED_ZONE_ASSIGNMENTS,
            staffAssignments: parsed.staffAssignments ?? SEED_STAFF_ASSIGNMENTS,
            // Se suman los ejemplos nuevos que falten (por id) sin tocar lo ya guardado.
            students: mergeSeed(parsed.students, SEED_STUDENTS),
            consents: withSeedContacts(mergeSeed(parsed.consents, SEED_CONSENTS)),
            attendance: mergeSeed(parsed.attendance, SEED_ATTENDANCE),
          }));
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
  const getZoneAssignment = useCallback(
    (versionId: string, zoneId: string) =>
      state.zoneAssignments.find((a) => a.versionId === versionId && a.zoneId === zoneId),
    [state.zoneAssignments]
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
  const usersInOrg = useCallback((orgId: string) => state.users.filter((u) => u.orgId === orgId), [state.users]);

  const zonesInVersion = useCallback(
    (versionId: string) => {
      const ids = state.zoneAssignments.filter((a) => a.versionId === versionId).map((a) => a.zoneId);
      return state.zones.filter((z) => ids.includes(z.id));
    },
    [state.zoneAssignments, state.zones]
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
      if (state.users.some((u) => u.email.trim().toLowerCase() === e)) {
        return { error: 'Ya existe un usuario con ese correo.' };
      }
      const user: User = { id: uid('u'), orgId, name: '', role, email: email.trim(), status: 'invitado' };
      setState((prev) => ({ ...prev, users: [...prev.users, user] }));
      return user;
    },
    [state.users]
  );

  const changeUserRole = useCallback((userId: string, role: StaffRole) => {
    setState((prev) => ({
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

  const removeUser = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      staffAssignments: prev.staffAssignments.filter((a) => a.userId !== userId),
    }));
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

  const attachZoneToVersion: AppStoreValue['attachZoneToVersion'] = useCallback(
    (versionId, zoneId, startDate, endDate) => {
      const existing = state.zoneAssignments.find((a) => a.versionId === versionId && a.zoneId === zoneId);
      if (existing) {
        const updated = { ...existing, startDate, endDate };
        setState((prev) => ({
          ...prev,
          zoneAssignments: prev.zoneAssignments.map((a) => (a.id === existing.id ? updated : a)),
        }));
        return updated;
      }
      const assignment: ZoneAssignment = { id: uid('za'), versionId, zoneId, startDate, endDate };
      setState((prev) => ({ ...prev, zoneAssignments: [...prev.zoneAssignments, assignment] }));
      return assignment;
    },
    [state.zoneAssignments]
  );

  const detachZoneFromVersion = useCallback((versionId: string, zoneId: string) => {
    setState((prev) => ({
      ...prev,
      zoneAssignments: prev.zoneAssignments.filter((a) => !(a.versionId === versionId && a.zoneId === zoneId)),
      staffAssignments: prev.staffAssignments.filter((a) => !(a.versionId === versionId && a.zoneId === zoneId)),
    }));
  }, []);

  const assignStaff = useCallback((versionId: string, userId: string, zoneId: string) => {
    setState((prev) => {
      if (prev.staffAssignments.some((a) => a.versionId === versionId && a.userId === userId && a.zoneId === zoneId)) return prev;
      return { ...prev, staffAssignments: [...prev.staffAssignments, { id: uid('sa'), versionId, userId, zoneId }] };
    });
  }, []);

  const unassignStaff = useCallback((versionId: string, userId: string, zoneId: string) => {
    setState((prev) => ({
      ...prev,
      staffAssignments: prev.staffAssignments.filter(
        (a) => !(a.versionId === versionId && a.userId === userId && a.zoneId === zoneId)
      ),
    }));
  }, []);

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
      referencePhotoId: args.referencePhotoId,
      enrollmentChannel: args.enrollmentChannel,
      enrolledByUserId: args.enrolledByUserId,
      enrolledAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, students: [...prev.students, student] }));
    return student;
  }, []);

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
    ({ versionId, zoneId, entries, confirmedBy, groupPhotoId }) => {
      const now = new Date().toISOString();
      const assignment = state.zoneAssignments.find((a) => a.versionId === versionId && a.zoneId === zoneId);
      const record: AttendanceRecord = {
        id: uid('att'),
        date: now,
        versionId,
        zoneId,
        entries,
        confirmedBy,
        confirmedAt: now,
        groupPhotoId: groupPhotoId ?? uid('groupphoto'),
        photoRetainedUntil: photoRetentionDeadline(now, assignment),
      };
      setState((prev) => ({ ...prev, attendance: [record, ...prev.attendance] }));
      return record;
    },
    [state.zoneAssignments]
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
      zoneAssignments: state.zoneAssignments,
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
      getZoneAssignment,
      versionsInOrg,
      findVersion,
      zonesInOrg,
      usersInOrg,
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
      attachZoneToVersion,
      detachZoneFromVersion,
      assignStaff,
      unassignStaff,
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
      getZoneAssignment,
      versionsInOrg,
      findVersion,
      zonesInOrg,
      usersInOrg,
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
      attachZoneToVersion,
      detachZoneFromVersion,
      assignStaff,
      unassignStaff,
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
