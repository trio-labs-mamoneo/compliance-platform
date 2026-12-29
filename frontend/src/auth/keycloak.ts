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

const ROLES: Role[] = ['tenant-admin', 'tenant-user', 'platform-admin', 'partner-professional']

export const isPlatformAdmin = (u: SessionUser | null) => !!u?.roles.includes('platform-admin')
/**
 * Puede cambiar los datos de la empresa: solo su administradora. El equipo de la plataforma consulta.
 * Esto solo decide qué botones se pintan; quien lo impide de verdad es el backend.
 */
export const canEditCompany = (u: SessionUser | null) => !!u?.roles.includes('tenant-admin')
/** Anotar y añadir obligaciones: la administradora de la empresa (el tenant sale de su token). */
export const canManageOwnObligations = canEditCompany

/** Login obligatorio contra Keycloak. Devuelve el usuario cuando Keycloak redirige de vuelta. */
export async function keycloakLogin(): Promise<SessionUser> {
  await keycloak.init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false })
  const token = keycloak.tokenParsed ?? {}
  return {
    name: String(token.name ?? token.preferred_username ?? ''),
    email: String(token.email ?? ''),
    // Keycloak añade roles internos (offline_access, default-roles-…) que aquí no pintan nada.
    roles: ROLES.filter((r) => token.realm_access?.roles.includes(r)),
  }
}

/**
 * Token vigente; lo renueva si le quedan menos de 30 segundos. Vive solo en memoria: nunca en localStorage
 * ni en la URL. Si la sesión ha caducado, vuelve a pedir la contraseña.
 */
export async function getToken(): Promise<string> {
  try {
    await keycloak.updateToken(30)
  } catch {
    await keycloak.login()
  }
  return keycloak.token ?? ''
}

export function keycloakLogout(): void {
  keycloak.logout({ redirectUri: window.location.origin })
}
