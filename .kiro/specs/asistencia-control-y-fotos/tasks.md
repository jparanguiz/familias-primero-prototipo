# Implementation Plan — Control de asistencia y foto grupal

Cinco fases, cada una en su propio PR a `main` y en este orden: A → B → C → D → E. Las fases A, B y C son las críticas para el piloto de enero; D y E se implementan cuando se confirme su alcance (D4 de los requisitos). Cada fase termina con `./node_modules/.bin/tsc --noEmit`, `npx expo export --platform web`, actualización de `docs/manual-usuario.md` y del README, PR, merge, deploy en verde y revisión del sitio. No se agregan pruebas automatizadas ni librerías; las funciones de dominio se verifican con scripts puntuales.

El spec `inscripcion-consentimiento-movimientos` se implementa **después** de la fase C de este spec, porque reutiliza su bandeja.

Referencias: **R** = Requirement, **D** = decisión asumida (requisitos), **Dis** = decisión de diseño.

## Fase A — Conteo de rostros sin biometría (R1, R2.1–R2.2)

Rama: `conteo-rostros`

- [ ] A1. Dominio y modelo
  - [ ] A1.1 Crear `src/domain/faceDetection.ts` con `simulateFaceCount`, `faceDiff` y `needsReview`; borrar `faceRecognition.ts` y toda referencia a `simulateRecognition`. _R1.1, R1.5, Dis 7_
  - [ ] A1.2 `types.ts`: `Organization.faceDiffThreshold`; `AttendanceRecord.detectedFaces`, `faceDiff` y `review`. _R1.3, R1.4_
  - [ ] A1.3 Verificar con un script: diferencia en ambos sentidos, umbral 0 y mayor que 0, grupo vacío. _R1.3, R1.4, D1_
- [ ] A2. Renombre y migración
  - [ ] A2.1 `Student.referencePhotoId` → `photoId` en `types.ts`, store, onboarding, seed y revocación. Paso de migración idempotente; la organización queda con el umbral en 0. _R2.2, Dis 8_
  - [ ] A2.2 Verificar con un script: estado antiguo migrado dos veces, sin pérdida de fotos ni de consentimientos.
- [ ] A3. Flujo de marcación
  - [ ] A3.1 Componente `StudentAvatar` (foto de la ficha o iniciales). _R1.2, R2.2_
  - [ ] A3.2 `AttendanceFlow`: reemplazar `entries/unassigned` por la marcación manual (sin marcar, presente, ausente) y guardar `detectedFaces`. _R1.1, R1.2_
  - [ ] A3.3 `foto.tsx`: tomar o elegir la foto y obtener solo la cantidad de rostros. `revision.tsx`: lista del grupo con fotos de ficha, "Marcar todos presentes", resumen "Rostros · Presentes · Diferencia", confirmación si supera el umbral y guardado con `review.status = 'pendiente'`. Quitar el tope de presentes y los "rostros sin identificar". _R1.2–R1.4, D1_
  - [ ] A3.4 `confirmAttendance` guarda `detectedFaces`, `faceDiff` y `review`; la foto del niño solo se usa para mostrarla (ni plantilla ni huella facial). _R1.4, R1.5, R2.2_
  - [ ] A3.5 `configuracion.tsx`: campo "Umbral de diferencia de rostros". _R1.4_
- [ ] A4. Alineación de textos
  - [ ] A4.1 `document.ts` (consentimiento), textos del onboarding de la foto del niño, tile "Pasar asistencia" del tutor, `README.md` (concepto de foto, flujo, tabla "Qué está simulado" y pendientes), `docs/manual-usuario.md` y `docs/flujo-proceso.md`: describir el conteo sin identificación y la foto del niño solo para ficha y control. Verificar con `grep` que no quede "reconocimiento facial" ni "foto de referencia". _R1.6_
- [ ] A5. Entrega
  - [ ] A5.1 `tsc`, `expo export`, PR "Conteo de rostros sin biometría", merge, deploy en verde, revisión del sitio. Reportar.

## Fase B — Un registro por grupo y sesión, con historial (R3)

Rama: `registro-unico-historial`. Después de A.

- [ ] B1. Dominio y modelo
  - [ ] B1.1 `types.ts`: `AttendanceRecord.sessionDate` y `history`; `AttendanceChange`. _R3.1, R3.4, R3.7_
  - [ ] B1.2 Crear `src/domain/attendanceRecords.ts` con `findRecord`, `buildChange`, `validateCorrection`, `consolidateLegacy` y `recordDay`. _R3.1–R3.4, R3.6_
  - [ ] B1.3 Verificar con un script: justificativo obligatorio solo si hay cambios, corrección sin cambios, dos registros del mismo grupo y sesión consolidados, registro sin `sessionId` ni `groupId`, sin pérdida de datos. _R3.3, R3.6_
- [ ] B2. Migración
  - [ ] B2.1 Paso de migración: `consolidateLegacy`, `sessionDate` en todos los registros, `photo` en lugar de `groupPhotoId`. Idempotente. _R3.6, R3.7_
  - [ ] B2.2 Verificar con un script sobre los datos de ejemplo y un estado con duplicados: el último queda vigente, los anteriores con la nota "corrección sin justificativo (anterior a esta versión)". _R3.6_
