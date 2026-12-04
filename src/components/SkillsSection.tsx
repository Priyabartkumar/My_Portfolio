/**
 * Skills as a small constellation: each group is a cluster-coloured node whose
 * skills are drawn as satellites wired back to it, echoing the brain above.
 * Pure CSS/SVG — no second WebGL context.
 */

import { useState } from 'react'
import { clusterById } from '../data/projects'
import { marqueeSkills, skillGroups } from '../data/skills'

export function SkillsSection() {
  const [active, setActive] = useState<string | null>(null)

  return (
    <section
      id="stack"
      className="relative z-10 border-t border-hairline bg-void/92 px-5 py-24 backdrop-blur-md sm:px-8 sm:py-32"
      aria-label="Technical skills"
    >
      <div className="mx-auto max-w-6xl">
        <div data-reveal className="max-w-2xl">
          <span className="label">05 / Stack</span>
          <h2 className="mt-3 font-display text-[clamp(1.9rem,4.4vw,3.2rem)] leading-[1.02] font-light text-balance text-ink">
            The <span className="text-cyan-core">tools</span> I reach for.
          </h2>
        </div>
      </div>

      {/* marquee band */}
      <div
        aria-hidden="true"
        className="relative mt-12 overflow-hidden border-y border-hairline py-4 mask-fade-x"
      >
        <div className="flex w-max anim-drift gap-8">
          {[...marqueeSkills, ...marqueeSkills].map((s, i) => (
            <span
              key={`${s}-${i}`}
              className="font-display text-lg font-light whitespace-nowrap text-ink-faint"
            >
              {s}
              <span className="ml-8 text-cyan-core/40">·</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {skillGroups.map((group, gi) => {
          const cluster = clusterById[group.cluster]
          const isActive = active === group.id
          return (
            <article
              key={group.id}
              data-reveal
              onMouseEnter={() => setActive(group.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(group.id)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              className="glass group relative overflow-hidden rounded-xl p-5 transition-all duration-500"
              style={{
                ['--reveal-delay' as string]: `${gi * 90}ms`,
                borderColor: isActive ? `${cluster.color}55` : undefined,
                boxShadow: isActive
                  ? `0 0 0 1px ${cluster.color}2a, 0 24px 60px -34px ${cluster.color}`
                  : undefined,
              }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px transition-opacity duration-500"
                style={{
                  background: `linear-gradient(90deg, transparent, ${cluster.color}, transparent)`,
                  opacity: isActive ? 1 : 0.4,
                }}
              />

              <header className="flex items-center gap-2.5">
                <span
                  className="h-2 w-2 rounded-full transition-shadow"
                  style={{
                    background: cluster.color,
                    boxShadow: `0 0 ${isActive ? 14 : 6}px ${cluster.color}`,
                  }}
                />
                <span className="label">/ {group.index}</span>
                <h3 className="font-display text-sm font-medium text-ink">{group.title}</h3>
              </header>

              <ul className="mt-4 space-y-2">
                {group.skills.map((skill, si) => (
                  <li key={skill} className="flex items-center gap-3">
                    {/* connective strand back to the group node */}
                    <span
                      aria-hidden="true"
                      className="h-px shrink-0 transition-all duration-500"
                      style={{
                        width: isActive ? `${16 + (si % 3) * 7}px` : `${10 + (si % 3) * 5}px`,
                        background: `linear-gradient(90deg, ${cluster.color}${isActive ? 'cc' : '55'}, transparent)`,
                      }}
                    />
                    <span className="text-sm text-ink-dim transition-colors group-hover:text-ink">
                      {skill}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </div>
    </section>
  )
}
