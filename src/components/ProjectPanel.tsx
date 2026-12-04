/**
 * The holographic project panel.
 *
 * A side panel on desktop, a bottom sheet on phones. It is a labelled dialog
 * but deliberately not modal: the brain stays live behind it, so you can keep
 * turning the structure while reading. Escape closes, focus returns to where it
 * came from, and sections with no content simply do not render.
 */

import { useEffect, useRef } from 'react'
import { clusterById, projectById } from '../data/projects'
import { setSelected, useSelection } from '../state/selection'

export function ProjectPanel() {
  const { selected } = useSelection()
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const project = selected ? projectById[selected] : null

  useEffect(() => {
    if (!project) return
    returnFocus.current = document.activeElement as HTMLElement
    // Defer so the panel exists before focus moves to it.
    const id = window.setTimeout(() => panelRef.current?.focus(), 60)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setSelected(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [project])

  useEffect(() => {
    if (project || !returnFocus.current) return
    returnFocus.current.focus?.()
    returnFocus.current = null
  }, [project])

  if (!project) return null

  const cluster = clusterById[project.cluster]
  const accent = cluster.color

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center lg:items-stretch lg:justify-end"
      style={{ ['--accent' as string]: accent }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-label={`${project.name} — project details`}
        tabIndex={-1}
        className="glass holo-sheen pointer-events-auto relative max-h-[78svh] w-full overflow-y-auto overscroll-contain rounded-t-2xl outline-none lg:max-h-none lg:h-full lg:w-[min(27rem,38vw)] lg:rounded-none lg:rounded-l-2xl"
        style={{ animation: 'nm-rise 0.5s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        {/* top edge light */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
        />

        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-void/70 px-5 py-4 backdrop-blur-xl sm:px-6">
          <div className="min-w-0">
            <span
              className="font-mono text-[0.56rem] tracking-[0.24em] uppercase"
              style={{ color: accent }}
            >
              {cluster.shortName} · {project.category}
            </span>
            <h3 className="mt-1 font-display text-[1.35rem] leading-tight font-medium text-ink">
              {project.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Close project details"
            className="shrink-0 rounded-full border border-hairline p-2 text-ink-dim transition-colors hover:border-cyan-core/50 hover:text-cyan-core"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="space-y-6 px-5 py-5 sm:px-6">
          {(project.image || project.video) && (
            <figure className="hairline-box relative overflow-hidden rounded-lg bg-abyss">
              {project.video ? (
                <video
                  className="aspect-video w-full object-cover"
                  src={project.video}
                  poster={project.image ?? undefined}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={`${project.name} demo footage`}
                />
              ) : (
                <img
                  src={project.image!}
                  alt={`${project.name} screenshot`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-video w-full object-cover"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(to top, rgba(4,6,15,0.5), transparent 55%), radial-gradient(120% 80% at 50% 120%, ${accent}22, transparent 60%)`,
                }}
              />
            </figure>
          )}

          <p className="text-[0.92rem] leading-relaxed text-ink">{project.fullDescription}</p>

          <Block label="Problem" accent={accent}>
            <p className="text-sm leading-relaxed text-ink-dim">{project.problem}</p>
          </Block>

          <Block label="Approach" accent={accent}>
            <p className="text-sm leading-relaxed text-ink-dim">{project.solution}</p>
          </Block>

          <Block label="What I built" accent={accent} items={project.contributions} />
          <Block label="Technical challenges" accent={accent} items={project.technicalChallenges} />
          <Block label="Key features" accent={accent} items={project.keyFeatures} />

          <Block label="Technologies" accent={accent}>
            <ul className="flex flex-wrap gap-1.5">
              {project.technologies.map((t) => (
                <li
                  key={t}
                  className="rounded border border-hairline px-2 py-1 font-mono text-[0.58rem] tracking-[0.12em] text-ink-dim uppercase"
                >
                  {t}
                </li>
              ))}
            </ul>
          </Block>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[0.6rem] tracking-[0.18em] text-void uppercase transition-transform hover:-translate-y-0.5"
                style={{ background: accent }}
              >
                View live <Arrow />
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full border border-hairline px-4 py-2 font-mono text-[0.6rem] tracking-[0.18em] text-ink uppercase transition-colors hover:border-cyan-core/50 hover:text-cyan-core"
              >
                Repository <Arrow />
              </a>
            )}
            {!project.liveUrl && !project.githubUrl && (
              <p className="font-mono text-[0.58rem] tracking-[0.16em] text-ink-faint uppercase">
                {project.status === 'in-progress' ? 'In development' : 'Links on request'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Block({
  label,
  accent,
  items,
  children,
}: {
  label: string
  accent: string
  items?: string[]
  children?: React.ReactNode
}) {
  if (!children && (!items || items.length === 0)) return null
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-2 font-mono text-[0.56rem] tracking-[0.24em] text-ink-faint uppercase">
        <span className="h-px w-3" style={{ background: accent }} />
        {label}
      </h4>
      {children}
      {items && items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-ink-dim">
              <span
                aria-hidden="true"
                className="mt-[0.5rem] h-1 w-1 shrink-0 rounded-full"
                style={{ background: accent }}
              />
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const Arrow = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="9 7 17 7 17 15" />
  </svg>
)
