// Doce meses en rejilla, cada uno con sus plazos por día. Lo usan el calendario del cliente y el de la administración.
import type { Obligation } from '../api/types'
import { authorityLabel, fmt, isDated, ownLabel, parseDay, today } from '../lib/format'

/** whoLabel: texto bajo cada plazo; por defecto, ante quién se presenta. */
export function YearGrid({ obligations, whoLabel }: { obligations: Obligation[]; whoLabel?: (o: Obligation) => string }) {
  const start = today()
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
  const dated = obligations
    .filter((o) => o.dueDate && (isDated(o) || o.periodicity === 'ON_EXPIRY'))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
  const label = whoLabel ?? ((o: Obligation) => (o.custom ? ownLabel(o) : authorityLabel(o.authority)))

  return (
    <div className="year">
      {months.map((month) => {
        const items = dated.filter((o) => o.dueDate!.startsWith(month))
        return (
          <section key={month} className={`year__month ${items.length === 0 ? 'is-quiet' : ''}`}>
            <h2>{fmt.monthYear(month + '-01')}</h2>
            {items.length === 0 ? (
              <p className="year__empty">Sin plazos</p>
            ) : (
              <ul>
                {items.map((o) => (
                  <li key={o.companyId + o.ruleCode + o.periodKey} className={`${o.status === 'DONE' ? 'is-done' : ''} ${o.custom ? 'is-own' : ''}`}>
                    <span className="year__day">{parseDay(o.dueDate!).getDate()}</span>
                    <span className="year__what">
                      {o.title}
                      <small>{label(o)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
