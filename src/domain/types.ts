/**
 * Modelo de datos de Familias Primero.
 *
 * Jerarquía:
 *  - ProgramVersion (temporada + año). No tiene fechas propias.
 *  - Zone (institución: colegio / municipalidad / biblioteca) con contacto responsable.
 *  - ZoneAssignment: una zona participa en una versión, con fechas propias (inicio/fin).
 *  - StaffAssignment: un usuario (tutor/coordinador) atiende una zona en una versión.
 *  - Student: niño inscrito en una versión + zona, con datos completos y canal de ingreso.
 */

export type Relationship = 'Madre' | 'Padre' | 'Tutor legal';
export type AttendanceStatus = 'presente' | 'ausente';

// ---------------------------------------------------------------------------
// Organizaciones (multi-tenant con licencias)
// ---------------------------------------------------------------------------

export type OrgType = 'fundacion' | 'municipalidad' | 'institucion';
export type LicenseStatus = 'activa' | 'suspendida';

export interface License {
  status: LicenseStatus;
  startDate: string; // ISO (fecha)
  endDate?: string; // ISO (fecha), opcional
}

/**
 * Organización = tenant. La fundación es la organización raíz; además puede
 * licenciar el programa a municipalidades/instituciones. Cada organización tiene
 * sus propias versiones, zonas, usuarios y niños (aislamiento total).
 */
export interface Organization {
  id: string;
  name: string;
  type: OrgType;
  license: License;
  /** Días hábiles después de la sesión en que cierra la asistencia (por defecto 1). */
  attendanceCloseBusinessDays?: number;
}

// ---------------------------------------------------------------------------
// Roles y usuarios
// ---------------------------------------------------------------------------

export type Role = 'superusuario' | 'admin' | 'coordinador' | 'tutor' | 'apoderado';

/** Roles del staff que viven en el store (tienen organización, salvo superusuario). */
export type StaffRole = 'superusuario' | 'admin' | 'coordinador' | 'tutor';

/** Estado de un usuario del staff. */
export type UserStatus = 'invitado' | 'activo';

export interface User {
  id: string;
  name: string;
  role: StaffRole;
  /**
   * Organizaciones a las que pertenece. Un tutor puede estar en varias (un solo correo y
   * una sola clave). El superusuario no está atado a ninguna ([]).
   */
  orgIds: string[];
  /** Correo: es la identidad de login. */
  email: string;
  /**
   * 'invitado' = el superusuario habilitó el correo con un rol, pero la persona
   * aún no se enrola (primer ingreso). 'activo' = ya completó su enrolamiento.
   */
  status: UserStatus;
  /** Clave (hash simulado). Indefinida mientras no cree su clave. OJO: demo, no seguro. */
  passwordHash?: string;
  /** Selfie del usuario (id simulado), capturada en el primer ingreso. */
  selfiePhotoId?: string;
}

// ---------------------------------------------------------------------------
// Zonas, contacto y versiones
// ---------------------------------------------------------------------------

export type ZoneKind = 'Colegio' | 'Municipalidad' | 'Biblioteca' | 'Otra';

/** Contacto responsable de una zona (institución). */
export interface ZoneContact {
  name: string;
  phone: string;
  email: string;
  role: string; // cargo
}

/** Registro de uso del dato de contacto (historial). */
export interface ContactLogEntry {
  id: string;
  at: string; // ISO
  reason: string;
  byUserId?: string;
}

export interface Zone {
  id: string;
  orgId: string;
  name: string;
  address: string;
  kind: ZoneKind;
  /** Ubicación (id de región y comuna) para sugerir la zona más cercana a cada niño. */
  regionId?: string;
  comuna?: string;
  contact: ZoneContact;
  /** Historial de veces que se usó el dato de contacto. */
  contactLog: ContactLogEntry[];
}

export type Season = 'Verano' | 'Invierno';

export interface ProgramVersion {
  id: string;
  orgId: string;
  season: Season;
  year: number;
}

/**
 * Modelo antiguo: un solo rango de fechas por zona y versión. Solo se usa para
 * migrar datos guardados (ver migration.ts); ya no se escribe.
 */
