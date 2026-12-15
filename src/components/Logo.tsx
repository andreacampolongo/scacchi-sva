// S.V.A. club mark: diamond quartered black/gold with a white cross of four chess columns.
// Redrawn as SVG from the club logo; replace with the official vector file when available.
export const INK = '#1c1a17'
export const GOLD = '#c39a5f'

function Arm({ rotate }: { rotate: number }) {
  return (
    <g transform={`rotate(${rotate} 100 100)`} fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
      <rect x="93" y="30" width="14" height="38" rx="2" />
      <rect x="89" y="62" width="22" height="6" rx="2" />
      <path d="M84 18 H116 L108 32 H92 Z" />
      <rect x="80" y="12" width="40" height="8" rx="2" />
      <circle cx="100" cy="76" r="7" />
    </g>
  )
}

/** onDark: adds a white border so the black quarters stay visible on dark backgrounds. */
export function Logo({ size = 40, onDark = false, title = "A.S.D. Scacchi Valle dell'Aniene" }: { size?: number; onDark?: boolean; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="-8 -8 216 216" role="img" aria-label={title}>
      {onDark && <path d="M100 -4 L204 100 L100 204 L-4 100 Z" fill="#fff" />}
      <path d="M100 4 L100 100 L4 100 Z" fill={GOLD} />
      <path d="M100 4 L196 100 L100 100 Z" fill={INK} />
      <path d="M196 100 L100 196 L100 100 Z" fill={GOLD} />
      <path d="M100 196 L4 100 L100 100 Z" fill={INK} />
      <Arm rotate={0} />
      <Arm rotate={90} />
      <Arm rotate={180} />
      <Arm rotate={270} />
      <circle cx="100" cy="100" r="11" fill="#fff" stroke={INK} strokeWidth="2.5" />
    </svg>
  )
}
