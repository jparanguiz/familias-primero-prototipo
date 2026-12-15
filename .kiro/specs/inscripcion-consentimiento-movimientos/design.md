# Design Document — Inscripción, consentimiento y movimientos de niños

## Overview

Tres cambios independientes entre sí, entregados en fases con su propio PR y en este orden:

| Fase | Contenido | Requirements |
|---|---|---|
| A | Política de privacidad por organización, con versión registrada en cada consentimiento | 1 (D2, D3) |
| B | Documentos de identidad del apoderado configurables por organización, con respaldos | 2 |
| C | Bajas y cambios de zona, con solicitud del tutor y aprobación del Coordinador | 3 (D1, D4, D5, D6) |

> **Este spec no se implementa hasta que `asistencia-control-y-fotos` esté mergeado** (D1). La fase C depende de la bandeja de ese spec. Este diseño fija el contrato que se espera de ella (ver "Contrato de la bandeja"). Si el diseño final del spec de asistencia difiere, la tarea C0 reconcilia ambos antes de escribir código.

### Restricciones del prototipo

- Sin backend: el estado vive en `AsyncStorage` / `localStorage` y se migra por pasos con `schemaVersion` (ver `src/domain/migration.ts`). Cada fase suma un paso de migración.
- Sin librerías nuevas. No se genera PDF: se enlaza uno alojado (D3). Los archivos de respaldo se adjuntan con las mismas utilidades simuladas que ya usa la foto del niño.
- Sin framework de pruebas: las funciones de dominio son puras y se verifican con scripts puntuales.

## Decisiones de diseño

| # | Decisión | Motivo |
|---|---|---|
| 1 | La política se resuelve con una función pura `resolvePolicy(org, orgs)` | Un solo lugar decide si aplica el texto de la Fundación o la política propia |
| 2 | `Consent` guarda `policyOrgId` y `policyVersion` | D2: versión y organización de la política aceptada |
| 3 | Para la política por defecto, la versión es la del texto incorporado (`PRIVACY_POLICY_VERSION`); la "versión vigente" configurable solo aplica a políticas propias | La versión del texto por defecto va con el texto: no puede divergir del código |
| 4 | `Guardian.run` pasa a `Guardian.docNumber`, más `Guardian.docType`. **`Student.run` no se toca** (D8) | Con pasaporte u otros documentos, el campo "run" miente; el RUN del niño sigue igual |
| 5 | Los respaldos se guardan en `Consent.backups` | Son evidencia de la firma (R2.6) y viven lo mismo que el consentimiento |
| 6 | Bajas y cambios de zona son pendientes de la bandeja con tipo `baja` y `cambio_zona` | D1: un solo modelo de pendiente con tipo |
| 7 | La baja se **deriva** de `Student.leftOn` (fecha), sin tareas programadas | Una fecha futura es válida: el niño sigue activo hasta esa fecha sin ningún proceso |
| 8 | El cambio de zona usa un historial de zonas (`Student.zoneHistory`) y `Student.zoneId` sigue siendo la zona actual | No toca las consultas existentes por `zoneId` |
| 9 | Los cambios de zona con fecha futura se aplican al cargar la app (`applyDueMovements`), como la purga de fotos vencidas | Sin servidor no hay tareas programadas |
| 10 | Un niño activo en una fecha se decide con `isActiveOn(student, dateKey)` | Un solo criterio para listas, grupos y reportes |

## Fase A — Política de privacidad por organización

### Modelo

```ts
// Organization (types.ts)
privacyPolicy?: {
  mode: 'default' | 'own';
  url?: string;      // versión pública
  pdfUrl?: string;   // PDF alojado
  version?: string;  // solo se usa si mode = 'own'
};

// Consent (types.ts)
policyOrgId?: string;   // organización dueña de la política aceptada
policyVersion?: string; // ej. "1.0 (borrador)"; ausente en consentimientos antiguos
```

### `src/domain/privacy.ts` (nuevo, puro)

```ts
resolvePolicy(org: Organization, orgs: Organization[]): {
  kind: 'default' | 'own';
  ownerOrgId: string;      // Fundación (tipo 'fundacion') si es por defecto; la propia org si es 'own'
  version: string;         // PRIVACY_POLICY_VERSION o la configurada
  url?: string; pdfUrl?: string;
  showText: boolean;       // true solo con la política por defecto
}
isConsentOutdated(consent: Consent, student: Student, orgs: Organization[]): boolean
```

