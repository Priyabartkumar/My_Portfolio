/**
 * Builds the connectome once: ambient neurons, project neurons, and the edges
 * between them. Everything downstream (lines, travelling signals, hit targets,
 * camera focus points) reads this one structure, so adding a project to
 * `projects.ts` rewires the scene with no further changes.
 */

import * as THREE from 'three'
import { buildEdges, buildFieldNeurons, onShell } from './brain'
import { clusters, projects, type ClusterId, type Project } from '../data/projects'
import { BRAIN_SCALE } from '../components/scene/MorphField'

export interface GraphNode {
  position: THREE.Vector3
  cluster: ClusterId | null
  project: Project | null
  color: THREE.Color
}

export interface BrainGraph {
  nodes: GraphNode[]
  /** Index pairs into `nodes`. */
  links: { a: number; b: number; strength: number }[]
  projectNodes: { project: Project; index: number; position: THREE.Vector3 }[]
  /** Per-project, the link indices that belong to it — used to light pathways. */
  linksByProject: Record<string, number[]>
}

// Warm ash: unassigned neurons read as graphite dust, not blue plasma.
const NEUTRAL = new THREE.Color('#8a8171')

export function buildGraph(fieldCount: number): BrainGraph {
  const clusterColor = Object.fromEntries(
    clusters.map((c) => [c.id, new THREE.Color(c.color)]),
  ) as Record<ClusterId, THREE.Color>

  const field = buildFieldNeurons(
    fieldCount,
    clusters.map((c) => ({ id: c.id, anchor: c.anchor })),
  )

  const nodes: GraphNode[] = field.map((n) => ({
    position: new THREE.Vector3(...n.position).multiplyScalar(BRAIN_SCALE),
    cluster: n.cluster,
    project: null,
    color: (n.cluster ? clusterColor[n.cluster] : NEUTRAL).clone().lerp(NEUTRAL, 0.35),
  }))

  const fieldCountActual = nodes.length

  // Project neurons sit slightly proud of the cortical surface so they read as
  // distinct landmarks rather than another dot in the field.
  const projectNodes: BrainGraph['projectNodes'] = projects.map((p) => {
    const anchor = clusters.find((c) => c.id === p.cluster)!.anchor
    const raw = p.neuronPosition ?? anchor
    const shell = onShell(raw[0], raw[1], raw[2], -0.03)
    const position = new THREE.Vector3(...shell).multiplyScalar(BRAIN_SCALE)
    const index = nodes.length
    nodes.push({
      position,
      cluster: p.cluster,
      project: p,
      color: clusterColor[p.cluster].clone(),
    })
    return { project: p, index, position }
  })

  const points = nodes.map((n) => [n.position.x, n.position.y, n.position.z]) as [
    number,
    number,
    number,
  ][]

  // Ambient wiring: short-range k-NN over the whole field.
  const links = buildEdges(points, 3, 0.52 * BRAIN_SCALE).map((e) => ({
    a: e.a,
    b: e.b,
    strength: e.strength,
  }))

  const linksByProject: Record<string, number[]> = {}
  const seen = new Set(links.map((l) => (l.a < l.b ? `${l.a}:${l.b}` : `${l.b}:${l.a}`)))

  const addLink = (a: number, b: number, strength: number, projectId: string) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`
    let index = links.findIndex(
      (l) => (l.a === a && l.b === b) || (l.a === b && l.b === a),
    )
    if (index === -1) {
      if (seen.has(key)) return
      seen.add(key)
      links.push({ a, b, strength })
      index = links.length - 1
    }
    ;(linksByProject[projectId] ??= []).push(index)
  }

  for (const { project, index, position } of projectNodes) {
    // Guarantee every project is attached to the main structure, whatever the
    // k-NN pass happened to produce.
    const ranked = nodes
      .map((n, i) => ({ i, d: position.distanceTo(n.position) }))
      .filter((r) => r.i !== index && r.i < fieldCountActual)
      .sort((p, q) => p.d - q.d)

    for (let n = 0; n < Math.min(6, ranked.length); n++) {
      addLink(index, ranked[n].i, 1 - n * 0.1, project.id)
    }

    // Cross-domain bridges: a visible strand into each neighbouring cluster.
    for (const bridge of project.bridges ?? []) {
      const target = ranked.find((r) => nodes[r.i].cluster === bridge)
      if (target) addLink(index, target.i, 0.65, project.id)
    }

    // Pick up any ambient edges the k-NN pass already gave this neuron.
    links.forEach((l, i) => {
      if (l.a === index || l.b === index) {
        const list = (linksByProject[project.id] ??= [])
        if (!list.includes(i)) list.push(i)
      }
    })
  }

  return { nodes, links, projectNodes, linksByProject }
}
