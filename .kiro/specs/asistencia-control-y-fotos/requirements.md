# Requirements Document — Control de asistencia y foto grupal

## Introduction

Este spec reúne los ajustes al flujo de asistencia que surgieron en la demo del 11-dic-2026. Su objetivo es dejar el flujo listo para el piloto de enero 2027 en 1 o 2 colegios. Se construye sobre el spec `tramos-grupos-tutores`, que ya está implementado completo, fases A a D más los ajustes del PR #43: tramos, sesiones con horario, grupos por tutor, tutores en varias organizaciones y sesiones del día.

Estado actual en el código:

- `confirmAttendance` (`src/store/AppStore.tsx`) ya guarda `tramoId`, `sessionId` y `groupId` en cada `AttendanceRecord`, y usa la sesión elegida en la pantalla de foto cuando viene. Pero sigue creando **siempre un registro nuevo**: no permite corregir uno existente, y no hay historial de modificaciones ni justificativo.
- Si se confirma dos veces la misma sesión para el mismo grupo, los reportes (`attendanceStats.ts`, `monitor.ts`) dejan el último valor por niño sin avisar. Es una corrección retroactiva silenciosa, y la asistencia se usa para pagos.
- `ProgramSession.closesAt` ya se calcula y se guarda (fin del día hábil N después de la sesión), y `Organization.attendanceCloseBusinessDays` guarda N (por defecto 1, configurable en `app/admin/configuracion.tsx`). Hoy **no se aplica**: ninguna pantalla respeta el cierre.
- El inicio del tutor y la pantalla de foto muestran solo las sesiones de hoy (`src/domain/sessionsToday.ts`). No hay forma de abrir una sesión de un día anterior que siga abierta.
- El reconocimiento (`src/domain/faceRecognition.ts`, simulado, usado en `app/asistencia/foto.tsx`) **identifica** a cada niño comparando la foto grupal con su foto de referencia. Eso es reconocimiento facial biométrico. La biometría quedó **descartada** por costo y por la complejidad legal con menores: la foto solo cuenta la cantidad de rostros. El código, el README, el consentimiento (`src/domain/document.ts`) y el manual hay que alinearlos con esa decisión.
- La foto se toma con `expo-camera`. No hay compresión, cola sin conexión ni reintento.
- La retención de la foto grupal ya se calcula contra el fin del tramo (`retention.ts`).
- Los niños sin grupo no aparecen en las listas de asistencia (reglas del spec `tramos-grupos-tutores`).

## Requirements

### Requirement 1: Conteo de rostros sin identificación biométrica

**User Story:** Como Fundación, quiero que la foto grupal solo cuente cuántos niños hay y que la presencia de cada niño la marque el tutor, para no tratar datos biométricos de menores.

#### Acceptance Criteria

1. CUANDO un tutor tome la foto grupal, el sistema DEBERÁ entregar solo la **cantidad** de rostros detectados, sin asociar rostros a niños.
2. El sistema DEBERÁ presentar la lista de niños del grupo, cada uno con su foto de la ficha, para que el tutor marque a cada uno como Presente o Ausente.
3. CUANDO el tutor confirme, el sistema DEBERÁ comparar los rostros detectados con los presentes marcados y mostrar la diferencia.
4. SI la diferencia supera el umbral, ENTONCES el sistema DEBERÁ pedir confirmación al tutor y marcar el registro para revisión, sin bloquear el guardado. El umbral DEBERÁ partir en 0 niños y ser configurable por el Administrador de la organización en `app/admin/configuracion.tsx`, en un campo de `Organization` junto a `attendanceCloseBusinessDays`.
5. El sistema NO DEBERÁ usar la foto del niño como plantilla de reconocimiento ni generar o guardar huellas faciales. `simulateRecognition` DEBERÁ reemplazarse por una simulación que solo devuelva la cantidad de rostros.
6. El texto del consentimiento (`document.ts`), el README, `docs/manual-usuario.md` y `docs/flujo-proceso.md` DEBERÁN describir el conteo sin identificación.

### Requirement 2: Foto del niño para la ficha y el control posterior

**User Story:** Como Coordinador, quiero que la foto individual del niño se mantenga en su ficha, para que el tutor lo reconozca y para que yo pueda revisar después que la asistencia marcada corresponde a la foto grupal.

#### Acceptance Criteria

1. El onboarding DEBERÁ seguir pidiendo la foto del niño, como hoy.
2. El sistema DEBERÁ usar esa foto solo para mostrarla en la ficha, en la lista de asistencia y en la revisión. NO DEBERÁ usarla en procesos automáticos de reconocimiento.
3. CUANDO un Coordinador o Administrador revise un registro de asistencia, el sistema DEBERÁ mostrar la foto grupal (mientras siga retenida) junto a las fotos de ficha de los niños marcados presentes.
4. Los registros marcados para revisión (Requirement 1, criterio 4) DEBERÁN aparecer en una bandeja de revisión del Coordinador, filtrada por sus zonas.
5. El sistema DEBERÁ registrar quién revisó cada registro y cuándo.

