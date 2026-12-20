// Autenticación. Con backend real, Keycloak muestra su login (OIDC + PKCE) y la app lee los roles del token.
// En modo demo, la pantalla de login propia (LoginPage) inicia sesión con cuentas de ejemplo.
import Keycloak from 'keycloak-js'

const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8180',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'compliance',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT ?? 'compliance-web',
})

/** Roles del realm "compliance". Coinciden con com.compliance.security.Roles en el backend. */
export type Role = 'platform-admin' | 'tenant-admin' | 'tenant-user' | 'partner-professional'

export interface SessionUser {
  name: string
  email: string
  roles: Role[]
}

export const isPlatformAdmin = (u: SessionUser | null) => !!u?.roles.includes('platform-admin')
/** Puede cambiar los datos de la empresa: su administrador o el equipo de la plataforma. */
export const canEditCompany = (u: SessionUser | null) =>
  !!u && (u.roles.includes('tenant-admin') || u.roles.includes('platform-admin'))

/** Login obligatorio contra Keycloak. Devuelve el usuario cuando Keycloak redirige de vuelta. */
/** Obligaciones propias: las añade o quita la administradora de la empresa (el tenant sale de su token). */
export const canManageOwnObligations = (u: SessionUser | null) => !!u?.roles.includes('tenant-admin')

export async function keycloakLogin(): Promise<SessionUser> {
  await keycloak.init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false })
  const token = keycloak.tokenParsed ?? {}
  return {
    name: String(token.name ?? token.preferred_username ?? ''),
    email: String(token.email ?? ''),
    roles: (token.realm_access?.roles ?? []) as Role[],
  }
}

/** Token vigente; lo renueva si le quedan menos de 30 segundos. */
export async function getToken(): Promise<string> {
  await keycloak.updateToken(30)
  return keycloak.token ?? ''
}

export function keycloakLogout(): void {
  keycloak.logout({ redirectUri: window.location.origin })
}
