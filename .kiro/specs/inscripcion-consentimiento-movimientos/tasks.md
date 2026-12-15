# Implementation Plan — Inscripción, consentimiento y movimientos de niños

> **No iniciar hasta que el spec `asistencia-control-y-fotos` esté mergeado** (D1). La fase C reutiliza la bandeja que construye ese spec.

Tres fases, cada una en su propio PR a `main` y en este orden: A → B → C. Cada fase termina con `./node_modules/.bin/tsc --noEmit`, `npx expo export --platform web`, actualización de `docs/manual-usuario.md` y del README, PR, merge, deploy en verde y revisión del sitio. No se agregan pruebas automatizadas ni librerías; las funciones de dominio se verifican con scripts puntuales.

Referencias: **R** = Requirement, **D** = decisión acordada, **Dis** = decisión de diseño.

## Fase A — Política de privacidad por organización (R1, D2, D3)

Rama: `politica-por-organizacion`

- [ ] A1. Modelo y dominio
  - [ ] A1.1 `types.ts`: `Organization.privacyPolicy` (modo, URL, PDF, versión) y `Consent.policyOrgId` / `policyVersion`. _R1.1, R1.3, D2_
  - [ ] A1.2 Crear `src/domain/privacy.ts` con `resolvePolicy` e `isConsentOutdated`. _R1.2, R1.4, D2, Dis 1, Dis 3_
  - [ ] A1.3 Verificar con un script: organización por defecto, con política propia, sin URL de la Fundación, consentimiento sin versión, consentimiento con versión distinta, consentimiento de política propia. _R1.4_
- [ ] A2. Migración y store
  - [ ] A2.1 Paso de migración: `privacyPolicy.mode = 'default'` en cada organización; los consentimientos antiguos quedan sin versión. _R1.4, supuesto aceptado_
  - [ ] A2.2 Store: `setPrivacyPolicy(orgId, config)` (valida que una política propia tenga URL) y `signConsent` guarda `policyOrgId` y `policyVersion`. _R1.1, R1.3_
- [ ] A3. Pantallas
  - [ ] A3.1 Superusuario: sección "Política de privacidad" en el detalle de la organización. La del Administrador es solo lectura en `admin/configuracion.tsx`. _R1.1, D2_
  - [ ] A3.2 `PrivacyPolicyButton` según la política de la organización: texto de la Fundación o solo enlaces; "Ver versión pública" y "Descargar PDF". _R1.2, D2, D3_
  - [ ] A3.3 Nueva lista de consentimientos con política anterior (`app/admin/consentimientos.tsx`), con acceso desde los inicios del Coordinador, Administrador y Superusuario. _R1.4, supuesto aceptado_
- [ ] A4. Alineación del texto
  - [ ] A4.1 Revisar `privacyPolicy.ts`, el consentimiento y los textos de la app contra la decisión de no usar biometría y de usar la foto del niño solo para ficha y asistencia (ver el spec de asistencia, que ya habrá actualizado los textos). _R1.5_
- [ ] A5. Documentación y entrega
  - [ ] A5.1 Manual de usuario y README; `tsc`, `expo export`, PR "Política por organización", merge, deploy en verde, revisión del sitio. Reportar.

## Fase B — Identificación del apoderado configurable (R2)

Rama: `identificacion-apoderado`. Después de A.

- [ ] B1. Modelo y dominio
  - [ ] B1.1 `types.ts`: `DocType`, `BackupKind`, `Organization.guardianId`, `Guardian.docType` y `docNumber` (reemplaza `run`), `Consent.backups`. _R2.1, R2.2, R2.6, Dis 4, Dis 5_
  - [ ] B1.2 Crear `src/domain/guardianId.ts` con `effectiveGuardianId`, `validateGuardianDoc` y `missingBackups`. _R2.3, R2.4, R2.5, R2.7_
  - [ ] B1.3 Verificar con un script: cédula con RUN válido e inválido, pasaporte con número libre, tipo no aceptado, respaldos exigidos faltantes y completos, organización sin configuración (solo cédula chilena). _R2.3–R2.7_
- [ ] B2. Migración y store
  - [ ] B2.1 Paso de migración: `Guardian.run` → `docNumber` y `docType = 'cedula_chilena'` en todos los consentimientos. Idempotente. _R2.8_
  - [ ] B2.2 Renombrar y revisar **todos** los lugares que leen el documento del apoderado, para que muestren tipo y número: ficha (datos y contacto), `ConsentFlow`, 1b, 1c (subtítulo y evidencia), 1d, `document.ts`, datos de ejemplo y `withSeedContacts`; verificar que ninguna exportación CSV lo incluya o, si lo incluye, que use dos columnas. **No tocar `Student.run`** (el RUN del niño). Buscar con `grep` que no quede ningún `guardian.run`. _Dis 4, D8_
  - [ ] B2.3 Store: `setGuardianIdConfig(orgId, config)` y `signConsent` guarda tipo de documento y respaldos. _R2.2, R2.6_