export interface ZoneAssignment {
  id: string;
  versionId: string;
  zoneId: string;
  startDate: string; // ISO
  endDate: string; // ISO
}

/**
 * Tramo: período en que una zona participa en una versión. Una zona puede tener
 * varios tramos (fechas distintas) en la misma versión. Fechas 'YYYY-MM-DD' locales.
 */
export interface Tramo {
  id: string;
  versionId: string;
  zoneId: string;
  startDate: string;
  endDate: string;
  /** Horario base con el que se generaron las sesiones ('HH:MM'). */
  baseStart: string;
  baseEnd: string;
}

/** Un día hábil de un tramo en que se pasa asistencia, con su propio horario. */
export interface ProgramSession {
  id: string;
  tramoId: string;
  versionId: string;
  zoneId: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:MM'
  endTime: string; // 'HH:MM'
  /** "Sin sesión" (feriado, suspensión). */
  cancelled: boolean;
  /**
   * Fecha de cierre (ISO): fin del día hábil N después de la sesión. Hoy solo se
   * calcula y se guarda; el bloqueo va en el spec asistencia-control-y-fotos.
   */
  closesAt: string;
}

/**
 * Grupo de niños de una zona a cargo de un tutor en una versión. Es por zona y
 * versión (no por tramo): continúa entre los tramos. Archivado = conserva su
 * historial de asistencia pero ya no recibe registros nuevos.
 */
export interface Group {
  id: string;
  versionId: string;
  zoneId: string;
  tutorId: string;
  name: string;
  archived: boolean;
}

/** Asignación de un usuario (tutor/coordinador) a un tramo de una zona. */
export interface StaffAssignment {
  id: string;
  userId: string;
  tramoId: string;
  /** Derivados del tramo; se conservan para consultar sin cruzar. */
  versionId: string;
  zoneId: string;
}

// ---------------------------------------------------------------------------
// Niños, apoderados y consentimiento
// ---------------------------------------------------------------------------

export interface Guardian {
  run: string;
  fullName: string;
  relationship: Relationship;
  verified: boolean;
  /** Contacto del apoderado (los tutores del programa lo usan para llamarlo). */
  phone?: string;
  email?: string;
}

/** Canal por el que se inscribió al niño. */
export type EnrollmentChannel = 'apoderado' | 'tutor';

export interface Student {
  id: string;
  orgId: string;
  name: string;
  /** Datos completos del niño (todos obligatorios en el onboarding). */
  birthDate: string; // ISO (fecha de nacimiento)
  grade: string; // curso / nivel
  run: string; // RUN del niño
  /** Dónde vive el niño (para sugerir zonas cercanas). */
  regionId?: string;
  comuna?: string;
  versionId: string;
  zoneId: string;
  qrToken: string;
  /** Grupo de su zona (null / sin definir = sin grupo: no aparece en listas de asistencia). */
  groupId?: string | null;
  /** Foto del niño subida en el onboarding (= foto de referencia, simulada). */
  referencePhotoId?: string;
  /** Canal de ingreso y usuario que lo registró (si lo ingresó el staff). */
  enrollmentChannel: EnrollmentChannel;
  enrolledByUserId?: string;
  enrolledAt: string;
}

export interface Consent {
  id: string;
  studentId: string;
  guardian: Guardian;
  signaturePng: string;
  documentHash: string;
  signedAt: string;
  revokedAt?: string;
}

// ---------------------------------------------------------------------------
// Asistencia
// ---------------------------------------------------------------------------

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  versionId: string;
  zoneId: string;
  /** Tramo y sesión a los que pertenece el registro (los antiguos pueden no tenerlos). */
  tramoId?: string;
  sessionId?: string;
  /** Grupo al que se pasó asistencia (conserva el historial aunque el niño cambie de grupo). */
  groupId?: string;
  entries: AttendanceEntry[];
  confirmedBy: string;
  confirmedAt: string;
  groupPhotoId?: string;
  photoRetainedUntil?: string;
}

// ---------------------------------------------------------------------------
// Vistas derivadas
// ---------------------------------------------------------------------------

export interface StudentEnrollmentView {
  student: Student;
  zone?: Zone;
  consent?: Consent;
  hasActiveConsent: boolean;
  isEnrolled: boolean;
}
