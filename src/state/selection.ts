/**
 * Which neuron is hovered / focused. Lives outside React so the render loop can
 * read it every frame, but exposes a `useSyncExternalStore` hook so the DOM
 * panel and the accessible project rail stay in sync.
 */

import { useSyncExternalStore } from 'react'

interface SelectionState {
  hovered: string | null
  selected: string | null
  /** Set while the camera is flying to a neuron, to suppress stray input. */
  transitioning: boolean
}

const state: SelectionState = { hovered: null, selected: null, transitioning: false }
const listeners = new Set<() => void>()

/** Read directly from the render loop — never allocates, never re-renders. */
export const selection = state

function emit() {
  for (const fn of listeners) fn()
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Snapshot identity must be stable between emits or React will loop.
let snapshot: SelectionState = { ...state }
function refresh() {
  snapshot = { ...state }
  emit()
}
const getSnapshot = () => snapshot

export function setHovered(id: string | null) {
  if (state.hovered === id) return
  state.hovered = id
  refresh()
}

export function setSelected(id: string | null) {
  if (state.selected === id) return
  state.selected = id
  state.transitioning = true
  refresh()
  window.setTimeout(() => {
    state.transitioning = false
    refresh()
  }, 900)
}

export function useSelection() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
