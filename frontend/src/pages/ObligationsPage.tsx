// Todas las obligaciones de la empresa, filtrables por tipo y ámbito.
import { useState } from 'react'
import type { Obligation, Scope } from '../api/types'
import { AddToCalendar } from '../components/AddToCalendar'
import { ObligationRow } from '../components/ObligationRow'
import { isDated, isExpiry, isOngoing, SCOPE_LABEL } from '../lib/format'
import { useApp } from '../state/AppContext'

const KINDS = [
  { id: 'all', label: 'Todas', test: (_: Obligation) => true },
  { id: 'dated', label: 'Con plazo', test: isDated },
  { id: 'expiry', label: 'Caducidades', test: isExpiry },
  { id: 'ongoing', label: 'Permanentes', test: isOngoing },
] as const

export function ObligationsPage() {
  const { obligations } = useApp()
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('all')
  const [scope, setScope] = useState<Scope | ''>('')
  const [query, setQuery] = useState('')

  const kindTest = KINDS.find((k) => k.id === kind)!.test
  const visible = obligations
    .filter(kindTest)
    .filter((o) => !scope || o.scope === scope)
    .filter((o) => o.title.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="page">
      <header className="page__head">
        <h1>Obligaciones</h1>
        <p>Todo lo que la normativa pide a tu empresa según su actividad, su plantilla y su municipio, y lo que hayas añadido tú.</p>
        <AddToCalendar />
      </header>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Tipo">
          {KINDS.map((k) => (
            <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
          ))}
        </div>
        <select aria-label="Ámbito" value={scope} onChange={(e) => setScope(e.target.value as Scope | '')}>
          <option value="">Cualquier ámbito</option>
          {Object.entries(SCOPE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input type="search" placeholder="Buscar por nombre o modelo" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {visible.length === 0
        ? <p className="empty">Ninguna obligación coincide con estos filtros. Prueba con "Todas".</p>
        : <ul className="list list--wide">{visible.map((o) => <ObligationRow key={o.ruleCode + o.periodKey} o={o} />)}</ul>}
    </div>
  )
}
