# Design Document — Control de asistencia y foto grupal

## Overview

Cinco cambios al flujo de asistencia, en fases con su propio PR y en este orden:

| Fase | Contenido | Requirements |
|---|---|---|
| A | Conteo de rostros sin biometría, umbral de diferencia y alineación de textos | 1, 2.1–2.2 |
| B | Un registro por grupo y sesión, historial, justificativo y reportes por fecha de sesión | 3 |
| C | Cierre de sesión, sesiones abiertas de días anteriores, aprobación y bandeja del Coordinador | 4, 2.3–2.5 |
| D | Foto con compresión, cola con reintento, galería y rostros difuminados (simulados) | 5, 7 |
| E | Una foto compartida por varios grupos | 6 |

Las fases A, B y C son las críticas para el piloto de enero. D y E quedan diseñadas y se implementan según lo que se confirme (D4 de los requisitos).

> La bandeja que se construye en la fase C la reutiliza después el spec `inscripcion-consentimiento-movimientos` (bajas y cambios de zona). Por eso su modelo es genérico, con un tipo por pendiente.

### Restricciones del prototipo

- Sin backend: el estado vive en `AsyncStorage` / `localStorage` y se migra por pasos con `schemaVersion` (`src/domain/migration.ts`). No se cambia la clave de almacenamiento.
- Sin librerías nuevas. Las fotos del prototipo son ids simulados: la detección de rostros, la compresión, la subida y el difuminado son **simulaciones** aisladas en módulos de dominio, para reemplazarlas por servicios reales (ver "Qué está simulado").
- Sin framework de pruebas: las funciones de dominio son puras y se verifican con scripts puntuales.

## Decisiones de diseño

| # | Decisión | Motivo |
|---|---|---|
| 1 | Un `AttendanceRecord` por `(groupId, sessionId)`. Las correcciones se guardan en su `history` | R3.1: un solo registro vigente; el historial no se pierde |
| 2 | El valor **vigente** es `record.entries`. Una corrección pendiente vive en `history` hasta aprobarse | R4.6: mientras está pendiente, los reportes muestran el valor anterior |
| 3 | Un primer registro tardío es un registro con `entries: []` y un cambio pendiente de aprobación | R4.4 y D3: cuenta como "sin registro" hasta que se apruebe |
| 4 | Los reportes agrupan por `record.sessionDate`, no por `record.date` | R3.7. `date` queda como fecha y hora de confirmación |
| 5 | Una sola colección de pendientes (`PendingItem`) con tipo y `payload` | Es la bandeja genérica que reutiliza el spec de inscripción |
| 6 | El estado de una sesión (abierta, cerrada, con corrección pendiente) se **deriva** de `closesAt`, la hora actual y los pendientes | No hay tareas programadas: el cierre ocurre solo al pasar la fecha |
| 7 | Se elimina el reconocimiento: `faceRecognition.ts` pasa a `faceDetection.ts` y solo devuelve una cantidad | R1.5 |
| 8 | `Student.referencePhotoId` pasa a `photoId` | El nombre contradice la decisión de no usar biometría |
| 9 | La foto se procesa en este orden: detectar, contar, difuminar, descartar la original (`photoPipeline.ts`) | R7.2–7.3: la original nunca se guarda ni se encola |
| 10 | La cola de subida se guarda en el estado y se avanza con una función pura (`stepQueue`) | R5.2: reintento al volver la conexión, simulable y reemplazable |

## Modelo de datos

