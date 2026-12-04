/**
 * A thin rail on the right showing where in the descent you are. Driven by the
 * `--nm-page` custom property, so it costs no renders.
 */

import { useEffect, useState } from 'react'
import { onStage, scroll, type Stage } from '../lib/scrollState'

const STAGE_LABEL: Record<Stage, string> = {
  portrait: 'Surface',
  dissolve: 'Dissolving',
  brain: 'Neural core',
  explore: 'Exploring',
}

export function ScrollProgress() {
  const [stage, setStage] = useState<Stage>(scroll.stage)

  useEffect(() => onStage(setStage), [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-4 bottom-0 z-40 hidden h-[46vh] flex-col items-center justify-end gap-3 pb-8 lg:flex"
    >
      <span
        className="font-mono text-[0.55rem] tracking-[0.3em] text-ink-faint uppercase"
        style={{ writingMode: 'vertical-rl' }}
      >
        {STAGE_LABEL[stage]}
      </span>
      <div className="relative w-px flex-1 bg-hairline">
        <div
          className="absolute inset-x-0 top-0 origin-top bg-linear-to-b from-cyan-core to-violet-core"
          style={{ height: '100%', transform: 'scaleY(var(--nm-page, 0))' }}
        />
        <span
          className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cyan-core shadow-[0_0_10px_var(--color-cyan-core)]"
          style={{ top: 'calc(var(--nm-page, 0) * 100%)' }}
        />
      </div>
    </div>
  )
}