### Requirement 3: Corrección de asistencia con justificativo e historial

**User Story:** Como Administrador, quiero que toda corrección de una asistencia ya confirmada quede registrada con justificativo, para que no haya cambios retroactivos sin control, porque la asistencia se usa para pagos.

#### Acceptance Criteria

1. El sistema DEBERÁ mantener un solo registro de asistencia por grupo y sesión (`groupId` + `sessionId`).
2. SI el tutor intenta pasar asistencia de nuevo en una sesión que ya tiene registro para su grupo, ENTONCES el sistema DEBERÁ abrir el registro existente en modo corrección, en vez de crear uno nuevo.
3. CUANDO se corrija el estado de uno o más niños, el sistema DEBERÁ exigir un justificativo de texto antes de guardar.
4. El sistema DEBERÁ guardar en el historial, por cada cambio: niño, valor anterior, valor nuevo, usuario, fecha y hora, justificativo y, si corresponde, quién lo aprobó.
5. Admin, Coordinador y el tutor del grupo DEBERÁN poder ver el historial de cambios de cada registro.
6. Los registros antiguos que tengan más de un registro por grupo y sesión, o que no tengan `sessionId` ni `groupId`, DEBERÁN migrarse sin perder datos: se conserva el último como vigente y los anteriores quedan en el historial como "corrección sin justificativo (anterior a esta versión)".
7. Seguimiento, monitoreo y la exportación CSV DEBERÁN agrupar la asistencia por la fecha de la sesión (`ProgramSession.date`), no por la fecha en que se confirmó el registro. Así, la asistencia de una sesión del viernes registrada el lunes cuenta para el viernes. La fecha y hora de confirmación se siguen guardando para la trazabilidad.

### Requirement 4: Aplicar el cierre de la sesión

**User Story:** Como Administrador, quiero que cada sesión se cierre en la fecha ya calculada, para frenar los cambios tardíos sin perjudicar a los tutores que pasan lista en la tarde.

#### Acceptance Criteria

1. El sistema DEBERÁ permitir pasar y corregir la asistencia (con justificativo) mientras no se cumpla `ProgramSession.closesAt`. NO DEBERÁ bloquear pasar asistencia fuera del horario de la sesión.
2. El inicio del tutor DEBERÁ mostrar, además de las sesiones de hoy, las sesiones de días anteriores que sigan abiertas y estén pendientes o puedan corregirse, para que pueda registrarlas o corregirlas. La pantalla de foto DEBERÁ aceptar esas sesiones igual que las de hoy.
3. CUANDO se cumpla `closesAt`, el sistema DEBERÁ cerrar solo esa sesión, sin afectar otras sesiones.
4. SI una sesión cerrada no tiene asistencia registrada para un grupo, ENTONCES el tutor DEBERÁ poder registrarla igual, pero quedará pendiente de aprobación del Coordinador.
5. SI se necesita corregir una sesión cerrada, ENTONCES el sistema DEBERÁ dejar la corrección como "pendiente de aprobación" hasta que el **Coordinador** de la zona la apruebe o la rechace. Las pendientes DEBERÁN aparecer en la misma bandeja del Requirement 2.
6. MIENTRAS una corrección esté pendiente, los reportes DEBERÁN mostrar el valor vigente antes de la corrección.
7. El monitoreo y la exportación CSV (`app/monitoreo.tsx`) DEBERÁN mostrar el estado de cada sesión: abierta, cerrada o con corrección pendiente.

### Requirement 5: Foto grupal tolerante a mala conexión

**User Story:** Como tutor, quiero que la foto se suba aunque la señal sea mala, para no perder la asistencia ni tener que repetirla.

#### Acceptance Criteria

1. CUANDO el tutor tome la foto, el sistema DEBERÁ comprimirla en el dispositivo antes de subirla (tamaño máximo configurable).
2. SI la subida falla, ENTONCES el sistema DEBERÁ guardar la foto en una cola local y reintentar automáticamente cuando vuelva la conexión.
3. El sistema DEBERÁ guardar la marcación manual aunque la foto no se haya subido, y dejar el registro como "foto pendiente".
4. MIENTRAS haya fotos pendientes, el sistema DEBERÁ mostrarle al tutor el estado de cada una (pendiente, subiendo, subida o error), con un mensaje claro y sin errores técnicos.
5. El sistema DEBERÁ permitir elegir la foto desde la galería, además de la cámara, para los colegios con política de cero teléfonos en que la foto se toma con otro equipo.

> Nota: el prototipo no tiene backend. La cola y el reintento se simulan, aislados en un módulo de dominio para reemplazarlos después, y se agregan a la tabla "Qué está simulado" del README.

### Requirement 6: Una foto para varios grupos en la misma sala

**User Story:** Como tutor que comparte sala con otro tutor de la misma zona, quiero usar una sola foto para los dos grupos, para no tener que separar a los niños.

#### Acceptance Criteria

