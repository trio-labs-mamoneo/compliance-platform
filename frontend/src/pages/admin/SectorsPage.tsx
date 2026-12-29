// Administración: sectores cargados en la plataforma y cuántos clientes usa cada uno.
import { sectorPacks } from '../../api/sectors'
import { useApp } from '../../state/AppContext'

export function SectorsPage() {
  const { companies } = useApp()
  return (
    <div className="page">
      <header className="page__head">
        <h1>Sectores</h1>
        <p>Cada sector es un paquete de reglas en YAML. Un sector nuevo se importa sin programar ni desplegar.</p>
      </header>
      <ul className="docs">
        {sectorPacks.map((p) => {
          const clients = companies.filter((c) => c.profile.sectorPack === p.code).length
          return (
            <li key={p.code} className="doc">
              <div>
                <p className="doc__title">{p.name}</p>
                <p className="doc__when">{p.code} · versión {p.version} · {p.rules} reglas{p.extendsCommon ? ' + comunes' : ''}</p>
              </div>
              <p className="doc__when">{p.extendsCommon ? (clients === 1 ? '1 cliente' : `${clients} clientes`) : 'Base de todos los sectores'}</p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
