/**
 * Ambient neurons, synaptic connections and the electrical signals travelling
 * along them.
 *
 * Three draw calls total: one Points for the nodes, one LineSegments for the
 * synapses, one Points for the signals. Highlighting a project's pathways is a
 * single attribute upload, not a rebuild.
 */

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { BrainGraph } from '../../lib/graph'
import { damp, scroll } from '../../lib/scrollState'
import { selection } from '../../state/selection'
import { caps } from '../../lib/capabilities'

/* ---------------- nodes ---------------- */

const nodeVert = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform float uResScale;
  uniform float uSize;

  attribute vec3  aColor;
  attribute float aSeed;
  attribute float aScale;

  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position + vec3(
      sin(uTime * 0.6 + aSeed * 30.0),
      cos(uTime * 0.5 + aSeed * 21.0),
      sin(uTime * 0.7 + aSeed * 44.0)
    ) * 0.02;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float fire = 0.5 + 0.5 * sin(uTime * 2.0 + aSeed * 60.0);
    vColor = aColor * (0.7 + fire * 0.9);
    vAlpha = uCharge * (0.45 + fire * 0.4) * smoothstep(0.12, 1.3, -mv.z);
    gl_PointSize = clamp(
      uSize * aScale * uResScale / max(0.05, -mv.z) * (0.85 + fire * 0.35), 0.0, 18.0);
  }
`

const sparkFrag = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.0, d);
    float core = smoothstep(0.2, 0.0, d);
    gl_FragColor = vec4(vColor + vec3(core) * 0.7, edge * edge * vAlpha);
  }
`

/* ---------------- synapses ---------------- */

const linkVert = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;

  attribute vec3  aColor;
  attribute float aStrength;
  attribute float aSeed;
  attribute float aHighlight;

  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

    // Synapses illuminate progressively, each on its own schedule.
    float wake = smoothstep(aSeed * 0.55, aSeed * 0.55 + 0.45, uCharge);
    float breathe = 0.6 + 0.4 * sin(uTime * 1.1 + aSeed * 40.0);

    vColor = mix(aColor, vec3(1.0), aHighlight * 0.55);
    vAlpha = wake * aStrength * breathe * mix(0.3, 1.0, aHighlight);
  }
`

const linkFrag = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(vColor, vAlpha);
  }
`

/* ---------------- travelling signals ---------------- */

const signalVert = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform float uResScale;

  attribute vec3  aStart;
  attribute vec3  aEnd;
  attribute vec3  aColor;
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aHighlight;

  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    float t = fract(uTime * aSpeed + aOffset);
    vec3 pos = mix(aStart, aEnd, t);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    // Fade in and out at the ends so signals arrive rather than pop.
    float ends = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.86, t);

    vColor = mix(aColor, vec3(1.0), aHighlight * 0.6);
    vAlpha = uCharge * ends * mix(0.75, 1.0, aHighlight);
    gl_PointSize = clamp(
      (0.018 + aHighlight * 0.024) * uResScale / max(0.05, -mv.z), 0.0, 20.0);
  }
