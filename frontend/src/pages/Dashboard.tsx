// Panel: responde a "¿qué tengo que hacer y para cuándo?" sin que el usuario tenga que buscar.
import { Link } from 'react-router-dom'
import type { Obligation } from '../api/types'
import { AddToCalendar } from '../components/AddToCalendar'
import { NextStrip } from '../components/NextStrip'
import { ObligationRow } from '../components/ObligationRow'
import { TrackButton } from '../components/TrackButton'
import { daysUntil, fmt, isExpiry, isOngoing, today } from '../lib/format'
import { useApp } from '../state/AppContext'

const STRIP_SIZE = 5
const AGENDA_SIZE = 7

export function Dashboard() {
  const { user, isAdmin, company, obligations } = useApp()
  if (!company) return null

  const open = obligations
    .filter((o) => o.status !== 'DONE' && o.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
  const overdue = open.filter((o) => o.status === 'OVERDUE' || daysUntil(o.dueDate!) < 0)
  const next30 = open.filter((o) => daysUntil(o.dueDate!) >= 0 && daysUntil(o.dueDate!) <= 30)
  const gaps = obligations.filter((o) => o.status === 'NOT_COVERED')
  const missingDates = obligations.filter((o) => isExpiry(o) && !o.dueDate)
  const recentlyDone = obligations.filter((o) => o.status === 'DONE' && o.dueDate)
  const upcoming = open.filter((o) => daysUntil(o.dueDate!) >= 0 && !overdue.includes(o))
  // Los cinco primeros van en la tira de hojas; la agenda sigue a partir de ahí.
  const strip = upcoming.slice(0, STRIP_SIZE)
  const agenda = upcoming.slice(STRIP_SIZE, STRIP_SIZE + AGENDA_SIZE)

  return (
    <div className="page">
      <header className="hero">
        <p className="hero__hello">{isAdmin ? 'Vista de administración' : `Hola, ${user?.name.split(' ')[0]}`}. Hoy es {fmt.longDate(today())}.</p>
        <h1 className="hero__title">{headline(next30.length, overdue.length, isAdmin ? company.legalName : null)}</h1>
        <p className="hero__company">{company.legalName}</p>
      </header>

      {(overdue.length > 0 || gaps.length > 0) && (
        <section className="notice" aria-label="Necesita tu atención">
          {overdue.map((o) => (
            <p key={o.ruleCode + o.periodKey}>
              {isExpiry(o)
                ? <><strong>{o.title}</strong> caducó el {fmt.dayMonth(o.dueDate!)}. Renuévalo y <Link to="/documentos">actualiza la fecha</Link>.</>
                : <><strong>{o.title}</strong> venció el {fmt.dayMonth(o.dueDate!)}. Preséntalo cuanto antes para reducir el recargo.{' '}<TrackButton o={o} /></>}
            </p>
          ))}
          {gaps.map((o) => (
            <p key={o.ruleCode}>
              <strong>Aún no conocemos las ordenanzas de tu municipio.</strong> Tus licencias y tasas locales no aparecen en el calendario:
              revísalas con tu ayuntamiento o pídenos que lo añadamos.
            </p>
          ))}
        </section>
      )}

      <NextStrip items={strip} />

      <div className="split">
        <section className="block">
          <div className="block__head">
            <h2>Después</h2>
            <Link to="/calendario">Ver el año completo</Link>
          </div>
          <AddToCalendar />
          <MonthGroups items={agenda} />
        </section>

        <aside className="rail">
          <section className="block">
            <h2>Para no perder de vista</h2>
            <ul className="facts">
              <li><span className="facts__n">{next30.length}</span> {next30.length === 1 ? 'plazo' : 'plazos'} en 30 días</li>
              <li><span className="facts__n">{missingDates.length}</span> {missingDates.length === 1 ? 'documento' : 'documentos'} sin fecha de caducidad</li>
              <li><span className="facts__n">{obligations.filter(isOngoing).length}</span> obligaciones permanentes</li>
            </ul>
            {missingDates.length > 0 && <Link className="button" to="/documentos">Añadir fechas de caducidad</Link>}
          </section>

          {recentlyDone.length > 0 && (
            <section className="block">
              <h2>Presentado</h2>
              <ul className="list">{recentlyDone.map((o) => <ObligationRow key={o.ruleCode + o.periodKey} o={o} compact />)}</ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}

/** Titular del panel. En segunda persona para el cliente; en tercera cuando lo mira la administración. */
function headline(soon: number, overdue: number, companyName: string | null): string {
  const who = companyName ? `${companyName} tiene` : 'Tienes'
  if (overdue > 0) return overdue === 1 ? `${who} un plazo vencido.` : `${who} ${overdue} plazos vencidos.`
  if (soon === 0) return 'Nada vence en los próximos 30 días.'
  return soon === 1 ? `${who} un plazo en los próximos 30 días.` : `${who} ${soon} plazos en los próximos 30 días.`
}

/** Agrupa la agenda por mes: el encabezado del mes es la única división visual. */
function MonthGroups({ items }: { items: Obligation[] }) {
  const months = Map.groupBy(items, (o) => o.dueDate!.slice(0, 7))
  return (
    <>
      {[...months].map(([month, rows]) => (
        <div key={month} className="month">
          <h3 className="month__name">{fmt.monthYear(month + '-01')}</h3>
          <ul className="list">{rows.map((o) => <ObligationRow key={o.ruleCode + o.periodKey} o={o} />)}</ul>
        </div>
      ))}
    </>
  )
}
