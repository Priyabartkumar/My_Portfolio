/**
 * The centre of the neural universe. The scrim thins out here so the live scene
 * shows through behind the copy, and a CSS synapse ring pulses underneath.
 */

import { useEffect, useState } from 'react'
import { profile } from '../data/profile'

export function ContactSection() {
  const [hasResume, setHasResume] = useState(false)

  // Only show the resume button if the file is actually there.
  useEffect(() => {
    let alive = true
    fetch(profile.resumeUrl, { method: 'HEAD' })
      .then((r) => {
        const type = r.headers.get('content-type') ?? ''
        if (alive && r.ok && type.includes('pdf')) setHasResume(true)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <section
      id="contact"
      className="relative z-10 overflow-hidden border-t border-hairline bg-void/75 px-5 py-28 backdrop-blur-sm sm:px-8 sm:py-36"
      aria-label="Contact"
    >
      {/* pulsing synapse rings */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute rounded-full border border-cyan-core/10"
            style={{
              width: `${34 + i * 20}vmin`,
              height: `${34 + i * 20}vmin`,
              animation: `nm-pulse ${6 + i * 2}s ease-in-out ${i * 0.8}s infinite`,
            }}
          />
        ))}
        <span
          className="absolute h-[52vmin] w-[52vmin] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(0,229,255,0.1), rgba(124,92,255,0.07) 45%, transparent 70%)',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-4xl text-center">
        <span data-reveal className="label block">
          06 / Get in touch
        </span>

        <h2
          data-reveal
          style={{ ['--reveal-delay' as string]: '80ms' }}
          className="mt-4 font-display text-[clamp(2rem,5.6vw,4rem)] leading-[1.02] font-light text-balance text-ink"
        >
          Have an idea?
          <span className="block text-cyan-core">Let&rsquo;s build something intelligent.</span>
        </h2>

        <p
          data-reveal
          style={{ ['--reveal-delay' as string]: '160ms' }}
          className="mx-auto mt-6 max-w-xl leading-relaxed text-balance text-ink-dim"
        >
          I read every email and reply fast. Bring a problem worth solving.
        </p>

        <div
          data-reveal
          style={{ ['--reveal-delay' as string]: '240ms' }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href={`mailto:${profile.email}`}
            className="group flex items-center gap-2.5 rounded-full bg-cyan-core px-6 py-3 font-mono text-[0.62rem] tracking-[0.2em] text-void uppercase transition-transform hover:-translate-y-0.5"
          >
            {profile.email}
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </a>

          {hasResume && (
            <a
              href={profile.resumeUrl}
              download
              className="flex items-center gap-2 rounded-full border border-hairline px-6 py-3 font-mono text-[0.62rem] tracking-[0.2em] text-ink uppercase transition-colors hover:border-cyan-core/50 hover:text-cyan-core"
            >
              Download résumé
            </a>
          )}
        </div>

        <ul
          data-reveal
          style={{ ['--reveal-delay' as string]: '320ms' }}
          className="mx-auto mt-12 grid max-w-2xl gap-3 sm:grid-cols-2"
        >
          <SocialCard
            href={profile.links.github}
            label="GitHub"
            value={profile.links.githubHandle}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
            }
          />
          {profile.links.linkedin && (
            <SocialCard
              href={profile.links.linkedin}
              label="LinkedIn"
              value={profile.links.linkedinHandle ?? 'Profile'}
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 110-4.13 2.06 2.06 0 010 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
                </svg>
              }
            />
          )}
          <SocialCard
            href={profile.links.x}
            label="X"
            value={profile.links.xHandle}
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            }
          />
        </ul>
      </div>
    </section>
  )
}

function SocialCard({
  href,
  label,
  value,
  icon,
}: {
  href: string
  label: string
  value: string | null
  icon: React.ReactNode
}) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="glass flex items-center gap-4 rounded-xl px-5 py-4 text-left transition-all hover:-translate-y-0.5 hover:border-cyan-core/35"
      >
        <span className="text-cyan-core">{icon}</span>
        <span className="min-w-0">
          <span className="label block">{label}</span>
          <span className="mt-0.5 block truncate font-display text-sm text-ink">{value}</span>
        </span>
        <span aria-hidden="true" className="ml-auto text-ink-faint">
          ↗
        </span>
      </a>
    </li>
  )
}
