// Navegación lateral según el rol.
// Cliente: su empresa (sin selector) y sus secciones. Administración: clientes y sectores, y el panel
// del cliente que tenga abierto.
import { NavLink, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { Logo } from './Logo'

const CLIENT_LINKS = [
  { to: '/', label: 'Panel' },
  { to: '/calendario', label: 'Calendario' },
  { to: '/obligaciones', label: 'Obligaciones' },
  { to: '/documentos', label: 'Documentos y caducidades' },
  { to: '/inspeccion', label: 'Carpeta de inspección' },
  { to: '/empresa', label: 'Datos de la empresa' },
]

const ADMIN_LINKS = [
  { to: '/admin', label: 'Clientes' },
  { to: '/admin/calendario', label: 'Calendario de clientes' },
  { to: '/admin/sectores', label: 'Sectores' },
]

const ROLE_LABEL: Record<string, string> = {
  'platform-admin': 'Administración de Aldía',
  'tenant-admin': 'Administradora de la empresa',
  'tenant-user': 'Usuario (solo consulta)',
  'partner-professional': 'Profesional asociado',
}

/** Iniciales para el avatar: "Lucía Ruiz" → "LR". */
const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

// Iconos en línea (trazo de 1,75 px) para no añadir una librería solo por dos dibujos.
const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 18l-6-6 6-6" />
  </svg>
)
const LogoutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" />
  </svg>
)

function Links({ links }: { links: { to: string; label: string }[] }) {
  return (
    <nav className="nav">
      {links.map((link) => (
        <NavLink key={link.to} to={link.to} end className={({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`}>
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Sidebar() {
  const { user, isAdmin, company, openCompany, signOut } = useApp()
  const navigate = useNavigate()

  const closeClient = () => {
    openCompany(null)
    navigate('/admin')
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        <span>Aldía</span>
        {isAdmin && <span className="brand__tag">ADMIN</span>}
      </div>

      {isAdmin && (
        <div className="nav-group">
          <p className="nav-group__label">Administración</p>
          <Links links={ADMIN_LINKS} />
        </div>
      )}

      {company && (
        <div className="nav-group">
          <p className="nav-group__label">{isAdmin ? 'Cliente abierto' : 'Tu empresa'}</p>
          <p className="company-name">{company.legalName}</p>
          <Links links={CLIENT_LINKS} />
          {isAdmin && (
            <button className="btn btn--back" onClick={closeClient}>
              <BackIcon />
              Volver a clientes
            </button>
          )}
        </div>
      )}

      <div className="sidebar__user">
        <div className="user">
          <span className="user__avatar" aria-hidden="true">{initials(user?.name ?? '')}</span>
          <span className="user__text">
            <span className="user__name">{user?.name}</span>
            <span className="user__role">{user?.roles.map((r) => ROLE_LABEL[r] ?? r).join(', ')}</span>
          </span>
        </div>
        <button className="btn btn--logout" onClick={signOut}>
          <LogoutIcon />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
