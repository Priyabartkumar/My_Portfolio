/**
 * Shown when WebGL is unavailable or the GPU is a software rasteriser.
 *
 * Not an apology page — the same content, laid out flat, with a CSS-only
 * neural field standing in for the 3D one. Every project, link and skill is
 * still here.
 */

import { profile } from '../data/profile'
import { clusterById, clusters, projects } from '../data/projects'
import { skillGroups } from '../data/skills'
import { AboutSection } from './AboutSection'
import { ContactSection } from './ContactSection'

function NeuralBackdrop() {
  // Deterministic layout so it does not reshuffle on re-render.
  const nodes = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2 * 3
    return {
      x: 50 + Math.cos(a) * (18 + ((i * 37) % 26)),
      y: 50 + Math.sin(a * 1.3) * (16 + ((i * 53) % 28)),
      c: clusters[i % clusters.length].color,
      d: (i % 7) * 0.4,
    }
  })

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="h-full w-full opacity-45" viewBox="0 0 100 100">
        {nodes.map((n, i) => {
          const m = nodes[(i + 5) % nodes.length]
          return (
            <line
              key={`l${i}`}
              x1={n.x}
              y1={n.y}
              x2={m.x}
              y2={m.y}
              stroke={n.c}
              strokeWidth="0.08"
              opacity="0.25"
            />
          )
        })}
        {nodes.map((n, i) => (
          <circle key={`c${i}`} cx={n.x} cy={n.y} r="0.42" fill={n.c}>
            <animate
              attributeName="opacity"
              values="0.25;1;0.25"
              dur={`${3 + n.d}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>
    </div>
  )
}

export function Fallback2D() {
  return (
    <main id="top" className="relative">
      <section className="relative flex min-h-[90svh] flex-col justify-center overflow-hidden px-5 py-28 sm:px-8">
        <NeuralBackdrop />
        <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-[0.8fr_1.2fr]">
          <img
            src={profile.portrait}
            alt={`${profile.name}, ${profile.role}`}
            width={1100}
            height={1467}
            className="mx-auto w-48 max-w-full md:w-full"
            style={{
              filter:
                'grayscale(0.5) contrast(1.1) brightness(0.86) sepia(0.25) hue-rotate(155deg) saturate(1.4)',
              WebkitMaskImage: 'linear-gradient(to bottom, #000 55%, transparent 92%)',
              maskImage: 'linear-gradient(to bottom, #000 55%, transparent 92%)',
            }}
          />
          <div>
            <span className="label">
              Portfolio / {profile.graduationYear} · B.Tech CSE
            </span>
            <h1 className="mt-3 font-display text-[clamp(2.2rem,7vw,4.5rem)] leading-[0.92] font-medium tracking-tight text-ink">
              PRIYABART
              <span className="block text-ink-dim">
                KUMAR<span className="text-cyan-core">.</span>
              </span>
            </h1>
            <p className="mt-6 max-w-lg font-display text-lg leading-snug font-light text-ink">
              {profile.headline}
            </p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-dim">
              {profile.subheadline}
            </p>
            <p className="mt-6 max-w-lg rounded-lg border border-hairline px-4 py-3 text-xs leading-relaxed text-ink-faint">
              The interactive 3D version of this portfolio needs WebGL, which this browser or
              device does not provide. Everything below is the same content, laid out flat.
            </p>
          </div>
        </div>
      </section>

      <section id="work" className="border-t border-hairline px-5 py-20 sm:px-8" aria-label="Projects">
        <div className="mx-auto max-w-5xl">
          <span className="label">03 / Projects</span>
          <h2 className="mt-3 font-display text-3xl font-light text-ink">
            Every connection is <span className="text-cyan-core">something I&rsquo;ve built.</span>
          </h2>

          <ul className="mt-10 space-y-5">
            {projects.map((p) => {
              const cluster = clusterById[p.cluster]
              return (
                <li key={p.id} className="glass rounded-xl p-6">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: cluster.color }} />
                    <span
                      className="font-mono text-[0.58rem] tracking-[0.2em] uppercase"
                      style={{ color: cluster.color }}
                    >
                      {cluster.shortName} · {p.category}
                    </span>
                    {p.status === 'in-progress' && (
                      <span className="label">In progress</span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-medium text-ink">{p.name}</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-dim">
                    {p.fullDescription}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {p.technologies.map((t) => (
                      <li
                        key={t}
                        className="rounded border border-hairline px-2 py-1 font-mono text-[0.56rem] tracking-[0.12em] text-ink-dim uppercase"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                  {(p.liveUrl || p.githubUrl) && (
                    <div className="mt-4 flex flex-wrap gap-4">
                      {p.liveUrl && (
                        <a
                          href={p.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[0.6rem] tracking-[0.18em] uppercase"
                          style={{ color: cluster.color }}
                        >
                          View live ↗
                        </a>
                      )}
                      {p.githubUrl && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[0.6rem] tracking-[0.18em] text-ink-dim uppercase"
                        >
                          Repository ↗
                        </a>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <AboutSection />

      <section id="stack" className="border-t border-hairline px-5 py-20 sm:px-8" aria-label="Skills">
        <div className="mx-auto max-w-5xl">
          <span className="label">05 / Stack</span>
          <h2 className="mt-3 font-display text-3xl font-light text-ink">
            The <span className="text-cyan-core">tools</span> I reach for.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {skillGroups.map((g) => (
              <div key={g.id} className="glass rounded-xl p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-medium text-ink">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: clusterById[g.cluster].color }}
                  />
                  / {g.index} — {g.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-dim">
                  {g.skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ContactSection />
    </main>
  )
}
