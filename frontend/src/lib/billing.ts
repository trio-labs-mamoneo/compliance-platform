// Textos de la tarifa de prueba (solo administración).
import type { Billing } from '../api/types'

export const BILLING_STATUS: Record<Billing['status'], { label: string; pill: string }> = {
  TRIAL: { label: 'En prueba', pill: 'pill--progress' },
  ACTIVE: { label: 'Al corriente', pill: 'pill--ok' },
  PAST_DUE: { label: 'Pago pendiente', pill: 'pill--gap' },
  CANCELLED: { label: 'Baja', pill: 'pill--muted' },
}

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const money = (n: number) => euros.format(n)

/** Plan en minúsculas con mayúscula inicial: PROFESIONAL → Profesional. */
export const planLabel = (plan: string) => plan.charAt(0) + plan.slice(1).toLowerCase()

/** Lo que entra cada mes: cuenta los clientes que pagan (al corriente o con pago pendiente), no los de prueba. */
export const monthlyRevenue = (bills: (Billing | undefined)[]) =>
  bills.filter((b) => b && (b.status === 'ACTIVE' || b.status === 'PAST_DUE')).reduce((sum, b) => sum + b!.monthlyFee, 0)
