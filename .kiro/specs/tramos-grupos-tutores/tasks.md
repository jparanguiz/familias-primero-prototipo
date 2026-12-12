# Implementation Plan — Tramos, grupos y tutores en varias zonas

Cuatro fases, cada una en su propio PR a `main` y en este orden: A → B → C → D. Cada fase termina con `./node_modules/.bin/tsc --noEmit`, `npx expo export --platform web`, actualización de `docs/manual-usuario.md` y del README, PR, merge, deploy en verde y revisión del sitio. No se agregan pruebas automatizadas; las funciones de dominio se verifican con scripts puntuales.

Referencias: **R** = Requirement, **D** = decisión acordada, **Dis** = decisión de diseño.

## Fase A — Tramos, sesiones y asignación por tramo (R1, R2, D1, D2)

Rama: `tramos-sesiones`

- [x] A1. Modelo y dominio de tramos
  - [x] A1.1 En `src/domain/types.ts`: agregar `Tramo` y `ProgramSession`; reemplazar `StaffAssignment` por la versión con `tramoId`; agregar `attendanceCloseBusinessDays` a `Organization`; agregar `tramoId`, `sessionId` opcionales a `AttendanceRecord`. _R1.1, R1.2, R2.1, D1, D2_
  - [x] A1.2 Crear `src/domain/tramos.ts` con `overlappingTramo`, `generateSessions`, `addBusinessDays`, `closesAtFor`, `isTramoStarted`, `localDayKey`, `tramoOfDate`. _R1.2, R1.3, R2.1, D1, Dis 7, Dis 9_
  - [x] A1.3 Verificar con un script: cruce de fechas (inclusivo), viernes + 1 día hábil = fin del lunes, plazo 0, tramo de un día, día fuera de tramo. _R1.3, D1_
- [x] A2. Migración v4 → v5
  - [x] A2.1 Crear `src/domain/migration.ts` con `migrateState` y `schemaVersion`: `ZoneAssignment` → `Tramo` (mismo `id`, horario base 09:00–13:00), generar sesiones, asignar `tramoId` a `StaffAssignment`, `tramoId`/`sessionId` a los registros de asistencia, plazo de cierre 1 en cada organización. Idempotente. _R1.7, R1.6_
  - [x] A2.2 Conectar la migración en la carga de `AppStore.tsx`, junto con `mergeSeed` y `dedupeVersions`. Dejar de escribir `zoneAssignments`. _R1.7_
  - [x] A2.3 Verificar con un script: estado v4 con zona sin tutores, con dos tutores y con un registro fuera de todo tramo; migrar dos veces y comprobar que no cambia. _R1.7_
- [x] A3. Store
  - [x] A3.1 Reemplazar `attachZoneToVersion`, `detachZoneFromVersion`, `getZoneAssignment` por `addTramo`, `updateTramo`, `deleteTramo`, `tramosOf`, `getTramo`. `addTramo` rechaza cruces indicando el tramo que choca; `updateTramo` y `deleteTramo` solo actúan sobre tramos que no han iniciado. Borrar un tramo borra sus sesiones y sus asignaciones de staff. _R1.1, R1.3, R1.4_
  - [x] A3.2 Agregar `setSessionTime`, `setSessionCancelled`, `setCloseBusinessDays` (recalcula `closesAt` solo de sesiones que no han cerrado). _R2.2, R2.3, D1_
  - [x] A3.3 Pasar `assignStaff` y `unassignStaff` a `tramoId`. Actualizar `zonesInVersion`, `visibleZonesInVersion` y los llamadores. _D2_
  - [x] A3.4 `confirmAttendance`: guardar `tramoId` y `sessionId`; calcular `photoRetainedUntil` con el tramo. Actualizar `photoRetentionDeadline` y `enrollableVersions` en `retention.ts`; reemplazar `isZoneStarted` por `isTramoStarted`. _R1.6_
- [x] A4. Pantallas del administrador
  - [x] A4.1 `app/admin/zonas/index.tsx` y `agregar.tsx`: lista de tramos por zona, "Agregar tramo" con inicio, fin sugerido (inicio + 10 días hábiles, editable) y horario base; mensaje de cruce; editar y eliminar tramos no iniciados. _R1.1–R1.4, R2.1_
  - [x] A4.2 Nueva `app/admin/zonas/sesiones.tsx`: días del tramo con horario editable, marca "sin sesión" y fecha de cierre visible. _R2.2, R2.3, D1_
  - [x] A4.3 Nueva `app/admin/configuracion.tsx` y tile en los inicios del administrador y del superusuario (en organización): plazo de cierre en días hábiles. _D1_
  - [x] A4.4 Carga masiva de zonas (`crear.tsx`) y plantilla: si la zona ya está en la versión, la fila agrega un tramo; las filas con cruce se informan sin detener la importación. _R1.1, R1.3_
  - [x] A4.5 `app/admin/usuarios.tsx`: asignación de tutores por tramo. _D2_