- [ ] B3. Store y pantallas
  - [ ] B3.1 Reemplazar `confirmAttendance` por `submitAttendance`: crea el registro o, si ya existe para el grupo y la sesión, lo corrige con justificativo y deja el cambio en el historial. Valida que el tutor sea del grupo. _R3.1–R3.4_
  - [ ] B3.2 `foto.tsx`: si la sesión ya tiene registro del grupo, abrirlo en modo corrección (sin pedir foto); `revision.tsx`: modo corrección con valores actuales y justificativo obligatorio. _R3.2, R3.3_
  - [ ] B3.3 Nueva `registro.tsx` con el detalle y el historial de un registro; nueva `registros.tsx` con la lista para Coordinador y Administrador; tiles. El tutor del grupo accede desde sus sesiones. _R3.5_
- [ ] B4. Reportes por fecha de sesión
  - [ ] B4.1 `attendanceStats.ts`, `monitor.ts` y `recordsInTramos` usan `recordDay`; los registros con `entries` vacío no suman días ni evaluados. _R3.7_
  - [ ] B4.2 `monitoreo.tsx`, `seguimiento.tsx` y el CSV agrupan por la fecha de la sesión. Verificar con un script: sesión del viernes registrada el lunes cuenta para el viernes. _R3.7_
- [ ] B5. Entrega
  - [ ] B5.1 Manual de usuario y README; `tsc`, `expo export`, PR "Registro único con historial", merge, deploy en verde, revisión del sitio. Reportar.

## Fase C — Cierre de sesión y bandeja del Coordinador (R4, R2.3–R2.5)

Rama: `cierre-y-bandeja`. Después de B.

- [ ] C1. Dominio y modelo
  - [ ] C1.1 `types.ts`: `PendingItem` y `PersistedState.pending`. _R2.4, R4.5, Dis 5_
  - [ ] C1.2 Crear `src/domain/closing.ts` con `isSessionClosed`, `sessionState` y `openSessionsForTutor` (hoy, anteriores abiertas y cerradas sin registro en una ventana de 30 días). _R4.1–R4.3, D2_
  - [ ] C1.3 Crear `src/domain/pending.ts` con `canResolve` y `resolveCorrection`. _R4.5, D3_
  - [ ] C1.4 Verificar con un script: sesión del viernes que cierra al final del lunes, cierre de una sesión sin afectar otra, primer registro tardío (vigente vacío), corrección de sesión cerrada (vigente anterior), rechazo, aprobación, quién puede resolver (Coordinador de la zona sí, Administrador sí, quien lo creó no). _R4.1–R4.6, D3_
- [ ] C2. Store
  - [ ] C2.1 `submitAttendance` respeta el cierre: abierta se aplica directo; cerrada crea el pendiente `correccion` (con `firstRegistration` si no había registro). Sin sesión elegible no se registra. _R4.1, R4.4, R4.5, D2_
  - [ ] C2.2 Los registros con `review.status = 'pendiente'` generan un `PendingItem` `revision_asistencia`; `resolvePending` aprueba o rechaza (el rechazo exige motivo) y registra quién y cuándo. _R2.4, R2.5, R4.5_
  - [ ] C2.3 Paso de migración: los registros de la fase A con revisión pendiente generan su pendiente. _R2.4_
- [ ] C3. Tutor
  - [ ] C3.1 `sessionsToday.ts` y `useTutorSessions`: sesiones de hoy, anteriores abiertas y cerradas sin registro. _R4.2_
  - [ ] C3.2 `tutor/index.tsx`: los tres bloques de sesiones y las correcciones rechazadas con su motivo. _R4.2, D3_
  - [ ] C3.3 `foto.tsx` acepta esas sesiones igual que las de hoy; elimina "Otra zona…". _R4.2, D2_
- [ ] C4. Bandeja del Coordinador
  - [ ] C4.1 Nueva `app/coordinador/bandeja.tsx`: pendientes de sus zonas (Administrador y Superusuario, los de la organización), con tarjeta por tipo. Revisión: foto grupal mientras siga retenida y fotos de ficha de los presentes, con "Marcar revisado". Corrección: diferencias y justificativo, con "Aprobar" y "Rechazar" (con motivo). Tiles con contador en los tres inicios. _R2.3–R2.5, R4.5_
  - [ ] C4.2 Diseñar la tarjeta y el `payload` de modo que el spec de inscripción agregue los tipos `baja` y `cambio_zona` sin cambiar el modelo. _Dis 5_
- [ ] C5. Reportes
  - [ ] C5.1 `monitoreo.tsx`: segunda fila de encabezado con el estado de cada sesión (abierta, cerrada, corrección pendiente) y leyenda; el CSV agrega la fila "Estado de la sesión". _R4.7_
  - [ ] C5.2 Verificar con un script: durante una corrección pendiente los reportes siguen mostrando el valor anterior; un primer registro pendiente cuenta como "sin registro". _R4.6, D3_