```ts
// Organization — nuevos campos (todos opcionales, con valor por defecto)
faceDiffThreshold?: number; // 0
maxPhotoKb?: number;        // 800
blurFaces?: boolean;        // false

// AttendanceRecord — estructura nueva
interface AttendanceRecord {
  id: string;
  versionId: string; zoneId: string; tramoId?: string;
  sessionId?: string;          // ausente solo en registros antiguos fuera de todo tramo
  sessionDate: string;         // 'YYYY-MM-DD'. Los reportes agrupan por este día (R3.7)
  groupId?: string;
  entries: AttendanceEntry[];  // valor vigente
  date: string;                // instante de la primera confirmación (trazabilidad)
  confirmedBy: string; confirmedAt: string;
  detectedFaces?: number;      // R1: rostros de la foto
  faceDiff?: number;           // |detectedFaces − presentes|
  review?: { status: 'pendiente' | 'revisada'; reason: 'diferencia_rostros'; reviewedBy?: string; reviewedAt?: string };
  history: AttendanceChange[];
  photo?: RecordPhoto;         // reemplaza groupPhotoId
  photoRetainedUntil?: string;
  sharedPhotoId?: string;      // fase E
}

interface AttendanceChange {
  id: string;
  at: string; by: string;              // userId o nombre (registros antiguos)
  kind: 'registro' | 'correccion' | 'registro_anterior';
  changes: { studentId: string; from: AttendanceStatus | null; to: AttendanceStatus }[];
  snapshot?: AttendanceEntry[];        // solo kind = 'registro_anterior' (migración, sin pérdida de datos)
  justification?: string;              // obligatorio en 'correccion'
  legacyNote?: string;                 // "corrección sin justificativo (anterior a esta versión)"
  approval?: { status: 'pendiente' | 'aprobada' | 'rechazada'; by?: string; at?: string; reason?: string; pendingItemId?: string };
}

interface RecordPhoto {
  id: string;
  state: 'pendiente' | 'subiendo' | 'subida' | 'error';   // fase D
  blurred: boolean;                                        // fase D
  faces?: number; sizeKb?: number;
}

// Bandeja genérica (colección nueva en el estado)
interface PendingItem {
  id: string;
  kind: 'revision_asistencia' | 'correccion' | 'baja' | 'cambio_zona'; // los dos últimos los agrega el spec de inscripción
  orgId: string; versionId: string; zoneId: string;
  status: 'pendiente' | 'aprobada' | 'rechazada';  // para revisión_asistencia, "aprobada" = revisada
  createdBy: string; createdAt: string;            // 'sistema' si lo genera la comparación de rostros
  resolvedBy?: string; resolvedAt?: string; rejectionReason?: string;
  payload: unknown;
}
// payload revision_asistencia: { recordIds: string[]; sharedPhotoId?: string }
// payload correccion:          { recordId: string; changeId: string; firstRegistration: boolean }

// Fases D y E
interface PhotoUpload { id: string; photoId: string; recordIds: string[]; state: RecordPhoto['state']; attempts: number; createdAt: string; updatedAt: string; lastError?: string }
interface SharedPhoto { id: string; orgId: string; photoId: string; blurred: boolean; faces: number; createdBy: string; createdAt: string;
  participants: { groupId: string; sessionId: string; tutorId: string; recordId?: string }[] }
```

`PersistedState` suma `pending: PendingItem[]`, `photoQueue: PhotoUpload[]` y `sharedPhotos: SharedPhoto[]`.

## Módulos de dominio (puros)

### `src/domain/faceDetection.ts` (fase A; reemplaza `faceRecognition.ts`)

```ts
simulateFaceCount(groupSize: number): number     // ~80% del grupo, acotado; solo una cantidad
faceDiff(detected: number, present: number): number           // |detected − present|
needsReview(diff: number, threshold: number): boolean         // diff > threshold
```

No recibe ni devuelve ids de niños: no asocia rostros con niños (R1.1, R1.5).

### `src/domain/attendanceRecords.ts` (fase B)

```ts
findRecord(records, sessionId, groupId): AttendanceRecord | undefined
buildChange(previous: AttendanceEntry[] | null, next: AttendanceEntry[], by, now, justification?): AttendanceChange
validateCorrection(changes, justification): string | null      // exige justificativo si hay algún cambio de estado
consolidateLegacy(records): AttendanceRecord[]                  // migración R3.6
recordDay(record): string                                       // sessionDate; si falta, día local de `date`
```

### `src/domain/closing.ts` (fase C)

```ts
isSessionClosed(session, now): boolean        // now > closesAt
sessionState(session, records, pending, now): 'abierta' | 'cerrada' | 'correccion_pendiente'
openSessionsForTutor(now, userId, data): TutorSessionView[]     // hoy + anteriores abiertas + cerradas sin registro (ventana de 30 días)
```

`TutorSessionView` (de `sessionsToday.ts`) suma `phase: 'hoy' | 'anterior_abierta' | 'cerrada_sin_registro'`, `canCorrect` y `needsApproval`.

### `src/domain/pending.ts` (fase C)

```ts
canResolve(user, item, ctx): boolean     // Coordinador de la zona; Administrador y Superusuario; nunca quien lo creó (D3)
resolveCorrection(record, change, decision): AttendanceRecord
```

