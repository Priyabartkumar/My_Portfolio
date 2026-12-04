/**
 * The scroll timeline, shared between GSAP (which writes it) and the render
 * loop (which reads it). Deliberately a plain mutable object: the 3D scene
 * samples it every frame, so it must never cause a React render.
 *
 * Coarse, discrete facts (which stage the visitor is in) go through a tiny
 * subscription so the DOM can react without polling.
 */

export type Stage = 'portrait' | 'dissolve' | 'brain' | 'explore'

export interface ScrollState {
  /** 0 → 1 across the whole cinematic (hero top → brain fully formed). */
  t: number
  /** 0 → 1 portrait particles → brain particles. */
  morph: number
  /** 0 → 1 camera push from wide portrait framing into the skull. */
  push: number
  /** 0 → 1 synapses illuminating. */
  charge: number
  /** 0 → 1 particle cloud taking over from the crisp hero photograph. */
  reveal: number
  /** 0 → 1 overall page scroll, for the progress rail. */
  page: number
  stage: Stage
}

export const scroll: ScrollState = {
  t: 0,
  morph: 0,
  push: 0,
  charge: 0,
  reveal: 0,
  page: 0,
  stage: 'portrait',
}

type StageListener = (stage: Stage) => void
const stageListeners = new Set<StageListener>()

export function setStage(next: Stage) {
  if (scroll.stage === next) return
  scroll.stage = next
  for (const fn of stageListeners) fn(next)
}

export function onStage(fn: StageListener) {
  stageListeners.add(fn)
  return () => {
    stageListeners.delete(fn)
  }
}

/** Derive the stage from the cinematic progress. */
export function stageFor(t: number): Stage {
  if (t < 0.18) return 'portrait'
  if (t < 0.62) return 'dissolve'
  if (t < 0.97) return 'brain'
  return 'explore'
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** Remap v from [a,b] to [0,1], clamped. */
export const remap = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))

/** Smoothstep easing, used to soften every scroll-derived value. */
export const smoothstep = (v: number) => {
  const x = clamp01(v)
  return x * x * (3 - 2 * x)
}

/** Frame-rate independent damping toward a target. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))
