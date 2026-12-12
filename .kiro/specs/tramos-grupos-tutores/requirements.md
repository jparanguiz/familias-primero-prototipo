# Requirements Document — Tramos, grupos y tutores en varias zonas

## Introduction

Este spec cubre la estructura del programa que pidió la demo del 11-dic-2026 con Fundación Familias Primero:

- Un tutor que atiende dos zonas, de la misma organización o de organizaciones distintas.
- Una zona con el programa en dos fechas distintas dentro de la misma versión.
- Varios tutores con sus propios grupos de niños en la misma zona.

Estado actual en el código:

- `ZoneAssignment` admite **un solo** rango de fechas por zona y versión. `attachZoneToVersion` en `src/store/AppStore.tsx` sobrescribe las fechas si la zona ya está en la versión.
- `StaffAssignment` ya permite asignar un tutor a varias zonas de una versión. Pero no se valida si los horarios chocan, y la zona no tiene horario.
- `User.orgId` es único: un usuario no puede pertenecer a dos organizaciones.
- Los niños están inscritos en una zona y no existe el concepto de grupo. La asistencia se registra por zona.
- La asignación de tutores queda bloqueada cuando la versión ya inició en la zona (`isZoneStarted`, `app/coordinador/tutores.tsx`).

### Glosario

- **Zona:** institución (colegio, municipalidad, biblioteca) con su contacto.
- **Versión:** convocatoria por temporada y año (ej. Verano 2027).
- **Tramo:** período en que una zona participa en una versión, con fecha de inicio y fecha de fin. Reemplaza el rango único de `ZoneAssignment`.
- **Sesión:** un día dentro de un tramo, con su propio horario, en que se pasa asistencia.
- **Grupo:** conjunto de niños de una zona a cargo de un tutor en una versión.

## Requirements

### Requirement 1: Varios tramos por zona en una versión

**User Story:** Como Administrador, quiero agregar más de un tramo de fechas a una misma zona dentro de una versión, para registrar zonas donde el programa se hace en dos períodos distintos.

#### Acceptance Criteria

1. CUANDO un Administrador agregue fechas a una zona que ya está en la versión, el sistema DEBERÁ crear un tramo nuevo en vez de sobrescribir el existente.
2. Cada tramo DEBERÁ tener fecha de inicio y fecha de fin, con la sugerencia actual de inicio + 10 días hábiles, editable.
3. SI el nuevo tramo se cruza en fechas con otro tramo de la misma zona y versión, ENTONCES el sistema DEBERÁ rechazarlo e indicar con qué tramo choca.
4. El sistema DEBERÁ permitir editar o eliminar un tramo que aún no ha iniciado, sin afectar los demás tramos de la zona.
5. Seguimiento y monitoreo (`attendanceStats.ts`, `monitor.ts`) DEBERÁN considerar como días del programa todos los tramos de la zona en la versión.
6. La retención de la foto grupal (`retention.ts`) DEBERÁ calcularse contra la fecha de fin del tramo al que pertenece cada registro de asistencia.
7. Los datos guardados con el modelo actual (un rango por zona y versión) DEBERÁN migrarse a un tramo único sin perder información.

### Requirement 2: Horario por sesión

**User Story:** Como Administrador, quiero definir el horario de cada día del tramo, para reflejar zonas donde el programa no funciona siempre a la misma hora.

#### Acceptance Criteria

1. CUANDO se cree un tramo, el sistema DEBERÁ pedir un horario base (inicio y término) y generar con él una sesión por cada día hábil del tramo.
2. El Administrador DEBERÁ poder cambiar el horario de una sesión específica sin afectar las demás.
3. El Administrador DEBERÁ poder marcar un día del tramo como "sin sesión" (feriado, suspensión).
4. Las validaciones de cruce de horario (Requirement 4) y el cierre de asistencia (spec `asistencia-control-y-fotos`) DEBERÁN usar el horario de cada sesión.

### Requirement 3: Grupos por tutor dentro de la zona

**User Story:** Como Coordinador, quiero dividir a los niños de una zona en grupos, uno por tutor, para que cada tutor pase asistencia y responda solo por sus niños aunque compartan sala con otro tutor.

#### Acceptance Criteria

1. CUANDO una zona tenga más de un tutor en la versión, el sistema DEBERÁ permitir crear un grupo por tutor y asignar cada niño a un grupo.
2. CUANDO una zona tenga un solo tutor, el sistema DEBERÁ crear un grupo único por defecto con todos los niños, sin pasos extra.
3. Un niño DEBERÁ pertenecer a un solo grupo de la zona a la vez.
4. CUANDO se inscriba un niño por QR o "Inscribir yo mismo", el sistema DEBERÁ asignarlo al grupo del tutor que inició la inscripción.
5. El sistema DEBERÁ permitir que el Coordinador mueva un niño de grupo dentro de la zona y conservar su asistencia anterior.
6. Seguimiento y monitoreo DEBERÁN permitir filtrar y agrupar por grupo, además de por zona.

### Requirement 4: Tutor en varias zonas, incluso de distintas organizaciones

