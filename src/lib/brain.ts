/**
 * Procedural brain geometry.
 *
 * There is no downloadable brain mesh in the bundle — the shape is generated
 * from an implicit surface so it costs a few kilobytes of code instead of a few
 * megabytes of GLB, and the point count scales with the device tier.
 *
 * Space: +x right hemisphere, +y crown, +z forehead.
 */

import type { ClusterId } from '../data/projects'

/** Deterministic PRNG so the brain is identical on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Sum-of-sinusoids field, ridged. Cheap, deterministic and — tuned like this —
 * reads as cortical folding rather than generic noise.
 */
function gyri(x: number, y: number, z: number): number {
  let n =
    Math.sin(x * 6.1 + Math.cos(y * 4.3) * 1.7) * Math.cos(z * 5.4 + Math.sin(x * 3.1) * 1.3)
  n += 0.5 * Math.sin(y * 9.4 + Math.cos(z * 7.1) * 2.1) * Math.cos(x * 8.6)
  n += 0.25 * Math.sin(z * 13.7 + x * 5.2 + y * 2.4)
  n /= 1.75
  return 1 - Math.abs(n) // ridges at 1
}

/** Cerebellum uses a tighter, more regular corrugation. */
function foliage(x: number, y: number, z: number): number {
  const n = Math.sin(y * 34 + z * 6) * 0.6 + Math.sin(x * 13 + y * 9) * 0.4
  return 1 - Math.abs(n)
}

/**
 * The cerebrum surface, for a unit direction.
 *
 * Both the particle cloud and the neuron placement go through here. They used
 * to compute the surface separately, and the project neurons ended up floating
 * clear of the tissue wherever the fissure or the lateral sulcus cut into it.
 */
export function cerebrumSurface(
  dirX: number,
  dirY: number,
  dirZ: number,
): [number, number, number] {
  const len = Math.hypot(dirX, dirY, dirZ) || 1
  const dx = dirX / len
  const dy = dirY / len
  const dz = dirZ / len

  // Base ellipsoid, longer front-to-back than it is wide.
  let rx = 0.74
  let ry = 0.7
  let rz = 0.97

  // Temporal lobes bulge low and wide; the frontal pole tapers.
  rx *= 1 + Math.max(0, -dy) * 0.14
  ry *= 1 - Math.max(0, dz) * 0.06
  rz *= 1 - Math.max(0, dy) * 0.08

  // Chunky, low-frequency folds: at the size this is rendered, fine noise just
  // reads as grain, so the gyri are deliberately coarse.
  let r = 1 + (gyri(dx * 2.6, dy * 2.6, dz * 2.6) - 0.55) * 0.16

  // Longitudinal fissure: a groove down the midline.
  r *= 1 - Math.exp(-(dx * dx) / 0.03) * 0.3

  // Lateral sulcus — the crease above the temporal lobe — is most of what makes
  // the silhouette read as a brain rather than an ovoid.
  const sulcus = Math.exp(-Math.pow((dy + 0.28 - dz * 0.14) * 3.0, 2))
  r *= 1 - sulcus * Math.min(1, Math.abs(dx) * 1.5) * 0.12

  let px = dx * rx * r
  let py = dy * ry * r
  const pz = dz * rz * r

  // Separate the hemispheres so the fissure reads as a gap, not a dent.
  px += Math.sign(px || 1) * 0.055 * (1 - Math.min(1, Math.abs(dy) * 1.3))

  // Flatten the underside, where the brain sits on the stem.
  if (py < -0.34) py = -0.34 + (py + 0.34) * 0.52

  return [px, py, pz]
}

export interface BrainPointCloud {
  positions: Float32Array
  /** 0 = cerebrum, 1 = cerebellum, 2 = stem — drives subtle colour variance. */
  region: Float32Array
  count: number
}

/**
 * Sample `count` points across the brain surface shell.
 * Points sit in a thin shell with inward jitter, which glows better than a
 * perfectly hollow surface while costing nothing extra.
 */
