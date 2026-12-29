import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Sidebar } from './components/Sidebar'
import { InkFilter } from './components/Stamp'
import { AdminCalendarPage } from './pages/admin/AdminCalendarPage'
import { ClientDetailPage } from './pages/admin/ClientDetailPage'
import { ClientsPage } from './pages/admin/ClientsPage'
import { SectorsPage } from './pages/admin/SectorsPage'
import { CalendarPage } from './pages/CalendarPage'
import { CompanyPage } from './pages/CompanyPage'
import { Dashboard } from './pages/Dashboard'
import { DocumentsPage } from './pages/DocumentsPage'
import { InspectionPage } from './pages/InspectionPage'
import { ObligationsPage } from './pages/ObligationsPage'
import { AppProvider, useApp } from './state/AppContext'

// Solo existe en la demo; en producción el login lo pinta Keycloak.
const LoginPage = import.meta.env.VITE_USE_MOCKS !== 'false'
  ? lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
  : null

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <InkFilter />
        <Shell />
      </BrowserRouter>
    </AppProvider>
  )
}

function Shell() {
  const { user, loading, error, isAdmin, company } = useApp()
  if (loading) return <p className="boot">Cargando tus obligaciones…</p>
  if (!user && LoginPage) return <Suspense fallback={null}><LoginPage /></Suspense>
  if (!user) return <p className="boot">No hemos podido iniciar sesión: {error}</p>

  // Las páginas de empresa necesitan una abierta. Un cliente espera a que cargue la suya (también al recargar
  // una página interna); un administrador sin cliente abierto vuelve a su cartera.
  const waiting = <p className="boot">Cargando tu empresa…</p>
  const companyPage = (page: React.ReactElement) => (company ? page : isAdmin ? <Navigate to="/admin" replace /> : waiting)
  const adminPage = (page: React.ReactElement) => (isAdmin ? page : <Navigate to="/" replace />)

  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        {error && <p className="banner">No se han podido actualizar los datos: {error}</p>}
        {isAdmin && company && <p className="viewing">Estás viendo el panel de <strong>{company.legalName}</strong> como administración.</p>}
        <Routes>
          <Route path="/" element={companyPage(<Dashboard />)} />
          <Route path="/calendario" element={companyPage(<CalendarPage />)} />
          <Route path="/obligaciones" element={companyPage(<ObligationsPage />)} />
          <Route path="/documentos" element={companyPage(<DocumentsPage />)} />
          <Route path="/inspeccion" element={companyPage(<InspectionPage />)} />
          <Route path="/empresa" element={companyPage(<CompanyPage />)} />
          <Route path="/admin" element={adminPage(<ClientsPage />)} />
          <Route path="/admin/clientes/:id" element={adminPage(<ClientDetailPage />)} />
          <Route path="/admin/calendario" element={adminPage(<AdminCalendarPage />)} />
          <Route path="/admin/sectores" element={adminPage(<SectorsPage />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