- Con `mode: 'default'`, la URL y el PDF salen de la organización de tipo `fundacion` (su `privacyPolicy.url` / `pdfUrl`), porque la política por defecto es la de la Fundación.
- Una política propia exige URL. El PDF es opcional.
- `isConsentOutdated`: `true` si falta `policyVersion` ("sin registrar") o si `(policyOrgId, policyVersion)` no coincide con lo que resuelve hoy para la organización del niño.

### Pantallas

- **Superusuario:** en el detalle de la organización (`app/super/organizacion/[id]/`), sección "Política de privacidad": modo (por defecto / propia), URL, URL del PDF y versión. En la organización de la Fundación solo se editan URL y PDF.
- **Administrador:** `app/admin/configuracion.tsx` muestra la política vigente en solo lectura.
- **Onboarding:** `PrivacyPolicyButton` recibe la organización. Con política por defecto abre el texto de la Fundación y, debajo, los enlaces "Ver versión pública" y "Descargar PDF" si están configurados. Con política propia no muestra el texto: muestra los enlaces. Los enlaces abren con `Linking.openURL`.
- **Firma (1c):** `signConsent` guarda `policyOrgId` y `policyVersion` de la política resuelta.
- **Lista de consentimientos con política anterior** (nueva, `app/admin/consentimientos.tsx`): Coordinador y Administrador ven los de sus zonas, el Superusuario los de la organización activa. Solo identifica; no obliga a firmar de nuevo.

### Migración (v → v+1)

Los consentimientos existentes quedan sin `policyVersion` y entran en la lista como "versión de política sin registrar". Cada organización queda con `privacyPolicy.mode = 'default'`.

## Fase B — Identificación del apoderado configurable

### Modelo

```ts
export type DocType = 'cedula_chilena' | 'pasaporte' | 'documento_extranjero' | 'otro';
export type BackupKind = 'certificado_nacimiento' | 'poder_notarial';

// Organization
guardianId?: {
  acceptedTypes: DocType[];                       // por defecto ['cedula_chilena']
  requiredBackups: Partial<Record<DocType, BackupKind[]>>; // por defecto {}
};

// Guardian: run → docNumber, más docType
docType: DocType;      // migración: 'cedula_chilena'
docNumber: string;

// Consent
backups?: { kind: BackupKind; fileId: string; name: string; attachedAt: string }[];
```

### Dominio

`src/domain/guardianId.ts` (nuevo, puro):

```ts
effectiveGuardianId(org): { acceptedTypes; requiredBackups }   // aplica el valor por defecto (solo cédula chilena)
validateGuardianDoc(type: DocType, number: string): { ok: boolean; message?: string }
//   cedula_chilena → módulo 11 (isValidRun); otros tipos → solo no vacío (mín. 4 caracteres)
missingBackups(org, type, attached: BackupKind[]): BackupKind[]
```

### Pantallas

- **Superusuario:** en el detalle de la organización, sección "Identificación del apoderado": tipos aceptados (casillas) y, por tipo, qué respaldos se exigen.
- **1b:** selector "Tipo de documento" con los tipos aceptados por la organización del niño. El campo de número valida por módulo 11 solo para cédula chilena; para los demás tipos se acepta el número y se avisa que la verificación se hará con otro documento. Si el tipo exige respaldos, aparecen los botones "Adjuntar certificado de nacimiento" / "Adjuntar poder notarial" (cámara o galería, simulados). Con un solo tipo aceptado, el selector no aparece, como hoy.
- **1c:** no permite firmar mientras falten respaldos exigidos.
- **Evidencia:** `buildConsentDocument` y la ficha muestran tipo de documento y respaldos adjuntos. El texto del consentimiento menciona "RUN" hoy: pasa a "documento de identidad".

### Migración

`Guardian.run` → `Guardian.docNumber`, `Guardian.docType = 'cedula_chilena'` en todos los consentimientos existentes. `Student.run` queda como está.

Lugares que leen el documento del apoderado y que deben mostrar **tipo y número** (D8):

