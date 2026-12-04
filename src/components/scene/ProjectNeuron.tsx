/**
 * One interactive neuron per project: a hot core, an additive halo, a pulsing
 * ring that signals "clickable", and a holographic label.
 *
 * Pointer events cover mouse, pen and touch. The same neuron is also reachable
 * from the DOM project rail, so nothing here is hover-only.
 */

import { Billboard, Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Project } from '../../data/projects'
import { clusterById } from '../../data/projects'
import { damp, scroll } from '../../lib/scrollState'
import { selection, setHovered } from '../../state/selection'
import { caps } from '../../lib/capabilities'

const haloVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const haloFrag = /* glsl */ `
  uniform vec3  uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - vec2(0.5)) * 2.0;
    float glow = pow(max(0.0, 1.0 - d), 2.6);
    float core = pow(max(0.0, 1.0 - d * 2.4), 3.0);
    gl_FragColor = vec4(uColor * (0.8 + core * 1.6), (glow * 0.55 + core * 0.7) * uIntensity);
  }
`

const ringFrag = /* glsl */ `
  uniform vec3  uColor;
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - vec2(0.5)) * 2.0;
    // An expanding annulus — the "tap me" cue.
    float wave = fract(uTime * 0.55);
    float r = 0.35 + wave * 0.6;
    float band = smoothstep(0.1, 0.0, abs(d - r));
    float fade = 1.0 - wave;
    gl_FragColor = vec4(uColor, band * fade * uIntensity * 0.6);
  }
`

interface Props {
  project: Project
  position: THREE.Vector3
  onActivate: (id: string) => void
}

export function ProjectNeuron({ project, position, onActivate }: Props) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const [labelVisible, setLabelVisible] = useState(false)

  const cluster = clusterById[project.cluster]

  const { haloMat, ringMat, coreMat } = useMemo(() => {
    const color = new THREE.Color(cluster.color)
    return {
      haloMat: new THREE.ShaderMaterial({
        vertexShader: haloVert,
        fragmentShader: haloFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: color }, uIntensity: { value: 0 } },
      }),
      ringMat: new THREE.ShaderMaterial({
        vertexShader: haloVert,
        fragmentShader: ringFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: color },
          uIntensity: { value: 0 },
          uTime: { value: Math.random() * 10 },
        },
      }),
      coreMat: new THREE.MeshBasicMaterial({
        color: color.clone().lerp(new THREE.Color('#ffffff'), 0.45),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    }
  }, [cluster.color])

  // Interaction is meaningless until the brain exists.
  const interactive = () => scroll.charge > 0.25

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive()) return
    e.stopPropagation()
    setHovered(project.id)
    document.body.style.cursor = 'pointer'
  }

  const out = () => {
    if (selection.hovered === project.id) setHovered(null)
    document.body.style.cursor = ''
  }

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive()) return
    e.stopPropagation()
    onActivate(project.id)
  }

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    const active = selection.selected === project.id
    const hot = active || selection.hovered === project.id
    const dimmed = selection.selected !== null && !active

    const base = scroll.charge
    const target = base * (dimmed ? 0.25 : 1) * (hot ? 1.75 : 1)

    haloMat.uniforms.uIntensity.value = damp(
      haloMat.uniforms.uIntensity.value as number,
      target,
      9,
      step,
    )
    coreMat.opacity = damp(coreMat.opacity, Math.min(1, target * 1.1), 9, step)

    ringMat.uniforms.uTime.value += step
    ringMat.uniforms.uIntensity.value = damp(
      ringMat.uniforms.uIntensity.value as number,
      base > 0.5 && !dimmed ? (hot ? 1 : 0.45) : 0,
      6,
      step,
    )

    if (core.current) {
      const pulse = 1 + Math.sin(performance.now() * 0.003 + position.x * 4) * 0.08
      const s = damp(core.current.scale.x, (hot ? 1.5 : 1) * pulse, 10, step)
      core.current.scale.setScalar(s)
    }

    // Labelled on hover or keyboard focus only. Five labels at once turned the
    // brain into a word cloud, and the selected project is already named by the
    // panel, so neither case earns a floating caption.
    const shouldLabel = base > 0.4 && hot && !active
    if (shouldLabel !== labelVisible) setLabelVisible(shouldLabel)
  })

  const haloSize = 0.3
  // A generous invisible target: small neurons are miserable to tap.
  const hitRadius = caps.touch ? 0.3 : 0.2

  return (
    <group ref={group} position={position}>
      <Billboard>
        <mesh material={haloMat} renderOrder={2}>
          <planeGeometry args={[haloSize, haloSize]} />
        </mesh>
        <mesh material={ringMat} renderOrder={3}>
          <planeGeometry args={[haloSize * 2.4, haloSize * 2.4]} />
        </mesh>
      </Billboard>

      <mesh ref={core} material={coreMat} renderOrder={4}>
        <sphereGeometry args={[0.028, 14, 14]} />
      </mesh>

      {/* Hit target — invisible, but always present for pointer and touch. */}
      <mesh
        onPointerOver={over}
        onPointerOut={out}
        onClick={click}
        visible={false}
        raycast={THREE.Mesh.prototype.raycast}
      >
        <sphereGeometry args={[hitRadius, 10, 10]} />
      </mesh>

      {labelVisible && (
        <Html
          center
          distanceFactor={5}
          zIndexRange={[20, 10]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div
            style={{ ['--c' as string]: cluster.color }}
            className="w-max max-w-[15rem] -translate-y-[2.6rem] text-center"
          >
            <div
              className="font-mono text-[0.52rem] tracking-[0.26em] uppercase"
              style={{ color: cluster.color }}
            >
              {cluster.shortName} · {project.category}
            </div>
            <div className="mt-1 font-display text-[0.95rem] leading-tight font-medium text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
              {project.name}
            </div>
            <div className="mx-auto mt-1.5 h-px w-10 opacity-70" style={{ background: cluster.color }} />
          </div>
        </Html>
      )}
    </group>
  )
}

interface FieldProps {
  nodes: { project: Project; position: THREE.Vector3 }[]
  onActivate: (id: string) => void
}

export function ProjectNeurons({ nodes, onActivate }: FieldProps) {
  return (
    <group>
      {nodes.map((n) => (
        <ProjectNeuron
          key={n.project.id}
          project={n.project}
          position={n.position}
          onActivate={onActivate}
        />
      ))}
    </group>
  )
}
