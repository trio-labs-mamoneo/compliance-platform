// Datos de la empresa. Cada respuesta cambia qué obligaciones le aplican, así que se explica por qué se pregunta.
import { useEffect, useState, type FormEvent } from 'react'
import { sectorAttributes, updateProfile } from '../api/client'
import type { CompanyProfile, SectorAttribute } from '../api/types'
import { canEditCompany } from '../auth/keycloak'
import { useApp } from '../state/AppContext'

const LEGAL_FORMS: Record<CompanyProfile['legalForm'], string> = {
  AUTONOMO: 'Autónomo', SL: 'Sociedad limitada', SA: 'Sociedad anónima', COOPERATIVA: 'Cooperativa',
  CB: 'Comunidad de bienes', OTRA: 'Otra',
}

export function CompanyPage() {
  const { user, company, refresh } = useApp()
  const editable = canEditCompany(user)
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [attributes, setAttributes] = useState<SectorAttribute[]>([])
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!company) return
    setProfile(company.profile)
    setSaved(false)
    sectorAttributes(company.profile.sectorPack).then(setAttributes)
  }, [company])

  if (!company || !profile) return null

  const setAttr = (key: string, value: unknown) =>
    setProfile({ ...profile, attributes: { ...profile.attributes, [key]: value } })

  async function save(e: FormEvent) {
    e.preventDefault()
    setSaved(false)
    setError(null)
    try {
      await updateProfile(company!.id, profile!)
      setSaved(true)
      refresh()
    } catch (e) {
      setError(`No se ha podido guardar: ${(e as Error).message}`)
    }
  }

  return (
    <div className="page">
      <header className="page__head">
        <h1>Datos de la empresa</h1>
        <p>Con estas respuestas calculamos tus obligaciones. Si algo cambia, actualízalo y el calendario se recalcula.</p>
      </header>

      <form className="form" onSubmit={save}>
        {!editable && <p className="notice notice--info">Solo la persona que administra tu empresa puede cambiar estos datos.</p>}
        <fieldset disabled={!editable}>
          <legend>{company.legalName}</legend>
          <label>
            <span>Forma jurídica</span>
            <select value={profile.legalForm} onChange={(e) => setProfile({ ...profile, legalForm: e.target.value as CompanyProfile['legalForm'] })}>
              {Object.entries(LEGAL_FORMS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span>Personas en plantilla</span>
            <input type="number" min={0} value={profile.employees} onChange={(e) => setProfile({ ...profile, employees: Number(e.target.value) })} />
          </label>
          <label>
            <span>Municipio (código INE)</span>
            <input inputMode="numeric" pattern="\d{5}" value={profile.municipalityCode} onChange={(e) => setProfile({ ...profile, municipalityCode: e.target.value })} />
          </label>
        </fieldset>

        <fieldset disabled={!editable}>
          <legend>Tu actividad</legend>
          {attributes.map((a) => a.type === 'boolean' ? (
            <label key={a.key} className="check">
              <input type="checkbox" checked={Boolean(profile.attributes[a.key])} onChange={(e) => setAttr(a.key, e.target.checked)} />
              <span>{a.label}</span>
            </label>
          ) : (
            <label key={a.key}>
              <span>{a.label}</span>
              <input type="number" min={0} value={Number(profile.attributes[a.key] ?? 0)} onChange={(e) => setAttr(a.key, Number(e.target.value))} />
            </label>
          ))}
        </fieldset>

        {editable && (
          <div className="form__actions">
            <button className="button" type="submit">Guardar y recalcular</button>
            {saved && <span role="status">Guardado. Tus obligaciones ya están recalculadas.</span>}
            {error && <span className="sheet__error" role="alert">{error}</span>}
          </div>
        )}
      </form>
    </div>
  )
}
