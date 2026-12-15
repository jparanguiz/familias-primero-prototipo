# Manual de usuario · Familias Primero

Aplicación del programa **Leer es Poderoso** (Fundación Familias Primero) para inscribir niños con consentimiento en línea y registrar la asistencia con una foto del grupo.

> **Esto es un prototipo.** Los datos son de ejemplo y quedan solo en tu navegador o dispositivo. No hay servidor, el reconocimiento facial y los correos están simulados.

**Probar la app:** https://jparanguiz.github.io/familias-primero-prototipo/

## Contenido

1. [Cuentas de demostración](#1-cuentas-de-demostración)
2. [Conceptos básicos](#2-conceptos-básicos)
3. [Ingresar, primer ingreso y recuperar clave](#3-ingresar-primer-ingreso-y-recuperar-clave)
4. [Apoderado: inscribir a un niño](#4-apoderado-inscribir-a-un-niño)
5. [Tutor](#5-tutor)
6. [Coordinador](#6-coordinador)
7. [Administrador](#7-administrador)
8. [Superusuario](#8-superusuario)
9. [Seguimiento y monitoreo de asistencia](#9-seguimiento-y-monitoreo-de-asistencia)
10. [Preguntas frecuentes](#10-preguntas-frecuentes)

---

## 1. Cuentas de demostración

Clave para todas: `demo123`.

| Rol | Correo | Qué ve |
|---|---|---|
| Superusuario | `super@familiasprimero.cl` | Organizaciones y licencias; puede operar dentro de una organización |
| Administrador | `admin@familiasprimero.cl` | Todo el programa de su organización |
| Coordinador | `carla@familiasprimero.cl` | Zonas z1 y z2 a su cargo |
| Tutor | `pedro@familiasprimero.cl` | Solo la zona z1 |
| Tutor | `lucia@familiasprimero.cl` | Zonas z1 y z2 |
| Admin de otra organización | `admin@lapintana.cl` | Municipalidad de La Pintana (datos separados) |
| Invitado (primer ingreso) | `nuevo@familiasprimero.cl` | Sirve para probar el primer ingreso |

Los apoderados no tienen cuenta.

## 2. Conceptos básicos

- **Organización:** la institución que usa el programa (por ejemplo, la Fundación). Sus datos están separados de los de otras organizaciones.
- **Versión:** una temporada del programa, como "Verano 2027". Solo puede existir una versión por temporada y año en cada organización.
- **Zona:** la institución donde se hace el programa (colegio, biblioteca, municipalidad). Cada zona tiene región, comuna, contacto responsable y fechas propias dentro de cada versión.
- **Roles:** apoderado, tutor, coordinador, administrador y superusuario. Cada uno ve solo lo que le corresponde.
- **Cerrar sesión:** está en el encabezado de cada pantalla de inicio.
- **Volver:** todas las pantallas tienen un botón "‹ Atrás" o "‹ Inicio" arriba a la izquierda.

## 3. Ingresar, primer ingreso y recuperar clave

### Ingresar
1. Abre la app y escribe tu **correo** y **clave**.
2. Toca **Entrar**. Llegas al inicio de tu rol.

Si la licencia de la organización está suspendida, no se puede ingresar. Contacta a la Fundación.

### Primer ingreso (personas del equipo)
El administrador o el superusuario te habilita con tu correo. La primera vez:
1. Escribe tu **nombre y apellido**.
2. Confirma tu **correo**. Te llega un código de verificación (en la demo se muestra en pantalla y se acepta cualquier código).
3. Crea tu **clave** (mínimo 6 caracteres) y repítela.
4. Toma una **selfie** o súbela desde la galería.

Si el correo no tiene invitación, la app lo avisa. Pide al administrador que te habilite.

### Recuperar clave
1. En la pantalla de ingreso toca **¿Olvidaste tu clave?**.
2. Escribe tu correo y toca **Enviar código**.
3. Ingresa el código y define una nueva clave.
4. Toca **Ir a iniciar sesión**.

## 4. Apoderado: inscribir a un niño

No necesitas cuenta.

1. En la pantalla de ingreso toca **Soy apoderado/a y quiero inscribir a mi hijo/a**.
2. Elige la **organización del programa** y toca **Continuar**.
3. Toca **Inscribir un niño** y elige la **versión**. Solo aparecen versiones en curso o por venir. Si hay una sola, ya viene elegida.
4. Completa los **datos del niño/a**. Arriba hay un botón **Ver política de privacidad**, que abre la política en una ventana aparte (se cierra con **Cerrar**). Todos los datos son obligatorios:
   - Nombre completo.
   - Fecha de nacimiento (AAAA-MM-DD).
   - Curso o nivel.
   - RUN, con dígito verificador válido.
   - **Región** y **comuna** donde vive.
5. La app **sugiere colegios o zonas cercanos**, ordenados así: tu comuna, tu región, regiones vecinas y el resto. Elige donde participará el niño. Con "Ver todas" ves la lista completa.
6. Sube la **foto del niño/a**. Se usa para reconocerlo en la foto del grupo. Puedes tomarla o subirla desde la galería.
7. Lee el **consentimiento informado**. También puedes abrir la **política de privacidad** con su botón. Indica la finalidad (registrar asistencia con foto del curso), el plazo de conservación y que puedes retirar tu autorización cuando quieras.
8. Ingresa los **datos del tutor legal** (RUN, nombre completo y **teléfono de contacto**; el correo es opcional). El equipo del programa usa el teléfono para contactarte.
9. **Firma** con el dedo o el mouse y toca **Firmar y enviar**.
10. Al terminar puedes **Inscribir otro niño** o **Volver al inicio**.

## 5. Tutor

El inicio muestra tus zonas. Si no tienes zonas asignadas, pídele al administrador que te asigne una.

### Inscribir niños
Hay dos formas:
- **Iniciar inscripción (QR):** se muestra un QR para que el apoderado lo escanee y abra la inscripción con la versión y la zona ya cargadas.
- **Inscribir yo mismo:** haces el proceso completo con el apoderado, en tu dispositivo. No se pregunta la versión: se usa la que está en curso o la próxima. Solo eliges entre tus zonas. Si tienes una sola, ya viene elegida.

En ambas formas igual se piden la región y comuna del niño, y los pasos 4 a 10 de la sección anterior, salvo la elección de zona.

### Sesiones de hoy
En tu inicio, **Sesiones de hoy** lista las sesiones que tienes en el día, de todas tus organizaciones: horario, zona, tu grupo y su estado (**Pendiente** o **Registrada**). Al tocar una sesión se abre **Pasar asistencia** en esa zona, cambiando de organización si hace falta. Si no tienes sesiones hoy, el inicio lo indica y puedes pasar asistencia eligiendo la zona manualmente.

### Tu grupo
Pasas asistencia y ves (Inscritos, Monitoreo, Seguimiento y fichas) **solo a los niños de tu grupo** en cada zona. Si no tienes grupo en una zona, la app te lo indica.

### Pasar asistencia (foto)
1. Toca **Pasar asistencia (foto)**. La app preselecciona la sesión en curso o, si no hay, la próxima del día; con varias sesiones puedes cambiar de una a otra o elegir **Otra zona…**.
2. Toma una **foto del grupo**.
3. La app reconoce a los niños inscritos en esa zona y versión. La cantidad de presentes no puede superar los **rostros detectados** en la foto.
4. En **Revisar resultados** puedes cambiar cada niño entre Presente y Ausente, y asignar rostros que no se identificaron.
5. Toca **Confirmar asistencia**.

La foto se conserva hasta un mes después de la fecha de término de la zona en esa versión. Después deja de estar disponible.

### Otras opciones
- **Seguimiento de asistencia:** resumen visual y % por zona. Ver [sección 9](#9-seguimiento-y-monitoreo-de-asistencia).
- **Monitoreo de asistencia:** detalle por niño y exportación a CSV.
- **Ficha del niño y contacto del apoderado:** en Monitoreo de asistencia (matriz por niño) e Inscritos, toca el **nombre del niño** para abrir su ficha: sus datos y los del apoderado, con su teléfono. Al tocar el teléfono (o el botón **Llamar**) se inicia la llamada; también hay enlace al correo si lo dejó. Solo puedes ver fichas de niños de tus zonas, y solo si tienen consentimiento vigente.
- **Inscritos de mis zonas:** lista de niños inscritos. Desde ahí se puede **revocar el consentimiento** de un niño: sale de la inscripción y se borra su foto.

## 6. Coordinador

Ves las zonas que tienes a cargo en cada versión. No pasas asistencia. El menú está ordenado por prioridad: primero el seguimiento y después la inscripción.

**Seguimiento**
- **Seguimiento de asistencia** (resumen visual y % por zona).
- **Monitoreo de asistencia** (detalle por niño y CSV).
- **Inscritos de mis zonas.**

**Inscripción**
- **Iniciar inscripción (QR)** e **Inscribir yo mismo**, igual que el tutor (ver [sección 5](#5-tutor)).
- Solo puedes inscribir en las zonas que tienes a cargo. Si no tienes zonas asignadas, ambas opciones quedan deshabilitadas.
- Al terminar, la app vuelve a tu menú principal.

**Equipo: Grupos de mis zonas**
- Cada tutor asignado a una zona tiene su **grupo** de niños. Con un solo tutor, el grupo es único y tiene a todos los niños. Cuando llega un segundo tutor se crea su grupo **vacío**: los niños siguen en el grupo del primero hasta que los repartas en **Grupos de mis zonas** (toca un niño → **Mover**).
- Si se quita a un tutor de la zona, su grupo se elimina (si no tiene asistencia) o se archiva (si la tiene, y conserva su historial). Si queda un solo grupo, los niños pasan a él; si quedan varios, quedan **sin grupo**.
- Un niño **sin grupo** no aparece en ninguna lista de asistencia hasta que lo asignes. El inicio te avisa cuando hay niños sin grupo o grupos sin niños.
- Al inscribir con el QR o con "Inscribir yo mismo", el niño queda en el grupo de quien inició la inscripción. Si la inicia un coordinador o el apoderado por su cuenta, queda en el grupo único de la zona o, si hay varios, sin grupo.

**Equipo: Tutores de mis zonas**
- Arriba está el botón **Crear tutor**, que abre el formulario (correo y zona). Se confirma con **Enviar invitación** (en el prototipo no se envía un correo real: la persona entra con ese correo y completa su registro en el primer ingreso). Debajo, cada zona es una tarjeta que se **abre y cierra** para ver sus tutores. Cada tutor aparece con su correo mientras su invitación está pendiente y con su nombre y apellido cuando completa su registro.
- En cada zona, la lista **Asignar tutor** permite elegir un tutor que ya existe o **+ Crear tutor nuevo**, que abre la misma ventana de "Crear tutor" con esa zona ya elegida. También puedes **quitar** tutores de la zona.
- La asignación es **por tramo**. Solo puedes cambiarla en un tramo **que no ha iniciado** (antes de su fecha de inicio). Cada tramo se bloquea por separado (🔒): una vez iniciado, solo un administrador o superusuario puede cambiarlo desde **Usuarios del equipo**. Si la zona tiene varios tramos, **Copiar tutores del tramo anterior** repite la asignación en un tramo nuevo.

## 7. Administrador

Gestionas el programa de tu organización. El inicio tiene dos grupos.

### Gestión
- **Versiones del programa:** crea una versión eligiendo temporada y año. Si esa combinación ya existe, la app lo avisa y no deja crearla. Al tocar una versión llegas a sus zonas.
- **Zonas (instituciones):**
  - **Agregar zona** a una versión: suma una zona existente o crea una nueva. Al sumarla indicas su primer **tramo**: fechas de inicio y término, y el horario base de las sesiones.
  - **Tramos:** una zona puede tener más de un tramo en la misma versión (por ejemplo, el programa en dos períodos). En la tarjeta de la zona, **+ Agregar tramo** crea uno nuevo sin tocar los otros. Si las fechas se cruzan con otro tramo, la app lo rechaza e indica con cuál choca. Un tramo que aún no inicia se puede **Editar** o **Eliminar**.
  - **Sesiones:** cada tramo tiene una sesión por día hábil. En **Sesiones** puedes cambiar el horario de un día o marcarlo **Sin sesión** (feriado, suspensión). Cada día muestra su **fecha de cierre**.
  - **Crear una zona nueva:** nombre, dirección, **región y comuna**, tipo y contacto responsable. La región y la comuna se usan para sugerir la zona más cercana a cada niño.
  - **Carga masiva** desde `.xlsx` o `.csv`, con una plantilla descargable. Columnas: `nombre`, `direccion`, `region`, `comuna`, `tipo`, `contacto_*`, y opcionales `version`, `inicio`, `fin`. Si el archivo trae versión y fecha de inicio válidas, la zona se suma a esa versión.
- **Tutores en varias organizaciones:** si invitas con **Enviar invitación** a un correo que ya es de un tutor de otra organización, la app avisa que *ese correo ya tiene cuenta* y lo agrega a tu organización, sin crear otro usuario ni mostrar datos de la otra organización. El tutor usa el mismo correo y clave, y cambia de organización tocando el nombre de la organización en su encabezado.
- **Choques de horario:** al asignar un tutor a un tramo, la app revisa sus sesiones en todas sus zonas y organizaciones. Si coinciden en fecha y horario no se asigna y se explica el choque (de otra organización solo se informa que hay un choque de horario). Si coinciden en fecha pero no en horario (mañana en una zona, tarde en otra), se permite.
- **Ajustes de asistencia:** plazo de cierre de cada sesión, en días hábiles (por defecto 1: una sesión del viernes cierra al final del lunes). La asistencia se puede pasar en cualquier horario hasta esa fecha.
- **Usuarios del equipo:** invita a tutores y coordinadores con su correo (botón **Enviar invitación**) y los asigna a zonas por versión. También hay carga masiva. Es el único lugar donde se puede cambiar la asignación de un tutor en una zona que ya inició (el coordinador no puede).

### Programa
- **Inscritos por versión:** todas las zonas.
- **Seguimiento de asistencia** y **Monitoreo de asistencia** de todas las zonas. Ver [sección 9](#9-seguimiento-y-monitoreo-de-asistencia).

## 8. Superusuario

Administra la plataforma completa.

- **Organizaciones y licencias:** lista de organizaciones. **Agregar organización** crea una nueva con su licencia. Al abrir una organización ves sus usuarios por rol y su licencia, y puedes **suspender** o reactivar la licencia. Una licencia suspendida bloquea el ingreso de esa organización.
- **Editar usuarios** de una organización: correo, nombre, rol y selfie.
- **Ingresar como esta persona:** entras a la app como esa persona para ver lo mismo que ve ella. Solo está disponible cuando completó su primer ingreso.
- **Operar dentro de una organización:** accedes a versiones, zonas, usuarios, inscritos, seguimiento y monitoreo, igual que un administrador.

El superusuario no aparece en las listas de usuarios de ninguna organización.

## 9. Seguimiento y monitoreo de asistencia

Hay dos pantallas distintas, para tutor, coordinador, administrador y superusuario dentro de una organización.

**Qué zonas ves:** el tutor, las suyas; el coordinador, las que tiene a cargo; el administrador, todas. Siempre dentro de la versión elegida arriba.

### Seguimiento de asistencia
Coordinador y administrador pueden filtrar por **Grupo**; en Detalle, cada zona con varios grupos muestra una fila por grupo.

Resumen por zona, con dos vistas que se cambian arriba:
- **Visual:**
  - Un aro con el % de asistencia acumulado.
  - Barras por día, con filtro por zona si tienes varias.
  - Barras por zona.
- **Detalle:**
  - Una tabla con **Zona, Niños, Días y %**, más una fila **Total**.
  - Debajo, un **Día a día** desplegable por zona y un total de todas las zonas.

Cómo se calcula:
- Un **día** cuenta si tiene al menos un registro confirmado en la zona y cae dentro de las fechas del programa de esa zona en la versión. Los registros fuera de esas fechas no se muestran en Seguimiento.
- **% del día** = presentes ÷ niños evaluados ese día.
- **% de la zona** = presentes ÷ evaluados, sumando todos sus días.
- **Total de niños** = inscritos en la zona. En el total de todas las zonas, un niño inscrito en dos zonas se cuenta una vez, según su RUN.
- Colores: verde desde 80%, ámbar de 60 a 79%, rojo bajo 60%. Es solo una guía visual.

### Monitoreo de asistencia
- **Tutor y coordinador:** matriz de niños por día (P presente, A ausente, – no enrolado aún, · sin registro). Con varias zonas puedes elegir cuáles ver.
- **Administrador y superusuario:** dos pestañas.
  - **Resumen:** aro con el % total, niños únicos por RUN, % por zona y total de todas las zonas.
  - **Por niño:** la matriz, con cada zona colapsable y un botón **Expandir todo / Colapsar todo**.
- **Exportar asistencia (CSV):** descarga un archivo en web o abre el diálogo de compartir en el celular. Incluye a todos los niños, aunque las zonas estén colapsadas.

Un niño inscrito a mitad del programa aparece como "no enrolado" en los días anteriores a su inscripción.

## 10. Preguntas frecuentes

**¿Por qué no veo una versión pasada al inscribir?**
Solo se puede inscribir en versiones en curso o por venir. Las pasadas se consultan en Seguimiento y Monitoreo.

**¿Por qué no puedo crear "Verano 2027" otra vez?**
Solo puede existir una versión por temporada y año en cada organización. Gestiona sus zonas desde la versión existente.

**No me aparecen colegios sugeridos.**
La versión elegida no tiene zonas todavía, o la zona no tiene región y comuna. Las zonas sin ubicación aparecen al final como "Otra región".

**¿Cómo se define "más cercano"?**
Por comuna y región, no por kilómetros. Dentro de una misma región, solo se prioriza la zona de la misma comuna.

**Veo una pantalla antigua o datos raros.**
Recarga sin caché con Cmd+Shift+R (Ctrl+Shift+R en Windows).

**¿Cómo empiezo de cero con los datos de ejemplo?**
Borra los datos del sitio en tu navegador (Configuración del navegador → datos del sitio). Los datos de ejemplo se cargan de nuevo.

**¿Se puede retirar el consentimiento?**
Sí, cuando se quiera, desde la lista de inscritos. El niño sale de la inscripción y se borra su foto de referencia. Las fotos del grupo se eliminan según el plazo de conservación (un mes después del término de la zona).

---

Para el flujo completo del proceso, incluida la firma electrónica, ver [flujo-proceso.md](./flujo-proceso.md). Para colaborar en el desarrollo, ver [ONBOARDING_EQUIPO.md](../ONBOARDING_EQUIPO.md).
