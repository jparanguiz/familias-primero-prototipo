# Design Document — Tramos, grupos y tutores en varias zonas

## Overview

El cambio reemplaza el rango único de fechas por zona y versión (`ZoneAssignment`) por **tramos** con **sesiones** diarias, agrega **grupos** de niños por tutor, y permite que un **tutor pertenezca a varias organizaciones**. Se entrega en cuatro fases, cada una en su propio PR y en este orden:

| Fase | Contenido | Requirements |
|---|---|---|
| A | Tramos, sesiones, fecha de cierre, asignación de tutores por tramo | 1, 2 (y D1, D2) |
| B | Grupos por tutor | 3 (y D3) |
| C | Tutor en varias organizaciones y cruces de horario | 4 (y D4, D5) |
| D | Inicio del tutor con sus sesiones del día | 5 |

Cada fase deja la app funcionando y desplegable. Los datos del navegador se migran al cargar, sin borrar nada.

### Restricciones del prototipo

- No hay backend: todo vive en `AsyncStorage` / `localStorage` (clave `familias-primero/state/v4`). Para no borrar los datos de los usuarios no se cambia la clave. El estado guardado lleva un campo `schemaVersion` y se migra por pasos al cargar.
- Sin librerías nuevas. Sin framework de pruebas en el repo: las funciones de dominio son puras y se verifican con scripts puntuales.

## Decisiones de diseño

| # | Decisión | Motivo |
|---|---|---|
| 1 | `Tramo` toma el `id` del `ZoneAssignment` que reemplaza | Las asignaciones y referencias existentes siguen válidas tras migrar |
| 2 | Las sesiones se **guardan** (una por día hábil del tramo), no se calculan al vuelo | Cada una puede editarse (horario, "sin sesión") y lleva su fecha de cierre |
| 3 | `StaffAssignment` pasa a ser **por tramo** (`tramoId`) | D2: cada tramo se bloquea por separado |
| 4 | `Group` es por zona y versión, no por tramo | Un grupo de niños continúa entre los dos períodos de la zona |
| 5 | `User.orgId` se reemplaza por `orgIds: string[]` (fase C) | Un tutor, un correo, una clave, varias organizaciones |
| 6 | La asistencia guarda `tramoId`, `sessionId` y `groupId` | Retención por tramo (1.6), estado por sesión (5.1), historial por grupo (3.5) |
| 7 | Los días se comparan por **fecha local** (`YYYY-MM-DD`) | Hoy `dayKeyOf` usa UTC: una foto tomada de noche en Chile cae en el día siguiente |
| 8 | Cruces de horario en una función pura (`scheduleConflicts.ts`) | D5: reemplazable por una consulta al backend |
| 9 | Días hábiles = lunes a viernes. No se incorpora calendario de feriados | El Administrador marca feriados como "sin sesión" (2.3) |

## Modelo de datos

Cambios en `src/domain/types.ts`.

```ts
/** Reemplaza a ZoneAssignment. Una zona puede tener varios tramos en una versión. */
export interface Tramo {
  id: string;
  versionId: string;
  zoneId: string;
  startDate: string; // 'YYYY-MM-DD'
  endDate: string;   // 'YYYY-MM-DD'
  baseStart: string; // 'HH:MM' horario base con el que se generaron las sesiones
  baseEnd: string;   // 'HH:MM'
}

/** Un día del tramo en que se pasa asistencia. */
export interface ProgramSession {
  id: string;
  tramoId: string;
  versionId: string;
  zoneId: string;
  date: string;      // 'YYYY-MM-DD'
  startTime: string; // 'HH:MM'
  endTime: string;   // 'HH:MM'
  cancelled: boolean; // "sin sesión" (feriado, suspensión)
  closesAt: string;  // ISO: fin del día hábil N después de `date`. No bloquea nada en este spec.
}

// Organization: nuevo campo
//   attendanceCloseBusinessDays: number; // por defecto 1

// StaffAssignment: reemplaza (versionId, zoneId) por tramo
export interface StaffAssignment {
  id: string;
  userId: string;
  tramoId: string;
  versionId: string; // derivado del tramo, se conserva para consultas
  zoneId: string;    // derivado del tramo, se conserva para consultas
}

// Fase B
export interface Group {
  id: string;
  versionId: string;
  zoneId: string;
  tutorId: string;
  name: string;      // "Grupo de Lucía Tutora"
  archived: boolean; // true: conserva historial, no recibe registros nuevos
}
// Student: groupId?: string | null   (null/undefined = sin grupo)
// AttendanceRecord: tramoId?, sessionId?, groupId?   (opcionales: los antiguos no los tienen)

// Fase C
// User: orgId: string | null  ->  orgIds: string[]   (superusuario: [])
// Session (sesión de login): activeOrgId pasa a aplicar también al tutor con varias organizaciones
```

