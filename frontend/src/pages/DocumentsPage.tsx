// Documentos que caducan. Salen de dos sitios: los que pide la normativa del sector (sus fechas, hasta que
// exista document-service, se quedan en el navegador) y los que el cliente añade libremente, que se guardan
// como obligaciones propias y aparecen también en su calendario.
import { useRef, useState, type FormEvent } from 'react'
import { addCustomObligation, removeCustomObligation } from '../api/client'
import type { Obligation } from '../api/types'
import { canManageOwnObligations } from '../auth/keycloak'
import { daysUntil, dueLabel, fmt, isExpiry, isOwnDocument } from '../lib/format'
import { useApp } from '../state/AppContext'

export function DocumentsPage() {
  const { user, obligations } = useApp()
  const [dates, setDates] = useState<Record<string, string>>({})
  const required = obligations.filter(isExpiry)
  const own = obligations.filter(isOwnDocument).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  const canEdit = canManageOwnObligations(user)

  return (
    <div className="page">
      <header className="page__head">
        <h1>Documentos y caducidades</h1>
        <p>Añade cualquier documento que caduque y te lo recordamos en tu calendario: seguros, permisos, contratos, revisiones…</p>
        {canEdit && <AddDocument />}
      </header>

      <section className="block">
        <h2>Tus documentos</h2>
        {own.length === 0 ? (
          <p className="empty">Aún no has añadido ninguno.{canEdit && ' Usa «Añadir documento» para el primero.'}</p>
        ) : (
          <ul className="docs">{own.map((o) => <OwnDocument key={o.ruleCode} o={o} canEdit={canEdit} />)}</ul>
        )}
      </section>

      {required.length > 0 && (
        <section className="block">
          <h2>Los que pide la normativa de tu actividad</h2>
          <ul className="docs">
            {required.map((o) => {
              const date = o.dueDate ?? dates[o.ruleCode]
              return (
                <li key={o.ruleCode} className={`doc ${date && daysUntil(date) <= 30 ? 'is-urgent' : ''}`}>
                  <div>
                    <p className="doc__title">{o.title}</p>
                    <p className="doc__when">{date ? whenText(date) : 'Sin fecha: añádela para recibir el aviso'}</p>
                  </div>
                  {!o.dueDate && (
                    <label className="doc__input">
                      <span>Fecha de caducidad</span>
                      <input type="date" value={dates[o.ruleCode] ?? ''}
                             onChange={(e) => setDates({ ...dates, [o.ruleCode]: e.target.value })} />
                    </label>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

const whenText = (date: string) =>
  daysUntil(date) <= 30 ? `${dueLabel(date)} · caduca el ${fmt.dayMonth(date)}` : `Caduca el ${fmt.dayMonth(date)} de ${date.slice(0, 4)}`

function OwnDocument({ o, canEdit }: { o: Obligation; canEdit: boolean }) {
  const { company, refresh } = useApp()
  const remove = async () => {
    if (!company || !window.confirm(`¿Quitar "${o.title}" de tus documentos?`)) return
    await removeCustomObligation(company.id, o.ruleCode)
    refresh()
  }
  return (
    <li className={`doc ${o.dueDate && daysUntil(o.dueDate) <= 30 ? 'is-urgent' : ''}`}>
      <div>
        <p className="doc__title">{o.title}</p>
        <p className="doc__when">{o.dueDate ? whenText(o.dueDate) : 'Caducado'}{o.notes && <span className="doc__notes"> · {o.notes}</span>}</p>
      </div>
      {canEdit && <button className="row__remove" onClick={remove}>Quitar</button>}
    </li>
  )
}

/** Formulario de "Añadir documento": nombre, fecha de caducidad y una nota. */
function AddDocument() {
  const { company, refresh } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const open = () => {
    setTitle(''); setDate(''); setNotes(''); setError(null)
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!company) return
    try {
      await addCustomObligation(company.id, { title: title.trim(), notes, firstDate: date, repeat: 'ONCE', document: true })
      dialog.current?.close()
      refresh()
    } catch (e) {
      setError(`No se ha podido añadir: ${(e as Error).message}`)
    }
  }

  return (
    <>
      <button className="button button--add" onClick={open}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Añadir documento
      </button>
      <dialog ref={dialog} className="sheet" aria-labelledby="doc-title">
        <form onSubmit={submit} className="sheet__form">
          <header className="sheet__head">
            <h2 id="doc-title">Añadir documento</h2>
            <p>Lo verás aquí y en tu calendario el día que caduca.</p>
          </header>
          <label className="field">
            <span>Nombre del documento</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required autoFocus
                   placeholder="Por ejemplo, seguro del local" />
          </label>
          <label className="field">
            <span>Caduca el</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="field">
            <span>Notas <small>(opcional)</small></span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2}
                      placeholder="Número de póliza, dónde está el original…" />
          </label>
          {error && <p className="sheet__error">{error}</p>}
          <footer className="sheet__actions">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancelar</button>
            <button type="submit" className="button" disabled={!title.trim() || !date}>Añadir documento</button>
          </footer>
        </form>
      </dialog>
    </>
  )
}