- [x] A5. Pantalla del coordinador
  - [x] A5.1 `app/coordinador/tutores.tsx`: cada zona lista sus tramos; cada tramo se asigna y se bloquea por separado según `isTramoStarted`; el botón "Copiar tutores del tramo anterior". _D2, Dis 3_
- [x] A6. Seguimiento y monitoreo
  - [x] A6.1 `attendanceStats.ts` y `monitor.ts`: días válidos = todos los tramos de la zona en la versión; `dayKeyOf` pasa a fecha local. Reemplazar el filtro de ventana única en `seguimiento.tsx`. _R1.5, Dis 7_
  - [x] A6.2 `monitoreo.tsx`: filtrar los días de la matriz por los tramos de cada zona. _R1.5_
- [x] A7. Datos de ejemplo, documentación y entrega
  - [x] A7.1 `seed.ts` a tramos; una zona de ejemplo con dos tramos en la misma versión; sesiones generadas. _R1.1_
  - [x] A7.2 Actualizar `docs/manual-usuario.md` (tramos, sesiones, plazo de cierre, bloqueo por tramo) y README (modelo de datos, conceptos). _R1, R2_
  - [x] A7.3 `tsc`, `expo export`, PR "Tramos y sesiones", merge, deploy en verde, revisar el sitio con datos migrados. Reportar al Product Owner.

## Fase B — Grupos por tutor (R3, D3)

Rama: `grupos-por-tutor`. Depende de A.

- [x] B1. Modelo y dominio de grupos
  - [x] B1.1 `types.ts`: `Group`, `Student.groupId`, `AttendanceRecord.groupId`. _R3.1, R3.3_
  - [x] B1.2 Crear `src/domain/groups.ts` con `planGroupsOnAssign` y `planGroupsOnUnassign` según D3 (grupo único por defecto, grupo vacío para el segundo tutor, reactivar archivado, eliminar o archivar según asistencia, reasignación automática a un solo grupo, niños sin grupo). _R3.1, R3.2, D3_
  - [x] B1.3 Verificar con un script los escenarios de D3: primer tutor, segundo tutor, quitar con y sin asistencia, quedar un grupo, quedar varios, tutor con dos tramos en la misma zona. _D3_
- [x] B2. Migración v5 → v6 y store
  - [x] B2.1 `migration.ts`: crear grupos y asignar niños y registros (reglas de diseño). _R3.2_
  - [x] B2.2 Store: `groupsOfZone`, `moveStudentToGroup` (conserva la asistencia anterior), y `assignStaff`/`unassignStaff` aplican el plan en la misma actualización. `enrollStudent` recibe `groupId`. _R3.1, R3.5, D3_
- [x] B3. Pantallas
  - [x] B3.1 Nueva `app/coordinador/grupos.tsx`: grupos por zona con sus niños, mover niño de grupo, avisos "grupo sin niños" y "N niños sin grupo"; tile y aviso en el inicio del coordinador; accesible al administrador. _R3.5, D3_
  - [x] B3.2 Inscripción: asignar el niño al grupo del tutor que la inició (QR e "Inscribir yo mismo"); coordinador o apoderado: grupo único si hay uno, si no "sin grupo". _R3.4_
  - [x] B3.3 `asistencia/foto.tsx` y `revision.tsx`: reconocer y revisar solo a los niños del grupo del tutor; guardar `groupId`; los niños sin grupo no aparecen. _R3, D3_
  - [x] B3.4 `seguimiento.tsx`, `monitoreo.tsx` y `attendanceStats.ts`: filtro y agrupación por grupo; el historial usa el `groupId` del registro. _R3.6, R3.5_
  - [x] B3.5 Si se confirma la decisión 2 del diseño: el tutor ve solo los niños de su grupo en Inscritos, Monitoreo, Seguimiento y ficha. _Dis 2 (por confirmar)_
