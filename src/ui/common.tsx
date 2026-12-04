import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../strings'

/** Screen heading that receives focus when the screen mounts (WCAG 2.4.3). */
export function Heading({ children, ...rest }: { children: ReactNode; [k: `data-${string}`]: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} {...rest}>
      {children}
    </h1>
  )
}

/** The three sun rays over the landing poster's Q (decorative). */
export function Rays() {
  return (
    <span className="rays" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

/**
 * "Άννα 34 vs Εστία 15" score bar: player 1 on the poster's teal side, player 2 on its rust side.
 * `deltas` adds what each player scored on this question (reveal only).
 */
export function Scoreline({
  names,
  scores,
  deltas,
}: {
  names: [string, string]
  scores: [number, number]
  deltas?: [ReactNode, ReactNode]
}) {
  return (
    <div className="scoreline">
      <p>
        <small>{names[0]}</small> <b>{scores[0]}</b>
        {deltas?.[0]}
      </p>
      <i aria-hidden="true">{t.vs}</i>
      <p className="r">
        <small>{names[1]}</small> <b>{scores[1]}</b>
        {deltas?.[1]}
      </p>
    </div>
  )
}
