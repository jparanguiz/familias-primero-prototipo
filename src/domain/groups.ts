import type { AttendanceRecord, Group, StaffAssignment, Student, User } from './types';

/**
 * Grupos por tutor dentro de una zona (D3 del spec tramos-grupos-tutores).
 *
 * Un grupo es de un tutor en una zona y versión. Se crea cuando el tutor queda
 * asignado a la zona (en cualquiera de sus tramos) y se quita cuando suelta su
 * último tramo de esa zona y versión.
 */

export const groupIdFor = (versionId: string, zoneId: string, tutorId: string) =>
  `grp_${versionId}_${zoneId}_${tutorId}`;

export interface GroupsSlice {
  users: User[];
  staffAssignments: StaffAssignment[];
  groups: Group[];
  students: Student[];
  attendance: AttendanceRecord[];
}

/** Clave (versión | zona | tutor) de cada tutor asignado a una zona. */
function membershipKeys(slice: Pick<GroupsSlice, 'users' | 'staffAssignments'>): Map<string, { versionId: string; zoneId: string; userId: string }> {
  const tutorIds = new Set(slice.users.filter((u) => u.role === 'tutor').map((u) => u.id));
  const out = new Map<string, { versionId: string; zoneId: string; userId: string }>();
  slice.staffAssignments.forEach((a) => {
    if (!tutorIds.has(a.userId)) return;
    out.set(`${a.versionId}|${a.zoneId}|${a.userId}`, { versionId: a.versionId, zoneId: a.zoneId, userId: a.userId });
  });
  return out;
}

const isActive = (g: Group) => !g.archived;

/**
 * Llega un tutor a la zona:
 *  - si ya tuvo grupo (archivado), se reactiva;
 *  - si no, se crea uno;
 *  - si la zona no tenía grupos activos, todos sus niños pasan a ese grupo
 *    (grupo único por defecto); si ya había, el grupo nuevo queda vacío.
 */
export function applyAssign(
  slice: GroupsSlice,
  m: { versionId: string; zoneId: string; userId: string }
): GroupsSlice {
  const tutor = slice.users.find((u) => u.id === m.userId);
  const id = groupIdFor(m.versionId, m.zoneId, m.userId);
  const inZone = (g: Group) => g.versionId === m.versionId && g.zoneId === m.zoneId;
  const othersActive = slice.groups.filter((g) => inZone(g) && isActive(g) && g.tutorId !== m.userId);
  const existing = slice.groups.find((g) => g.id === id);

  let groups: Group[];
  if (existing) {
    groups = slice.groups.map((g) => (g.id === id ? { ...g, archived: false } : g));
  } else {
    groups = [
      ...slice.groups,
      { id, versionId: m.versionId, zoneId: m.zoneId, tutorId: m.userId, name: `Grupo de ${tutor?.name || tutor?.email || 'tutor'}`, archived: false },
    ];
  }

  let students = slice.students;
  if (othersActive.length === 0) {
    students = students.map((s) =>
      s.versionId === m.versionId && s.zoneId === m.zoneId && s.groupId !== id ? { ...s, groupId: id } : s
    );
  }
  return { ...slice, groups, students };
}

/**
 * Sale un tutor de la zona:
 *  - su grupo se elimina si no tiene asistencia, o se archiva si la tiene;
 *  - si queda un solo grupo activo, sus niños (y los que estaban sin grupo) pasan a él;
 *  - si quedan varios (o ninguno), los niños del grupo quedan sin grupo.
 */
export function applyUnassign(
  slice: GroupsSlice,
  m: { versionId: string; zoneId: string; userId: string }
): GroupsSlice {
  const id = groupIdFor(m.versionId, m.zoneId, m.userId);
  const group = slice.groups.find((g) => g.id === id);
  if (!group) return slice;
  const hasAttendance = slice.attendance.some((r) => r.groupId === id);
  const groups = hasAttendance
    ? slice.groups.map((g) => (g.id === id ? { ...g, archived: true } : g))
    : slice.groups.filter((g) => g.id !== id);

  const remaining = groups.filter(
    (g) => g.versionId === m.versionId && g.zoneId === m.zoneId && isActive(g)
  );
  const inZone = (s: Student) => s.versionId === m.versionId && s.zoneId === m.zoneId;
  const students = slice.students.map((s) => {
    if (!inZone(s)) return s;
    if (remaining.length === 1 && (s.groupId === id || !s.groupId)) return { ...s, groupId: remaining[0].id };
    if (s.groupId === id) return { ...s, groupId: null };
    return s;
  });
  return { ...slice, groups, students };
}

/**
 * Pone los grupos al día con un cambio en las asignaciones de equipo: compara
 * quién estaba asignado antes y después (por zona y versión) y aplica las reglas.
 * Primero se procesan las salidas y después las llegadas.
 */
export function syncGroups(
  before: Pick<GroupsSlice, 'users' | 'staffAssignments'>,
  after: GroupsSlice
): GroupsSlice {
  const was = membershipKeys(before);
  const now = membershipKeys(after);
  let slice = after;
  was.forEach((m, key) => {
    if (!now.has(key)) slice = applyUnassign(slice, m);
  });
  now.forEach((m, key) => {
    if (!was.has(key)) slice = applyAssign(slice, m);
  });
  return slice;
}

/** Grupo activo del tutor en una zona y versión. */
export function groupOfTutor(groups: Group[], versionId: string, zoneId: string, tutorId: string): Group | undefined {
  return groups.find((g) => g.versionId === versionId && g.zoneId === zoneId && g.tutorId === tutorId && !g.archived);
}

/** Grupo que corresponde a un niño recién inscrito. */
export function groupForNewStudent(
  groups: Group[],
  versionId: string,
  zoneId: string,
  enrolledByUserId?: string
): string | null {
  const active = groups.filter((g) => g.versionId === versionId && g.zoneId === zoneId && !g.archived);
  const mine = enrolledByUserId ? active.find((g) => g.tutorId === enrolledByUserId) : undefined;
  if (mine) return mine.id;
  return active.length === 1 ? active[0].id : null;
}

/** Avisos para el coordinador de una zona. */
export function groupWarnings(groups: Group[], students: Student[], versionId: string, zoneId: string) {
  const zoneGroups = groups.filter((g) => g.versionId === versionId && g.zoneId === zoneId && !g.archived);
  const zoneStudents = students.filter((s) => s.versionId === versionId && s.zoneId === zoneId);
  const noGroup = zoneStudents.filter((s) => !s.groupId || !zoneGroups.some((g) => g.id === s.groupId)).length;
  const emptyGroups = zoneGroups.filter((g) => !zoneStudents.some((s) => s.groupId === g.id));
  return { noGroup, emptyGroups };
}

/** Nombre para mostrar: sigue al nombre actual del tutor ("Grupo de Lucía Tutora"). */
export function groupDisplayName(group: Group, users: User[]): string {
  const tutor = users.find((u) => u.id === group.tutorId);
  return `Grupo de ${tutor?.name || tutor?.email || group.name.replace(/^Grupo de /, '')}`;
}
