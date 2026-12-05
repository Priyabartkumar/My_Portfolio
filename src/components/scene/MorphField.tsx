/**
 * The portrait → brain morph.
 *
 * One particle system, two position attributes. Every particle knows where it
 * sits in the photograph and where it belongs in the brain; a single uniform
 * slides it between the two. Each particle carries a stagger offset so the
 * change ripples across the face rather than snapping, and a burst direction so
 * it flies apart at mid-morph before reassembling — that mid-flight scatter is
 * what sells the transition as entering someone's mind.
 *
 * Nothing here re-renders: the frame loop writes uniforms directly.
 */

import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { clusters } from '../../data/projects'
import { damp, scroll } from '../../lib/scrollState'
import { selection } from '../../state/selection'
import type { BrainPointCloud } from '../../lib/brain'
import type { PortraitCloud } from '../../lib/portrait'

export const BRAIN_SCALE = 1.85

const vertexShader = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uBurst;
  uniform float uResScale;
  uniform float uCharge;
  uniform float uFocus;
  uniform float uReveal;

  attribute vec3  aBrain;
  attribute vec3  aPhotoColor;
  attribute vec3  aBrainColor;
  attribute float aStagger;
  attribute float aSeed;
  attribute float aScale;

  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    // Ripple the morph across the cloud instead of moving everything at once.
    float local = clamp((uMorph - aStagger * 0.34) / 0.66, 0.0, 1.0);
    float e = local * local * (3.0 - 2.0 * local);

    // 'position' holds the photograph layout; aBrain holds the destination.
    vec3 pos = mix(position, aBrain, e);

    // Mid-flight scatter: peaks at e = 0.5, zero at both ends.
    vec3 dir = normalize(vec3(
      sin(aSeed * 91.37),
      cos(aSeed * 47.21),
      sin(aSeed * 23.89 + 1.7)
    ) + vec3(0.0001));
    float burst = sin(e * 3.14159265);
    pos += dir * burst * uBurst * (0.35 + aSeed * 0.9);

    // Living idle drift once the brain has formed.
    pos += vec3(
      sin(uTime * 0.7 + aSeed * 60.0),
      cos(uTime * 0.6 + aSeed * 43.0),
      sin(uTime * 0.5 + aSeed * 77.0)
    ) * (e * 0.016);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    // Synapses firing: a travelling brightness wave through the tissue.
    float pulse = 0.5 + 0.5 * sin(uTime * 1.6 + pos.y * 3.2 + aSeed * 20.0);
    float lit = mix(1.0, 0.55 + pulse * 0.85, uCharge * e);

    vColor = mix(aPhotoColor, aBrainColor, e) * lit;
    // uReveal cross-dissolves this cloud in as the crisp hero photo fades out.
    // Particles about to pass the lens fade out, so flying through the cloud
    // reads as motion rather than a white-out.
    float near = smoothstep(0.12, 1.3, -mv.z);
    vAlpha = mix(0.92, 0.58, e) * (1.0 - burst * 0.28) * mix(1.0, 0.42, uFocus) * uReveal * near;

    // Scale with the render buffer so a particle is a real size on screen,
    // and clamp so pushing the camera through the cloud cannot blow it up.
    gl_PointSize = clamp(uSize * aScale * uResScale / max(0.05, -mv.z), 0.0, 9.0);
  }
`

const fragmentShader = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    // Soft round sprite with a hot core — cheaper and crisper than a texture.
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.06, d);
    float core = smoothstep(0.26, 0.0, d);
    gl_FragColor = vec4(vColor + vec3(core) * 0.5, edge * vAlpha);
  }
`

interface Props {
  portrait: PortraitCloud
  brain: BrainPointCloud
}

