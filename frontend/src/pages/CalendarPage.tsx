// El año de un vistazo: doce meses en rejilla, cada uno con sus plazos por día.
import { AddToCalendar } from '../components/AddToCalendar'
import { YearGrid } from '../components/YearGrid'
import { useApp } from '../state/AppContext'

export function CalendarPage() {
  const { obligations } = useApp()
  return (
    <div className="page">
      <header className="page__head">
        <h1>Calendario</h1>
        <p>Los plazos legales que caen en fin de semana o festivo ya están movidos al siguiente día hábil. Lo que añadas tú se queda en la fecha que elijas.</p>
        <AddToCalendar />
      </header>
      <YearGrid obligations={obligations} />
    </div>
  )
}
