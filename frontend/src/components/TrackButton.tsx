// "Marcar como hecho": la administradora anota si ya presentó algo, cuándo y con qué justificante.
// Esa anotación es la prueba que sale en la carpeta de inspección.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { trackObligation } from '../api/client'
import type { Obligation, TrackingInput } from '../api/types'
import { canManageOwnObligations } from '../auth/keycloak'
import { isExpiry, isoDay, today } from '../lib/format'
import { useApp } from '../state/AppContext'

type Status = NonNullable<TrackingInput['status']>

const STATUSES: { value: Status; label: string }[] = [
  { value: 'DONE', label: 'Ya está hecho' },
  { value: 'IN_PROGRESS', label: 'Lo estoy preparando' },
  { value: 'PENDING', label: 'Sin empezar' },
]

export function TrackButton({ o }: { o: Obligation }) {
  const { user, company } = useApp()
  const [open, setOpen] = useState(false)
  // Los documentos que caducan se llevan en su página: ahí lo que se anota es la fecha.
  if (!company || !canManageOwnObligations(user) || isExpiry(o) || o.status === 'NOT_COVERED') return null
  return (
    <>
      <button className="row__track" onClick={() => setOpen(true)} aria-label={`Anotar: ${o.title}`}>
        {o.status === 'DONE' ? 'Cambiar' : 'Marcar como hecho'}
      </button>
      {open && <TrackDialog o={o} companyId={company.id} onClose={() => setOpen(false)} />}
    </>
  )
}

function TrackDialog({ o, companyId, onClose }: { o: Obligation; companyId: string; onClose: () => void }) {
  const { refresh } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<Status>('DONE')
  const [doneOn, setDoneOn] = useState(o.doneOn ?? isoDay(today()))
  const [reference, setReference] = useState(o.reference ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { dialog.current?.showModal() }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const done = status === 'DONE' ? { doneOn, reference: reference.trim() } : {}
      await trackObligation(companyId, o.ruleCode, { periodKey: o.periodKey, status, ...done })
      refresh()
      onClose()
    } catch (e) {
      setError(`No se ha podido guardar: ${(e as Error).message}`)
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="track-title" onClose={onClose}>
      <form onSubmit={submit} className="sheet__form">
        <header className="sheet__head">
          <h2 id="track-title">¿Cómo lo llevas?</h2>
          <p>{o.title}</p>
        </header>

        <fieldset className="field">
          <legend>Estado</legend>
          <div className="segmented">
            {STATUSES.map((s) => (
              <label key={s.value} className={status === s.value ? 'is-on' : ''}>
                <input type="radio" name="status" value={s.value} checked={status === s.value} onChange={() => setStatus(s.value)} />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>

        {status === 'DONE' && (
          <>
            <label className="field">
              <span>¿Qué día?</span>
              <input type="date" value={doneOn} max={isoDay(today())} onChange={(e) => setDoneOn(e.target.value)} required />
            </label>
            <label className="field">
              <span>Justificante <small>(opcional)</small></span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120}
                     placeholder="Número, CSV o dónde guardas el papel" />
            </label>
          </>
        )}
        {error && <p className="sheet__error" role="alert">{error}</p>}

        <footer className="sheet__actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
        </footer>
      </form>
    </dialog>
  )
}