### `src/domain/photoPipeline.ts` y `uploadQueue.ts` (fase D)

```ts
processGroupPhoto(source, opts: { groupSize: number; blur: boolean; maxKb: number }): { photoId; faces; blurred; sizeKb }
// orden fijo: detectar → contar → difuminar → descartar la original (no se devuelve ni se encola)
stepQueue(queue: PhotoUpload[], online: boolean, now): PhotoUpload[]
// pendiente → subiendo → subida si hay conexión; sin conexión sigue pendiente y suma un intento; tras 3 intentos fallidos pasa a 'error' pero se vuelve a intentar al volver la señal
uploadMessage(state): string            // textos claros, sin errores técnicos
```

### `src/domain/sharedPhotos.ts` (fase E)

```ts
shareCandidates(session, tutorId, data): { groupId; sessionId; tutorId; zoneId }[]   // misma organización, sesión que se traslapa en horario, sin registro aún
sharedComparison(shared, records): { complete: boolean; faces: number; present: number; diff: number }
```

## Cómo cambian los flujos

### Pasar asistencia (fase A, luego B y C)

1. En `foto.tsx` el tutor elige la sesión y toma la foto (o la elige de la galería). `simulateFaceCount` devuelve la cantidad de rostros.
2. En `revision.tsx` aparece **la lista de niños de su grupo, con la foto de la ficha** (`StudentAvatar`: la foto si existe, si no las iniciales). Todos parten sin marcar; hay un botón "Marcar todos presentes". No se puede confirmar con niños sin marcar.
3. Al confirmar, la app muestra "Rostros: X · Presentes: Y · Diferencia: Z". Si `Z > umbral`, pide confirmación y guarda el registro con `review.status = 'pendiente'` (fase C crea el pendiente en la bandeja). **Nunca bloquea el guardado.** Desaparecen el tope de presentes y la figura de "rostros sin identificar".
4. Si el grupo ya tiene registro en esa sesión (fase B), `foto.tsx` no pide foto: abre el registro en modo corrección, con los valores actuales, y exige justificativo para guardar.
5. Sin sesión elegible no se puede pasar asistencia (D2): `foto.tsx` solo ofrece sesiones abiertas y las cerradas sin registro, y desaparece "Otra zona…".

### Cierre y aprobaciones (fase C)

| Situación | Sesión abierta | Sesión cerrada (`now > closesAt`) |
|---|---|---|
| Primer registro | vigente de inmediato | queda pendiente: `entries` vacío, pendiente `correccion` con `firstRegistration: true`. Mientras tanto cuenta como "sin registro" |
| Corrección | se aplica de inmediato, con justificativo, y queda en el historial | queda pendiente de aprobación; los reportes siguen mostrando el valor vigente anterior |
| Rechazo | — | el registro conserva el valor vigente anterior y el tutor ve el motivo |

El cierre de una sesión no afecta a las demás: cada una se evalúa con su propio `closesAt`.

### Reportes (fase B y C)

- `attendanceStats.ts`, `monitor.ts` y `recordsInTramos` usan `recordDay(record)` (fecha de la sesión). Un registro con `entries` vacío no suma días ni evaluados.
- `monitoreo.tsx` y el CSV muestran el estado de cada sesión: una segunda fila de encabezado con abierta, cerrada o corrección pendiente, y una fila "Estado de la sesión" en el CSV. Las leyendas se agregan al pie.

## Pantallas por fase

### Fase A
- `app/asistencia/foto.tsx` y `revision.tsx`: nuevo flujo de marcación (sin reconocimiento ni tope).
- `src/components/StudentAvatar.tsx` (nuevo).
- `app/admin/configuracion.tsx`: umbral de diferencia (entero ≥ 0).
- Textos: `document.ts`, onboarding de la foto del niño, tile "Pasar asistencia" del tutor, `README.md`, `docs/manual-usuario.md` y `docs/flujo-proceso.md`. La política de privacidad ya dice que no se usa reconocimiento facial.

### Fase B
- `app/asistencia/registro.tsx` (nueva): detalle de un registro con valores, foto, revisión e historial de cambios (niño, antes, después, quién, cuándo, justificativo, aprobación). La ven el tutor del grupo, el Coordinador de la zona y el Administrador.
- `app/asistencia/registros.tsx` (nueva): lista de registros por sesión y grupo, para Coordinador y Administrador, con tile en sus inicios.
- Modo corrección en `revision.tsx`.

