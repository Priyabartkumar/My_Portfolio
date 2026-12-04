/**
 * Device + user-preference probing, resolved once at module load.
 * Everything heavy in the scene scales off `tier`.
 */

export type PerfTier = 'high' | 'medium' | 'low' | 'none'

export interface Capabilities {
  webgl: boolean
  tier: PerfTier
  reducedMotion: boolean
  touch: boolean
  dpr: [number, number]
  /** Counts the scene derives from the tier. */
  portraitParticles: number
  ambientParticles: number
  fieldNeurons: number
  bloom: boolean
  antialias: boolean
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    if (!gl) return false
    // A software rasteriser will technically report a context but crawl.
    const dbg = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info')
    if (dbg) {
      const renderer = String(
        (gl as WebGLRenderingContext).getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '',
      ).toLowerCase()
      if (renderer.includes('swiftshader') || renderer.includes('llvmpipe')) return false
    }
    return true
  } catch {
    return false
  }
}

function detectTier(webgl: boolean): PerfTier {
  if (!webgl) return 'none'
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
  const cores = navigator.hardwareConcurrency ?? 4
  const narrow = Math.min(window.innerWidth, window.innerHeight) < 760
  const coarse = window.matchMedia('(pointer: coarse)').matches

  if (mem <= 2 || cores <= 2) return 'low'
  if (coarse && narrow) return mem >= 6 && cores >= 6 ? 'medium' : 'low'
  if (cores >= 8 && mem >= 8) return 'high'
  return 'medium'
}

function build(): Capabilities {
  if (typeof window === 'undefined') {
    return {
      webgl: false,
      tier: 'none',
      reducedMotion: false,
      touch: false,
      dpr: [1, 1],
      portraitParticles: 0,
      ambientParticles: 0,
      fieldNeurons: 0,
      bloom: false,
      antialias: false,
    }
  }

  const webgl = detectWebGL()
  const tier = detectTier(webgl)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = window.matchMedia('(pointer: coarse)').matches

  const byTier = {
    high: { portrait: 48000, ambient: 2600, field: 420, bloom: true, aa: true, dpr: 1.9 },
    medium: { portrait: 26000, ambient: 1400, field: 260, bloom: true, aa: true, dpr: 1.6 },
    low: { portrait: 11000, ambient: 600, field: 150, bloom: false, aa: false, dpr: 1.3 },
    none: { portrait: 0, ambient: 0, field: 0, bloom: false, aa: false, dpr: 1 },
  }[tier]

  return {
    webgl,
    tier,
    reducedMotion,
    touch,
    dpr: [1, Math.min(window.devicePixelRatio || 1, byTier.dpr)],
    portraitParticles: byTier.portrait,
    ambientParticles: byTier.ambient,
    fieldNeurons: byTier.field,
    bloom: byTier.bloom && !reducedMotion,
    antialias: byTier.aa,
  }
}

export const caps: Capabilities = build()
