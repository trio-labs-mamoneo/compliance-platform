// Inicio de sesión de la demo. Con backend real no se usa: el login lo muestra Keycloak.
import { useState, type FormEvent } from 'react'
import { demoAccounts } from '../api/mocks'
import { Logo } from '../components/Logo'
import { useApp } from '../state/AppContext'

export function LoginPage() {
  const { signInDemo } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [failed, setFailed] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setFailed(!(await signInDemo(email, password)))
  }

  return (
    <div className="login">
      <section className="login__brand">
        <div className="brand">
          <Logo size={34} />
          <span>Aldía</span>
        </div>
        <div className="login__leaf" aria-hidden="true">
          <div className="bigleaf">
            <div className="bigleaf__weekday">MIÉRCOLES</div>
            <div className="perforation" />
            <div className="bigleaf__day">20</div>
            <div className="bigleaf__month">enero de 2027</div>
            <div className="bigleaf__what">Retenciones del 4.º trimestre<br /><span>Modelo 111 · Agencia Tributaria</span></div>
          </div>
          <div className="login__stamp"><b>PREPARADO</b><small>13 días antes</small></div>
        </div>
        <div>
          <p className="login__claim">Tus plazos, antes de que lleguen.</p>
          <p className="login__lead">Impuestos, licencias y caducidades de tu empresa en un solo calendario. Nada se presenta sin tu aprobación.</p>
        </div>
      </section>

      <section className="login__panel">
        <form className="login__form" onSubmit={submit}>
          <h1>Entra en tu cuenta</h1>
          <p>Con el correo con el que te dimos de alta.</p>
          <label className="field">
            <span>Correo electrónico</span>
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {failed && <p className="login__error" role="alert">El correo o la contraseña no son correctos. En la demo, la contraseña es «demo».</p>}
          <button className="button" type="submit">Entrar</button>
        </form>

        <div className="login__demo">
          <h2>Cuentas de demostración</h2>
          <ul>
            {demoAccounts.map((a) => (
              <li key={a.email}>
                <button type="button" onClick={() => { setEmail(a.email); setPassword(a.password); setFailed(false) }}>
                  <strong>{a.name}</strong>
                  <span>{a.description}</span>
                  <small>{a.email}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
