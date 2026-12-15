# Requirements Document — Inscripción, consentimiento y movimientos de niños

## Introduction

Este spec cubre los ajustes de inscripción y consentimiento que salieron de la demo del 11-dic-2026. Se construye sobre el spec `tramos-grupos-tutores`, ya implementado (grupos por tutor y sus reglas de reparto), y comparte la bandeja del Coordinador con el spec `asistencia-control-y-fotos`.

Estado actual en el código:

- La política de privacidad está incorporada en la app (`src/domain/privacyPolicy.ts`, versión `1.0 (borrador)`) y se abre con `PrivacyPolicyButton` en `app/onboarding/nino.tsx` y `1a.tsx`. Falta que se publique en el sitio de la fundación. `Consent` no guarda qué versión de la política aceptó el apoderado.
- El apoderado se identifica con RUN validado por módulo 11 y foto del carnet (`app/onboarding/1b.tsx`, `Guardian.run`). La fundación atiende a muchas familias extranjeras sin cédula chilena.
- La única forma de sacar a un niño es revocar el consentimiento (`revokeConsent`). No hay baja por otro motivo ni cambio de zona. La inscripción tardía sí está soportada.
- Ya existen los grupos (`Group`, `Student.groupId`, `src/domain/groups.ts`). El Coordinador puede mover niños entre grupos de una zona (`app/coordinador/grupos.tsx`), y un niño sin grupo no aparece en las listas de asistencia.

## Requirements

### Requirement 1: Política de privacidad publicada y versionada

**User Story:** Como apoderado, quiero ver y descargar la política de privacidad vigente, y que quede registrado qué versión acepté, para saber cómo se usan los datos de mi hijo.

#### Acceptance Criteria

1. El Superusuario DEBERÁ poder configurar la URL pública de la política (sitio web de la fundación) sin cambiar código.
2. CUANDO el apoderado abra la política desde el onboarding, el sistema DEBERÁ ofrecer el enlace a la versión pública y la descarga en PDF.
3. CUANDO el apoderado firme, el sistema DEBERÁ guardar en `Consent` la versión de la política aceptada (`PRIVACY_POLICY_VERSION`).
4. SI se publica una versión nueva de la política, ENTONCES el sistema DEBERÁ identificar los consentimientos firmados con una versión anterior.
5. El texto de la política DEBERÁ quedar consistente con la decisión de no usar biometría y de mantener la foto del niño solo para su ficha y el control de asistencia (ver spec `asistencia-control-y-fotos`).

### Requirement 2: Identificación configurable del apoderado

**User Story:** Como fundación que trabaja con población vulnerable y extranjera, quiero decidir qué documentos de identidad acepto del apoderado, para no dejar fuera a familias sin cédula chilena y ajustar el nivel de exigencia según el riesgo que estoy dispuesta a asumir.

#### Acceptance Criteria

1. CUANDO se ingresen los datos del tutor legal (1b), el sistema DEBERÁ pedir el tipo de documento y su número.
2. El Superusuario DEBERÁ poder configurar por organización:
   - qué tipos de documento se aceptan (cédula chilena, pasaporte, documento extranjero, otro);
   - si se exigen respaldos adicionales (certificado de nacimiento, poder notarial) y para qué tipos de documento.
3. SI el tipo es cédula chilena, ENTONCES el sistema DEBERÁ validar el RUN por módulo 11, como hoy.
4. SI el tipo no es cédula chilena, ENTONCES el sistema DEBERÁ aceptar el número sin validación de RUN y registrar que la verificación fue con otro documento.
5. SI la organización exige respaldos, ENTONCES el sistema NO DEBERÁ permitir firmar el consentimiento hasta que se adjunten.
6. La evidencia de la firma DEBERÁ incluir el tipo de documento usado y los respaldos adjuntos.
7. La configuración inicial DEBERÁ replicar el comportamiento actual (solo cédula chilena), hasta que la fundación defina otra.
8. Los consentimientos ya firmados DEBERÁN migrarse con tipo de documento "cédula chilena".

### Requirement 3: Bajas y cambios de zona con aprobación del Coordinador

**User Story:** Como tutor, quiero solicitar la baja de un niño o su cambio de zona, y que el Coordinador lo apruebe, para que las listas reflejen la realidad sin revocar el consentimiento y con control sobre los movimientos.

#### Acceptance Criteria

