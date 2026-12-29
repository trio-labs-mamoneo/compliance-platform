// Sello de registro en tinta violeta: marca lo que ya está presentado.
// El borde irregular sale del filtro SVG #stamp-ink, que se declara una vez en <InkFilter />.
import { fmt } from '../lib/format'

export function Stamp({ on, word = 'Presentado' }: { on: string; word?: string }) {
  return (
    <span className="stamp" aria-label={`${word} el ${fmt.dayMonth(on)}`}>
      <span className="stamp__word">{word}</span>
      <span className="stamp__date">{fmt.dayMonth(on)}</span>
    </span>
  )
}

export function InkFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="stamp-ink">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" />
      </filter>
    </svg>
  )
}