**User Story:** Como Administrador, quiero que un mismo tutor pueda trabajar en zonas de mi organización y de otra (ej. la fundación y una municipalidad), con un solo usuario y sin cruces de horario, para reflejar a las tutoras que trabajan en dos establecimientos.

#### Acceptance Criteria

1. El sistema DEBERÁ permitir que un usuario con rol tutor pertenezca a más de una organización, identificado por un solo correo y una sola clave.
2. CUANDO un Administrador invite a un correo que ya existe como tutor en otra organización, el sistema DEBERÁ agregar la membresía a ese usuario en vez de crear uno nuevo. La otra organización no DEBERÁ ver datos de esta, solo que el correo ya tiene cuenta.
3. CUANDO un tutor con varias organizaciones inicie sesión, el sistema DEBERÁ permitirle cambiar de organización activa, igual que hoy hace el superusuario. El aislamiento de datos entre organizaciones DEBERÁ mantenerse.
4. CUANDO se asigne un tutor a una zona, el sistema DEBERÁ revisar las sesiones de todas sus zonas, en todas sus organizaciones.
5. SI una sesión de la nueva zona se cruza en fecha y horario con una sesión de otra zona del mismo tutor, ENTONCES el sistema DEBERÁ bloquear la asignación. Si el cruce es con otra organización, solo DEBERÁ informar que hay un choque de horario, sin mostrar datos de esa organización.
6. SI las sesiones coinciden en fecha pero no en horario (ej. mañana en una zona y tarde en otra), ENTONCES el sistema DEBERÁ permitir la asignación.
7. CUANDO se haga la carga masiva de usuarios (`bulkImport.ts`) y el correo ya exista, el sistema DEBERÁ reutilizar el usuario existente.

### Requirement 5: El tutor trabaja con la sesión del día

**User Story:** Como tutor con varias zonas, quiero que la app me muestre primero las sesiones que tengo hoy, para no equivocarme de zona al pasar asistencia.

#### Acceptance Criteria

1. CUANDO un tutor abra su inicio (`app/tutor/index.tsx`), el sistema DEBERÁ mostrar sus sesiones del día de todas sus organizaciones, con zona, grupo, horario y estado de la asistencia (pendiente o registrada).
2. CUANDO el tutor entre a "Pasar asistencia" (`app/asistencia/foto.tsx`), el sistema DEBERÁ preseleccionar la sesión en curso o, si no hay, la próxima del día.
3. SI el tutor no tiene sesiones hoy, ENTONCES el sistema DEBERÁ indicarlo y permitirle elegir la zona manualmente, como funciona hoy.

## Decisiones acordadas

Respuestas del Product Owner a las preguntas de alcance. Prevalecen sobre los criterios anteriores si hay diferencia.

### D1. Cierre de asistencia (Requirement 2.4)

- Cada sesión tiene un horario y una **fecha de cierre**. La fecha de cierre es el término del día hábil siguiente a la sesión (una sesión del viernes cierra al final del lunes).
- El plazo parte en **1 día hábil** y lo configura el Administrador de la organización.
- **No se bloquea** pasar asistencia fuera del horario de la sesión (hay tutoras que pasan lista en la tarde). La sesión queda abierta hasta su fecha de cierre.
- En este spec solo se calcula y se guarda la fecha de cierre de cada sesión. El bloqueo, las correcciones con justificativo y la aprobación del Coordinador van en el spec `asistencia-control-y-fotos`.

### D2. Bloqueo de tutores por tramo (Requirement 1 y 3)

- Cada tramo se bloquea por separado. Mientras un tramo no haya iniciado, el Coordinador puede agregar o quitar tutores de ese tramo.
- Los tramos que ya iniciaron quedan bloqueados para el Coordinador. Solo el Administrador o el superusuario pueden cambiarlos.
- Por eso la asignación de tutores pasa a ser **por tramo** y no solo por zona y versión.

### D3. Grupos al llegar o salir un tutor (Requirement 3)

- **Llega un segundo tutor:** todos los niños se quedan en el grupo del primer tutor hasta que el Coordinador los reparta. Se crea un grupo vacío para el nuevo tutor y el Coordinador ve el aviso "grupo sin niños" en esa zona.
- **Se quita un tutor de la zona:**
  - Si su grupo no tiene asistencia registrada, el grupo se elimina.
  - Si tiene asistencia registrada, el grupo se archiva: se conserva su historial pero no recibe nuevos registros.
  - En ambos casos, si en la zona queda un solo grupo, sus niños pasan a ese grupo. Si quedan varios, los niños quedan "sin grupo" y el Coordinador ve un aviso para reasignarlos.
  - Un niño sin grupo no aparece en ninguna lista de asistencia hasta que se reasigne.

### D4. Licencia suspendida con varias organizaciones (Requirement 4)

- La suspensión aplica por organización. El tutor puede entrar y solo ve las organizaciones con licencia activa.
- Si todas sus organizaciones están suspendidas, se bloquea el ingreso con el mensaje actual.

### D5. Cruce de horarios entre organizaciones (Requirement 4)

- En el prototipo la validación usa los datos del navegador.
- La validación de cruces queda aislada en una función de dominio, para reemplazarla después por una consulta al backend.
- Se agrega una fila a la tabla "Qué está simulado (y dónde reemplazarlo)" del README.