1. El tutor DEBERÁ poder solicitar la baja de un niño de su grupo, con fecha efectiva y motivo (retiro, cambio de colegio, otro), o su cambio a otra zona de la misma versión y organización.
2. CUANDO un tutor haga una solicitud, el sistema DEBERÁ dejarla pendiente en la bandeja del Coordinador de la zona. Es la misma bandeja del spec `asistencia-control-y-fotos`: si ese spec ya la construyó, se reutiliza agregando este tipo de pendiente; si no, se crea aquí con un diseño que admita varios tipos de pendientes (revisión de asistencia, corrección, baja, cambio de zona).
3. El Coordinador DEBERÁ poder aprobar o rechazar cada solicitud, y en caso de rechazo indicar el motivo al tutor.
4. El Coordinador y el Administrador DEBERÁN poder hacer bajas y cambios de zona directamente, sin solicitud.
5. MIENTRAS una solicitud esté pendiente, el niño DEBERÁ seguir en las listas de asistencia de su grupo.
6. CUANDO se apruebe una baja, el sistema DEBERÁ sacar al niño de las listas desde la fecha efectiva y conservar su asistencia anterior.
7. CUANDO se apruebe un cambio de zona, el sistema DEBERÁ conservar el historial del niño en la zona anterior y asignarlo en la nueva zona con las mismas reglas de grupos que ya existen: si la zona tiene un solo grupo activo, entra a ese grupo; si tiene varios, queda "sin grupo" y el Coordinador de la nueva zona ve el aviso para asignarlo.
8. La baja NO DEBERÁ revocar el consentimiento. La revocación sigue siendo un flujo aparte, iniciado por el apoderado.
9. Seguimiento y monitoreo DEBERÁN mostrar los días posteriores a la baja como "dado de baja", y no como ausente ni como "sin registro".
10. El sistema DEBERÁ registrar quién solicitó, quién aprobó y cuándo, en cada movimiento.

## Decisiones acordadas

Respuestas del Product Owner a las preguntas de alcance. Prevalecen sobre los criterios anteriores si hay diferencia.

### D1. Orden de implementación y bandeja

- Primero se implementa el spec `asistencia-control-y-fotos`, por ser lo crítico para el piloto. **Este spec no se implementa hasta que ese spec esté mergeado.**
- La bandeja del Coordinador la construye el spec de asistencia, con un solo modelo de pendiente con tipo (revisión de asistencia, corrección, baja, cambio de zona). La fase C de este spec la reutiliza y agrega los tipos baja y cambio de zona.

### D2. Política de privacidad por organización

- Cada organización tiene su política. La de la Fundación es la que viene por defecto.
- Por organización se configuran: URL pública, URL del PDF y versión vigente.
- El texto de `privacyPolicy.ts` es el de la Fundación. Si la organización usa la política por defecto, la app muestra ese texto, como hoy. Si configuró la suya, la app muestra el enlace a su URL y no el texto de la Fundación.
- `Consent` guarda la versión **y la organización** de la política aceptada.
- La configura el Superusuario. El Administrador de la organización puede verla, pero no editarla.

### D3. PDF

Se ofrece una URL configurable del PDF alojado. No se agrega ninguna librería para generar PDF.

### D4. Consentimiento al cambiar de zona

- El consentimiento sigue vigente, porque es para el programa y no para la zona. No se pide una firma nueva.
- Al aprobar el cambio de zona, la evidencia del consentimiento registra la zona anterior, la zona nueva, la fecha efectiva y quién lo aprobó.

### D5. Quién aprueba un cambio de zona

- Aprueba el Coordinador de la zona de origen.
- El Coordinador de la zona de destino solo ve el aviso del niño "sin grupo", si la zona tiene varios grupos.
- Un Coordinador puede mover a un niño directamente a una zona que no coordina, siempre dentro de la misma versión y organización.

### D6. Fecha efectiva de la baja

- Se permiten fechas pasadas, pero no anteriores a la última sesión en que el niño quedó presente.
- Los "ausente" posteriores a la fecha efectiva se muestran como "dado de baja".
- Se permiten fechas futuras: el niño sigue en las listas hasta esa fecha.

### Supuestos aceptados

- Los consentimientos antiguos quedan con "versión de política sin registrar" y aparecen en la lista de consentimientos con política anterior, solo para identificarlos. No se exige firmar de nuevo.
- Los respaldos de identidad se guardan mientras el consentimiento esté vigente. Se agrega a la lista de pendientes para la Fundación en el README, para que lo incluya en su política.

### D7. Fecha mínima de la baja

La fecha efectiva de una baja no puede ser anterior al **día siguiente a la última sesión en que el niño quedó presente**.

### D8. Documento del apoderado

- `Guardian.run` pasa a `Guardian.docNumber`, junto con `Guardian.docType`.
- **No se toca `Student.run`:** el RUN del niño se mantiene igual.
- Todos los lugares que leen el documento del apoderado deben mostrar el tipo y el número: ficha, contacto, exportación CSV (si la hay), datos de ejemplo y evidencia de la firma.

### D9. Estados "dado de baja" y "trasladado"

- Existe el estado "trasladado" para los días posteriores a un cambio de zona, además de "dado de baja".
- En la zona de destino, los días anteriores al cambio siguen como "no enrolado", igual que hoy.
- "Dado de baja" y "trasladado" **no cuentan como días evaluados** en el % de asistencia, y aparecen como tales en la exportación CSV.
