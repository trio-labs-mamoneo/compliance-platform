// Datos de ejemplo para trabajar el frontend sin backend (VITE_USE_MOCKS=true).
// Simulan una gestoría que lleva cuatro empresas de sectores distintos. Las fechas son las que calcula
// el motor real a 17/12/2026, con los plazos de fin de semana o festivo ya movidos al siguiente día hábil.
import type { Company, CustomObligationInput, Obligation, ObligationStatus, Periodicity, Repeat, Scope, SectorAttribute } from './types'
import type { SessionUser } from '../auth/keycloak'

export const DEMO_TODAY = '2026-12-17'

const TALLER = '3f1a2b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b'
const REFORMAS = '6b7c8d9e-0f1a-4b2c-9d3e-4f5a6b7c8d9e'
const BAR = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
const CLINIC = '7c1e2d3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f'

export const companies: Company[] = [
  {
    id: TALLER, taxId: 'B46000000', legalName: 'Talleres Hermanos Ruiz SL',
    billing: { plan: 'PROFESIONAL', monthlyFee: 39, status: 'ACTIVE', clientSince: '2026-09-01' },
    profile: { legalForm: 'SL', sectorPack: 'TALLER-AUTOMOCION', cnae: '4520', regionCode: 'ES-VC', municipalityCode: '46250', employees: 5,
      attributes: { genera_residuos_peligrosos: true, tiene_extintores: true, local_alquilado: true } },
  },
  {
    id: REFORMAS, taxId: 'B28000000', legalName: 'Reformas Norte SL',
    billing: { plan: 'PROFESIONAL', monthlyFee: 39, status: 'ACTIVE', clientSince: '2026-10-15' },
    profile: { legalForm: 'SL', sectorPack: 'REFORMAS-CONSTRUCCION', cnae: '4399', regionCode: 'ES-MD', municipalityCode: '28079', employees: 3,
      attributes: { subcontrata: true, genera_rcd: true, local_alquilado: false } },
  },
  {
    id: BAR, taxId: 'B41000000', legalName: 'Taberna El Patio SL',
    billing: { plan: 'ESENCIAL', monthlyFee: 19, status: 'PAST_DUE', clientSince: '2026-11-03' },
    profile: { legalForm: 'SL', sectorPack: 'HOSTELERIA', cnae: '5630', regionCode: 'ES-AN', municipalityCode: '41091', employees: 4,
      attributes: { tiene_terraza: true, pone_musica: true, local_alquilado: true } },
  },
  {
    id: CLINIC, taxId: '12345678Z', legalName: 'Clínica Podológica Sur',
    billing: { plan: 'COMPLETO', monthlyFee: 69, status: 'TRIAL', clientSince: '2026-12-10' },
    profile: { legalForm: 'AUTONOMO', sectorPack: 'SANIDAD-CLINICAS', cnae: '8690', regionCode: 'ES-AN', municipalityCode: '14021', employees: 2,
      attributes: { iva_exento: true, tiene_radiologia: true, genera_residuos_sanitarios: true, local_alquilado: true, profesionales_sanitarios: 2 } },
  },
]

/** Cuentas de la demo. Los clientes solo ven su empresa; el equipo de Aldía ve a todos los clientes. */
export interface DemoAccount extends SessionUser {
  password: string
  companyId?: string
  description: string
}

export const demoAccounts: DemoAccount[] = [
  { name: 'Lucía Ruiz', email: 'lucia@tallerruiz.test', password: 'demo', roles: ['tenant-admin'], companyId: TALLER,
    description: 'Administradora de su empresa: ve y edita todo' },
  { name: 'Pablo Martín', email: 'pablo@tallerruiz.test', password: 'demo', roles: ['tenant-user'], companyId: TALLER,
    description: 'Empleado: consulta plazos, no cambia datos' },
  { name: 'Equipo Aldía', email: 'admin@aldia.test', password: 'demo', roles: ['platform-admin'],
    description: 'Administración: gestiona todos los clientes' },
]

const COMMON_ATTRS: SectorAttribute[] = [
  { key: 'local_alquilado', type: 'boolean', label: 'Mi local es alquilado' },
  { key: 'iva_exento', type: 'boolean', label: 'Mi actividad está exenta de IVA' },
]

