// Marca de Aldía: un calendario con la marca de "hecho". Trazo claro, pensado para fondo oscuro.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect x="2" y="5" width="30" height="27" rx="5" fill="none" stroke="#F2F0FA" strokeWidth="2.4" />
      <path d="M2 12h30" stroke="#F2F0FA" strokeWidth="2.4" />
      <path d="M10 2v6M24 2v6" stroke="#F2F0FA" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M11 21l4 4 8-8" fill="none" stroke="#A99BF0" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
