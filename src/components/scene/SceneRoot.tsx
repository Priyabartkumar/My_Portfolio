/**
 * The single persistent WebGL canvas, fixed behind the whole document.
 *
 * It owns the brain group — whose rotation is shared by the morph field, the
 * connectome and the project neurons — plus the camera rig and the post chain.
 * Everything heavy is built once and sized by the capability tier.
 */

import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { BlendFunction, KernelSize } from 'postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { caps } from '../../lib/capabilities'
import { buildBrainCloud } from '../../lib/brain'
import { buildGraph } from '../../lib/graph'
import { samplePortrait, type PortraitCloud } from '../../lib/portrait'
import { scroll } from '../../lib/scrollState'
import { profile } from '../../data/profile'
import { selection, setSelected } from '../../state/selection'
import { MorphField } from './MorphField'
import { NeuralNetwork } from './NeuralNetwork'
import { ProjectNeurons } from './ProjectNeuron'
import { CameraRig } from './CameraRig'
import { Atmosphere, Dust } from './Environment'

/**
 * Rotates the brain, scaled by morph progress so the portrait is never skewed.
 * The same group is handed to the camera rig for world-space focus maths.
 */
function BrainGroup({
  groupRef,
  children,
}: {
  groupRef: React.RefObject<THREE.Group | null>
  children: React.ReactNode
}) {
  const spin = useRef(0)

  useFrame((_, dt) => {
    const g = groupRef.current
    if (!g) return
    const step = Math.min(dt, 0.05)
    // Nearly stop while a neuron is focused; the camera is locked to it.
    const speed = selection.selected ? 0.012 : 0.075
    spin.current += step * speed * scroll.morph
    g.rotation.y = spin.current
    g.rotation.x = Math.sin(spin.current * 0.6) * 0.06 * scroll.morph
  })

  return (
    <group ref={groupRef} name="brain">
      {children}
    </group>
  )
}

function Scene({
  portrait,
  onOpenProject,
}: {
  portrait: PortraitCloud
  onOpenProject: (id: string) => void
}) {
  const brainRef = useRef<THREE.Group>(null)

  const brain = useMemo(
    () => buildBrainCloud(Math.min(portrait.count, caps.portraitParticles)),
    [portrait.count],
  )
  const graph = useMemo(() => buildGraph(caps.fieldNeurons), [])

  const neuronPositions = useMemo(() => {
    const map: Record<string, THREE.Vector3> = {}
    for (const n of graph.projectNodes) map[n.project.id] = n.position
    return map
  }, [graph])

  return (
    <>
      <CameraRig brainGroup={brainRef} neuronPositions={neuronPositions} />
      <Atmosphere />
      <Dust count={caps.ambientParticles} />

      <BrainGroup groupRef={brainRef}>
        <MorphField portrait={portrait} brain={brain} />
        <NeuralNetwork graph={graph} />
        <ProjectNeurons nodes={graph.projectNodes} onActivate={onOpenProject} />
      </BrainGroup>
    </>
  )
}

function Effects() {
  if (!caps.bloom) return null
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      <Bloom
        intensity={caps.tier === 'high' ? 1.1 : 0.82}
        luminanceThreshold={0.17}
        luminanceSmoothing={0.35}
        kernelSize={caps.tier === 'high' ? KernelSize.LARGE : KernelSize.MEDIUM}
        mipmapBlur
      />
      <Vignette offset={0.26} darkness={0.7} blendFunction={BlendFunction.NORMAL} />
    </EffectComposer>
  )
}

interface Props {
  onOpenProject: (id: string) => void
  onReady?: () => void
  /** Called if the scene cannot be built, so the page can fall back to 2D. */
  onFail?: () => void
}

export function SceneRoot({ onOpenProject, onReady, onFail }: Props) {
  const [portrait, setPortrait] = useState<PortraitCloud | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    samplePortrait(profile.portrait, caps.portraitParticles)
      .then((cloud) => {
        if (!alive) return
        setPortrait(cloud)
        onReady?.()
      })
      .catch(() => {
        if (!alive) return
        // Without the portrait there is no morph and no hero, so hand the whole
        // page over to the flat layout rather than leaving an empty stage.
        setFailed(true)
        onFail?.()
      })
    return () => {
      alive = false
    }
  }, [onReady, onFail])

  if (failed) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        className="pointer-events-auto"
        dpr={caps.dpr}
        gl={{
          antialias: caps.antialias,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        camera={{ fov: 42, near: 0.05, far: 140, position: [0, 0.08, 6.6] }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color('#04060f'), 1)
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
        // Clicking empty space closes whatever project is focused.
        onPointerMissed={() => {
          if (selection.selected) setSelected(null)
        }}
      >
        <Suspense fallback={null}>
          {portrait && <Scene portrait={portrait} onOpenProject={onOpenProject} />}
          <Effects />
        </Suspense>
      </Canvas>
    </div>
  )
}
