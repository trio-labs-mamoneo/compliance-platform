// Modo de la aplicación.
// Los import() de la demo no usan esta constante, sino import.meta.env directamente: el empaquetador solo descarta
// el fichero (con las cuentas de ejemplo) si ve la condición en el mismo sitio. El CI comprueba que no se cuela.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false'

/** "Hoy" fijo de la demo, para que los datos de ejemplo tengan sentido. */
export const DEMO_TODAY = '2026-12-17'