export function MorphField({ portrait, brain }: Props) {
  const { geometry, material } = useMemo(() => {
    const count = Math.min(portrait.count, brain.count)

    const geo = new THREE.BufferGeometry()
    const photo = portrait.positions.slice(0, count * 3)
    const photoColor = portrait.colors.slice(0, count * 3)

    const brainPos = new Float32Array(count * 3)
    const brainColor = new Float32Array(count * 3)
    const stagger = new Float32Array(count)
    const seed = new Float32Array(count)
    const scale = new Float32Array(count)

    // Pre-resolve cluster tints so the brain is colour-coded by domain.
    const anchors = clusters.map((c) => ({
      pos: new THREE.Vector3(...c.anchor).multiplyScalar(BRAIN_SCALE),
      color: new THREE.Color(c.color),
    }))
    const base = new THREE.Color('#8d8373')
    const tmp = new THREE.Color()
    const p = new THREE.Vector3()

    for (let i = 0; i < count; i++) {
      const x = brain.positions[i * 3] * BRAIN_SCALE
      const y = brain.positions[i * 3 + 1] * BRAIN_SCALE
      const z = brain.positions[i * 3 + 2] * BRAIN_SCALE
      brainPos[i * 3] = x
      brainPos[i * 3 + 1] = y
      brainPos[i * 3 + 2] = z

      p.set(x, y, z)
      let best = 0
      let bestD = Infinity
      for (let a = 0; a < anchors.length; a++) {
        const d = p.distanceToSquared(anchors[a].pos)
        if (d < bestD) {
          bestD = d
          best = a
        }
      }
      // Falloff: near an anchor the domain colour dominates, far out it is ash.
      const influence = Math.max(0, 1 - Math.sqrt(bestD) / 2.5)
      tmp.copy(base).lerp(anchors[best].color, influence * 0.95)
      // The stem and cerebellum stay cool and neutral.
      if (brain.region[i] > 0.5) tmp.lerp(base, 0.55)

      brainColor[i * 3] = tmp.r
      brainColor[i * 3 + 1] = tmp.g
      brainColor[i * 3 + 2] = tmp.b

      // Stagger by height so the dissolve sweeps from the crown downward.
      const h = (y / (BRAIN_SCALE * 1.2) + 1) * 0.5
      stagger[i] = Math.min(1, Math.max(0, 1 - h) * 0.7 + Math.random() * 0.3)
      seed[i] = Math.random()
      // Portrait detail sets the photo-side size; the brain side is uniform, so
      // blend the two so a feature-heavy particle stays prominent throughout.
      const photoScale = portrait.scales[i] ?? 1
      scale[i] = photoScale * 0.75 + (0.55 + Math.random() * 0.7) * 0.55
    }

    geo.setAttribute('position', new THREE.BufferAttribute(photo, 3))
    geo.setAttribute('aPhotoColor', new THREE.BufferAttribute(photoColor, 3))
    geo.setAttribute('aBrain', new THREE.BufferAttribute(brainPos, 3))
    geo.setAttribute('aBrainColor', new THREE.BufferAttribute(brainColor, 3))
    geo.setAttribute('aStagger', new THREE.BufferAttribute(stagger, 1))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))
    // Particles leave their rest positions mid-burst, so bound generously
    // rather than letting three cull the cloud at the worst moment.
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8)

    const mat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMorph: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 0.024 },
        uBurst: { value: 0.55 },
        uResScale: { value: 450 },
        uCharge: { value: 0 },
        uFocus: { value: 0 },
        uReveal: { value: 0 },
      },
    })

    return { geometry: geo, material: mat }
  }, [portrait, brain])

  useFrame((state, dt) => {
    const u = material.uniforms
    const step = Math.min(dt, 0.05)
    u.uResScale.value = state.size.height * state.viewport.dpr * 0.5
    u.uTime.value += step
    u.uMorph.value = damp(u.uMorph.value as number, scroll.morph, 14, step)
    u.uCharge.value = damp(u.uCharge.value as number, scroll.charge, 8, step)
    u.uReveal.value = damp(u.uReveal.value as number, scroll.reveal, 12, step)
    u.uFocus.value = damp(u.uFocus.value as number, selection.selected ? 1 : 0, 6, step)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