- [x] B4. Documentación y entrega
  - [x] B4.1 Manual de usuario y README; `tsc`, `expo export`, PR "Grupos por tutor", merge, deploy en verde, revisión del sitio. Reportar.

## Fase C — Tutor en varias organizaciones y cruces de horario (R4, D4, D5)

Rama: `tutor-varias-organizaciones`. Depende de A (sesiones) y B.

- [x] C1. Usuarios con varias organizaciones
  - [x] C1.1 `types.ts`: `User.orgId` → `orgIds`. Migración v6 → v7. Actualizar todos los usos de `.orgId` de usuario (`login`, `enroll`, `useScope`, pantallas de organización, `VersionPicker`). _R4.1_
  - [x] C1.2 `inviteUser`: si el correo existe como tutor, agregar la membresía; si existe con otro rol o ya es miembro, rechazar con mensaje claro; sin exponer datos de la otra organización. Aplicar igual en carga masiva (`bulkImport.ts`) y en `crear-usuario.tsx`. _R4.2, R4.7_
  - [x] C1.3 `SessionStore` y `useActiveOrgId`: organización activa también para el tutor con varias; `RoleHeader` ofrece "Cambiar organización" solo con organizaciones de licencia activa. _R4.3, D4_
  - [x] C1.4 `login.tsx`: entrar si queda al menos una organización activa; si todas están suspendidas, el mensaje actual. _D4_
- [x] C2. Cruces de horario
  - [x] C2.1 Crear `src/domain/scheduleConflicts.ts` con `findScheduleConflicts`. _R4.4–R4.6, D5_
  - [x] C2.2 Verificar con un script: mismo horario, traslape parcial, tope exacto, mañana vs. tarde, sesión cancelada, otra organización (sin datos de la otra). _R4.5, R4.6_
  - [x] C2.3 Store: `checkTutorConflicts` reúne las sesiones del tutor de todas las organizaciones; `assignStaff` devuelve `{ ok } | { conflict }`. _R4.4_
  - [x] C2.4 Pantallas `coordinador/tutores.tsx` y `admin/usuarios.tsx`: bloquear y explicar el choque; con otra organización solo "choque de horario" y la fecha. _R4.5_
- [x] C3. Datos de ejemplo, documentación y entrega
  - [x] C3.1 `seed.ts`: un tutor con zonas en dos organizaciones (una mañana y otra tarde) para mostrar el caso permitido. _R4.6_
  - [x] C3.2 README: fila nueva en "Qué está simulado (y dónde reemplazarlo)" para el cruce de horarios entre organizaciones. _D5_
  - [x] C3.3 Manual de usuario; `tsc`, `expo export`, PR "Tutor en varias organizaciones", merge, deploy en verde, revisión del sitio. Reportar.

## Fase D — Inicio del tutor con la sesión del día (R5)

Rama: `sesiones-del-dia`. Depende de A, B y C.

- [ ] D1. Dominio
  - [ ] D1.1 Crear `src/domain/sessionsToday.ts` con `sessionsForTutorOn` y `pickCurrentSession` (en curso, si no la próxima, si no la última del día). _R5.1, R5.2_
  - [ ] D1.2 Verificar con un script: dos sesiones el mismo día, mañana y tarde, en organizaciones distintas; hora dentro de una, entre ambas y después de ambas; sin sesiones. _R5.2, R5.3_
- [ ] D2. Pantallas
  - [ ] D2.1 `app/tutor/index.tsx`: bloque "Sesiones de hoy" con zona, grupo, horario y estado (pendiente o registrada), de todas las organizaciones activas del tutor; mensaje si no hay sesiones. _R5.1, R5.3_
  - [ ] D2.2 `app/asistencia/foto.tsx` y `revision.tsx`: recibir `sessionId`, preseleccionar la sesión en curso o la próxima, guardar `sessionId` en el registro; sin sesiones, selección manual de zona como hoy. _R5.2, R5.3_
- [ ] D3. Documentación y entrega
  - [ ] D3.1 Manual de usuario y README; `tsc`, `expo export`, PR "Sesiones del día", merge, deploy en verde, revisión del sitio. Reportar y cerrar el spec.

## Fuera de alcance

Se cargan después en el spec `asistencia-control-y-fotos`: bloqueo de asistencia al cumplirse la fecha de cierre, correcciones con justificativo y aprobación del Coordinador. Tampoco se incluye calendario de feriados ni validación de cruces al editar el horario de una sesión ya asignada.