| Lugar | Hoy | Cambio |
|---|---|---|
| `app/ficha.tsx` (datos y contacto del apoderado) | fila "RUN" con `guardian.run` | fila con el nombre del tipo ("Cédula chilena", "Pasaporte"…) y el número |
| `app/onboarding/1b.tsx` | campo RUN y `ConsentFlow.run` | tipo + número; `ConsentFlow` guarda `docType` y `docNumber` |
| `app/onboarding/1c.tsx` | subtítulo "Firmas como … · RUN" y `signConsent({ guardian: { run, … } })` | tipo y número en el subtítulo y en la evidencia |
| `app/onboarding/1d.tsx` | tarjeta "Firmado por … · RUN" | tipo y número |
| `src/domain/document.ts` (texto del consentimiento) | habla de "RUN" | "documento de identidad" |
| `src/domain/seed.ts` y `withSeedContacts` en `AppStore.tsx` | `guardian.run` | `docType` y `docNumber` |
| Exportaciones CSV | ninguna exporta hoy el documento del apoderado | se verifica; si alguna lo incluye, usa dos columnas (tipo y número) |

Los consentimientos migrados y los datos de ejemplo quedan con "cédula chilena".

### Nota de datos personales

Los respaldos son documentos de identidad: se guardan mientras el consentimiento esté vigente y se eliminan al revocarlo. La política de la Fundación debe incluir este tratamiento; queda anotado como pendiente en el README.

## Fase C — Bajas y cambios de zona

### Contrato de la bandeja (lo que se espera del spec de asistencia)

Un modelo único de pendiente con tipo, creado por el spec de asistencia:

```ts
interface PendingItem {
  id: string;
  kind: 'revision_asistencia' | 'correccion' | 'baja' | 'cambio_zona'; // este spec agrega los dos últimos
  orgId: string; versionId: string; zoneId: string;   // zona de origen para los dos tipos nuevos
  status: 'pendiente' | 'aprobada' | 'rechazada';
  createdBy: string; createdAt: string;
  resolvedBy?: string; resolvedAt?: string; rejectionReason?: string;
  payload: unknown;                                   // cada tipo define el suyo
}
```

Esta fase agrega el `payload` de los dos tipos nuevos, su tarjeta en la bandeja (aprobar, rechazar con motivo) y las reglas de quién resuelve. **Tarea C0:** al empezar, leer el diseño final del spec de asistencia y ajustar este contrato a lo que realmente exista.

### Modelo

```ts
// payload de PendingItem
type BajaPayload = { studentId: string; effectiveDate: string; reason: 'retiro' | 'cambio_colegio' | 'otro'; note?: string };
type CambioZonaPayload = { studentId: string; toZoneId: string; effectiveDate: string; note?: string };

// Student
leftOn?: string | null;                       // fecha efectiva de la baja ('YYYY-MM-DD')
zoneHistory?: { zoneId: string; from: string; to: string }[]; // zonas anteriores (la actual es Student.zoneId)

// Consent: evidencia de los cambios de zona (D4)
zoneChanges?: { fromZoneId: string; toZoneId: string; effectiveDate: string; approvedBy: string; approvedAt: string }[];
```

Las bajas directas (R3.4) se crean ya en estado `aprobada`, con el mismo `PendingItem` (quien la hace figura como `createdBy` y `resolvedBy`).

### `src/domain/movements.ts` (nuevo, puro)

```ts
isActiveOn(student, dateKey): boolean                 // !leftOn || dateKey < leftOn, y dentro de la zona actual desde su inicio
minBajaDate(student, records): string                 // día siguiente a la última sesión en que quedó presente (D6); si nunca estuvo presente, su fecha de inscripción
validateMovement(kind, payload, ctx): string | null   // zona de destino válida (misma versión y organización, con tramos), sin otra solicitud pendiente, fecha ≥ mínima
canResolve(user, item, ctx): boolean                  // Coordinador de la zona de origen, Administrador o Superusuario; nunca quien la creó
applyBaja(student, payload): Student                  // fija leftOn
applyCambioZona(slice, payload, approvedBy, now): Slice  // cierra la zona anterior, asigna zona nueva y grupo, registra la evidencia
applyDueMovements(state, today): state                // aplica los cambios de zona aprobados con fecha efectiva ya cumplida
```