1. CUANDO dos o más grupos tengan sesión en el mismo horario, el sistema DEBERÁ permitir que un tutor tome una foto y la comparta con los demás grupos.
2. CUANDO una foto se comparta, el sistema DEBERÁ avisar a los otros tutores para que cada uno marque la asistencia de su propio grupo usando esa foto.
3. El sistema DEBERÁ comparar los rostros detectados con la suma de presentes de todos los grupos que comparten la foto. Mientras falten grupos por marcar, DEBERÁ mostrar la comparación como incompleta.
4. Cada tutor DEBERÁ marcar y responder solo por los niños de su grupo.
5. Una foto compartida DEBERÁ servir también para grupos de distintas zonas de la misma organización que comparten sala en el mismo horario. No DEBERÁ compartirse entre organizaciones.

### Requirement 7: Rostros difuminados para programas con fondos públicos

**User Story:** Como Administrador de una organización con fondos públicos, quiero que las fotos guardadas tengan los rostros difuminados, para cumplir la exigencia del financista sin perder la evidencia de cantidad.

#### Acceptance Criteria

1. El sistema DEBERÁ permitir activar el difuminado de rostros por organización.
2. MIENTRAS el difuminado esté activo, el sistema DEBERÁ procesar la foto original en este orden: detectar la posición de los rostros, contarlos y difuminar cada rostro detectado.
3. Después de difuminar, el sistema DEBERÁ descartar la foto original y guardar y mostrar solo la versión difuminada.
4. La detección DEBERÁ ubicar rostros sin identificar a quién pertenecen (ver Requirement 1, criterio 5).
5. El sistema DEBERÁ guardar el número de rostros detectados junto a la foto difuminada como evidencia.
6. La retención actual (hasta un mes después del fin del tramo) DEBERÁ aplicarse también a la foto difuminada.
7. CUANDO el difuminado esté activo, la revisión del Coordinador (Requirement 2) DEBERÁ mostrar la foto difuminada y apoyarse en el conteo y en las fotos de ficha.

## Decisiones asumidas (por confirmar)

Propuestas planteadas al Product Owner al revisar este spec. Se aplican en el diseño y las tareas mientras no haya otra indicación. Las marcadas con ⚠ cambian algo ya implementado.

### D1. Diferencia de rostros (Requirement 1)

- La diferencia es **en ambos sentidos**: `|rostros detectados − presentes marcados|`. Con umbral 0, cualquier diferencia pide confirmación y marca el registro para revisión (puede haber más rostros que presentes por adultos o niños de otro grupo).
- ⚠ Este aviso **reemplaza el tope actual** que impide marcar más presentes que rostros detectados. El guardado nunca se bloquea por la diferencia.

### D2. Asistencia siempre sobre una sesión (Requirements 3 y 4)

- ⚠ Solo se puede pasar asistencia sobre **sesiones abiertas** (de hoy o de días anteriores que no hayan cerrado), más las sesiones cerradas sin registro (Requirement 4, criterio 4). Se elimina la selección manual de zona sin sesión ("Otra zona…") que dejó el spec `tramos-grupos-tutores`.
- Si un día no tiene sesión, no se registra asistencia: el Administrador crea o ajusta la sesión.

### D3. Aprobaciones (Requirement 4)

- Un primer registro tardío pendiente de aprobación cuenta como **"sin registro"** en los reportes hasta que se apruebe.
- Aprueba el Coordinador de la zona. El Administrador y el Superusuario también pueden aprobar (si la zona no tiene Coordinador, o si el Coordinador es quien hizo el cambio). **Nadie aprueba lo propio.**
- Si se rechaza, el registro queda con el valor vigente anterior y el tutor ve el motivo.

### D4. Alcance y orden

- **Para el piloto de enero:** fases A, B y C (control y fin de la biometría).
- **Fases D y E** (foto con compresión, cola, difuminado y foto compartida) se diseñan y se dejan listas, pero su implementación queda por confirmar. En el prototipo son simulaciones.

### D5. Foto compartida (Requirement 6)

- Al tomar la foto, la app lista los grupos de la misma organización con una sesión que se traslape en horario (de la misma zona o de otra), y el tutor elige con cuáles compartirla.
- Los otros tutores ven "Foto compartida por X" en su inicio.
- La comparación se evalúa cuando todos los grupos marcaron. Si hay diferencia sobre el umbral, se marcan todos los registros de esa foto.

### Supuestos adicionales

- **Registros antiguos:** sin `sessionId` se agrupan por zona, día local y grupo. Los que caen fuera de todo tramo (como el del 6 de diciembre) quedan sin sesión y no cuentan en los reportes, igual que hoy.
- **Ajustes de asistencia** suma tres campos por organización: umbral de diferencia, tamaño máximo de la foto y difuminado de rostros.
- **Renombre:** `Student.referencePhotoId` pasa a `photoId` (con migración) y los textos hablan de "foto de la ficha".
- **Ventana de registro tardío:** las sesiones cerradas sin registro se ofrecen al tutor por 30 días.
