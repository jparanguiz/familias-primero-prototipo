import type { AttendanceRecord, Group, Organization, ProgramSession, ProgramVersion, StaffAssignment, User, Zone } from './types';

/**
 * Sesiones del día de un tutor, de todas sus organizaciones (solo las de licencia activa).
 * Se usan en el inicio del tutor y para preseleccionar la sesión al pasar asistencia.
 */

export interface TutorSessionView {
  sessionId: string;
  tramoId: string;
  versionId: string;
  zoneId: string;
  zoneName: string;
  orgId: string;
  orgName: string;
  date: string;
  startTime: string;
  endTime: string;
  groupId: string | null;
  groupName: string | null;
  /** 'registrada' si ya hay asistencia confirmada de su grupo en esa sesión. */
  status: 'pendiente' | 'registrada';
}

export interface SessionsData {
  users: User[];
  orgs: Organization[];
  versions: ProgramVersion[];
  zones: Zone[];
  sessions: ProgramSession[];
  staffAssignments: StaffAssignment[];
  groups: Group[];
  attendance: AttendanceRecord[];
}

export function sessionsForTutorOn(date: string, userId: string, data: SessionsData): TutorSessionView[] {
  const tramoIds = new Set(data.staffAssignments.filter((a) => a.userId === userId).map((a) => a.tramoId));
  const out: TutorSessionView[] = [];
  data.sessions.forEach((s) => {
    if (s.date !== date || s.cancelled || !tramoIds.has(s.tramoId)) return;
    const version = data.versions.find((v) => v.id === s.versionId);
    const org = data.orgs.find((o) => o.id === version?.orgId);
    if (!version || !org || org.license.status === 'suspendida') return;
    const group = data.groups.find(
      (g) => g.versionId === s.versionId && g.zoneId === s.zoneId && g.tutorId === userId && !g.archived
    );
    const tutor = data.users.find((u) => u.id === group?.tutorId);
    // Sin grupo en la zona no hay nada que registrar: queda pendiente y no toma el registro de otro grupo.
    const registered = group ? data.attendance.some((r) => r.sessionId === s.id && r.groupId === group.id) : false;
    out.push({
      sessionId: s.id,
      tramoId: s.tramoId,
      versionId: s.versionId,
      zoneId: s.zoneId,
      zoneName: data.zones.find((z) => z.id === s.zoneId)?.name ?? s.zoneId,
      orgId: org.id,
      orgName: org.name,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      groupId: group?.id ?? null,
      groupName: group ? `Grupo de ${tutor?.name || tutor?.email || 'tutor'}` : null,
      status: registered ? 'registrada' : 'pendiente',
    });
  });
  return out.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.zoneName.localeCompare(b.zoneName, 'es'));
}

/**
 * Sesión que corresponde ahora: la que está en curso; si no hay, la próxima del día;
 * si ya pasaron todas, la última pendiente y, si no queda ninguna, la última del día
 * (la asistencia sigue abierta hasta su fecha de cierre).
 */
export function pickCurrentSession(sessions: TutorSessionView[], nowTime: string): TutorSessionView | undefined {
  if (sessions.length === 0) return undefined;
  const sorted = [...sessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
  return (
    sorted.find((s) => s.startTime <= nowTime && nowTime < s.endTime) ??
    sorted.find((s) => s.startTime > nowTime) ??
    [...sorted].reverse().find((s) => s.status === 'pendiente') ??
    sorted[sorted.length - 1]
  );
}

/** Hora local 'HH:MM'. */
export function timeKey(d: Date = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
