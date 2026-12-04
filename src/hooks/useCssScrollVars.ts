/**
 * Mirrors the scroll timeline onto CSS custom properties once per frame.
 *
 * This is how the DOM layer stays in lockstep with the 3D scene without a
 * single React render: markup reads `--nm-t`, `--nm-morph` and `--nm-charge`
 * straight out of CSS.
 */

import { useEffect } from 'react'
import { scroll } from '../lib/scrollState'

export function useCssScrollVars() {
  useEffect(() => {
    const root = document.documentElement
    let frame = 0
    let last = { t: -1, morph: -1, charge: -1, page: -1 }

    const tick = () => {
      frame = requestAnimationFrame(tick)
      // Quantise: a 1/1000 change is invisible and would thrash style recalc.
      const t = Math.round(scroll.t * 1000) / 1000
      const morph = Math.round(scroll.morph * 1000) / 1000
      const charge = Math.round(scroll.charge * 1000) / 1000
      const page = Math.round(scroll.page * 1000) / 1000

      if (t !== last.t) root.style.setProperty('--nm-t', String(t))
      if (morph !== last.morph) root.style.setProperty('--nm-morph', String(morph))
      if (charge !== last.charge) root.style.setProperty('--nm-charge', String(charge))
      if (page !== last.page) root.style.setProperty('--nm-page', String(page))
      last = { t, morph, charge, page }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
}
