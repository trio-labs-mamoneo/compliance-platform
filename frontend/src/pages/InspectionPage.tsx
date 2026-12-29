// Carpeta de inspección: lo que se enseña si viene un inspector. Junta lo presentado con su justificante, lo que
// está en regla, los documentos y lo que falta, en una hoja que se imprime o se guarda en PDF.
import { useEffect, useState } from 'react'
import { listObligations } from '../api/client'
import type { Obligation } from '../api/types'
import { authorityLabel, fmt, isExpiry, isOngoing, isoDay, isOwnDocument, ownLabel, periodLabel, sectorLabel, today } from '../lib/format'
import { useApp } from '../state/AppContext'

/** Un año atrás y uno adelante: un documento que caduca más tarde también tiene que salir. */
function lastYear() {
  const d = today()
  return {
    from: isoDay(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate())),
    to: isoDay(new Date(d.getFullYear() + 1, d.getMonth(), d.getDate())),
  }
}

export function InspectionPage() {
  const { company, isAdmin } = useApp()
  const [obligations, setObligations] = useState<Obligation[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const companyId = company?.id

  useEffect(() => {
    if (!companyId) return
    listObligations(companyId, isAdmin, lastYear()).then(setObligations).catch((e) => setError((e as Error).message))
  }, [companyId, isAdmin])

  if (!company) return null
  if (error) return <p className="banner">No se ha podido preparar la carpeta: {error}</p>
  if (!obligations) return <p className="boot">Preparando la carpeta…</p>

  const isDocument = (o: Obligation) => isExpiry(o) || isOwnDocument(o)
  const documents = obligations.filter(isDocument)
  const ongoing = obligations.filter(isOngoing)
  const filed = obligations.filter((o) => o.status === 'DONE' && o.dueDate && !isDocument(o))
  const overdue = obligations.filter((o) => o.status === 'OVERDUE' && !isDocument(o))
  const missing = overdue.length + ongoing.filter((o) => o.status !== 'DONE').length
    + documents.filter((o) => !o.dueDate || o.status === 'OVERDUE').length

  return (
    <div className="page folder">
      <header className="page__head">
        <h1>Carpeta de inspección</h1>
        <p>{company.legalName} · NIF {company.taxId} · {sectorLabel(company.profile.sectorPack)}. Fecha: {fmt.longDate(today())}.</p>
        <p className="no-print">{missing === 0 ? 'Lo tienes todo anotado y en regla.' : missing === 1 ? 'Te falta una cosa por anotar o resolver.' : `Te faltan ${missing} cosas por anotar o resolver.`}</p>
        <button className="button no-print" onClick={() => window.print()}>Imprimir o guardar en PDF</button>
      </header>

      {overdue.length > 0 && <Table title="Fuera de plazo" rows={overdue} state={(o) => `Venció el ${fmt.full(o.dueDate!)}`} />}
      <Table title="Presentado en el último año" rows={filed} state={doneText} empty="Aún no has marcado nada como hecho." />
      <Table title="Obligaciones permanentes" rows={ongoing} state={(o) => (o.status === 'DONE' ? doneText(o) : 'Sin confirmar')} />
      <Table title="Documentos" rows={documents} empty="No hay documentos."
             state={(o) => (!o.dueDate ? 'Sin fecha' : o.status === 'OVERDUE' ? `Caducó el ${fmt.full(o.dueDate)}` : `En vigor hasta el ${fmt.full(o.dueDate)}`)} />

      <p className="facts__note">Esta hoja recoge lo que ha anotado la propia empresa en Aldía. No sustituye a los justificantes oficiales.</p>
    </div>
  )
}

const doneText = (o: Obligation) => [`Hecho el ${fmt.full(o.doneOn!)}`, o.updatedBy && `anotado por ${o.updatedBy}`].filter(Boolean).join(' · ')

interface TableProps {
  title: string
  rows: Obligation[]
  state: (o: Obligation) => string
  empty?: string
}

function Table({ title, rows, state, empty }: TableProps) {
  if (rows.length === 0 && !empty) return null
  return (
    <section className="block">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="empty">{empty}</p> : (
        <div className="folder__scroll">
          <table className="folder__table">
            <thead><tr><th>Qué</th><th>Ante quién</th><th>Estado</th><th>Justificante</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.ruleCode + o.periodKey}>
                  <td>{o.title}{periodLabel(o) && <small>{periodLabel(o)}</small>}{o.legalRef && <small>{o.legalRef}</small>}</td>
                  <td>{o.custom ? ownLabel(o) : authorityLabel(o.authority)}</td>
                  <td>{state(o)}</td>
                  <td>{o.reference ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
