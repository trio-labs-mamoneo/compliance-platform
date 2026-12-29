// Formato de fechas y textos en español. Todo lo que el usuario lee sobre una obligación pasa por aquí.
import type { Obligation, Scope } from '../api/types'
import { DEMO_TODAY, USE_MOCKS } from '../api/mode'

const MS_PER_DAY = 86_400_000

/** "Hoy" de la app. En modo demo es fijo para que los datos de ejemplo tengan sentido. */
export function today(): Date {
  return parseDay(USE_MOCKS ? DEMO_TODAY : new Date().toISOString().slice(0, 10))
}

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Fecha en formato AAAA-MM-DD, el que usan la API y los campos de fecha. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function daysUntil(iso: string): number {
  return Math.round((parseDay(iso).getTime() - today().getTime()) / MS_PER_DAY)
}

const dayMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' })
const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const shortMonth = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const monthYear = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })

export const fmt = {
  dayMonth: (iso: string) => dayMonth.format(parseDay(iso)),
  longDate: (date: Date) => longDate.format(date),
  shortMonth: (iso: string) => shortMonth.format(parseDay(iso)).replace('.', ''),
  monthYear: (iso: string) => monthYear.format(parseDay(iso)),
  weekday: (iso: string) => weekday.format(parseDay(iso)).replace('.', ''),
  full: (iso: string) => parseDay(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  day: (iso: string) => String(parseDay(iso).getDate()),
}

/** Texto relativo del plazo, en el tono de alguien que te avisa, no de un sistema. */
export function dueLabel(iso: string): string {
  const days = daysUntil(iso)
  if (days < 0) return days === -1 ? 'Venció ayer' : `Venció hace ${-days} días`
  if (days === 0) return 'Vence hoy'
  if (days === 1) return 'Vence mañana'
  if (days < 30) return `Quedan ${days} días`
  return `Vence el ${fmt.dayMonth(iso)}`
}

/** Periodo declarado en lenguaje normal: "2026-Q4" → "4.º trimestre de 2026". */
export function periodLabel(o: Obligation): string {
  const quarter = /^(\d{4})-Q(\d)$/.exec(o.periodKey)
  if (quarter) return `${quarter[2]}.º trimestre de ${quarter[1]}`
  if (/^\d{4}-\d{2}$/.test(o.periodKey) && o.periodicity === 'MONTHLY') return `Mes de ${fmt.monthYear(o.periodKey + '-01')}`
  if (/^\d{4}$/.test(o.periodKey)) return `Ejercicio ${o.periodKey}`
  return ''
}

const AUTHORITIES: Record<string, string> = {
  AEAT: 'Agencia Tributaria',
  TGSS: 'Seguridad Social',
  REGISTRO_MERCANTIL: 'Registro Mercantil',
  INSPECCION_TRABAJO: 'Inspección de Trabajo',
  AEPD: 'Protección de Datos',
  FNMT: 'FNMT',
  CSN: 'Consejo de Seguridad Nuclear',
  CONSEJERIA_SANIDAD: 'Consejería de Sanidad',
  CONSEJERIA_MEDIO_AMBIENTE: 'Consejería de Medio Ambiente',
  COLEGIO_PROFESIONAL: 'Colegio profesional',
  CONSUMO: 'Consumo',
  AYUNTAMIENTO: 'Ayuntamiento',
  AYUNTAMIENTO_MADRID: 'Ayuntamiento de Madrid',
  ENTIDADES_GESTION: 'SGAE y entidades de gestión',
  CONSEJERIA_INDUSTRIA: 'Consejería de Industria',
  AUTORIDAD_LABORAL: 'Autoridad laboral',
  AIPI: 'Autoridad de Protección del Informante',
}

export const authorityLabel = (code: string) => AUTHORITIES[code] ?? code

/** Documento que ha añadido el propio cliente. */
export const isOwnDocument = (o: Obligation) => !!o.custom && o.authority === 'DOCUMENTO'
/** Texto para lo que ha añadido el cliente: documento o tarea. */
export const ownLabel = (o: Obligation) => (isOwnDocument(o) ? 'Documento tuyo' : 'Añadida por ti')

export const SCOPE_LABEL: Record<Scope, string> = {
  STATE: 'Estatal',
  REGIONAL: 'Autonómica',
  MUNICIPAL: 'Municipal',
  SECTOR: 'Del sector',
  INTERNAL: 'Interna',
}

export const isDated = (o: Obligation) => o.dueDate !== null && o.periodicity !== 'ON_EXPIRY'
export const isExpiry = (o: Obligation) => o.periodicity === 'ON_EXPIRY'
export const isOngoing = (o: Obligation) => o.periodicity === 'CONTINUOUS' && o.status !== 'NOT_COVERED'

/** Nombre legible de cada sector pack. */
export const SECTOR_LABEL: Record<string, string> = {
  'TALLER-AUTOMOCION': 'Taller de automoción',
  'REFORMAS-CONSTRUCCION': 'Reformas y construcción',
  HOSTELERIA: 'Hostelería',
  'SANIDAD-CLINICAS': 'Clínica sanitaria',
}
export const sectorLabel = (code: string) => SECTOR_LABEL[code] ?? code