- [ ] B3. Pantallas
  - [ ] B3.1 Superusuario: sección "Identificación del apoderado" en el detalle de la organización (tipos aceptados y respaldos por tipo). _R2.2_
  - [ ] B3.2 1b: selector de tipo de documento (solo si hay más de uno), validación por tipo, aviso de verificación con otro documento y botones de respaldos. _R2.1, R2.3, R2.4, R2.5_
  - [ ] B3.3 1c: bloquear la firma mientras falten respaldos exigidos; la evidencia y la ficha muestran tipo de documento y respaldos. _R2.5, R2.6_
  - [ ] B3.4 Al revocar el consentimiento se eliminan los respaldos. _Dis 5, nota de datos personales_
- [ ] B4. Documentación y entrega
  - [ ] B4.1 Manual de usuario y README (incluye el pendiente de la Fundación sobre los respaldos en su política); `tsc`, `expo export`, PR "Identificación del apoderado", merge, deploy en verde, revisión del sitio. Reportar.

## Fase C — Bajas y cambios de zona (R3)

Rama: `bajas-y-cambios-de-zona`. Después de B y con el spec de asistencia mergeado.

- [ ] C0. Reconciliar con la bandeja
  - [ ] C0.1 Leer el diseño y el código finales de la bandeja del spec de asistencia y ajustar el contrato de `PendingItem` de este diseño a lo que exista. Anotar los cambios en `design.md`. _D1_
- [ ] C1. Modelo y dominio
  - [ ] C1.1 `types.ts`: `Student.leftOn` y `zoneHistory`, `Consent.zoneChanges`, y los dos tipos nuevos de pendiente con sus `payload`. _R3.1, R3.6, R3.7, R3.10, D4_
  - [ ] C1.2 Crear `src/domain/movements.ts` con `isActiveOn`, `minBajaDate`, `validateMovement`, `canResolve`, `applyBaja`, `applyCambioZona` y `applyDueMovements`. _R3.1–R3.8, D4, D5, D6_
  - [ ] C1.3 Verificar con un script:
    - baja con fecha pasada, de hoy y futura, y fecha anterior a la mínima (día siguiente a la última sesión presente, D7);
    - cambio de zona hacia una zona con un grupo, con varios y sin grupos;
    - destino fuera de la versión u organización, y solicitud duplicada;
    - quién puede resolver: Coordinador de origen sí, de destino no, quien la creó no;
    - cambio con fecha futura aplicado por `applyDueMovements`;
    - el niño sigue en las listas mientras la solicitud está pendiente. _R3.5, D5, D6_
- [ ] C2. Store
  - [ ] C2.1 `requestBaja`, `requestCambioZona`, `resolveMovement` (aprobar o rechazar con motivo) y las versiones directas del Coordinador y del Administrador. _R3.1–R3.4, D5_
  - [ ] C2.2 `applyDueMovements` al cargar la app, junto con la purga de fotos vencidas. Aplicar el cambio de zona con el grupo que corresponde y registrar la evidencia en el consentimiento. _R3.7, D4_
  - [ ] C2.3 Los grupos ignoran a los niños dados de baja en avisos y conteos. _R3.6_
- [ ] C3. Pantallas
  - [ ] C3.1 Ficha: historial de movimientos y los botones de solicitud (tutor de su grupo) o directos (Coordinador, Administrador), con la fecha mínima de baja visible y la advertencia de reportes en fechas pasadas. _R3.1, R3.4, D6_
  - [ ] C3.2 Bandeja: tarjetas de baja y cambio de zona con aprobar y rechazar (el rechazo pide motivo). _R3.2, R3.3_
  - [ ] C3.3 Inicio del tutor: bloque "Mis solicitudes" con pendientes y rechazadas con su motivo. _R3.3_
  - [ ] C3.4 Listas de asistencia, Inscritos (etiqueta y filtro "Dados de baja") y conteos del Coordinador usan `isActiveOn`. _R3.5, R3.6_
- [ ] C4. Reportes
  - [ ] C4.1 `monitor.ts`: estados de celda `dado-de-baja` y `trasladado`; la matriz de una zona incluye a los niños que pasaron por ella; en la zona de destino, los días anteriores al cambio siguen como `no-enrolado`. Ninguno de los dos estados cuenta como sesión evaluada. _R3.7, R3.9, D9_
  - [ ] C4.2 `attendanceStats.ts` y `seguimiento.tsx`: las marcas posteriores a la baja o a la salida de la zona no entran en los evaluados; "Total de niños" cuenta solo activos. _R3.9, D9_
  - [ ] C4.3 CSV de monitoreo: celdas "Dado de baja" y "Trasladado", excluidas del cálculo del % de cada fila. _R3.9, D9_
  - [ ] C4.4 Verificar con un script: baja con marcas "ausente" posteriores (no cuentan), traslado a una zona con y sin días anteriores (en la zona de destino quedan "no enrolado"), y que el % no cambia por los días de baja o traslado. _D9_
- [ ] C5. Documentación y entrega
  - [ ] C5.1 Manual de usuario y README; `tsc`, `expo export`, PR "Bajas y cambios de zona", merge, deploy en verde, revisión del sitio. Reportar y cerrar el spec.

## Fuera de alcance

Generación de PDF dentro de la app, firma nueva al cambiar de zona, cambios de zona entre organizaciones o entre versiones, y tareas programadas reales (requieren backend).
