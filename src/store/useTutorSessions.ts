import { useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useAppStore } from '@/store/AppStore';
import { useSession } from '@/store/SessionStore';
import { localDayKey } from '@/domain/tramos';
import { TutorSessionView, sessionsForTutorOn } from '@/domain/sessionsToday';

/** Sesiones de hoy del tutor actual, de todas sus organizaciones con licencia activa. */
export function useTutorSessionsToday() {
  const { session } = useSession();
  const { users, orgs, versions, zones, sessions, staffAssignments, groups, attendance } = useAppStore();
  const today = localDayKey(new Date().toISOString());
  const list = useMemo(
    () =>
      session?.role === 'tutor' && session.userId
        ? sessionsForTutorOn(today, session.userId, { users, orgs, versions, zones, sessions, staffAssignments, groups, attendance })
        : [],
    [session?.role, session?.userId, today, users, orgs, versions, zones, sessions, staffAssignments, groups, attendance]
  );
  return { today, sessions: list };
}

/** Abre "Pasar asistencia" en una sesión, cambiando de organización y versión si hace falta. */
export function useOpenTutorSession() {
  const router = useRouter();
  const { session, setActiveOrgId, setActiveVersionId } = useSession();
  return useCallback(
    (s: TutorSessionView) => {
      if (session?.activeOrgId !== s.orgId) setActiveOrgId(s.orgId);
      setActiveVersionId(s.versionId);
      router.push({ pathname: '/asistencia/foto', params: { sessionId: s.sessionId } });
    },
    [router, session?.activeOrgId, setActiveOrgId, setActiveVersionId]
  );
}