export const sectorAttributes: Record<string, SectorAttribute[]> = {
  'TALLER-AUTOMOCION': [
    { key: 'genera_residuos_peligrosos', type: 'boolean', label: 'Genero residuos peligrosos (aceites, baterías, filtros)' },
    { key: 'tiene_extintores', type: 'boolean', label: 'Tengo extintores en el taller' },
    ...COMMON_ATTRS,
  ],
  'REFORMAS-CONSTRUCCION': [
    { key: 'subcontrata', type: 'boolean', label: 'Subcontrato o trabajo como subcontrata en obras' },
    { key: 'genera_rcd', type: 'boolean', label: 'Genero residuos de obra (escombros)' },
    ...COMMON_ATTRS,
  ],
  HOSTELERIA: [
    { key: 'tiene_terraza', type: 'boolean', label: 'Tengo terraza en la vía pública' },
    { key: 'pone_musica', type: 'boolean', label: 'Pongo música ambiente' },
    ...COMMON_ATTRS,
  ],
  'SANIDAD-CLINICAS': [
    { key: 'tiene_radiologia', type: 'boolean', label: 'Tengo equipo de rayos X' },
    { key: 'genera_residuos_sanitarios', type: 'boolean', label: 'Genero residuos sanitarios (agujas, material biológico)' },
    { key: 'profesionales_sanitarios', type: 'integer', label: 'Profesionales sanitarios en la clínica' },
    ...COMMON_ATTRS,
  ],
}

// ---------- Generación de obligaciones de ejemplo ----------

type Row = [code: string, title: string, authority: string, scope: Scope, periodicity: Periodicity,
  periodKey: string, due: string | null, status?: ObligationStatus, doneOn?: string]

const QUARTERS: [string, string][] = [['2026-Q4', '2027-01-20'], ['2027-Q1', '2027-04-20'], ['2027-Q2', '2027-07-20'], ['2027-Q3', '2027-10-20']]
const SOCIAL_SECURITY: [string, string][] = [
  ['2026-11', '2026-12-31'], ['2026-12', '2027-02-01'], ['2027-01', '2027-03-01'], ['2027-02', '2027-03-31'],
  ['2027-03', '2027-04-30'], ['2027-04', '2027-05-31'], ['2027-05', '2027-06-30'], ['2027-06', '2027-08-02'],
  ['2027-07', '2027-08-31'], ['2027-08', '2027-09-30'], ['2027-09', '2027-11-02'], ['2027-10', '2027-11-30'],
]

/** El 4.º trimestre del 303 y del 130 vence el 30 de enero; en 2027 cae en sábado y pasa al 1 de febrero. */
const quarterly = (code: string, title: string, lateJanuary = false): Row[] =>
  QUARTERS.map(([period, due]) => [code, title, 'AEAT', 'STATE', 'QUARTERLY', period,
    lateJanuary && period.endsWith('Q4') ? '2027-02-01' : due])

const yearly = (code: string, title: string, period: string, due: string, authority = 'AEAT'): Row =>
  [code, title, authority, 'STATE', 'YEARLY', period, due]

const ongoing = (code: string, title: string, authority: string, scope: Scope): Row =>
  [code, title, authority, scope, 'CONTINUOUS', 'ONGOING', null]

const expiry = (code: string, title: string, authority: string, scope: Scope, due: string | null): Row =>
  [code, title, authority, scope, 'ON_EXPIRY', 'DOCUMENTO', due]

interface FiscalProfile { company: boolean; employees: boolean; rented: boolean; vat: boolean }

