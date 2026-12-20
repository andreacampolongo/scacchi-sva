// Official S.V.A. logo (raster export of the club's file, Dec 2026): the mark and the wordmark.
const base = import.meta.env.BASE_URL

/** The diamond mark. onDark: a white rim so the anthracite quarters stay visible on dark backgrounds. */
export function Logo({ size = 40, onDark = false, title = "A.S.D. Scacchi Valle dell'Aniene" }: { size?: number; onDark?: boolean; title?: string }) {
  return (
    <img
      src={`${base}logo-mark.png`}
      width={size}
      height={size}
      alt={title}
      className={onDark ? 'drop-shadow-[0_0_1.5px_#fff]' : undefined}
      style={onDark ? { filter: 'drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff)' } : undefined}
    />
  )
}

/** "ScacchiValleAniene" lettering from the logo; light = white letters for dark backgrounds. */
export function Wordmark({ width = 220, light = false }: { width?: number; light?: boolean }) {
  return <img src={`${base}${light ? 'wordmark-light' : 'wordmark'}.png`} width={width} height={Math.round(width * 312 / 2612)} alt="Scacchi Valle dell'Aniene" />
}