`PersistedState` suma `tramos`, `sessions`, `groups` y `schemaVersion`. `zoneAssignments` se lee solo para migrar y deja de escribirse.

### Nombres

El tipo de sesión de login ya se llama `Session` (`SessionStore.tsx`). Por eso la sesión de programa se llama `ProgramSession`.

## Módulos de dominio (puros)

### `src/domain/tramos.ts` (fase A)

```ts
overlappingTramo(candidate: {startDate; endDate}, existing: Tramo[], ignoreId?: string): Tramo | undefined
generateSessions(tramo: Tramo, closeBusinessDays: number): ProgramSession[]   // una por día hábil
addBusinessDays(dateIso: string, n: number): string                          // lun–vie
closesAtFor(date: string, closeBusinessDays: number): string                 // 23:59:59.999 local del día hábil +N
isTramoStarted(t: Tramo | undefined, now?: Date): boolean
localDayKey(iso: string): string                                             // fecha local
tramoOfDate(tramos: Tramo[], dateKey: string): Tramo | undefined
```

- Cruce de tramos: dos tramos se cruzan si `a.start <= b.end && b.start <= a.end` (fechas inclusivas). La función devuelve el tramo con el que choca, para el mensaje (1.3).
- Fecha de cierre: sesión del viernes + 1 día hábil = fin del lunes. Con `closeBusinessDays = 0` cierra al final del mismo día.
- Al cambiar el plazo en la organización se recalcula `closesAt` solo de las sesiones que aún no cerraron.

### `src/domain/scheduleConflicts.ts` (fase C)

```ts
findScheduleConflicts(
  candidate: ProgramSession[],      // sesiones del tramo que se quiere asignar (no canceladas)
  existing: { session: ProgramSession; orgId: string }[], // sesiones de los demás tramos del tutor, en todas sus organizaciones
  candidateOrgId: string
): { date: string; sameOrg: boolean; sessionId: string }[]
```

- Hay choque si la fecha es la misma y los horarios se traslapan (`aStart < bEnd && bStart < aEnd`). Que un horario termine justo cuando empieza otro no es choque. Mañana y tarde el mismo día no chocan (4.6).
- El resultado no incluye nombres de zona ni de organización cuando `sameOrg` es falso (4.5). La pantalla solo muestra "choque de horario".
- Esta es la costura de simulación: en producción se reemplaza por una consulta al backend, que ve todas las organizaciones.

### `src/domain/groups.ts` (fase B)

```ts
planGroupsOnAssign(zoneGroups: Group[], zoneStudents: Student[], tutorId: string): GroupPlan
planGroupsOnUnassign(zoneGroups: Group[], zoneStudents: Student[], tutorId: string, hasAttendance: (groupId: string) => boolean): GroupPlan
// GroupPlan = { createGroups, archiveGroupIds, deleteGroupIds, reactivateGroupIds, studentMoves: {studentId, groupId | null}[] }
```

Reglas (D3):

- **Asignar tutor a una zona sin grupos activos:** se crea su grupo y todos los niños de la zona pasan a él (3.2).
- **Asignar tutor a una zona con grupos activos:** se crea un grupo vacío. Los niños no se mueven. El Coordinador ve "grupo sin niños".
- **Asignar un tutor que ya tuvo un grupo archivado en esa zona y versión:** se reactiva ese grupo.
- **Quitar el último tramo asignado del tutor en esa zona y versión:** el grupo se elimina si no tiene asistencia, o se archiva si la tiene. Si queda un solo grupo activo, sus niños y los que estaban sin grupo pasan a él. Si quedan varios, los niños del grupo quitado quedan sin grupo.
- Un niño pertenece a un solo grupo (3.3): `groupId` es un campo único del niño.
- Un tutor que cubre dos tramos de la misma zona y versión tiene **un** grupo. El grupo solo se quita al soltar su último tramo.

### `src/domain/sessionsToday.ts` (fase D)

```ts
sessionsForTutorOn(date: string, userId: string, data): TutorSessionView[]  // zona, grupo, horario, estado (pendiente | registrada)
pickCurrentSession(sessions: TutorSessionView[], now: Date): TutorSessionView | undefined  // en curso, si no la próxima, si no la última del día
```

### Cambios en módulos existentes

- `attendanceStats.ts`: `dayKeyOf` pasa a fecha local. Los días válidos de una zona son los de **todos sus tramos** (1.5). Se reemplaza el filtro actual por una sola ventana (agregado en `seguimiento.tsx`). Fase B suma el filtro por grupo.
- `monitor.ts`: usa los mismos días válidos y, en fase B, filtra por grupo.
- `retention.ts`: `photoRetentionDeadline(takenAt, tramo?)` recibe el tramo del registro. Si el registro no tiene tramo, se busca por fecha. `enrollableVersions` usa tramos. `isZoneStarted` se reemplaza por `isTramoStarted`.

