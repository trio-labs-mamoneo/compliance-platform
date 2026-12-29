// El año de un vistazo: doce meses en rejilla, cada uno con sus plazos por día.
import { AddToCalendar } from '../components/AddToCalendar'
import { YearGrid } from '../components/YearGrid'
import { downloadIcs } from '../lib/ics'
import { useApp } from '../state/AppContext'

export function CalendarPage() {
  const { obligations } = useApp()
  return (
    <div className="page">
      <header className="page__head">
        <h1>Calendario</h1>
        <p>Los plazos legales que caen en fin de semana o festivo ya están movidos al siguiente día hábil. Lo que añadas tú se queda en la fecha que elijas.</p>
        <div className="actions">
          <AddToCalendar />
          <button className="btn" onClick={() => downloadIcs(obligations)}>Llevar a mi calendario</button>
        </div>
        <p className="facts__note">Descarga un fichero para Google Calendar, Outlook o el móvil, con avisos 15 y 3 días antes. Si algo cambia, vuelve a descargarlo.</p>
      </header>
      <YearGrid obligations={obligations} />
    </div>
  )
}
