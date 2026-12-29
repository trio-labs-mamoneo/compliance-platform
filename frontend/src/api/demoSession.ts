// Sesión de la demo. Solo se carga con VITE_USE_MOCKS=true.
import { demoAccounts, type DemoAccount } from './mocks'

const KEY = 'aldia-demo-session'

/** Recupera la sesión tras recargar. El almacenamiento puede no estar disponible (vista previa). */
export function restore(): DemoAccount | null {
  try {
    const email = sessionStorage.getItem(KEY)
    return demoAccounts.find((a) => a.email === email) ?? null
  } catch {
    return null
  }
}

export function signIn(email: string, password: string): DemoAccount | null {
  const found = demoAccounts.find((a) => a.email === email.trim().toLowerCase() && a.password === password) ?? null
  try { if (found) sessionStorage.setItem(KEY, found.email) } catch { /* sin almacenamiento: sesión solo en memoria */ }
  return found
}

export function clear(): void {
  try { sessionStorage.removeItem(KEY) } catch { /* nada que borrar */ }
}
