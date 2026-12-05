/**
 * The explore layer that sits over the brain.
 *
 * Deliberately sparse: a legend on the left, a project rail that doubles as the
 * keyboard-and-touch route to every neuron, and nothing in the middle so the
 * 3D stays visible and clickable. The wrapper is pointer-events-none; only the
 * controls themselves take input.
 */

import { useState } from 'react'
import { clusters, projects, type ClusterId } from '../data/projects'
import { setHovered, setSelected, useSelection } from '../state/selection'

export function ExploreSection({ onOpenProject }: { onOpenProject: (id: string) => void }) {
  const { selected, hovered } = useSelection()
  const [filter, setFilter] = useState<ClusterId | 'all'>('all')

  const visible = filter === 'all' ? projects : projects.filter((p) => p.cluster === filter)

  return (
    <section id="work" className="relative h-[170vh]" aria-label="Projects">
      <div className="pointer-events-none sticky top-0 flex h-[100svh] flex-col justify-between px-5 pt-20 pb-5 sm:px-8 sm:pb-8">
        {/* ---- heading + legend ---- */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div data-reveal className="max-w-md">
            <span className="label">03 / Neurons</span>
            <h2 className="mt-2 font-display text-[clamp(1.8rem,3.9vw,2.8rem)] leading-[1.06] font-normal text-ink">
              Every connection is
              <span className="block text-signal">something I&rsquo;ve built.</span>
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-dim">
              Rotate through the structure, then open a neuron — on the model or in the list — to
              read how it was built.
            </p>
          </div>

          <ul
            data-reveal
            className="pointer-events-auto flex flex-wrap gap-2 lg:max-w-xs lg:justify-end"
          >
            <li>
              <FilterChip active={filter === 'all'} onClick={() => setFilter('all')}>
                All
              </FilterChip>
            </li>
            {clusters.map((c) => (
              <li key={c.id}>
                <FilterChip
                  active={filter === c.id}
                  color={c.color}
                  onClick={() => setFilter(filter === c.id ? 'all' : c.id)}
                  title={c.blurb}
                >
                  {c.shortName}
                </FilterChip>
              </li>
            ))}
          </ul>
        </div>

        {/* ---- project rail ---- */}
        <div className="pointer-events-auto">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="label">
              {visible.length} neuron{visible.length === 1 ? '' : 's'}
              {filter !== 'all' && ` · ${clusters.find((c) => c.id === filter)?.name}`}
            </span>
            {selected && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="label transition-colors hover:text-signal"
              >
                Release focus ✕
              </button>
            )}
          </div>

          <ul
            className="flex gap-2.5 overflow-x-auto pb-1 mask-fade-x sm:mask-none lg:grid lg:grid-cols-5 lg:overflow-visible"
            style={{ scrollbarWidth: 'thin' }}
          >
            {visible.map((p) => {
              const cluster = clusters.find((c) => c.id === p.cluster)!
              const isActive = selected === p.id
              const isHot = hovered === p.id
              return (
                <li key={p.id} className="min-w-[14.5rem] lg:min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenProject(p.id)}
                    onMouseEnter={() => setHovered(p.id)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(p.id)}
                    onBlur={() => setHovered(null)}
                    aria-pressed={isActive}
                    className={`glass panel-grain relative h-full w-full overflow-hidden rounded-lg p-3.5 text-left transition-all duration-300 ${
                      isActive || isHot ? 'translate-y-[-2px]' : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{
                      borderColor: isActive || isHot ? `${cluster.color}66` : undefined,
                      boxShadow:
                        isActive || isHot
                          ? `0 0 0 1px ${cluster.color}33, 0 18px 48px -26px ${cluster.color}99`
                          : undefined,
                    }}
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-px opacity-70"
                      style={{ background: `linear-gradient(90deg, transparent, ${cluster.color}, transparent)` }}
                    />
                    <span className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${isActive || isHot ? 'anim-pulse' : ''}`}
                        style={{ background: cluster.color, boxShadow: `0 0 8px ${cluster.color}` }}
                      />
                      <span
                        className="font-mono text-[0.56rem] tracking-[0.2em] uppercase"
                        style={{ color: cluster.color }}
                      >
                        {cluster.shortName}
                      </span>
                      {p.status === 'in-progress' && (
                        <span className="ml-auto font-mono text-[0.5rem] tracking-[0.16em] text-ink-faint uppercase">
                          Building
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 block font-body text-[0.92rem] leading-tight font-medium tracking-[-0.01em] text-ink">
                      {p.name}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-snug text-ink-dim">
                      {p.shortDescription}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}

function FilterChip({
  active,
  color,
  children,
  onClick,
  title,
}: {
  active: boolean
  color?: string
  children: React.ReactNode
  onClick: () => void
  title?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 font-mono text-[0.58rem] tracking-[0.18em] uppercase transition-all ${
        active ? 'text-void' : 'text-ink-dim hover:text-ink'
      }`}
      style={{
        borderColor: active ? (color ?? 'var(--color-signal)') : 'var(--color-hairline)',
        background: active ? (color ?? 'var(--color-signal)') : 'transparent',
      }}
    >
      {children}
    </button>
  )
}
