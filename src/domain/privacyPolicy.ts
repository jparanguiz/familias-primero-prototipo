/**
 * Política de Privacidad de Fundación Familias Primero (Borrador 1, v1.0).
 * Texto tomado del documento "Politica de Privacidad - Fundacion Familias Primero (Borrador 1).docx".
 * Es un borrador: cualquier cambio del texto se hace aquí.
 */
export type PolicyBlock =
  | { t: 'h1' | 'h2' | 'h3' | 'p' | 'li'; x: string }
  | { t: 'table'; rows: string[][] };

export const PRIVACY_POLICY_VERSION = '1.0 (borrador)';

export const PRIVACY_POLICY: PolicyBlock[] = [
 {
  "t": "h1",
  "x": "Política de Privacidad"
 },
 {
  "t": "h1",
  "x": "Fundación Familias Primero"
 },
 {
  "t": "p",
  "x": "Esta Política explica qué datos personales trata Fundación Familias Primero, para qué, con qué base legal, a quién los comunica, cuánto tiempo los conserva y cómo las personas pueden ejercer sus derechos, conforme a la Ley N° 19.628 modificada por la Ley N° 21.719, vigente desde el 1 de diciembre de 2026."
 },
 {
  "t": "table",
  "rows": [
   [
    "Campo",
    "Detalle"
   ],
   [
    "Versión",
    "1.0 – Borrador para revisión"
   ],
   [
    "Elaboró",
    ""
   ],
   [
    "Revisa",
    "Asesoría legal de la Fundación"
   ],
   [
    "Aprueba",
    "Directorio de la Fundación"
   ],
   [
    "Fecha de vigencia",
    "[Por definir al publicar]"
   ],
   [
    "Publicación",
    "Sitio web www.familiasprimero.cl, enlace permanente en el pie de página"
   ]
  ]
 },
 {
  "t": "h2",
  "x": "1. Introducción y alcance"
 },
 {
  "t": "p",
  "x": "En Fundación Familias Primero trabajamos con niños, niñas y sus familias en contextos de vulnerabilidad. Por eso, cuidar su información personal es parte de nuestro compromiso con el interés superior del niño y con la confianza de las comunidades educativas, aliados y donantes."
 },
 {
  "t": "p",
  "x": "Esta Política se aplica a todos los tratamientos de datos personales que realiza la Fundación en sus programas (Kinder Power, Círculo de Mujeres Power, Leer es Poderoso, Niños Power, Acoger es Power y los que se creen en el futuro), en su plataforma de gestión EKID, en su sitio web, redes sociales, campañas y en la gestión de donaciones, voluntariado y alianzas."
 },
 {
  "t": "p",
  "x": "El tratamiento de datos de trabajadores, postulantes y proveedores se rige además por avisos de privacidad específicos, que se entregan al momento de iniciar esa relación."
 },
 {
  "t": "h2",
  "x": "2. Quiénes somos y responsable del tratamiento"
 },
 {
  "t": "p",
  "x": "El responsable del tratamiento de sus datos personales es:"
 },
 {
  "t": "table",
  "rows": [
   [
    "Campo",
    "Detalle"
   ],
   [
    "Razón social",
    "[Nombre legal según estatutos – confirmar si es Fundación Familias Primero o Fundación Niños Primero]"
   ],
   [
    "RUT",
    "[Por completar]"
   ],
   [
    "Representante legal",
    "[Por completar]"
   ],
   [
    "Domicilio",
    "Alonso de Córdova 4125, piso 15, Vitacura, Santiago"
   ],
   [
    "Teléfono",
    "+56 2 2405 3361"
   ],
   [
    "Correo general",
    "contacto@familiasprimero.cl"
   ],
   [
    "Correo de privacidad",
    "privacidad@familiasprimero.cl [casilla a habilitar]"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Fundación Familias Primero es una persona jurídica de derecho privado sin fines de lucro, creada en 2015. Su propósito es el desarrollo integral de la primera infancia, poniendo a la familia al centro, en alianza con colegios y comunidades."
 },
 {
  "t": "p",
  "x": "Delegado de Protección de Datos (DPD). La Fundación designa un Delegado de Protección de Datos, nombrado por el Directorio, con autonomía en estas materias. El DPD asesora a la Fundación, supervisa el cumplimiento de esta Política, atiende las consultas y solicitudes de los titulares y actúa como punto de contacto con la Agencia de Protección de Datos Personales. Puede contactarlo en privacidad@familiasprimero.cl."
 },
 {
  "t": "p",
  "x": "Cuando la Fundación trabaja con colegios, municipios o Servicios Locales de Educación Pública, cada institución responde por los datos que trata para sus propios fines. Los roles de cada parte (responsable, corresponsable o encargado) se fijan en el convenio respectivo."
 },
 {
  "t": "h2",
  "x": "3. A quién aplica esta Política"
 },
 {
  "t": "table",
  "rows": [
   [
    "Grupo de titulares",
    "Quiénes son"
   ],
   [
    "Niños y niñas participantes",
    "Niños de prekínder a 4° básico que participan en Kinder Power, Leer es Poderoso, Niños Power o Acoger es Power."
   ],
   [
    "Familias y cuidadores",
    "Madres, padres, tutores legales, cuidadores principales y familias de acogida de los niños participantes."
   ],
   [
    "Mujeres Power e Inspiradoras",
    "Madres que participan en el Círculo de Mujeres Power y egresadas que colaboran como tutoras o voceras."
   ],
   [
    "Tutoras, monitoras y voluntarios",
    "Personas que realizan tutorías o talleres, incluidos adultos mayores, jóvenes, dirigentas vecinales y voluntarios corporativos (por ejemplo, Huellas Poderosas)."
   ],
   [
    "Donantes y socios",
    "Personas naturales que hacen aportes en dinero o en especie, y representantes de empresas, fundaciones o family offices aportantes."
   ],
   [
    "Aliados institucionales",
    "Directivos, docentes y profesionales de colegios, municipios, SLEP, gobiernos regionales, universidades y otras organizaciones con convenio."
   ],
   [
    "Usuarios del sitio web y redes",
    "Personas que visitan familiasprimero.cl, completan formularios, se suscriben al newsletter o interactúan con nuestras redes sociales."
   ],
   [
    "Público de eventos",
    "Asistentes a eventos, exposiciones, ceremonias y actividades comunitarias de la Fundación."
   ]
  ]
 },
 {
  "t": "h2",
  "x": "4. Principios que guían el tratamiento"
 },
 {
  "t": "p",
  "x": "Tratamos los datos personales conforme a los principios del artículo 3° de la Ley N° 19.628, modificada por la Ley N° 21.719:"
 },
 {
  "t": "li",
  "x": "Licitud y lealtad: solo tratamos datos cuando existe una base legal, y podemos acreditarla."
 },
 {
  "t": "li",
  "x": "Finalidad: usamos los datos para los fines informados al recogerlos, o para fines compatibles."
 },
 {
  "t": "li",
  "x": "Proporcionalidad: pedimos solo los datos necesarios y los guardamos solo el tiempo necesario."
 },
 {
  "t": "li",
  "x": "Calidad: procuramos que los datos sean exactos, completos y actualizados."
 },
 {
  "t": "li",
  "x": "Responsabilidad: respondemos por el cumplimiento de la ley y de esta Política."
 },
 {
  "t": "li",
  "x": "Seguridad: aplicamos medidas acordes al riesgo y a la naturaleza de los datos."
 },
 {
  "t": "li",
  "x": "Transparencia e información: esta Política está siempre disponible, gratis y en lenguaje claro."
 },
 {
  "t": "li",
  "x": "Confidencialidad: quienes acceden a datos personales guardan reserva, incluso después de terminar su relación con la Fundación."
 },
 {
  "t": "p",
  "x": "Además, en todo tratamiento de datos de niños, niñas y adolescentes prima su interés superior y el respeto de su autonomía progresiva. Aplicamos protección de datos desde el diseño y por defecto al crear programas, formularios y herramientas."
 },
 {
  "t": "h2",
  "x": "5. Datos personales que tratamos"
 },
 {
  "t": "p",
  "x": "Los datos que tratamos dependen de su relación con la Fundación. No todos los datos se piden a todas las personas."
 },
 {
  "t": "h3",
  "x": "5.1 Datos generales"
 },
 {
  "t": "table",
  "rows": [
   [
    "Categoría",
    "Ejemplos",
    "Titulares"
   ],
   [
    "Identificación",
    "Nombre, RUN, fecha de nacimiento, edad, sexo, curso, colegio, firma",
    "Todos"
   ],
   [
    "Contacto",
    "Dirección, comuna, región, teléfono, correo electrónico, WhatsApp",
    "Familias, tutoras, voluntarios, donantes, aliados"
   ],
   [
    "Composición familiar",
    "Integrantes del hogar, parentesco, cuidador principal",
    "Familias"
   ],
   [
    "Participación en programas",
    "Inscripción, asistencia a tutorías y talleres, asistencia escolar, materiales entregados",
    "Niños, familias, Mujeres Power"
   ],
   [
    "Resultados educativos",
    "Evaluaciones de lectura (velocidad y dominio lector), avances de aprendizaje",
    "Niños de Leer es Poderoso y Kinder Power"
   ],
   [
    "Gestión de tutorías",
    "Sesiones realizadas, horario, registro de la sesión en EKID, retroalimentación, pago de honorarios",
    "Tutoras y monitoras"
   ],
   [
    "Ubicación",
    "Geolocalización de las visitas y tutorías registradas en EKID",
    "Tutoras y familias"
   ],
   [
    "Voluntariado",
    "Disponibilidad, experiencia, motivación, empresa (voluntariado corporativo)",
    "Voluntarios"
   ],
   [
    "Donaciones",
    "Monto, frecuencia, medio de pago, datos para certificados tributarios, historial de aportes",
    "Donantes"
   ],
   [
    "Imagen y voz",
    "Fotografías, videos, testimonios, grabaciones de sesiones",
    "Participantes, tutoras, voluntarios"
   ],
   [
    "Navegación",
    "Dirección IP, dispositivo, navegador, páginas visitadas, cookies",
    "Usuarios del sitio web"
   ],
   [
    "Registro de asistencia (App Presente)",
    "Ficha digital de inscripción, consentimiento del apoderado, marca de asistencia de entrada y salida, foto grupal del salón usada solo para contar asistentes",
    "Niños y apoderados; tutores y coordinadoras"
   ]
  ]
 },
 {
  "t": "h3",
  "x": "5.2 Datos sensibles"
 },
 {
  "t": "p",
  "x": "La Ley N° 21.719 considera sensibles, entre otros, los datos sobre situación socioeconómica, salud, origen étnico y datos biométricos. Por la naturaleza de nuestra misión, podemos tratar los siguientes:"
 },
 {
  "t": "li",
  "x": "Situación socioeconómica: tramo del Registro Social de Hogares, empleo y formalidad laboral del cuidador, escolaridad, hogar monoparental."
 },
 {
  "t": "li",
  "x": "Desarrollo socioemocional e infantil: resultados de instrumentos de evaluación del desarrollo (por ejemplo, ASQ:SE-2) y de prácticas de crianza (por ejemplo, E2P)."
 },
 {
  "t": "li",
  "x": "Necesidades especiales de apoyo: información sobre discapacidad o necesidades educativas, solo cuando la familia la entrega para adaptar la intervención."
 },
 {
  "t": "li",
  "x": "Medidas de protección: la condición de familia de acogida o de niño bajo cuidado alternativo (programa Acoger es Power)."
 },
 {
  "t": "li",
  "x": "Pertenencia a pueblos originarios o nacionalidad: solo si la familia decide informarlo y con fines de caracterización."
 },
 {
  "t": "p",
  "x": "Tratamos estos datos solo con consentimiento expreso del titular o de su representante legal, o cuando la ley lo autoriza. Aplicamos acceso restringido y medidas de seguridad reforzadas. No usamos datos biométricos ni reconocimiento facial."
 },
 {
  "t": "h3",
  "x": "5.3 Datos anonimizados"
 },
 {
  "t": "p",
  "x": "Para memorias de impacto, reportes a donantes, estudios y comunicaciones usamos información agregada o anonimizada, que no permite identificar a ninguna persona. Esa información deja de ser dato personal."
 },
 {
  "t": "h2",
  "x": "6. Finalidades y bases de licitud"
 },
 {
  "t": "p",
  "x": "Cada tratamiento tiene una finalidad específica y una base legal de las previstas en los artículos 12, 13, 16 y 16 quinquies de la ley."
 },
 {
  "t": "table",
  "rows": [
   [
    "Finalidad",
    "Qué incluye",
    "Base de licitud"
   ],
   [
    "Inscribir y atender a niños y familias en los programas",
    "Postulación, inscripción, coordinación con el colegio, tutorías, talleres, entrega de libros y materiales",
    "Consentimiento del padre, madre o representante legal (niños menores de 14 años) y del adulto participante"
   ],
   [
    "Caracterizar a las familias y adaptar la intervención",
    "Encuestas de caracterización socioeconómica y de necesidades de apoyo",
    "Consentimiento expreso (datos sensibles)"
   ],
   [
    "Medir el avance de los participantes",
    "Evaluaciones de lectura, desarrollo socioemocional, prácticas de crianza y asistencia escolar",
    "Consentimiento expreso del representante legal"
   ],
   [
    "Gestionar y supervisar las tutorías en EKID",
    "Registro de sesiones, geolocalización de visitas, revisión de la calidad metodológica, retroalimentación y pago de honorarios",
    "Ejecución del contrato con tutoras; consentimiento de las familias para la geolocalización y la grabación de sesiones"
   ],
   [
    "Evaluar el impacto e investigar",
    "Estudios propios y con universidades o centros de estudio",
    "Interés legítimo para fines estadísticos y de investigación de interés público (art. 16 quinquies), con datos seudonimizados o anonimizados; consentimiento cuando incluye datos sensibles identificables"
   ],
   [
    "Rendir cuentas a donantes y aliados",
    "Reportes mensuales de ejecución, memorias de impacto, informes a financistas públicos y privados",
    "Interés legítimo de la Fundación en la transparencia, usando solo información agregada o anonimizada; obligación legal o contractual en convenios con organismos públicos"
   ],
   [
    "Gestionar el voluntariado",
    "Postulación, selección, capacitación, coordinación y certificados",
    "Ejecución del acuerdo de voluntariado"
   ],
   [
    "Proteger a los niños",
    "Verificación de inhabilidades para trabajar con menores de edad de quienes tienen contacto directo con niños",
    "Obligación legal"
   ],
   [
    "Recibir y gestionar donaciones",
    "Recaudación, emisión de certificados para beneficios tributarios, agradecimientos, contabilidad",
    "Ejecución del acuerdo de donación; obligación legal (tributaria y contable)"
   ],
   [
    "Enviar comunicaciones e invitaciones",
    "Newsletter, campañas, invitaciones a eventos, solicitudes de aporte",
    "Consentimiento, que puede retirar en cualquier momento"
   ],
   [
    "Difundir nuestra labor",
    "Uso de fotos, videos y testimonios en redes, prensa, memorias y eventos",
    "Consentimiento específico (ver sección 13)"
   ],
   [
    "Atender consultas y solicitudes",
    "Formulario de contacto, correos, llamadas, solicitudes de derechos",
    "Interés legítimo; obligación legal en el caso de solicitudes de derechos"
   ],
   [
    "Operar y proteger el sitio web y los sistemas",
    "Seguridad, prevención de fraude, estadísticas de uso",
    "Interés legítimo; consentimiento para cookies no esenciales"
   ],
   [
    "Cumplir la ley y defender derechos",
    "Requerimientos de autoridades, auditorías externas, defensa ante tribunales",
    "Obligación legal; formulación, ejercicio o defensa de derechos"
   ],
   [
    "Inscribir a los niños y registrar su asistencia en la App Presente",
    "Ficha digital y consentimiento del apoderado, asistencia diaria por niño, conteo de asistentes a partir de una foto del salón, indicadores de asistencia y abandono, cálculo de honorarios de tutores según la asistencia registrada",
    "Consentimiento del padre, madre o representante legal para la inscripción y la foto de conteo; ejecución del contrato con los tutores para el cálculo de honorarios"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Cuando la base es el interés legítimo, usted puede pedir que le informemos cuál es ese interés y oponerse al tratamiento. No usamos sus datos para fines distintos o incompatibles con los informados, salvo que la ley lo permita o usted lo consienta de nuevo."
 },
 {
  "t": "p",
  "x": "La Fundación no vende ni arrienda datos personales, y no condiciona la participación en sus programas a consentimientos que no sean necesarios para ejecutarlos."
 },
 {
  "t": "h2",
  "x": "7. Datos de niños, niñas y adolescentes"
 },
 {
  "t": "p",
  "x": "La mayoría de las personas con que trabajamos son niños y niñas. Por eso aplicamos estas reglas, conforme al artículo 16 quáter de la ley:"
 },
 {
  "t": "li",
  "x": "Interés superior y autonomía progresiva. Todo tratamiento debe beneficiar al niño y respetar su edad y madurez."
 },
 {
  "t": "li",
  "x": "Consentimiento de los padres. Para niños y niñas menores de 14 años pedimos el consentimiento de su padre, madre, representante legal o de quien tenga su cuidado personal. Para datos sensibles de adolescentes menores de 16 años, también."
 },
 {
  "t": "li",
  "x": "Información adaptada. Explicamos a los niños, con palabras simples, qué actividades se registran y por qué, y escuchamos su opinión."
 },
 {
  "t": "li",
  "x": "Minimización. Pedimos solo los datos necesarios para la intervención y la evaluación. Para estudios y reportes usamos códigos en vez de nombres."
 },
 {
  "t": "li",
  "x": "Niños bajo cuidado alternativo. En el programa Acoger es Power, el consentimiento lo otorga quien tiene el cuidado personal del niño, en coordinación con el Servicio de Protección Especializada (Mejor Niñez) según corresponda. La condición de protección del niño nunca se divulga."
 },
 {
  "t": "li",
  "x": "Sin perfiles comerciales. Nunca usamos datos de niños para publicidad, marketing ni perfiles comerciales."
 },
 {
  "t": "li",
  "x": "Imágenes con resguardo. Publicamos imágenes de niños solo con autorización específica del adulto responsable, sin nombre completo ni datos que permitan ubicarlos."
 },
 {
  "t": "li",
  "x": "Aviso de vulneraciones. Si ocurre una vulneración de seguridad que afecte datos de niños menores de 14 años, informaremos a sus representantes, además de a la Agencia."
 },
 {
  "t": "h2",
  "x": "8. De dónde obtenemos los datos"
 },
 {
  "t": "p",
  "x": "La mayoría de los datos los entrega directamente usted, o el adulto responsable del niño, cuando:"
 },
 {
  "t": "li",
  "x": "Inscribe a su hijo o hija en un programa, o completa fichas, encuestas y consentimientos."
 },
 {
  "t": "li",
  "x": "Participa en tutorías, talleres, evaluaciones o eventos."
 },
 {
  "t": "li",
  "x": "Postula como tutora o voluntario (por ejemplo, mediante formularios en línea)."
 },
 {
  "t": "li",
  "x": "Hace un aporte, se suscribe al newsletter o nos escribe por el formulario de contacto, correo, teléfono o redes sociales."
 },
 {
  "t": "p",
  "x": "También podemos recibir datos de terceros, siempre con una base legal:"
 },
 {
  "t": "li",
  "x": "Colegios, SLEP y municipios aliados: nóminas de cursos, contacto de apoderados y asistencia escolar, para convocar e inscribir a las familias y medir resultados, conforme al convenio respectivo."
 },
 {
  "t": "li",
  "x": "Tutoras y monitoras: registran en EKID la información de las sesiones con cada familia."
 },
 {
  "t": "li",
  "x": "Organismos públicos: por ejemplo, el Servicio de Protección Especializada en programas con familias de acogida."
 },
 {
  "t": "li",
  "x": "Empresas aliadas: datos de contacto de sus colaboradores que se inscriben en voluntariado corporativo."
 },
 {
  "t": "li",
  "x": "Medios de pago: confirmación de las donaciones procesadas."
 },
 {
  "t": "p",
  "x": "También se generan datos de forma automática al usar el sitio web y las plataformas digitales (ver sección 15)."
 },
 {
  "t": "h2",
  "x": "9. Destinatarios, comunicaciones y cesiones"
 },
 {
  "t": "p",
  "x": "Solo compartimos datos personales cuando existe una base legal, en la medida necesaria y con resguardos de confidencialidad."
 },
 {
  "t": "table",
  "rows": [
   [
    "Destinatario",
    "Para qué",
    "Qué recibe"
   ],
   [
    "Proveedores tecnológicos (encargados)",
    "Alojamiento del sitio web, plataforma EKID, correo, almacenamiento en la nube, formularios, comunicaciones masivas",
    "Los datos necesarios para prestar el servicio, bajo contrato de encargo"
   ],
   [
    "Plataformas de pago y bancos",
    "Procesar donaciones",
    "Datos del donante y de la transacción"
   ],
   [
    "Colegios, SLEP y municipios aliados",
    "Coordinar la ejecución en el establecimiento y reportar resultados del convenio",
    "Asistencia y resultados de sus propios estudiantes; reportes agregados"
   ],
   [
    "Universidades y centros de estudio",
    "Evaluaciones de impacto e investigación",
    "Datos seudonimizados o anonimizados, bajo acuerdo de confidencialidad"
   ],
   [
    "Donantes, empresas y fundaciones aportantes",
    "Rendición de cuentas",
    "Solo información agregada o anonimizada; nunca datos que identifiquen a un niño o familia"
   ],
   [
    "Auditores externos y asesores",
    "Auditoría de estados financieros, asesoría legal",
    "Datos necesarios para la revisión, bajo deber de reserva"
   ],
   [
    "Autoridades públicas",
    "Cumplir obligaciones legales (por ejemplo, SII, tribunales) o requerimientos formales",
    "Lo que la ley o la autoridad exija"
   ],
   [
    "Municipios y colegios que co-ejecutan el programa",
    "Que sus tutores y coordinadoras inscriban a los niños y registren la asistencia en la App Presente",
    "Solo la ficha y la asistencia de los niños de su sede, según el convenio que fija el rol de cada parte"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Encargados de tratamiento. Los proveedores que tratan datos por cuenta de la Fundación firman un contrato que fija el objeto, la duración, el tipo de datos, las medidas de seguridad, la prohibición de usarlos para fines propios y la obligación de devolverlos o eliminarlos al terminar el servicio."
 },
 {
  "t": "p",
  "x": "Cesiones. Si alguna vez fuera necesario ceder datos a otro responsable para un fin no informado en esta Política, pediremos antes su consentimiento."
 },
 {
  "t": "h2",
  "x": "10. Transferencias internacionales"
 },
 {
  "t": "p",
  "x": "Algunos servicios tecnológicos que usamos, como el alojamiento del sitio web, el correo electrónico, los formularios en línea o el almacenamiento en la nube, pueden estar alojados en servidores fuera de Chile, por ejemplo en Estados Unidos o la Unión Europea."
 },
 {
  "t": "p",
  "x": "En esos casos, la transferencia se ampara en alguno de los mecanismos de los artículos 27 y 28 de la ley:"
 },
 {
  "t": "li",
  "x": "Países que la Agencia declare con nivel adecuado de protección."
 },
 {
  "t": "li",
  "x": "Cláusulas contractuales u otros instrumentos con garantías adecuadas, de preferencia los modelos que apruebe la Agencia."
 },
 {
  "t": "li",
  "x": "El consentimiento expreso del titular para una transferencia específica, cuando corresponda."
 },
 {
  "t": "p",
  "x": "Transferimos solo los datos necesarios y aplicamos medidas como cifrado y control de accesos. Puede solicitar al DPD información sobre los países de destino y las garantías aplicadas."
 },
 {
  "t": "h2",
  "x": "11. Plazos de conservación"
 },
 {
  "t": "p",
  "x": "Conservamos los datos solo el tiempo necesario para la finalidad que justificó su recolección. Después los eliminamos o anonimizamos, salvo que la ley exija conservarlos o se necesiten para defender derechos."
 },
 {
  "t": "table",
  "rows": [
   [
    "Tipo de datos",
    "Plazo de conservación propuesto"
   ],
   [
    "Ficha de inscripción y participación de niños y familias",
    "Duración del programa + 5 años; luego se anonimizan para series históricas de impacto"
   ],
   [
    "Evaluaciones de lectura y desarrollo identificables",
    "Duración del programa + 5 años; luego se anonimizan"
   ],
   [
    "Grabaciones de sesiones de tutoría",
    "12 meses desde la sesión"
   ],
   [
    "Geolocalización de visitas en EKID",
    "12 meses desde la visita; luego solo datos agregados por comuna"
   ],
   [
    "Consentimientos firmados",
    "Mientras se traten los datos + 5 años, para acreditar la licitud"
   ],
   [
    "Datos de donantes y certificados tributarios",
    "6 años desde el aporte, conforme a la normativa tributaria"
   ],
   [
    "Tutoras y voluntarios",
    "Duración de la relación + 5 años"
   ],
   [
    "Suscripciones al newsletter",
    "Hasta que retire su consentimiento"
   ],
   [
    "Fotos, videos y testimonios",
    "Según la autorización otorgada; se retiran de nuevas publicaciones al revocarla"
   ],
   [
    "Consultas y solicitudes de derechos",
    "2 años desde su respuesta"
   ],
   [
    "Datos de navegación y cookies",
    "Según la política de cookies; máximo 13 meses"
   ],
   [
    "Fotos del salón para conteo de asistencia",
    "Se eliminan una vez confirmado el registro de asistencia de la sesión; máximo 7 días"
   ],
   [
    "Ficha y asistencia registradas en la App Presente",
    "Duración del programa + 5 años; luego se anonimizan"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Los datos tratados solo con fines estadísticos o de investigación de interés público pueden conservarse por más tiempo, con las medidas de seguridad del artículo 16 quinquies."
 },
 {
  "t": "h2",
  "x": "12. Seguridad y vulneraciones"
 },
 {
  "t": "p",
  "x": "Aplicamos medidas técnicas y organizativas proporcionales al riesgo y a la sensibilidad de los datos, en especial los de niños y los datos socioeconómicos:"
 },
 {
  "t": "li",
  "x": "Acceso a EKID y a las bases de datos según el rol, con usuario personal y contraseña robusta, y doble factor de autenticación donde esté disponible."
 },
 {
  "t": "li",
  "x": "Cada tutora ve solo las familias que acompaña; los datos sensibles tienen acceso aún más restringido."
 },
 {
  "t": "li",
  "x": "Cifrado de datos en tránsito y, cuando es posible, en reposo; seudonimización de bases de estudio."
 },
 {
  "t": "li",
  "x": "Respaldos periódicos y capacidad de restaurar la información ante un incidente."
 },
 {
  "t": "li",
  "x": "Contratos con cláusulas de confidencialidad y seguridad para trabajadores, tutoras, voluntarios y proveedores."
 },
 {
  "t": "li",
  "x": "Capacitación anual en protección de datos para el equipo, tutoras y voluntarios."
 },
 {
  "t": "li",
  "x": "Revisión periódica de la eficacia de estas medidas."
 },
 {
  "t": "p",
  "x": "App Presente. La aplicación de inscripción y asistencia exige usuario personal para cada tutor o coordinadora. Los datos que guarda sin conexión en el celular quedan cifrados y se borran del equipo al sincronizar. Las fotos del salón no quedan en la galería del teléfono."
 },
 {
  "t": "p",
  "x": "Vulneraciones de seguridad. Si ocurre un incidente que destruya, filtre, pierda o altere datos personales, o permita un acceso no autorizado, y exista un riesgo razonable para las personas, lo reportaremos a la Agencia de Protección de Datos Personales sin demora. Si afecta datos sensibles o datos de niños menores de 14 años, también lo informaremos a los afectados o a sus representantes, en lenguaje claro, indicando los datos involucrados, las posibles consecuencias y las medidas adoptadas. Registramos todos los incidentes y las acciones tomadas."
 },
 {
  "t": "h2",
  "x": "13. Imágenes, grabaciones y testimonios"
 },
 {
  "t": "p",
  "x": "Las fotos, videos y testimonios nos ayudan a mostrar el trabajo de la Fundación. Por eso los tratamos con reglas específicas:"
 },
 {
  "t": "li",
  "x": "Autorización separada. El uso de imagen y voz para difusión se autoriza aparte de la inscripción. No darla no impide participar en ningún programa."
 },
 {
  "t": "li",
  "x": "Opciones claras. La autorización distingue uso interno, memorias e informes, redes sociales y prensa."
 },
 {
  "t": "li",
  "x": "Resguardo de los niños. No publicamos nombres completos, colegio ni comuna junto a la imagen de un niño. No publicamos imágenes de niños en programas de protección o cuidado alternativo."
 },
 {
  "t": "li",
  "x": "Revocación. Puede retirar la autorización cuando quiera. Dejaremos de usar la imagen en nuevas publicaciones y la retiraremos de nuestros canales digitales, en la medida en que sea posible."
 },
 {
  "t": "li",
  "x": "Grabaciones de tutorías. Las sesiones registradas en EKID se usan solo para asegurar la calidad metodológica, evaluar y retroalimentar a las tutoras. No se publican ni se usan para difusión."
 },
 {
  "t": "li",
  "x": "Eventos públicos. En eventos masivos avisaremos que se tomarán fotos y ofreceremos una forma de no aparecer."
 },
 {
  "t": "h3",
  "x": "Fotos del salón para registrar asistencia"
 },
 {
  "t": "p",
  "x": "En la App Presente, el tutor puede tomar una foto grupal del salón al inicio de la sesión. Esa foto tiene un solo fin: contar cuántos niños están presentes y contrastar ese número con la asistencia marcada."
 },
 {
  "t": "li",
  "x": "La foto no se usa para identificar a ningún niño. No usamos reconocimiento facial ni ningún dato biométrico."
 },
 {
  "t": "li",
  "x": "La foto no se publica ni se usa para difusión, y no se comparte fuera de la Fundación y del ejecutor de la sede."
 },
 {
  "t": "li",
  "x": "Se elimina una vez confirmado el registro de asistencia de la sesión."
 },
 {
  "t": "li",
  "x": "El apoderado autoriza esta foto al inscribir al niño, en un consentimiento separado del de difusión. Si no la autoriza, el niño participa igual y su asistencia se registra solo de forma manual."
 },
 {
  "t": "h2",
  "x": "14. Decisiones automatizadas e inteligencia artificial"
 },
 {
  "t": "p",
  "x": "La Fundación no toma decisiones basadas únicamente en tratamiento automatizado que produzcan efectos jurídicos o afecten de forma significativa a las personas. La selección de familias, la asignación de tutorías y la evaluación de tutoras siempre tienen intervención humana."
 },
 {
  "t": "p",
  "x": "Podemos usar herramientas de inteligencia artificial como apoyo, por ejemplo para contar el número de niños presentes en una foto del salón (sin identificarlos), personalizar actividades educativas, analizar resultados de forma agregada o redactar materiales. En esos casos:"
 },
 {
  "t": "li",
  "x": "Usamos datos seudonimizados o anonimizados siempre que es posible."
 },
 {
  "t": "li",
  "x": "No ingresamos datos sensibles ni datos identificables de niños en herramientas de IA de uso público."
 },
 {
  "t": "li",
  "x": "Exigimos a los proveedores que no usen nuestros datos para entrenar sus propios modelos."
 },
 {
  "t": "li",
  "x": "Evaluamos el impacto en protección de datos antes de usar una nueva herramienta que trate datos de niños o datos sensibles."
 },
 {
  "t": "p",
  "x": "Si en el futuro aplicáramos decisiones automatizadas o perfiles, le informaremos la lógica aplicada y sus consecuencias, y podrá pedir intervención humana, expresar su punto de vista y solicitar la revisión de la decisión."
 },
 {
  "t": "h2",
  "x": "15. Cookies y sitio web"
 },
 {
  "t": "p",
  "x": "Nuestro sitio web usa cookies y tecnologías similares:"
 },
 {
  "t": "li",
  "x": "Esenciales: permiten que el sitio funcione y sea seguro. No requieren consentimiento."
 },
 {
  "t": "li",
  "x": "Analíticas: miden visitas y uso del sitio de forma agregada. Se activan solo con su consentimiento."
 },
 {
  "t": "li",
  "x": "De redes sociales y contenido incrustado: videos de YouTube, enlaces a Instagram, Facebook o LinkedIn. Esas plataformas pueden instalar sus propias cookies, regidas por sus políticas."
 },
 {
  "t": "p",
  "x": "Al ingresar al sitio podrá aceptar, rechazar o configurar las cookies no esenciales, y cambiar su elección en cualquier momento."
 },
 {
  "t": "p",
  "x": "Los formularios del sitio (contacto, newsletter, donaciones, postulación de tutoras y voluntarios) incluyen un aviso breve sobre la finalidad y un enlace a esta Política. Los enlaces a sitios de terceros se rigen por las políticas de esos sitios."
 },
 {
  "t": "h2",
  "x": "16. Derechos del titular y cómo ejercerlos"
 },
 {
  "t": "p",
  "x": "Usted tiene los siguientes derechos sobre sus datos personales. Si es padre, madre o representante legal, puede ejercerlos también respecto de los datos de su hijo o hija."
 },
 {
  "t": "table",
  "rows": [
   [
    "Derecho",
    "Qué permite"
   ],
   [
    "Acceso",
    "Saber si tratamos sus datos, obtener una copia y conocer su origen, finalidad, destinatarios y plazo de conservación"
   ],
   [
    "Rectificación",
    "Corregir o completar datos inexactos, desactualizados o incompletos"
   ],
   [
    "Supresión",
    "Pedir la eliminación de sus datos cuando ya no sean necesarios, haya retirado su consentimiento o se hayan tratado ilícitamente"
   ],
   [
    "Oposición",
    "Oponerse a un tratamiento basado en interés legítimo o con fines de comunicaciones y difusión"
   ],
   [
    "Portabilidad",
    "Recibir sus datos en un formato electrónico estructurado y de uso común, cuando el tratamiento sea automatizado y se base en su consentimiento"
   ],
   [
    "Bloqueo",
    "Pedir la suspensión temporal del tratamiento mientras se resuelve una solicitud de rectificación, supresión u oposición"
   ],
   [
    "Retiro del consentimiento",
    "Retirar su consentimiento en cualquier momento, sin efecto retroactivo"
   ],
   [
    "No ser objeto de decisiones automatizadas",
    "No quedar sujeto a decisiones basadas únicamente en tratamiento automatizado que lo afecten significativamente"
   ]
  ]
 },
 {
  "t": "h3",
  "x": "Cómo presentar una solicitud"
 },
 {
  "t": "li",
  "x": "Escriba a privacidad@familiasprimero.cl o use el formulario de derechos del sitio web [por habilitar]. También puede entregar la solicitud por escrito en Alonso de Córdova 4125, piso 15, Vitacura."
 },
 {
  "t": "li",
  "x": "Indique su nombre y, si actúa por otra persona, el nombre de ella y el documento que acredita la representación."
 },
 {
  "t": "li",
  "x": "Señale un correo o domicilio para responderle, el derecho que ejerce y los datos a que se refiere. Para rectificar, indique la corrección; para suprimir u oponerse, la causa."
 },
 {
  "t": "li",
  "x": "Podemos pedir antecedentes adicionales solo para verificar su identidad."
 },
 {
  "t": "h3",
  "x": "Plazos y costo"
 },
 {
  "t": "li",
  "x": "Acusamos recibo y respondemos por escrito dentro de 30 días corridos, prorrogables una vez por otros 30 días, con aviso."
 },
 {
  "t": "li",
  "x": "Las solicitudes de bloqueo temporal se responden dentro de 2 días hábiles."
 },
 {
  "t": "li",
  "x": "El ejercicio de los derechos es gratuito."
 },
 {
  "t": "li",
  "x": "Si rechazamos total o parcialmente su solicitud, le explicaremos el motivo."
 },
 {
  "t": "h3",
  "x": "Reclamo ante la Agencia"
 },
 {
  "t": "p",
  "x": "Si rechazamos su solicitud o no respondemos dentro del plazo, puede reclamar ante la Agencia de Protección de Datos Personales dentro de 30 días hábiles."
 },
 {
  "t": "p",
  "x": "La supresión u oposición puede no proceder cuando la ley exige conservar los datos (por ejemplo, registros tributarios de donaciones), cuando se necesitan para defender derechos o cuando se tratan solo con fines estadísticos o de investigación de interés público."
 },
 {
  "t": "h2",
  "x": "17. Cambios y vigencia"
 },
 {
  "t": "p",
  "x": "Esta Política rige desde su publicación en www.familiasprimero.cl y se revisa al menos una vez al año, o antes si cambian la ley, las instrucciones de la Agencia o nuestros tratamientos."
 },
 {
  "t": "p",
  "x": "Publicaremos cada nueva versión con su fecha y número. Si un cambio afecta tratamientos basados en su consentimiento, se lo informaremos por los canales habituales y, cuando la ley lo exija, pediremos de nuevo su consentimiento."
 },
 {
  "t": "p",
  "x": "Esta Política se rige por la legislación chilena, en especial la Ley N° 19.628 sobre protección de datos personales, modificada por la Ley N° 21.719."
 },
 {
  "t": "table",
  "rows": [
   [
    "Versión",
    "Fecha",
    "Descripción",
    "Elaboró",
    "Aprobó"
   ],
   [
    "1.0",
    "[Por definir]",
    "Primera versión, alineada con la Ley N° 21.719",
    "",
    "Directorio"
   ]
  ]
 }
];