/** Obligaciones comunes que salen del pack COMMON-ES según el perfil. */
function commonRows(p: FiscalProfile): Row[] {
  const rows: Row[] = []
  if (p.vat) rows.push(...quarterly('AEAT_303', 'IVA trimestral (modelo 303)', true), yearly('AEAT_390', 'Resumen anual de IVA (modelo 390)', '2026', '2027-02-01'))
  if (!p.company) rows.push(...quarterly('AEAT_130', 'Pago fraccionado de IRPF (modelo 130)', true))
  if (p.employees) {
    rows.push(...quarterly('AEAT_111', 'Retenciones de trabajadores y profesionales (modelo 111)'))
    rows.push(yearly('AEAT_190', 'Resumen anual de retenciones (modelo 190)', '2026', '2027-02-01'))
    rows.push(...SOCIAL_SECURITY.map(([period, due]): Row => ['TGSS_SEGUROS_SOCIALES', 'Cotizaciones a la Seguridad Social de la plantilla', 'TGSS', 'STATE', 'MONTHLY', period, due]))
    rows.push(ongoing('LAB_REGISTRO_JORNADA', 'Registro diario de jornada de la plantilla', 'INSPECCION_TRABAJO', 'STATE'))
    rows.push(ongoing('PRL_EVALUACION_RIESGOS', 'Evaluación de riesgos laborales y plan de prevención', 'INSPECCION_TRABAJO', 'STATE'))
  }
  if (p.rented) rows.push(...quarterly('AEAT_115', 'Retenciones del alquiler del local (modelo 115)'), yearly('AEAT_180', 'Resumen anual de retenciones del alquiler (modelo 180)', '2026', '2027-02-01'))
  if (p.company) {
    rows.push(yearly('AEAT_202', 'Pago fraccionado del Impuesto sobre Sociedades (modelo 202)', '2026-12', '2026-12-21'))
    rows.push(yearly('AEAT_202', 'Pago fraccionado del Impuesto sobre Sociedades (modelo 202)', '2027-04', '2027-04-20'))
    rows.push(yearly('AEAT_202', 'Pago fraccionado del Impuesto sobre Sociedades (modelo 202)', '2027-10', '2027-10-20'))
    rows.push(yearly('AEAT_200', 'Impuesto sobre Sociedades (modelo 200)', '2026', '2027-07-26'))
    rows.push(yearly('RM_DEPOSITO_CUENTAS', 'Depósito de las cuentas anuales', '2026', '2027-07-30', 'REGISTRO_MERCANTIL'))
  }
  rows.push(ongoing('RGPD_REGISTRO_ACTIVIDADES', 'Registro de actividades de tratamiento de datos', 'AEPD', 'STATE'))
  return rows
}

/** Presentación ya hecha del periodo anterior: el motor real la conocerá por obligation_instance. */
const done = (code: string, title: string, period: string, due: string, on: string, periodicity: Periodicity = 'QUARTERLY'): Row =>
  [code, title, code.startsWith('TGSS') ? 'TGSS' : 'AEAT', 'STATE', periodicity, period, due, 'DONE', on]

