import { useAppStore } from '@/store/AppStore';
import { useSession } from '@/store/SessionStore';
import { AttendanceRecord, Student } from '@/domain/types';

/**
 * Organización en la que opera el usuario actual.
 * - superusuario → la organización activa que eligió (session.activeOrgId)
 * - staff (admin/coordinador/tutor) → la organización activa de su usuario (un tutor puede
 *   tener varias; elige con "Cambiar organización"; solo cuentan las de licencia activa)
 * - apoderado → la organización activa de la sesión (precargada por QR o selección)
 */
export function useActiveOrgId(): string | null {
  const { session } = useSession();
  const { getUser, activeOrgIdsOf } = useAppStore();
  if (!session) return null;
  if (session.role === 'superusuario') return session.activeOrgId;
  if (session.userId) {
    const u = getUser(session.userId);
    if (u && u.orgIds.length > 0) {
      // Organización activa elegida (si sigue siendo suya y su licencia está activa); si no, la primera activa.
      const active = activeOrgIdsOf(u.id);
      if (session.activeOrgId && active.includes(session.activeOrgId)) return session.activeOrgId;
      return active[0] ?? u.orgIds[0];
    }
  }
  return session.activeOrgId;
}

/**
 * Ids de zonas visibles para el usuario actual en una versión dada.
 * - admin / superusuario → todas las zonas de la versión
 * - coordinador / tutor → sus zonas asignadas en esa versión
 * - apoderado / sin sesión → []
 */
export function useVisibleZoneIds(versionId: string | null): string[] {
  const { session } = useSession();
  const { visibleZonesInVersion } = useAppStore();
  if (!session || !versionId || session.role === 'apoderado') return [];
  return visibleZonesInVersion(session.userId, session.role, versionId).map((z) => z.id);
}

/** Solo el tutor puede pasar asistencia. */
export function useCanTakeAttendance(): boolean {
  const { session } = useSession();
  return session?.role === 'tutor';
}

/**
 * Qué niños y registros puede ver el usuario actual en una versión.
 * - tutor: solo los niños de su grupo y la asistencia de su grupo
 * - coordinador / admin / superusuario: todos los de sus zonas
 */
export function useGroupScope(versionId: string | null) {
  const { session } = useSession();
  const { groups } = useAppStore();
  const restricted = session?.role === 'tutor' && Boolean(session.userId);
  const myGroupIds = new Set(
    restricted && versionId
      ? groups.filter((g) => g.versionId === versionId && g.tutorId === session!.userId).map((g) => g.id)
      : []
  );
  return {
    /** true si el usuario solo ve a los niños de su grupo. */
    restricted,
    allowStudent: (s: Student): boolean => !restricted || Boolean(s.groupId && myGroupIds.has(s.groupId)),
    allowRecord: (r: AttendanceRecord): boolean => !restricted || Boolean(r.groupId && myGroupIds.has(r.groupId)),
  };
}
