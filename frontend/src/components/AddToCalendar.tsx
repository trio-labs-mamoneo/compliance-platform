// "Añadir al calendario": el cliente apunta algo suyo (revisar la caldera, pagar el seguro del local…)
// con tres preguntas y sin saber nada de reglas. Solo para quien puede editar la empresa.
import { useRef, useState, type FormEvent } from 'react'
import { addCustomObligation } from '../api/client'
import type { Repeat } from '../api/types'
import { canManageOwnObligations } from '../auth/keycloak'
import { fmt, parseDay, today } from '../lib/format'
import { useApp } from '../state/AppContext'

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'ONCE', label: 'Solo una vez' },
  { value: 'MONTHLY', label: 'Cada mes' },
  { value: 'QUARTERLY', label: 'Cada trimestre' },
  { value: 'YEARLY', label: 'Cada año' },
]

/** Ideas de un clic para no empezar con la hoja en blanco. */
const SUGGESTIONS = ['Revisar los extintores', 'Pagar el seguro del local', 'Renovar el certificado digital', 'Pasar la ITV de la furgoneta']

const isoToday = () => {
  const d = today()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Frase de confirmación: "El 13 de marzo y después cada trimestre". */
function preview(date: string, repeat: Repeat): string {
  const day = fmt.dayMonth(date)
  if (repeat === 'ONCE') return `Solo el ${day}.`
  if (repeat === 'MONTHLY') return `El día ${parseDay(date).getDate()} de cada mes, a partir del ${day}.`
  if (repeat === 'QUARTERLY') return `El ${day} y después cada tres meses.`
  return `Cada año el ${day}.`
}

export function AddToCalendar() {
  const { user, company, refresh } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [firstDate, setFirstDate] = useState(isoToday())
  const [repeat, setRepeat] = useState<Repeat>('ONCE')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const openForm = () => {
    setTitle(''); setNotes(''); setFirstDate(isoToday()); setRepeat('ONCE'); setError(null)
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!company || !title.trim()) return
    setSaving(true)
    try {
      await addCustomObligation(company.id, { title: title.trim(), notes, firstDate, repeat })
      dialog.current?.close()
      refresh()
    } catch (e) {
      setError(`No se ha podido añadir: ${(e as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  if (!canManageOwnObligations(user)) return null

  return (
    <>
      <button className="button button--add" onClick={openForm}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Añadir al calendario
      </button>

      <dialog ref={dialog} className="sheet" aria-labelledby="add-title">
        <form onSubmit={submit} className="sheet__form">
          <header className="sheet__head">
            <h2 id="add-title">Añadir al calendario</h2>
            <p>Apunta cualquier cosa de tu empresa que no quieras olvidar. Aparecerá junto a tus plazos.</p>
          </header>

          <label className="field">
            <span>¿Qué tienes que hacer?</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required autoFocus
                   placeholder="Por ejemplo, revisar la caldera" />
          </label>
          <div className="chips" aria-label="Ideas">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s} className="chip" onClick={() => setTitle(s)}>{s}</button>
            ))}
          </div>

          <label className="field">
            <span>¿Cuándo?</span>
            <input type="date" value={firstDate} onChange={(e) => setFirstDate(e.target.value)} required />
          </label>

          <fieldset className="field">
            <legend>¿Se repite?</legend>
            <div className="segmented">
              {REPEATS.map((r) => (
                <label key={r.value} className={repeat === r.value ? 'is-on' : ''}>
                  <input type="radio" name="repeat" value={r.value} checked={repeat === r.value} onChange={() => setRepeat(r.value)} />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span>Notas <small>(opcional)</small></span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2}
                      placeholder="A quién llamar, dónde está el papel…" />
          </label>

          {firstDate && <p className="sheet__preview">{preview(firstDate, repeat)}</p>}
          {error && <p className="sheet__error">{error}</p>}

          <footer className="sheet__actions">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancelar</button>
            <button type="submit" className="button" disabled={saving || !title.trim()}>
              {saving ? 'Añadiendo…' : 'Añadir al calendario'}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  )
}
