// Contratos de la API. Reflejan los records de Java de company-service y compliance-service.

export type Scope = 'STATE' | 'REGIONAL' | 'MUNICIPAL' | 'SECTOR' | 'INTERNAL'
export type Periodicity = 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_OFF' | 'CONTINUOUS' | 'ON_EXPIRY'
export type ObligationStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'OVERDUE' | 'NOT_COVERED' | 'DISMISSED'

export interface Obligation {
  companyId: string
  ruleCode: string
  title: string
  authority: string
  scope: Scope
  periodicity: Periodicity
  periodKey: string
  windowFrom: string | null
  dueDate: string | null
  status: ObligationStatus
  legalRef: string | null
  /** Fecha en que se presentó (solo en DONE). Llegará de obligation_instance. */
  doneOn?: string
  /** La ha añadido el propio cliente: la puede borrar. */
  custom?: boolean
  notes?: string | null
}

export type Repeat = 'ONCE' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY'

/** Formulario de "Añadir al calendario". */
export interface CustomObligationInput {
  title: string
  notes: string
  firstDate: string
  repeat: Repeat
  /** Documento que caduca: sale en "Documentos y caducidades". */
  document?: boolean
}

export interface CompanyProfile {
  legalForm: 'AUTONOMO' | 'SL' | 'SA' | 'COOPERATIVA' | 'CB' | 'OTRA'
  sectorPack: string
  cnae: string | null
  regionCode: string
  municipalityCode: string
  employees: number
  attributes: Record<string, unknown>
}

/** Tarifa que paga el cliente (solo la ve la administración). Valores de prueba. */
export interface Billing {
  plan: string
  monthlyFee: number
  status: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'
  clientSince: string | null
}

export interface Company {
  id: string
  taxId: string
  legalName: string
  profile: CompanyProfile
  /** Solo en las respuestas de administración. */
  tenantId?: string
  billing?: Billing
}

/** Atributo que pide un sector pack (sale del bloque "attributes" del YAML). */
export interface SectorAttribute {
  key: string
  type: 'boolean' | 'integer'
  label: string
}
