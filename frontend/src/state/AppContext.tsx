// Estado global: sesión, empresa activa y sus obligaciones.
// Un cliente solo tiene su empresa. El equipo de la plataforma (platform-admin) ve la cartera de todos
// los clientes y puede abrir el panel de cualquiera.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { listCompanies, listObligations, USE_MOCKS } from '../api/client'
import { demoAccounts, type DemoAccount } from '../api/mocks'
import type { Company, Obligation } from '../api/types'
import { isPlatformAdmin, keycloakLogin, keycloakLogout, type SessionUser } from '../auth/keycloak'

interface AppState {
  user: SessionUser | null
  isAdmin: boolean
  /** Empresa cuyo panel se está viendo. Para un cliente, siempre la suya. */
  company: Company | null
  obligations: Obligation[]
  /** Solo administración: todos los clientes y sus obligaciones. */
  companies: Company[]
  portfolio: Record<string, Obligation[]>
  loading: boolean
  error: string | null
  signInDemo: (email: string, password: string) => boolean
  signOut: () => void
  openCompany: (id: string | null) => void
  refresh: () => void
}

const AppContext = createContext<AppState | null>(null)
const DEMO_SESSION_KEY = 'aldia-demo-session'

/** Recupera la sesión de la demo tras recargar. El almacenamiento puede no estar disponible (vista previa). */
function restoreDemoSession(): DemoAccount | null {
  try {
    const email = sessionStorage.getItem(DEMO_SESSION_KEY)
    return demoAccounts.find((a) => a.email === email) ?? null
  } catch {
    return null
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<DemoAccount | SessionUser | null>(USE_MOCKS ? restoreDemoSession() : null)
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [portfolio, setPortfolio] = useState<Record<string, Obligation[]>>({})
  const [loading, setLoading] = useState(!USE_MOCKS)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const isAdmin = isPlatformAdmin(account)

  // Con backend real, el login lo hace Keycloak antes de pintar nada.
  useEffect(() => {
    if (USE_MOCKS) return
    keycloakLogin().then(setAccount).catch((e) => setError((e as Error).message)).finally(() => setLoading(false))
  }, [])

  // Con sesión: empresas visibles. Un cliente entra directo a su empresa; la administración, a la cartera.
  useEffect(() => {
    if (!account) return
    async function load(user: SessionUser) {
      try {
        const admin = isPlatformAdmin(user)
        const list = await listCompanies(admin, (user as DemoAccount).companyId)
        setCompanies(list)
        setCompanyId(admin ? null : list[0]?.id ?? null)
        if (admin) {
          // Pendiente en el backend: un endpoint de resumen evitaría una llamada por cliente.
          const all: Record<string, Obligation[]> = {}
          for (const c of list) all[c.id] = await listObligations(c.id, true)
          setPortfolio(all)
        }
      } catch (e) {
        setError((e as Error).message)
      }
    }
    load(account)
  }, [account])

  // Obligaciones de la empresa abierta.
  useEffect(() => {
    if (!companyId) return
    async function load(id: string) {
      try {
        setObligations(await listObligations(id, isAdmin))
        setError(null)
      } catch (e) {
        setError((e as Error).message)
      }
    }
    load(companyId)
  }, [companyId, version, isAdmin])

  function signInDemo(email: string, password: string): boolean {
    const found = demoAccounts.find((a) => a.email === email.trim().toLowerCase() && a.password === password)
    if (!found) return false
    try { sessionStorage.setItem(DEMO_SESSION_KEY, found.email) } catch { /* sin almacenamiento: sesión solo en memoria */ }
    setAccount(found)
    return true
  }

  function signOut() {
    if (!USE_MOCKS) return keycloakLogout()
    try { sessionStorage.removeItem(DEMO_SESSION_KEY) } catch { /* nada que borrar */ }
    setAccount(null)
    setCompanies([])
    setCompanyId(null)
    setObligations([])
  }

  const value: AppState = {
    user: account,
    isAdmin,
    company: companies.find((c) => c.id === companyId) ?? null,
    obligations,
    companies,
    portfolio,
    loading,
    error,
    signInDemo,
    signOut,
    openCompany: setCompanyId,
    refresh: () => setVersion((v) => v + 1),
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>')
  return ctx
}