const rowsByCompany: Record<string, Row[]> = {
  [TALLER]: [
    done('AEAT_303', 'IVA trimestral (modelo 303)', '2026-Q3', '2026-10-20', '2026-10-15'),
    done('TGSS_SEGUROS_SOCIALES', 'Cotizaciones a la Seguridad Social de la plantilla', '2026-10', '2026-11-30', '2026-11-25', 'MONTHLY'),
    ...commonRows({ company: true, employees: true, rented: true, vat: true }),
    expiry('TAL_EXTINTORES', 'Mantenimiento anual de extintores por empresa mantenedora', 'CONSEJERIA_INDUSTRIA', 'STATE', '2027-03-15'),
    expiry('CERT_DIGITAL_RENOVACION', 'Renovación del certificado digital', 'FNMT', 'INTERNAL', '2027-09-06'),
    ongoing('TAL_PRESUPUESTO_RESGUARDO', 'Presupuesto previo, resguardo de depósito y garantía de las reparaciones', 'CONSUMO', 'SECTOR'),
    ongoing('TAL_RESIDUOS_PELIGROSOS', 'Registro como productor y entrega a gestor autorizado de residuos peligrosos', 'CONSEJERIA_MEDIO_AMBIENTE', 'REGIONAL'),
    ongoing('TAL_HOJAS_RECLAMACIONES', 'Hojas de reclamaciones y cartel informativo a la vista', 'CONSUMO', 'REGIONAL'),
  ],
  [REFORMAS]: [
    done('AEAT_303', 'IVA trimestral (modelo 303)', '2026-Q3', '2026-10-20', '2026-10-19'),
    ...commonRows({ company: true, employees: true, rented: false, vat: true }),
    expiry('OBR_REA', 'Renovación de la inscripción en el Registro de Empresas Acreditadas (REA)', 'AUTORIDAD_LABORAL', 'REGIONAL', '2027-01-28'),
    expiry('CERT_DIGITAL_RENOVACION', 'Renovación del certificado digital', 'FNMT', 'INTERNAL', null),
    ongoing('OBR_LIBRO_SUBCONTRATACION', 'Libro de subcontratación en cada obra', 'AUTORIDAD_LABORAL', 'STATE'),
    ongoing('OBR_FORMACION_PRL', 'Formación específica en prevención del sector y Tarjeta Profesional de la Construcción', 'INSPECCION_TRABAJO', 'SECTOR'),
    ongoing('OBR_RESIDUOS_RCD', 'Plan y entrega de residuos de construcción y demolición a gestor autorizado', 'CONSEJERIA_MEDIO_AMBIENTE', 'REGIONAL'),
  ],
  [BAR]: [
    ['TGSS_SEGUROS_SOCIALES', 'Cotizaciones a la Seguridad Social de la plantilla', 'TGSS', 'STATE', 'MONTHLY', '2026-10', '2026-11-30', 'OVERDUE'],
    ...commonRows({ company: true, employees: true, rented: true, vat: true }),
    ['HOSTELERIA_MUNICIPAL_GAP', 'Licencias y tasas municipales sin cubrir en el municipio 41091', 'AYUNTAMIENTO', 'MUNICIPAL', 'CONTINUOUS', 'ONGOING', null, 'NOT_COVERED'],
    ongoing('HOS_APPCC', 'Plan APPCC y registros diarios de higiene', 'CONSEJERIA_SANIDAD', 'SECTOR'),
    ongoing('HOS_ALERGENOS', 'Información de alérgenos en carta', 'CONSEJERIA_SANIDAD', 'SECTOR'),
    ongoing('HOS_FORMACION_MANIPULADORES', 'Formación en higiene alimentaria de la plantilla', 'CONSEJERIA_SANIDAD', 'SECTOR'),
    ongoing('HOS_MUSICA_LICENCIA', 'Licencia de comunicación pública de música', 'ENTIDADES_GESTION', 'SECTOR'),
  ],
  [CLINIC]: [
    done('AEAT_130', 'Pago fraccionado de IRPF (modelo 130)', '2026-Q3', '2026-10-20', '2026-10-16'),
    done('AEAT_111', 'Retenciones de trabajadores y profesionales (modelo 111)', '2026-Q3', '2026-10-20', '2026-10-14'),
    ...commonRows({ company: false, employees: true, rented: true, vat: false }),
    expiry('SAN_SEGURO_RC', 'Seguro de responsabilidad civil profesional', 'COLEGIO_PROFESIONAL', 'SECTOR', '2027-01-11'),
    expiry('CERT_DIGITAL_RENOVACION', 'Renovación del certificado digital', 'FNMT', 'INTERNAL', '2027-02-15'),
    expiry('SAN_AUTORIZACION_FUNCIONAMIENTO', 'Renovación de la autorización sanitaria de funcionamiento', 'CONSEJERIA_SANIDAD', 'REGIONAL', '2029-03-01'),
    expiry('SAN_RX_CONTROL_CALIDAD', 'Control de calidad periódico del equipo de rayos X', 'CSN', 'STATE', null),
    ongoing('SAN_RGPD_DATOS_SALUD', 'Evaluación de impacto y medidas reforzadas para datos de salud', 'AEPD', 'STATE'),
    ongoing('SAN_HISTORIAS_CLINICAS', 'Custodia de historias clínicas (mínimo 5 años desde el alta)', 'CONSEJERIA_SANIDAD', 'STATE'),
    ongoing('SAN_RESIDUOS_SANITARIOS', 'Contrato con gestor autorizado y documentos de control de residuos sanitarios', 'CONSEJERIA_MEDIO_AMBIENTE', 'REGIONAL'),
    ongoing('SAN_COLEGIACION', 'Colegiación en vigor de los profesionales sanitarios', 'COLEGIO_PROFESIONAL', 'SECTOR'),
  ],
}

/** Presentaciones en preparación, para que el panel tenga estados distintos. */
const IN_PROGRESS: Record<string, string> = { [REFORMAS]: 'TGSS_SEGUROS_SOCIALES|2026-11', [CLINIC]: 'TGSS_SEGUROS_SOCIALES|2026-11' }