- **Fecha mínima de la baja (D6):** la fecha efectiva es el primer día en que el niño ya no está en las listas. Por eso debe ser **posterior** a la última sesión en que quedó presente; la pantalla muestra la fecha mínima. Se permiten fechas futuras.
- **Cambio de zona:** se aplica al aprobarse si la fecha efectiva ya llegó, o al cargar la app cuando llegue. Se cierra el tramo de la zona anterior en `zoneHistory`, `zoneId` pasa a la nueva y el grupo se resuelve con `groupForNewStudent`: un solo grupo activo, entra a él; varios, queda sin grupo y el Coordinador de la zona nueva ve el aviso que ya existe. Se agrega la entrada a `Consent.zoneChanges` (D4). No se pide firma ni se toca la revocación.
- **Baja:** no toca el consentimiento (R3.8).
- **Una solicitud pendiente por niño.** Mientras está pendiente, el niño sigue en las listas (R3.5).

### Efectos en el resto de la app

- **Listas de asistencia** (`foto.tsx`, `revision.tsx`): solo niños con `isActiveOn(hoy)` (o `isActiveOn(fecha de la sesión)` cuando el spec de asistencia permita registrar sesiones de días anteriores).
- **Grupos:** `groupWarnings` y los conteos del Coordinador no cuentan niños dados de baja.
- **Inscritos:** los dados de baja se muestran con la etiqueta "Baja el dd mmm" y un filtro propio; no aparecen en el filtro "Todos".
- **Monitoreo** (`monitor.ts`): nuevos estados de celda `dado-de-baja` (días desde `leftOn`) y `trasladado` (días posteriores a salir de la zona). Ninguno cuenta como ausente ni como "sin registro", y ninguno cuenta como día evaluado (D9). La matriz de una zona incluye también a los niños que pasaron por ella (`zoneHistory`). **En la zona de destino, los días anteriores al cambio siguen como "no enrolado"** (D9), igual que hoy con la inscripción tardía.
- **Seguimiento** (`attendanceStats.ts`): las marcas de un niño desde su `leftOn` o su salida de la zona no entran en los evaluados, y "Total de niños" cuenta solo a los activos hoy en la zona.
- **Exportación CSV:** las celdas aparecen como "Dado de baja" y "Trasladado" (junto a Presente, Ausente, No enrolado y Sin registro), y el cálculo del % de cada fila las excluye de las sesiones evaluadas.
- **Ficha:** historial de movimientos del niño; botones "Solicitar baja" y "Solicitar cambio de zona" para el tutor de su grupo; "Dar de baja" y "Cambiar de zona" directos para Coordinador y Administrador.
- **Tutor:** su inicio muestra "Mis solicitudes" con las pendientes y las rechazadas (con el motivo), para cerrar el ciclo de R3.3.
- **Registro (R3.10):** quién solicitó, quién resolvió y cuándo viven en el `PendingItem`.

### Migración

Sin cambios en los datos existentes: `leftOn`, `zoneHistory`, `zoneChanges` y los `PendingItem` de estos tipos parten vacíos.

## Riesgos y puntos por confirmar

1. **Contrato de la bandeja.** Este diseño se escribe antes que el del spec de asistencia. La tarea C0 lo reconcilia.
2. **Fecha mínima de la baja.** Confirmada (D7): el día siguiente a la última sesión en que quedó presente. Se calcula en `minBajaDate`.
3. **Cambio de zona con fecha futura.** Se aplica al cargar la app tras esa fecha. En producción debe ser una tarea programada del backend.
4. **Cambios retroactivos de zona.** Con una fecha pasada, las marcas del niño en la zona anterior después de esa fecha dejan de contar en seguimiento. Es coherente con la baja retroactiva (D6), pero cambia reportes ya vistos; el mensaje de confirmación lo advierte.
5. **Respaldos como archivos.** En el prototipo son ids simulados. Con backend real hace falta almacenamiento cifrado y un plazo de eliminación al revocar.
6. **Política propia sin texto.** Con política propia la app no muestra texto, solo enlaces. Si la URL falla, el apoderado no puede leerla desde la app; en producción conviene validar la URL al configurarla.
