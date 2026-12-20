// Administración (solo platform-admin): cartera de todos los clientes de la plataforma.
// Responde a "¿qué cliente necesita algo antes?" y "¿cuánto nos entra al mes?" sin entrar en cada uno.
import { Link } from 'react-router-dom'
import type { Company, Obligation } from '../../api/types'
import { DateLeaf } from '../../components/DateLeaf'
import { BILLING_STATUS, money, monthlyRevenue, planLabel } from '../../lib/billing'
import { daysUntil, sectorLabel } from '../../lib/format'
import { useApp } from '../../state/AppContext'

interface Summary {
  company: Company
  overdue: number
  soon: number
  gaps: number
  next: Obligation | undefined
}

export function summarize(company: Company, obligations: Obligation[]): Summary {
  const open = obligations
    .filter((o) => o.status !== 'DONE' && o.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
  return {
    company,
    overdue: open.filter((o) => o.status === 'OVERDUE' || daysUntil(o.dueDate!) < 0).length,
    soon: open.filter((o) => daysUntil(o.dueDate!) >= 0 && daysUntil(o.dueDate!) <= 30).length,
    gaps: obligations.filter((o) => o.status === 'NOT_COVERED').length,
    next: open.find((o) => daysUntil(o.dueDate!) >= 0),
  }
}

/** Colores de los distintivos de cliente: tonos suaves con texto oscuro del mismo color. */
const BADGE = [
  { background: '#e4e0f6', color: '#3b2b8c' },
  { background: '#dce8f2', color: '#1e4e79' },
  { background: '#fbe9d6', color: '#8a4306' },
  { background: '#ddefe3', color: '#1f6b3e' },
]

/** "Talleres Hermanos Ruiz SL" → "TH". */
const initials = (name: string) =>
  name.replace(/\b(SL|SA|SLU|CB)\b/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

export function ClientsPage() {
  const { companies, portfolio } = useApp()
  const summaries = companies.map((c) => summarize(c, portfolio[c.id] ?? []))
  const needAttention = summaries.filter((s) => s.overdue > 0 || s.gaps > 0).length
  const sectors = new Set(companies.map((c) => c.profile.sectorPack)).size
  const revenue = monthlyRevenue(companies.map((c) => c.billing))
  const overdueTotal = summaries.reduce((n, s) => n + s.overdue, 0)
  const trials = companies.filter((c) => c.billing?.status === 'TRIAL').length

  return (
    <div className="page">
      <header className="hero">
        <p className="hero__hello">Clientes · {companies.length} empresas de {sectors} sectores distintos.</p>
        <h1 className="hero__title">
          {needAttention === 0 ? 'Todos los clientes están al día.' : needAttention === 1 ? 'Un cliente necesita atención.' : `${needAttention} clientes necesitan atención.`}
        </h1>
      </header>

      <section className="cards" aria-label="Resumen">
        <div className="card card--night">
          <span className="card__label">Ingresos al mes</span>
          <span className="card__n">{money(revenue)}</span>
          <span className="card__note">De los clientes que pagan. Tarifas de prueba, no definitivas.</span>
        </div>
        <div className="card">
          <span className="card__label">En prueba</span>
          <span className="card__n">{trials}</span>
          <span className="card__note">{trials === 1 ? 'cliente' : 'clientes'} sin pagar todavía</span>
        </div>
        <div className="card">
          <span className="card__label">Plazos de clientes en 30 días</span>
          <span className="card__n">{summaries.reduce((n, s) => n + s.soon, 0)}</span>
          <span className="card__note">{overdueTotal === 0 ? 'Ninguno vencido' : overdueTotal === 1 ? '1 vencido sin presentar' : `${overdueTotal} vencidos sin presentar`}</span>
        </div>
      </section>

      <ul className="portfolio">
        {summaries.map((s, i) => {
          const bill = s.company.billing
          return (
            <li key={s.company.id}>
              <Link className="portfolio__row" to={`/admin/clientes/${s.company.id}`}>
                <span className="badge" style={BADGE[i % BADGE.length]} aria-hidden="true">{initials(s.company.legalName)}</span>
                <span className="portfolio__who">
                  <span className="portfolio__name">{s.company.legalName}</span>
                  <span className="portfolio__sector">{sectorLabel(s.company.profile.sectorPack)}</span>
                </span>
                <span className="portfolio__next">
                  {s.next?.dueDate && <DateLeaf iso={s.next.dueDate} />}
                  <span>{s.next ? s.next.title : 'Sin plazos próximos'}</span>
                </span>
                <span className="portfolio__fee">
                  {bill ? <><strong>{money(bill.monthlyFee)}</strong>/mes · {planLabel(bill.plan)}</> : 'Sin tarifa'}
                </span>
                <span className="portfolio__state">
                  {bill && <span className={`pill ${BILLING_STATUS[bill.status].pill}`}>{BILLING_STATUS[bill.status].label}</span>}
                  {s.overdue > 0 && <span className="pill pill--gap">{s.overdue === 1 ? '1 vencido' : `${s.overdue} vencidos`}</span>}
                  {s.gaps > 0 && <span className="pill pill--progress">Municipio sin cubrir</span>}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