## Migración

Función pura `migrateState(parsed)` en `src/domain/migration.ts`, encadenada por `schemaVersion`. Es idempotente: si `schemaVersion` ya es el actual, no hace nada.

**v4 → v5 (fase A)**

1. Cada `ZoneAssignment` pasa a un `Tramo` con el mismo `id` y fechas `YYYY-MM-DD`. Como el modelo antiguo no tiene horario, el horario base es **09:00–13:00** y el Administrador puede cambiarlo por sesión (decisión por confirmar, ver abajo).
2. Se generan las sesiones de cada tramo con el plazo de cierre por defecto (1 día hábil).
3. Cada `StaffAssignment` recibe el `tramoId` del tramo de su zona y versión. Como la migración deja un tramo por zona y versión, no hay ambigüedad.
4. Cada `AttendanceRecord` recibe `tramoId` (el tramo que contiene su fecha local) y `sessionId` si hay sesión ese día. Los registros fuera de todo tramo (como el "6 dic" que apareció en la demo) conservan su `photoRetainedUntil` y quedan sin tramo.
5. `Organization.attendanceCloseBusinessDays = 1`.

**v5 → v6 (fase B)**

1. Por cada zona y versión con tutores asignados se aplica la regla D3: un tutor, un grupo con todos los niños; varios tutores, un grupo por tutor y todos los niños en el primero. Zonas sin tutores: los niños quedan sin grupo y se agrupan cuando se asigne el primero.
2. Los registros de asistencia reciben `groupId`: el grupo de quien los confirmó si existe, si no el primero de la zona.

**v6 → v7 (fase C)**

1. `User.orgId` pasa a `orgIds`: `[orgId]` o `[]` para el superusuario.

Los datos de ejemplo (`seed.ts`) pasan a tramos. Las zonas ya guardadas en el navegador reciben los ejemplos nuevos por `mergeSeed`, como hasta ahora.

## Cambios en el store (`AppStore.tsx`)

**Fase A**

- Se eliminan `attachZoneToVersion`, `detachZoneFromVersion` y `getZoneAssignment`. Los reemplazan:
  - `addTramo(versionId, zoneId, {startDate, endDate, baseStart, baseEnd}) → Tramo | { error, conflictWith }`
  - `updateTramo(id, patch)` y `deleteTramo(id)`: solo si el tramo no ha iniciado (1.4). El Administrador puede editar uno que ya inició solo en horarios de sesión, no en fechas (ver riesgos).
  - `tramosOf(versionId, zoneId)`, `getTramo(id)`.
  - `setSessionTime(sessionId, start, end)` y `setSessionCancelled(sessionId, bool)`.
  - `setCloseBusinessDays(orgId, n)`.
- `assignStaff` y `unassignStaff` reciben `tramoId`. El store no impone el bloqueo por inicio del tramo, porque el Administrador sí puede cambiar tramos iniciados. El bloqueo para el Coordinador está en la pantalla (`app/coordinador/tutores.tsx`), como hoy. En producción debe validarse en el backend.
- `zonesInVersion` y `visibleZonesInVersion` se calculan desde tramos.
- `confirmAttendance` guarda `tramoId` y `sessionId`, y calcula `photoRetainedUntil` con el tramo.

**Fase B**: `groupsOfZone`, `moveStudentToGroup`, y `assignStaff`/`unassignStaff` aplican el plan de `groups.ts` en la misma actualización de estado. `enrollStudent` recibe `groupId`.

**Fase C**: `inviteUser` agrega membresía si el correo ya existe como tutor. `checkTutorConflicts(userId, tramoId)` arma los datos de todas las organizaciones y llama a `findScheduleConflicts`. `assignStaff` devuelve `{ ok } | { conflict }`.

## Pantallas por fase

### Fase A

- `app/admin/zonas/index.tsx` y `agregar.tsx`: cada zona de la versión muestra su lista de tramos. "Agregar tramo" pide inicio, fin (sugerido: inicio + 10 días hábiles, editable) y horario base. Si hay cruce, muestra el mensaje con el tramo que choca.
- `app/admin/zonas/sesiones.tsx` (nueva): lista los días de un tramo, con horario editable y la marca "sin sesión". Muestra la fecha de cierre de cada día.
- `app/admin/configuracion.tsx` (nueva) y tile en los inicios del administrador y del superusuario: "Plazo de cierre de asistencia (días hábiles)".
- `app/coordinador/tutores.tsx`: las zonas se dividen en tramos. Cada tramo se asigna y bloquea por separado. Un botón "Copiar tutores del tramo anterior" evita repetir la asignación (decisión por confirmar).
- `app/admin/usuarios.tsx`: asignación por tramo.
- Carga masiva de zonas (`crear.tsx`): si la zona ya está en la versión, la fila agrega un tramo. Las filas que se cruzan se informan sin detener la importación.
- `seguimiento.tsx` y `monitoreo.tsx`: usan los tramos como días válidos.

