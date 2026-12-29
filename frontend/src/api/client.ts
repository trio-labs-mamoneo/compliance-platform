// Cliente HTTP de la API. Con VITE_USE_MOCKS=true devuelve los datos de ejemplo y no llama al backend.
import { getToken } from '../auth/keycloak'
import { USE_MOCKS } from './mode'
import { sectorAttributes as attributesBySector } from './sectors'
import type { Company, CompanyProfile, CustomObligationInput, Obligation, SectorAttribute, TrackingInput } from './types'

/** Datos de ejemplo: se cargan solo en modo demo, para que no viajen en la versión de producción. */
const demo = () => (import.meta.env.VITE_USE_MOCKS !== 'false' ? import('./mocks') : Promise.reject(new Error('Sin datos de ejemplo')))

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken()
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init.headers },
  })
  if (response.status === 429) throw new Error('Has hecho demasiadas peticiones seguidas. Espera unos segundos y vuelve a probar.')
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new Error(problem.detail ?? `Error ${response.status} al llamar a ${path}`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

/** Empresas visibles para el usuario: la suya si es cliente; todas si es del equipo de la plataforma. */
export async function listCompanies(asPlatformAdmin: boolean, demoCompanyId?: string): Promise<Company[]> {
  if (USE_MOCKS) {
    const { companies } = await demo()
    return asPlatformAdmin ? companies : companies.filter((c) => c.id === demoCompanyId)
  }
  return request<Company[]>(asPlatformAdmin ? '/admin/companies' : '/companies')
}

/**
 * Obligaciones de una empresa. La administración usa su propia ruta, que no filtra por tenant.
 * Sin rango, el backend devuelve desde hace 90 días hasta dentro de 12 meses.
 */
export async function listObligations(companyId: string, asPlatformAdmin = false, range?: { from: string; to: string }): Promise<Obligation[]> {
  if (USE_MOCKS) return (await demo()).obligationsFor(companyId)
  const query = range ? `?${new URLSearchParams(range)}` : ''
  return request<Obligation[]>(`${asPlatformAdmin ? '/admin' : ''}/companies/${companyId}/obligations${query}`)
}

/** Anota en qué punto está una obligación o cuándo caduca un documento. */
export async function trackObligation(companyId: string, code: string, input: TrackingInput): Promise<void> {
  if (USE_MOCKS) return (await demo()).track(companyId, code, input)
  await request(`/companies/${companyId}/obligations/${encodeURIComponent(code)}/tracking`, { method: 'PUT', body: JSON.stringify(input) })
}

/** Añade una obligación propia al calendario del cliente. */
export async function addCustomObligation(companyId: string, input: CustomObligationInput): Promise<void> {
  if (USE_MOCKS) return (await demo()).addCustom(companyId, input)
  await request(`/companies/${companyId}/obligations/custom`, { method: 'POST', body: JSON.stringify(input) })
}

export async function removeCustomObligation(companyId: string, code: string): Promise<void> {
  if (USE_MOCKS) return (await demo()).removeCustom(companyId, code)
  await request(`/companies/${companyId}/obligations/custom/${encodeURIComponent(code)}`, { method: 'DELETE' })
}

export async function updateProfile(companyId: string, profile: CompanyProfile): Promise<Company> {
  if (USE_MOCKS) {
    const company = (await demo()).companies.find((c) => c.id === companyId)!
    company.profile = profile
    return company
  }
  return request<Company>(`/companies/${companyId}/profile`, { method: 'PUT', body: JSON.stringify(profile) })
}

/** Pendiente en el backend: endpoint con el esquema de atributos del sector pack. */
export async function sectorAttributes(sectorPack: string): Promise<SectorAttribute[]> {
  return attributesBySector[sectorPack] ?? []
}
