// Estado global: sesión, empresa activa y sus obligaciones.
// Un cliente solo tiene su empresa. El equipo de la plataforma (platform-admin) ve la cartera de todos
// los clientes y puede abrir el panel de cualquiera.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { listCompanies, listObligations } from '../api/client'
import type { DemoAccount } from '../api/mocks'
import { USE_MOCKS } from '../api/mode'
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
  signInDemo: (email: string, password: string) => Promise<boolean>
  signOut: () => void
  openCompany: (id: string | null) => void
  refresh: () => void
}

const AppContext = createContext<AppState | null>(null)
/** Cuentas de la demo: se cargan aparte para que no viajen en la versión de producción. */
const demoSession = () =>
  import.meta.env.VITE_USE_MOCKS !== 'false' ? import('../api/demoSession') : Promise.reject(new Error('Sin demo'))

export function AppProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<DemoAccount | SessionUser | null>(null)
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [portfolio, setPortfolio] = useState<Record<string, Obligation[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const isAdmin = isPlatformAdmin(account)

  // Con backend real, el login lo hace Keycloak antes de pintar nada.
  useEffect(() => {
    const session: Promise<SessionUser | null> = USE_MOCKS ? demoSession().then((demo) => demo.restore()) : keycloakLogin()
    session.then(setAccount).catch((e) => setError((e as Error).message)).finally(() => setLoading(false))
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

  async function signInDemo(email: string, password: string): Promise<boolean> {
    if (!USE_MOCKS) return false
    const found = (await demoSession()).signIn(email, password)
    if (found) setAccount(found)
    return found !== null
  }

  function signOut() {
    if (!USE_MOCKS) return keycloakLogout()
    demoSession().then((demo) => demo.clear())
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