function toObligation(companyId: string, row: Row): Obligation {
  const [ruleCode, title, authority, scope, periodicity, periodKey, dueDate, status, doneOn] = row
  const inProgress = IN_PROGRESS[companyId] === `${ruleCode}|${periodKey}`
  return {
    companyId, ruleCode, title, authority, scope, periodicity, periodKey, dueDate, doneOn,
    windowFrom: null,
    status: status ?? (inProgress ? 'IN_PROGRESS' : 'PENDING'),
    legalRef: null,
  }
}

export const obligationsByCompany: Record<string, Obligation[]> = Object.fromEntries(
  Object.entries(rowsByCompany).map(([id, rows]) => [id, rows.map((row) => toObligation(id, row))]),
)

/** Sectores cargados (reflejan sector-packs/*.yaml). */
export const sectorPacks = [
  { code: 'COMMON-ES', name: 'Obligaciones comunes (España)', version: '0.1.0', rules: 16, extendsCommon: false },
  { code: 'TALLER-AUTOMOCION', name: 'Talleres de automoción', version: '0.1.0', rules: 5, extendsCommon: true },
  { code: 'REFORMAS-CONSTRUCCION', name: 'Reformas y construcción', version: '0.1.0', rules: 4, extendsCommon: true },
  { code: 'HOSTELERIA', name: 'Hostelería', version: '0.1.0', rules: 6, extendsCommon: true },
  { code: 'SANIDAD-CLINICAS', name: 'Clínicas sanitarias', version: '0.1.0', rules: 8, extendsCommon: true },
]

// ---------- Obligaciones propias del cliente (en memoria, solo para la demo) ----------

interface CustomEntry extends CustomObligationInput {
  code: string
}

const customByCompany: Record<string, CustomEntry[]> = {
  [TALLER]: [
    { code: 'PROPIA_DEMO01', title: 'Revisión anual del compresor del taller', notes: 'Llamar a Compresores Levante', firstDate: '2027-02-10', repeat: 'YEARLY' },
    { code: 'PROPIA_DEMO02', title: 'Seguro de responsabilidad civil del taller', notes: 'Póliza en Mapfre, oficina de Ruzafa', firstDate: '2027-03-31', repeat: 'ONCE', document: true },
  ],
}

const MONTHS_BY_REPEAT: Record<Repeat, number> = { ONCE: 0, MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 }
const PERIODICITY_BY_REPEAT: Record<Repeat, Periodicity> = { ONCE: 'YEARLY', MONTHLY: 'MONTHLY', QUARTERLY: 'QUARTERLY', YEARLY: 'YEARLY' }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Fechas de una obligación propia en los próximos 12 meses, como las calcula el motor. */
function datesOf(entry: CustomEntry): string[] {
  const [y, m, d] = entry.firstDate.split('-').map(Number)
  const step = MONTHS_BY_REPEAT[entry.repeat]
  const end = new Date(2027, 11, 17)
  const dates: string[] = []
  for (let i = 0; i < 60; i++) {
    const month = new Date(y, m - 1 + i * step, 1)
    const day = new Date(month.getFullYear(), month.getMonth(), Math.min(d, new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()))
    if (day > end || (step === 0 && i > 0)) break
    if (iso(day) >= DEMO_TODAY) dates.push(iso(day))
  }
  return dates
}

function customObligations(companyId: string): Obligation[] {
  return (customByCompany[companyId] ?? []).flatMap((entry) => datesOf(entry).map((due) => ({
    companyId, ruleCode: entry.code, title: entry.title, authority: entry.document ? 'DOCUMENTO' : 'PROPIA', scope: 'INTERNAL' as Scope,
    periodicity: PERIODICITY_BY_REPEAT[entry.repeat], periodKey: due, windowFrom: null, dueDate: due,
    status: 'PENDING' as ObligationStatus, legalRef: null, custom: true, notes: entry.notes || null,
  })))
}

export function obligationsFor(companyId: string): Obligation[] {
  return [...(obligationsByCompany[companyId] ?? []), ...customObligations(companyId)]
}

export function addCustom(companyId: string, input: CustomObligationInput): void {
  const code = 'PROPIA_' + Math.random().toString(16).slice(2, 10).toUpperCase()
  customByCompany[companyId] = [...(customByCompany[companyId] ?? []), { ...input, code }]
}

export function removeCustom(companyId: string, code: string): void {
  customByCompany[companyId] = (customByCompany[companyId] ?? []).filter((e) => e.code !== code)
}
