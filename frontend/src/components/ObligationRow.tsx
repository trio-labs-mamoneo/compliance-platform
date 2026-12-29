// Fila de obligación: fecha, qué hay que hacer y ante quién, y en qué punto está.
import { removeCustomObligation } from '../api/client'
import type { Obligation } from '../api/types'
import { canManageOwnObligations } from '../auth/keycloak'
import { useApp } from '../state/AppContext'
import { authorityLabel, dueLabel, isOngoing, ownLabel, periodLabel } from '../lib/format'
import { DateLeaf } from './DateLeaf'
import { Stamp } from './Stamp'
import { TrackButton } from './TrackButton'

/** compact: versión para columnas estrechas, sin hoja de fecha ni periodo. */
export function ObligationRow({ o, compact = false }: { o: Obligation; compact?: boolean }) {
  const done = o.status === 'DONE'
  const period = periodLabel(o)
  return (
    <li className={`row row--${o.status.toLowerCase()} ${compact ? 'row--compact' : ''}`}>
      {!compact && (o.dueDate ? <DateLeaf iso={o.dueDate} done={done} /> : <span className="leaf leaf--empty" aria-hidden="true" />)}
      <div className="row__body">
        <p className="row__title">{o.title}</p>
        <p className="row__meta">
          {o.custom ? <span className="tag-own">{ownLabel(o)}</span> : <span>{authorityLabel(o.authority)}</span>}
          {period && !compact && <span>{period}</span>}
          {o.legalRef && !compact && <span>{o.legalRef}</span>}
          {o.reference && !compact && <span>Justificante: {o.reference}</span>}
          {o.notes && !compact && <span className="row__notes">{o.notes}</span>}
        </p>
      </div>
      <div className="row__state">
        {done && o.doneOn ? <Stamp on={o.doneOn} word={isOngoing(o) ? 'En regla' : undefined} /> : <RowState o={o} />}
        {!compact && <TrackButton o={o} />}
        {o.custom && !compact && <RemoveOwn o={o} />}
      </div>
    </li>
  )
}

function RowState({ o }: { o: Obligation }) {
  if (o.status === 'IN_PROGRESS') return <span className="pill pill--progress">En preparación</span>
  if (o.status === 'NOT_COVERED') return <span className="pill pill--gap">Sin cubrir aún</span>
  if (!o.dueDate) return <span className="row__hint">{o.periodicity === 'ON_EXPIRY' ? 'Falta la fecha de caducidad' : 'Permanente'}</span>
  return <span className={`row__due ${o.status === 'OVERDUE' ? 'is-overdue' : ''}`}>{dueLabel(o.dueDate)}</span>
}

/** Quitar una obligación propia. Borra la regla entera, también sus repeticiones, y lo avisa antes. */
function RemoveOwn({ o }: { o: Obligation }) {
  const { user, company, refresh } = useApp()
  if (!company || !canManageOwnObligations(user)) return null
  const remove = async () => {
    if (!window.confirm(`¿Quitar "${o.title}" de tu calendario? Si se repite, se quitan todas sus fechas.`)) return
    await removeCustomObligation(company.id, o.ruleCode)
    refresh()
  }
  return <button className="row__remove" onClick={remove}>Quitar</button>
}