### Fase C
- `app/tutor/index.tsx`: además de "Sesiones de hoy", "Sesiones abiertas de días anteriores" y "Sesiones cerradas sin registro" (registrar requiere aprobación).
- `app/coordinador/bandeja.tsx` (nueva): pendientes de sus zonas (Administrador y Superusuario ven los de la organización). Cada tarjeta muestra el tipo, la zona, el grupo y quién lo creó. Revisión: foto grupal (si sigue retenida) y las fotos de ficha de los presentes, con "Marcar revisado". Corrección: diferencias y justificativo, con "Aprobar" y "Rechazar" (pide motivo). Tile con contador en los inicios.
- El inicio del tutor muestra las correcciones rechazadas con su motivo.

### Fase D
- `foto.tsx`: botón "Elegir de la galería", procesamiento con `photoPipeline` y estado de la subida.
- Bloque "Fotos pendientes" en el inicio del tutor, con estados claros y "Reintentar".
- Interruptor "Simular sin señal (prototipo)" para probar la cola, guardado en el dispositivo.
- `configuracion.tsx`: tamaño máximo de la foto y difuminado de rostros.
- La revisión del Coordinador muestra la foto difuminada y el conteo.

### Fase E
- `foto.tsx`: tras tomar la foto, "Compartir con otros grupos" lista los candidatos de `shareCandidates`.
- Inicio del tutor: bloque "Foto compartida por X" con los grupos que faltan por marcar.
- `revision.tsx`: para una foto compartida no se pide foto; se marca solo el grupo propio, y se muestra la comparación como "incompleta" hasta que todos marquen.

## Migraciones

- **A (v → v+1):** `Student.referencePhotoId` → `photoId`; la organización queda con los campos nuevos en su valor por defecto.
- **B (v → v+1):** `consolidateLegacy`: por cada `(sessionId o zona+día local, grupo)` se conserva el último registro como vigente y los anteriores pasan al `history` como `registro_anterior` con `snapshot` y la nota "corrección sin justificativo (anterior a esta versión)". Se agrega `sessionDate` a todos los registros y `photo` reemplaza a `groupPhotoId` (estado `subida`). Los registros fuera de todo tramo quedan sin `sessionId`.
- **C, D y E:** `pending`, `photoQueue` y `sharedPhotos` parten vacíos. Los registros con `review` pendiente de la fase A generan su pendiente al cargar.

Todas son idempotentes y se verifican con un script, como las de los specs anteriores.

## Qué está simulado (se agrega al README)

| Simulación | Archivo | Reemplazo real |
|---|---|---|
| Conteo de rostros (reemplaza al reconocimiento facial) | `src/domain/faceDetection.ts` | Servicio de detección que solo cuenta rostros |
| Compresión y difuminado de rostros | `src/domain/photoPipeline.ts` | Procesamiento en el dispositivo antes de subir: detectar, contar, difuminar y descartar la original |
| Cola de subida y reintento | `src/domain/uploadQueue.ts` | Cola local del dispositivo y subida real al almacenamiento |

## Riesgos y puntos por confirmar

1. **Decisiones asumidas.** D1 a D5 de los requisitos se aplican como propuestas. D1 cambia el tope actual de presentes y D2 elimina la selección manual de zona que dejó el spec anterior.
2. **Fotos de ficha.** Las fotos del niño son ids simulados, así que la lista de asistencia muestra iniciales con una marca de "foto simulada". Con fotos reales se verán en la lista.
3. **Revisión de la foto grupal.** Solo existe mientras esté retenida; después la revisión se apoya en el conteo y en las fotos de ficha.
4. **Foto compartida incompleta.** Si un grupo nunca marca, la comparación queda incompleta. Propongo que, cuando cierren todas las sesiones participantes y siga incompleta, se genere un pendiente de revisión.
5. **Difuminado real.** Detectar y difuminar rostros en el dispositivo exige procesamiento nativo o un servicio; en el prototipo solo se simula el resultado y el orden del proceso. Hay que decidirlo antes de producción, porque define si la foto original sale del dispositivo.
6. **Aprobar lo propio.** Hoy solo el tutor del grupo corrige. Si más adelante se deja corregir al Coordinador, su aprobación la hace el Administrador (D3).
7. **Ventana de registro tardío.** 30 días es una constante propuesta, no un requisito.