`

interface Props {
  graph: BrainGraph
}

export function NeuralNetwork({ graph }: Props) {
  const highlightRef = useRef<{ links: THREE.BufferAttribute; signals: THREE.BufferAttribute }>(
    null,
  )
  const lastHighlight = useRef<string | null>(null)

  const built = useMemo(() => {
    const { nodes, links } = graph

    /* nodes ------------------------------------------------------- */
    const nCount = nodes.length
    const nPos = new Float32Array(nCount * 3)
    const nCol = new Float32Array(nCount * 3)
    const nSeed = new Float32Array(nCount)
    const nScale = new Float32Array(nCount)

    nodes.forEach((n, i) => {
      nPos[i * 3] = n.position.x
      nPos[i * 3 + 1] = n.position.y
      nPos[i * 3 + 2] = n.position.z
      nCol[i * 3] = n.color.r
      nCol[i * 3 + 1] = n.color.g
      nCol[i * 3 + 2] = n.color.b
      nSeed[i] = Math.random()
      // Project neurons get their own brighter mesh, so keep these modest.
      nScale[i] = n.project ? 0 : 0.6 + Math.random() * 0.7
    })

    const nodeGeo = new THREE.BufferGeometry()
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3))
    nodeGeo.setAttribute('aColor', new THREE.BufferAttribute(nCol, 3))
    nodeGeo.setAttribute('aSeed', new THREE.BufferAttribute(nSeed, 1))
    nodeGeo.setAttribute('aScale', new THREE.BufferAttribute(nScale, 1))

    const nodeMat = new THREE.ShaderMaterial({
      vertexShader: nodeVert,
      fragmentShader: sparkFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uSize: { value: 0.034 },
        uResScale: { value: 450 },
      },
    })

    /* synapses ---------------------------------------------------- */
    const lCount = links.length
    const lPos = new Float32Array(lCount * 6)
    const lCol = new Float32Array(lCount * 6)
    const lStrength = new Float32Array(lCount * 2)
    const lSeed = new Float32Array(lCount * 2)
    const lHighlight = new Float32Array(lCount * 2)

    const mixed = new THREE.Color()
    links.forEach((l, i) => {
      const a = nodes[l.a]
      const b = nodes[l.b]
      lPos.set([a.position.x, a.position.y, a.position.z], i * 6)
      lPos.set([b.position.x, b.position.y, b.position.z], i * 6 + 3)

      mixed.copy(a.color).lerp(b.color, 0.5)
      lCol.set([mixed.r, mixed.g, mixed.b], i * 6)
      lCol.set([mixed.r, mixed.g, mixed.b], i * 6 + 3)

      const s = 0.25 + l.strength * 0.75
      lStrength[i * 2] = s
      lStrength[i * 2 + 1] = s
      const seed = Math.random()
      lSeed[i * 2] = seed
      lSeed[i * 2 + 1] = seed
    })

    const linkGeo = new THREE.BufferGeometry()
    linkGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3))
    linkGeo.setAttribute('aColor', new THREE.BufferAttribute(lCol, 3))
    linkGeo.setAttribute('aStrength', new THREE.BufferAttribute(lStrength, 1))
    linkGeo.setAttribute('aSeed', new THREE.BufferAttribute(lSeed, 1))
    const linkHighlightAttr = new THREE.BufferAttribute(lHighlight, 1)
    linkHighlightAttr.setUsage(THREE.DynamicDrawUsage)
    linkGeo.setAttribute('aHighlight', linkHighlightAttr)

    const linkMat = new THREE.ShaderMaterial({
      vertexShader: linkVert,
      fragmentShader: linkFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uCharge: { value: 0 } },
    })

    /* signals ----------------------------------------------------- */
    // One signal per link on capable devices, every other link otherwise.
    const step = caps.tier === 'high' ? 1 : caps.tier === 'medium' ? 2 : 4
    const signalLinks: number[] = []
    for (let i = 0; i < lCount; i += step) signalLinks.push(i)

    const sCount = signalLinks.length
    const sStart = new Float32Array(sCount * 3)
    const sEnd = new Float32Array(sCount * 3)
    const sCol = new Float32Array(sCount * 3)
    const sOffset = new Float32Array(sCount)
    const sSpeed = new Float32Array(sCount)
    const sHighlight = new Float32Array(sCount)
    const sPos = new Float32Array(sCount * 3) // required attribute, unused

    signalLinks.forEach((li, i) => {
      const l = links[li]
      const a = nodes[l.a]
      const b = nodes[l.b]
      // Randomise direction so traffic is not all flowing the same way.
      const flip = Math.random() < 0.5
      const from = flip ? b : a
      const to = flip ? a : b
      sStart.set([from.position.x, from.position.y, from.position.z], i * 3)
      sEnd.set([to.position.x, to.position.y, to.position.z], i * 3)
      mixed.copy(a.color).lerp(b.color, 0.5).lerp(new THREE.Color('#fff4e2'), 0.25)
      sCol.set([mixed.r, mixed.g, mixed.b], i * 3)
      sOffset[i] = Math.random()
      sSpeed[i] = 0.12 + Math.random() * 0.26
    })

    const signalGeo = new THREE.BufferGeometry()
    signalGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3))
    signalGeo.setAttribute('aStart', new THREE.BufferAttribute(sStart, 3))
    signalGeo.setAttribute('aEnd', new THREE.BufferAttribute(sEnd, 3))
    signalGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3))
    signalGeo.setAttribute('aOffset', new THREE.BufferAttribute(sOffset, 1))
    signalGeo.setAttribute('aSpeed', new THREE.BufferAttribute(sSpeed, 1))
    const signalHighlightAttr = new THREE.BufferAttribute(sHighlight, 1)
    signalHighlightAttr.setUsage(THREE.DynamicDrawUsage)
    signalGeo.setAttribute('aHighlight', signalHighlightAttr)
    signalGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6)

    const signalMat = new THREE.ShaderMaterial({
      vertexShader: signalVert,
      fragmentShader: sparkFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uResScale: { value: 450 },
      },
    })

    // Map link index → signal slot, for highlighting.
    const signalSlotByLink = new Map<number, number>()
    signalLinks.forEach((li, i) => signalSlotByLink.set(li, i))

    return {
      nodeGeo,
      nodeMat,
      linkGeo,
      linkMat,
      signalGeo,
      signalMat,
      linkHighlightAttr,
      signalHighlightAttr,
      signalSlotByLink,
    }
  }, [graph])

  highlightRef.current = {
    links: built.linkHighlightAttr,
    signals: built.signalHighlightAttr,
  }

  useEffect(() => {
    return () => {
      built.nodeGeo.dispose()
      built.nodeMat.dispose()
      built.linkGeo.dispose()
      built.linkMat.dispose()
      built.signalGeo.dispose()
      built.signalMat.dispose()
    }
  }, [built])

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05)
    const res = state.size.height * state.viewport.dpr * 0.5
    built.nodeMat.uniforms.uResScale.value = res
    built.signalMat.uniforms.uResScale.value = res
    const charge = damp(built.nodeMat.uniforms.uCharge.value as number, scroll.charge, 7, step)

    built.nodeMat.uniforms.uTime.value += step
    built.nodeMat.uniforms.uCharge.value = charge
    built.linkMat.uniforms.uTime.value += step
    built.linkMat.uniforms.uCharge.value = charge
    built.signalMat.uniforms.uTime.value += step
    built.signalMat.uniforms.uCharge.value = charge

    // Repaint highlight attributes only when the active project changes.
    const active = selection.selected ?? selection.hovered
    if (active !== lastHighlight.current) {
      lastHighlight.current = active
      const links = built.linkHighlightAttr.array as Float32Array
      const signals = built.signalHighlightAttr.array as Float32Array
      links.fill(0)
      signals.fill(0)

      if (active) {
        for (const li of graph.linksByProject[active] ?? []) {
          links[li * 2] = 1
          links[li * 2 + 1] = 1
          const slot = built.signalSlotByLink.get(li)
          if (slot !== undefined) signals[slot] = 1
        }
      }
      built.linkHighlightAttr.needsUpdate = true
      built.signalHighlightAttr.needsUpdate = true
    }
  })

  return (
    <group>
      <points geometry={built.nodeGeo} material={built.nodeMat} frustumCulled={false} />
      <lineSegments geometry={built.linkGeo} material={built.linkMat} frustumCulled={false} />
      <points geometry={built.signalGeo} material={built.signalMat} frustumCulled={false} />
    </group>
  )
}
