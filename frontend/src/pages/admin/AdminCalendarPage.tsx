// Calendario de todos los clientes: qué vence y de quién, mes a mes. Se puede filtrar por cliente.
import { useState } from 'react'
import { YearGrid } from '../../components/YearGrid'
import { useApp } from '../../state/AppContext'

export function AdminCalendarPage() {
  const { companies, portfolio } = useApp()
  const [only, setOnly] = useState('')
  const names = Object.fromEntries(companies.map((c) => [c.id, c.legalName]))
  const obligations = companies.filter((c) => !only || c.id === only).flatMap((c) => portfolio[c.id] ?? [])

  return (
    <div className="page">
      <header className="page__head">
        <h1>Calendario de clientes</h1>
        <p>Los plazos de todos tus clientes en los próximos doce meses. Debajo de cada uno, de quién es.</p>
        <select aria-label="Cliente" value={only} onChange={(e) => setOnly(e.target.value)}>
          <option value="">Todos los clientes</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
        </select>
      </header>
      <YearGrid obligations={obligations} whoLabel={(o) => names[o.companyId] + (o.custom ? ' · propia' : '')} />
    </div>
  )
}
