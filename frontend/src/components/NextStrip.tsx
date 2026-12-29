// "Lo próximo": los siguientes plazos como hojas de taco arrancables, de izquierda a derecha.
import type { Obligation } from '../api/types'
import { TrackButton } from './TrackButton'
import { authorityLabel, daysUntil, dueLabel, fmt, ownLabel } from '../lib/format'

const tone = (o: Obligation) => {
  const days = daysUntil(o.dueDate!)
  if (days < 0 || o.status === 'OVERDUE') return 'is-overdue'
  if (o.custom) return 'is-own'
  return days <= 15 ? 'is-soon' : ''
}

export function NextStrip({ items }: { items: Obligation[] }) {
  if (items.length === 0) return null
  return (
    <section className="strip" aria-label="Lo próximo">
      {items.map((o) => (
        <article key={o.ruleCode + o.periodKey} className={`strip__leaf ${tone(o)}`}>
          <span className="strip__weekday">{fmt.weekday(o.dueDate!)}</span>
          <span className="perforation" aria-hidden="true" />
          <span className="strip__date">
            <span className="strip__day">{fmt.day(o.dueDate!)}</span>
            <span className="strip__month">{fmt.shortMonth(o.dueDate!)}</span>
          </span>
          <span className="strip__body">
            <span className="strip__title">{o.title}</span>
            <span className="strip__who">{o.custom ? ownLabel(o) : authorityLabel(o.authority)}</span>
            <span className="strip__when">{o.status === 'IN_PROGRESS' ? 'En preparación' : dueLabel(o.dueDate!)}</span>
            <TrackButton o={o} />
          </span>
        </article>
      ))}
    </section>
  )
}
