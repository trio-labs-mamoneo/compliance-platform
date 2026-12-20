// Ficha de un cliente para la administración: lo que paga, su perfil y su calendario del próximo año.
// Desde aquí se abre su panel tal y como lo ve él.
import { Link, useNavigate, useParams } from 'react-router-dom'
import { YearGrid } from '../../components/YearGrid'
import { BILLING_STATUS, money, planLabel } from '../../lib/billing'
import { authorityLabel, daysUntil, parseDay, sectorLabel } from '../../lib/format'
import { useApp } from '../../state/AppContext'
import { summarize } from './ClientsPage'

const LEGAL_FORM: Record<string, string> = {
  AUTONOMO: 'Autónomo', SL: 'Sociedad limitada', SA: 'Sociedad anónima', COOPERATIVA: 'Cooperativa', CB: 'Comunidad de bienes', OTRA: 'Otra',
}

export function ClientDetailPage() {
  const { id } = useParams()
  const { companies, portfolio, openCompany } = useApp()
  const navigate = useNavigate()
  const company = companies.find((c) => c.id === id)
  if (!company) return <p className="boot">Cargando el cliente…</p>

  const obligations = portfolio[company.id] ?? []
  const s = summarize(company, obligations)
  const bill = company.billing
  const own = obligations.filter((o) => o.custom).length
  const openPanel = () => {
    openCompany(company.id)
    navigate('/')
  }

  return (
    <div className="page">
      <Link to="/admin" className="crumb">Clientes</Link>
      <header className="hero">
        <p className="hero__hello">{sectorLabel(company.profile.sectorPack)} · NIF {company.taxId}</p>
        <h1 className="hero__title">{company.legalName}</h1>
        <button className="button" onClick={openPanel}>Abrir su panel</button>
      </header>

      <div className="ledger">
        <section className="ledger__col">
          <h2>Tarifa</h2>
          {bill ? (
            <dl>
              <dt>Plan</dt><dd>{planLabel(bill.plan)}</dd>
              <dt>Cuota</dt><dd><strong>{money(bill.monthlyFee)}</strong> al mes</dd>
              <dt>Estado</dt><dd><span className={`pill ${BILLING_STATUS[bill.status].pill}`}>{BILLING_STATUS[bill.status].label}</span></dd>
              <dt>Cliente desde</dt><dd>{bill.clientSince ? parseDay(bill.clientSince).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</dd>
            </dl>
          ) : <p className="year__empty">Sin tarifa asignada.</p>}
          <p className="facts__note">Tarifa de prueba: no es un precio definitivo.</p>
        </section>

        <section className="ledger__col">
          <h2>Empresa</h2>
          <dl>
            <dt>Forma</dt><dd>{LEGAL_FORM[company.profile.legalForm] ?? company.profile.legalForm}</dd>
            <dt>Plantilla</dt><dd>{company.profile.employees} {company.profile.employees === 1 ? 'persona' : 'personas'}</dd>
            <dt>Municipio</dt><dd>{company.profile.municipalityCode} ({company.profile.regionCode})</dd>
          </dl>
        </section>

        <section className="ledger__col">
          <h2>Situación</h2>
          <dl>
            <dt>Vencidos</dt><dd className={s.overdue > 0 ? 'is-red' : ''}>{s.overdue}</dd>
            <dt>En 30 días</dt><dd>{s.soon}</dd>
            <dt>Próximo</dt><dd>{s.next?.dueDate ? `En ${daysUntil(s.next.dueDate)} días` : '—'}</dd>
            <dt>Propias</dt><dd>{own}</dd>
          </dl>
        </section>
      </div>

      <section className="block">
        <div className="block__head"><h2>Su calendario</h2></div>
        <YearGrid obligations={obligations} whoLabel={(o) => (o.custom ? 'Añadida por el cliente' : authorityLabel(o.authority))} />
      </section>
    </div>
  )
}