### Fase B

- `app/coordinador/grupos.tsx` (nueva): por zona, lista de grupos con sus niños. Permite mover un niño de grupo. Avisos "grupo sin niños" y "N niños sin grupo". Se accede desde un tile y desde un aviso en el inicio del coordinador. El administrador también la ve.
- Inscripción (`app/onboarding/*`): el niño queda en el grupo del tutor que la inició (QR o "Inscribir yo mismo"). Si la inicia un coordinador o el apoderado por su cuenta: con un solo grupo en la zona va a ese grupo, con varios queda sin grupo.
- `app/asistencia/foto.tsx` y `revision.tsx`: el tutor reconoce y revisa solo a los niños de su grupo. El registro guarda el `groupId`.
- `seguimiento.tsx` y `monitoreo.tsx`: filtro y agrupación por grupo. En Detalle, cada zona se abre en sus grupos.
- `app/ficha.tsx` e Inscritos: el tutor ve solo los niños de su grupo (decisión por confirmar).

### Fase C

- `SessionStore` y `useActiveOrgId`: el tutor con varias organizaciones tiene organización activa y la puede cambiar desde `RoleHeader` ("Cambiar organización"), como el superusuario. Solo ofrece organizaciones con licencia activa (D4).
- `login.tsx`: deja entrar mientras quede al menos una organización activa. Si no queda ninguna, muestra el mensaje actual de licencia suspendida.
- Invitar a un correo existente (`usuarios.tsx`, `crear-usuario.tsx`, carga masiva): si es tutor de otra organización, se agrega la membresía y el aviso dice "Este correo ya tiene cuenta. Se agregó a tu organización". No se muestran datos de la otra organización. Si el correo existe con otro rol, se rechaza.
- Asignar un tutor a un tramo ejecuta `checkTutorConflicts`. Si choca dentro de la misma organización, el mensaje indica la fecha y la zona. Si choca con otra organización, solo dice "choque de horario" y la fecha.
- README: nueva fila en "Qué está simulado": *Cruce de horarios entre organizaciones · `src/domain/scheduleConflicts.ts` · consulta al backend con visibilidad de todas las organizaciones*.

### Fase D

- `app/tutor/index.tsx`: bloque "Sesiones de hoy" con zona, grupo, horario y estado (pendiente o registrada). Si no hay sesiones hoy, lo indica.
- `app/asistencia/foto.tsx`: recibe `sessionId` y preselecciona la sesión en curso o la próxima. Sin sesiones hoy, permite elegir la zona manualmente como ahora.

## Riesgos y decisiones por confirmar

1. **Horario de los tramos migrados.** El modelo actual no guarda horario. Propongo 09:00–13:00 y que el Administrador lo ajuste. Alternativa: dejar las sesiones migradas sin horario hasta que se complete.
2. **El tutor ve solo los niños de su grupo** en Inscritos, Monitoreo, Seguimiento y ficha (con el teléfono del apoderado). Los requisitos no lo piden de forma explícita, pero el Requirement 3 dice que cada tutor "responda solo por sus niños". Propongo restringirlo. Coordinador y Administrador ven todos los grupos.
3. **Copiar tutores al crear un tramo nuevo.** Propongo un botón manual en vez de copiarlos solos. Así cada asignación pasa por la validación de cruces.
4. **Niños que se inscriben solos en zonas con varios grupos** (apoderado sin tutor) quedan "sin grupo" y no aparecen en ninguna lista hasta que el Coordinador los reasigne. Es consecuencia directa de D3.
5. **Editar un tramo que ya inició.** El requisito 1.4 solo permite editar o eliminar tramos no iniciados. Propongo que en un tramo iniciado no se cambien las fechas, pero el Administrador sí pueda cambiar el horario de sesiones futuras.
6. **Cambios de horario que crean un choque después de asignar.** No se revalida al editar una sesión. Propongo mostrar solo un aviso. Queda fuera del alcance.
7. **Feriados.** Los días hábiles son lunes a viernes. No se incluye calendario de feriados chilenos.
8. **El bloqueo para el Coordinador existe solo en la pantalla.** En el prototipo no hay backend que lo imponga.
