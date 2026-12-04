/**
 * Scroll-driven camera. A small keyframe track carries it from the wide
 * portrait framing, through the face, into the skull, then back out to reveal
 * the brain. Selecting a neuron overrides the track and flies the camera to it;
 * closing the panel hands control back to the scroll position.
 *
 * All damped, all per-frame, never a React render.
 */

import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { caps } from '../../lib/capabilities'
import { damp, scroll, smoothstep } from '../../lib/scrollState'
import { selection } from '../../state/selection'

interface Key {
  t: number
  pos: [number, number, number]
  look: [number, number, number]
}

/**
 * The cinematic track, in brain space.
 *
 * The camera closes on the face and stops just short of it — flying all the way
 * through the cloud only produced a formless white-out, because inside a
 * particle field there is nothing left to read. So the dissolve happens in
 * front of the lens instead, and the camera orbits back out as the brain forms.
 */
const TRACK: Key[] = [
  { t: 0.0, pos: [0, 0.08, 6.6], look: [0, 0.08, 0] },
  { t: 0.22, pos: [0.04, 0.26, 4.1], look: [0, 0.26, 0] },
  { t: 0.4, pos: [0.0, 0.36, 2.35], look: [0, 0.36, 0] },
  { t: 0.58, pos: [0.45, 0.3, 3.0], look: [0, 0.1, 0] },
  { t: 0.78, pos: [1.5, 0.78, 4.35], look: [0, 0, 0] },
  { t: 1.0, pos: [0.25, 0.45, 5.5], look: [0, 0, 0] },
]

// A phone's frustum is far narrower than a laptop's, so the same camera
// distance crops the brain off both edges. Back off hard.
const MOBILE_PULLBACK = 1.95

function sampleTrack(t: number, pos: THREE.Vector3, look: THREE.Vector3) {
  let i = 0
  while (i < TRACK.length - 2 && t > TRACK[i + 1].t) i++
  const a = TRACK[i]
  const b = TRACK[i + 1]
  const k = smoothstep((t - a.t) / Math.max(1e-5, b.t - a.t))
  pos.set(
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k,
  )
  look.set(
    a.look[0] + (b.look[0] - a.look[0]) * k,
    a.look[1] + (b.look[1] - a.look[1]) * k,
    a.look[2] + (b.look[2] - a.look[2]) * k,
  )
}

interface Props {
  brainGroup: React.RefObject<THREE.Group | null>
  neuronPositions: Record<string, THREE.Vector3>
}

export function CameraRig({ brainGroup, neuronPositions }: Props) {
  const { camera, size } = useThree()

  const desiredPos = useRef(new THREE.Vector3(0, 0.08, 6.6))
  const desiredLook = useRef(new THREE.Vector3(0, 0.08, 0))
  const currentLook = useRef(new THREE.Vector3(0, 0.08, 0))
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 })

  const tmpPos = new THREE.Vector3()
  const tmpLook = new THREE.Vector3()
  const world = new THREE.Vector3()
  const forward = new THREE.Vector3()
  const right = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05)
    const portrait = size.width < 860
    const pull = portrait ? MOBILE_PULLBACK : 1

    sampleTrack(scroll.t, tmpPos, tmpLook)
    // Phones see a narrower slice of the frustum — back off so the brain fits.
    if (portrait) tmpPos.multiplyScalar(pull)

    const focusId = selection.selected
    const focus = focusId ? neuronPositions[focusId] : undefined

    if (focus && brainGroup.current) {
      // The brain rotates, so the neuron's world position must be recomputed.
      world.copy(focus)
      brainGroup.current.localToWorld(world)

      const outward = world.clone().normalize()
      const dist = portrait ? 4.0 : 3.5
      tmpPos.copy(world).addScaledVector(outward, dist).addScaledVector(up, 0.35)
      tmpLook.copy(world)

      // Nudge the subject clear of the panel: left of frame on desktop, up on mobile.
      forward.copy(tmpLook).sub(tmpPos).normalize()
      right.copy(forward).cross(up).normalize()
      if (portrait) {
        tmpPos.addScaledVector(up, 0.8)
        tmpLook.addScaledVector(up, 0.8)
      } else {
        tmpPos.addScaledVector(right, 1.15)
        tmpLook.addScaledVector(right, 1.15)
      }
    } else if (portrait && scroll.charge > 0) {
      // On a phone the controls own the bottom of the screen, so lift the brain
      // into the empty upper half rather than letting the rail cover its stem.
      tmpLook.y -= 0.5 * scroll.charge
    } else {
      // While exploring on a wide screen, drift the brain right of centre so the
      // heading in the top-left corner is not fighting it for the same pixels.
      if (!portrait && scroll.charge > 0) {
        forward.copy(tmpLook).sub(tmpPos).normalize()
        right.copy(forward).cross(up).normalize()
        tmpPos.addScaledVector(right, -0.75 * scroll.charge)
        tmpLook.addScaledVector(right, -0.75 * scroll.charge)
      }
    }

    if (!focus && !caps.reducedMotion) {
      // Parallax only while free-looking; it would fight a focused camera.
      const p = pointer.current
      p.tx = state.pointer.x
      p.ty = state.pointer.y
      p.x = damp(p.x, p.tx, 3, step)
      p.y = damp(p.y, p.ty, 3, step)
      const amount = 0.45 * scroll.charge + 0.12
      tmpPos.x += p.x * amount
      tmpPos.y += p.y * amount * 0.6
    }

    desiredPos.current.copy(tmpPos)
    desiredLook.current.copy(tmpLook)

    const lambda = focus ? 4.5 : 7
    camera.position.set(
      damp(camera.position.x, desiredPos.current.x, lambda, step),
      damp(camera.position.y, desiredPos.current.y, lambda, step),
      damp(camera.position.z, desiredPos.current.z, lambda, step),
    )
    currentLook.current.set(
      damp(currentLook.current.x, desiredLook.current.x, lambda, step),
      damp(currentLook.current.y, desiredLook.current.y, lambda, step),
      damp(currentLook.current.z, desiredLook.current.z, lambda, step),
    )
    camera.lookAt(currentLook.current)
  })

  return null
}
