/**
 * The space the brain hangs in: a slow drift of fine dust and a pair of
 * coloured volumes that give the void some depth. Both are cheap — one Points
 * draw and two additive billboards.
 */

import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { damp, scroll } from '../../lib/scrollState'

const dustVert = /* glsl */ `
  uniform float uTime;
  uniform float uResScale;
  uniform float uOpacity;

  attribute float aSeed;
  attribute float aScale;
  attribute vec3  aColor;

  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    // Lazy convection, never a straight line.
    pos.x += sin(uTime * 0.09 + aSeed * 31.0) * 0.9;
    pos.y += cos(uTime * 0.07 + aSeed * 17.0) * 0.7;
    pos.z += sin(uTime * 0.06 + aSeed * 53.0) * 0.9;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.45 + 0.55 * sin(uTime * 0.9 + aSeed * 80.0);
    vColor = aColor;
    vAlpha = uOpacity * twinkle;
    gl_PointSize = clamp(aScale * 0.03 * uResScale / max(0.05, -mv.z), 0.0, 9.0);
  }
`

const dustFrag = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, d) * vAlpha);
  }
`

const nebulaFrag = /* glsl */ `
  uniform vec3  uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - vec2(0.5)) * 2.0;
    float g = pow(max(0.0, 1.0 - d), 3.0);
    gl_FragColor = vec4(uColor, g * uOpacity);
  }
`

const nebulaVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export function Dust({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const scale = new Float32Array(count)
    const color = new Float32Array(count * 3)

    const cool = new THREE.Color('#9fd4ff')
    const warm = new THREE.Color('#7c5cff')
    const tmp = new THREE.Color()

    for (let i = 0; i < count; i++) {
      // A hollow shell around the brain so dust never fills the subject.
      const r = 5 + Math.pow(Math.random(), 0.6) * 16
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(Math.random() * 2 - 1)
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r
      pos[i * 3 + 1] = Math.cos(phi) * r * 0.75
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r

      seed[i] = Math.random()
      scale[i] = 0.8 + Math.random() * 2.4
      tmp.copy(cool).lerp(warm, Math.random() * 0.8)
      color[i * 3] = tmp.r
      color[i * 3 + 1] = tmp.g
      color[i * 3 + 2] = tmp.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30)

    const mat = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.5 },
        uResScale: { value: 450 },
      },
    })

    return { geometry: geo, material: mat }
  }, [count])

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05)
    material.uniforms.uResScale.value = state.size.height * state.viewport.dpr * 0.5
    material.uniforms.uTime.value += step
    // Thin out during the burst so the morph stays legible.
    const target = 0.26 + scroll.charge * 0.34 - Math.sin(scroll.morph * Math.PI) * 0.12
    material.uniforms.uOpacity.value = damp(
      material.uniforms.uOpacity.value as number,
      target,
      5,
      step,
    )
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}

function Nebula({
  color,
  position,
  scale,
  opacity,
}: {
  color: string
  position: [number, number, number]
  scale: number
  opacity: number
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nebulaVert,
        fragmentShader: nebulaFrag,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
        },
      }),
    [color, opacity],
  )

  return (
    <mesh position={position} material={material} renderOrder={-1}>
      <planeGeometry args={[scale, scale]} />
    </mesh>
  )
}

export function Atmosphere() {
  return (
    <group>
      <Nebula color="#0d4a7a" position={[-6, 2.5, -9]} scale={22} opacity={0.3} />
      <Nebula color="#4a2a9a" position={[7, -3, -11]} scale={26} opacity={0.26} />
      <Nebula color="#00586b" position={[1, 5, -14]} scale={18} opacity={0.18} />
    </group>
  )
}