- [ ] C6. Entrega
  - [ ] C6.1 Manual de usuario y README; `tsc`, `expo export`, PR "Cierre de sesión y bandeja", merge, deploy en verde, revisión del sitio. Reportar. Con esto queda listo el control para el piloto.

## Fase D — Foto tolerante a mala conexión y rostros difuminados (R5, R7)

Rama: `foto-cola-y-difuminado`. Después de C. Alcance por confirmar (D4).

- [ ] D1. Dominio
  - [ ] D1.1 Crear `src/domain/photoPipeline.ts` con `processGroupPhoto` (detectar, contar, difuminar, descartar la original) y `src/domain/uploadQueue.ts` con `stepQueue` y `uploadMessage`. _R5.1, R5.2, R5.4, R7.2–R7.5, Dis 9, Dis 10_
  - [ ] D1.2 Verificar con un script: con y sin difuminado, tamaño máximo, sin conexión (pendiente con intentos), conexión que vuelve (subida), error tras 3 intentos y reintento posterior, y que la original nunca queda en el resultado. _R5.2, R7.3_
- [ ] D2. Modelo y store
  - [ ] D2.1 `types.ts`: `RecordPhoto`, `PhotoUpload`, `Organization.maxPhotoKb` y `blurFaces`; `PersistedState.photoQueue`. Migración con valores por defecto. _R5, R7.1_
  - [ ] D2.2 Store: `submitAttendance` guarda la marcación aunque la foto no se haya subido (`photo.state = 'pendiente'`); `advanceUploads(online)` avanza la cola y actualiza el estado de cada registro. La retención se aplica también a la foto difuminada. _R5.2, R5.3, R7.6_
  - [ ] D2.3 Conectividad: `navigator.onLine` en web más el interruptor "Simular sin señal (prototipo)" guardado en el dispositivo. _R5.2_
- [ ] D3. Pantallas
  - [ ] D3.1 `foto.tsx`: botón "Elegir de la galería"; procesamiento con `processGroupPhoto`. _R5.1, R5.5_
  - [ ] D3.2 Inicio del tutor: bloque "Fotos pendientes" con estado de cada una (pendiente, subiendo, subida, error), mensajes claros y "Reintentar"; el registro muestra "foto pendiente". _R5.3, R5.4_
  - [ ] D3.3 `configuracion.tsx`: tamaño máximo de la foto y difuminado. La revisión del Coordinador muestra la foto difuminada y apoya la revisión en el conteo y las fotos de ficha. _R5.1, R7.1, R7.7_
- [ ] D4. Documentación y entrega
  - [ ] D4.1 README ("Qué está simulado": compresión, difuminado y cola) y manual de usuario; `tsc`, `expo export`, PR "Foto con cola y difuminado", merge, deploy en verde, revisión del sitio. Reportar.

## Fase E — Una foto para varios grupos (R6)

Rama: `foto-compartida`. Después de D. Alcance por confirmar (D4).

- [ ] E1. Dominio y modelo
  - [ ] E1.1 `types.ts`: `SharedPhoto` y `AttendanceRecord.sharedPhotoId`; `PersistedState.sharedPhotos`. _R6.1–R6.3_
  - [ ] E1.2 Crear `src/domain/sharedPhotos.ts` con `shareCandidates` y `sharedComparison`. _R6.1, R6.3, R6.5_
  - [ ] E1.3 Verificar con un script: horarios que se traslapan en la misma zona y en otra de la misma organización, otra organización (no se ofrece), sesión cancelada, grupo que ya tiene registro, comparación incompleta y completa con diferencia sobre el umbral. _R6.3, R6.5_
- [ ] E2. Store y pantallas
  - [ ] E2.1 Store: `shareGroupPhoto` crea la foto compartida con sus participantes; `submitAttendance` acepta `sharedPhotoId`; al marcar el último grupo se evalúa el umbral con la suma de presentes y, si lo supera, se marcan todos los registros con un solo pendiente de revisión. La retención de la foto es la más larga entre sus participantes. _R6.3, R6.4, Dis 5_
  - [ ] E2.2 `foto.tsx`: "Compartir con otros grupos" con los candidatos. _R6.1_
  - [ ] E2.3 Inicio del tutor: bloque "Foto compartida por X" con los grupos que faltan; `revision.tsx` para una foto compartida sin pedir foto y con la comparación "incompleta" hasta que todos marquen. Cada tutor marca solo a su grupo. _R6.2–R6.4_
  - [ ] E2.4 Si cierran todas las sesiones participantes y la comparación sigue incompleta, se genera un pendiente de revisión. _Riesgo 4_
- [ ] E3. Documentación y entrega
  - [ ] E3.1 Manual de usuario y README; `tsc`, `expo export`, PR "Foto compartida", merge, deploy en verde, revisión del sitio. Reportar y cerrar el spec.

## Fuera de alcance

Procesamiento real de imágenes (compresión, detección y difuminado reales), almacenamiento y subida reales, y tareas programadas. Requieren backend o módulos nativos y se resuelven antes de producción.