export function buildBrainCloud(count: number, seed = 1337): BrainPointCloud {
  const rand = mulberry32(seed)
  const positions = new Float32Array(count * 3)
  const region = new Float32Array(count)

  const nCerebrum = Math.floor(count * 0.78)
  const nCerebellum = Math.floor(count * 0.14)

  for (let i = 0; i < count; i++) {
    // Even directional coverage via a jittered Fibonacci sphere.
    const idx = i + rand() * 0.6
    const total = i < nCerebrum ? nCerebrum : i < nCerebrum + nCerebellum ? nCerebellum : count
    const yy = 1 - (idx % total) / (total - 1 || 1) * 2
    const radius = Math.sqrt(Math.max(0, 1 - yy * yy))
    const theta = 2.399963 * idx
    let dx = Math.cos(theta) * radius
    let dy = yy
    let dz = Math.sin(theta) * radius

    let px: number
    let py: number
    let pz: number
    let reg: number

    if (i < nCerebrum) {
      reg = 0
      const p = cerebrumSurface(dx, dy, dz)
      px = p[0]
      py = p[1]
      pz = p[2]
    } else if (i < nCerebrum + nCerebellum) {
      reg = 1
      const r = 1 + (foliage(dx * 2, dy * 2, dz * 2) - 0.5) * 0.09
      px = dx * 0.42 * r
      py = dy * 0.24 * r - 0.5
      pz = dz * 0.3 * r - 0.62
      // Cerebellum is a pair of lobes with a vermis down the centre.
      px *= 1 + Math.exp(-(dx * dx) / 0.02) * -0.22
    } else {
      reg = 2
      // Brain stem: a tapered column dropping out of the base.
      const t = rand()
      const taper = 0.13 - t * 0.055
      const a = rand() * Math.PI * 2
      px = Math.cos(a) * taper * (0.5 + rand() * 0.5)
      pz = Math.sin(a) * taper * (0.5 + rand() * 0.5) - 0.22 - t * 0.07
      py = -0.4 - t * 0.6
    }

    // A thin shell: too much inward jitter fills the fissure back in and the
    // whole thing collapses into an ovoid blob.
    const shell = 1 - Math.pow(rand(), 3.0) * 0.08
    positions[i * 3] = px * shell
    positions[i * 3 + 1] = py * shell
    positions[i * 3 + 2] = pz * shell
    region[i] = reg
  }

  return { positions, region, count }
}

/* ------------------------------------------------------------------ */
/* Neuron graph                                                        */
/* ------------------------------------------------------------------ */

export interface FieldNeuron {
  position: [number, number, number]
  cluster: ClusterId | null
  /** Distance-weighted affinity, used to tint ambient nodes by nearest cluster. */
  weight: number
}

export interface Edge {
  a: number
  b: number
  /** 0..1 — how strongly this edge lights during the charge phase. */
  strength: number
}

/**
 * Project a point onto the cerebrum shell so neurons sit on the surface.
 * `inset` pushes inward (positive) or proud of the surface (negative).
 */
export function onShell(x: number, y: number, z: number, inset = 0): [number, number, number] {
  const [px, py, pz] = cerebrumSurface(x, y, z)
  const k = 1 - inset
  return [px * k, py * k, pz * k]
}

/**
 * Scatter ambient neurons through the cerebrum volume, biased toward cluster
 * anchors so the four domains read as distinct regions of the same organ.
 */
export function buildFieldNeurons(
  count: number,
  anchors: { id: ClusterId; anchor: [number, number, number] }[],
  seed = 90210,
): FieldNeuron[] {
  const rand = mulberry32(seed)
  const out: FieldNeuron[] = []

  for (let i = 0; i < count; i++) {
    // ~62% cluster-bound, the rest free-floating connective tissue.
    const bound = rand() < 0.62 && anchors.length > 0
    let p: [number, number, number]
    let cluster: ClusterId | null = null

    if (bound) {
      const pick = anchors[Math.floor(rand() * anchors.length)]
      cluster = pick.id
      const spread = 0.46
      p = onShell(
        pick.anchor[0] + (rand() - 0.5) * spread,
        pick.anchor[1] + (rand() - 0.5) * spread,
        pick.anchor[2] + (rand() - 0.5) * spread,
        rand() * 0.16,
      )
    } else {
      const a = rand() * Math.PI * 2
      const b = Math.acos(rand() * 2 - 1)
      p = onShell(
        Math.sin(b) * Math.cos(a),
        Math.cos(b),
        Math.sin(b) * Math.sin(a),
        0.04 + rand() * 0.42,
      )
    }

    out.push({ position: p, cluster, weight: bound ? 1 : 0.45 })
  }

  return out
}

/**
 * k-nearest-neighbour wiring. Short edges only, so the result looks like a
 * connectome rather than a hairball. O(n²) but n is a few hundred and it runs
 * exactly once.
 */
export function buildEdges(points: [number, number, number][], k = 3, maxDist = 0.52): Edge[] {
  const edges: Edge[] = []
  const seen = new Set<string>()

  for (let i = 0; i < points.length; i++) {
    const dists: { j: number; d: number }[] = []
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue
      const d = Math.hypot(
        points[i][0] - points[j][0],
        points[i][1] - points[j][1],
        points[i][2] - points[j][2],
      )
      if (d <= maxDist) dists.push({ j, d })
    }
    dists.sort((p, q) => p.d - q.d)
    for (let n = 0; n < Math.min(k, dists.length); n++) {
      const { j, d } = dists[n]
      const key = i < j ? `${i}:${j}` : `${j}:${i}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push({ a: i, b: j, strength: 1 - d / maxDist })
    }
  }

  return edges
}
