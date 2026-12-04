/**
 * Section one and two in a single sticky stage.
 *
 * The tall outer section is what ScrollTrigger measures; inside it, one sticky
 * viewport holds the crisp portrait, the introduction, and the captions that
 * carry you down into the brain. Everything fades on `--nm-t`, so the copy and
 * the 3D scene move as one piece of choreography rather than two.
 */

import { profile } from '../data/profile'

/** Visible between `a` and `b` on the cinematic timeline, with soft edges. */
function band(a: number, b: number, fade = 0.05): React.CSSProperties {
  return {
    opacity: `clamp(0, min(calc((var(--nm-t, 0) - ${a}) / ${fade}), calc((${b} - var(--nm-t, 0)) / ${fade})), 1)`,
  }
}

/** Fades out from `a` to `b`. */
function fadeOut(a: number, b: number): React.CSSProperties {
  return { opacity: `clamp(0, calc((${b} - var(--nm-t, 0)) / ${b - a}), 1)` }
}

export function HeroSection() {
  return (
    <section id="hero" className="relative h-[460vh]" aria-label="Introduction">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        {/* ---- the photograph, handing off to its particle twin ---- */}
        <div
          className="pointer-events-none absolute inset-0 flex items-start justify-center pt-[9svh]"
          style={{
            ...fadeOut(0.015, 0.13),
            transform: 'scale(calc(1 + var(--nm-t, 0) * 1.6))',
            willChange: 'opacity, transform',
          }}
        >
          <div className="relative h-[66svh]">
            <img
              src={profile.portrait}
              alt={`${profile.name}, ${profile.role}`}
              width={1100}
              height={1467}
              className="h-full w-auto object-contain"
              style={{
                filter:
                  'grayscale(0.55) contrast(1.12) brightness(0.82) sepia(0.28) hue-rotate(155deg) saturate(1.5)',
                // The shirt is a big flat white mass against the void — retire it
                // early so the face, not the collar, owns the frame.
                WebkitMaskImage: 'linear-gradient(to bottom, #000 38%, transparent 76%)',
                maskImage: 'linear-gradient(to bottom, #000 38%, transparent 76%)',
              }}
              fetchPriority="high"
              decoding="async"
            />
            {/* Rim light, so the cut-out does not sit flat on the void. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 blur-3xl"
              style={{
                background:
                  'radial-gradient(42% 42% at 50% 32%, rgba(0,229,255,0.32), rgba(124,92,255,0.15) 55%, transparent 72%)',
              }}
            />
          </div>
        </div>

        {/* ---- introduction ---- */}
        <div
          className="relative z-10 flex flex-1 flex-col px-5 pt-24 pb-8 sm:px-8 sm:pb-10"
          style={{ ...fadeOut(0.0, 0.11), willChange: 'opacity' }}
        >
          <div className="flex items-start justify-between gap-5">
            <span className="label">
              Portfolio / {profile.graduationYear}
              <span className="hidden sm:inline"> &nbsp;·&nbsp; B.Tech CSE</span>
            </span>
            <a
              href="#contact"
              className="pointer-events-auto label shrink-0 text-cluster-web3 transition-colors hover:text-ink"
            >
              <span className="hidden sm:inline">// {profile.availability}</span>
              <span className="sm:hidden">// Available</span>
            </a>
          </div>

          {/* The name sits across the chest, never across the face. */}
          <div className="mx-auto mt-[min(25svh,19rem)] w-full max-w-6xl">
            <h1 className="sr-only">
              {profile.name} — {profile.role}
            </h1>

            <p
              aria-hidden="true"
              className="text-center font-display text-[clamp(2.7rem,10.5vw,8.6rem)] leading-[0.84] font-medium tracking-[-0.045em] text-ink"
              style={{
                textShadow: '0 0 90px rgba(4,6,15,0.98), 0 2px 36px rgba(4,6,15,0.95)',
              }}
            >
              PRIYABART
              <span className="block text-ink-dim">
                KUMAR<span className="text-cyan-core">.</span>
              </span>
            </p>
          </div>

          {/* Pushed to the foot of the stage so the portrait keeps the middle. */}
          <div className="mx-auto mt-auto grid w-full max-w-6xl gap-4 pt-8 md:grid-cols-[1fr_auto] md:items-end md:gap-12">
            <p className="max-w-lg font-display text-[clamp(1.05rem,2.1vw,1.45rem)] leading-[1.22] font-light text-balance text-ink">
              {profile.headline}
            </p>
            <p className="max-w-[20rem] text-[0.82rem] leading-relaxed text-ink-dim md:text-right">
              {profile.subheadline}
            </p>
          </div>

          <div className="flex items-end justify-between gap-6 pt-7">
            <span className="label hidden sm:block">
              {profile.initials} /// AI · Full-stack · Automation
            </span>

            <div className="flex flex-col items-center gap-2" aria-hidden="true">
              <span className="label">Scroll</span>
              <span className="relative block h-10 w-px overflow-hidden bg-hairline">
                <span className="absolute inset-x-0 h-4 bg-linear-to-b from-transparent via-cyan-core to-transparent anim-scroll-hint" />
              </span>
            </div>

            <span className="label hidden sm:block">V.02</span>
          </div>
        </div>

        {/* ---- captions through the descent ---- */}
        <Caption style={band(0.2, 0.42)} kicker="Entering" bottom>
          Every neuron is an idea.
        </Caption>
        <Caption style={band(0.46, 0.68)} kicker="Connecting" bottom>
          Every connection, something I&rsquo;ve built.
        </Caption>
        <Caption style={band(0.74, 1.01, 0.08)} kicker="Neural core" bottom>
          Four domains. One mind. Pick a neuron.
        </Caption>
      </div>
    </section>
  )
}

function Caption({
  style,
  kicker,
  children,
  bottom,
}: {
  style: React.CSSProperties
  kicker: string
  children: React.ReactNode
  bottom?: boolean
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 z-10 px-6 text-center ${
        bottom ? 'bottom-[13svh]' : 'top-1/2 -translate-y-1/2'
      }`}
      style={{ ...style, willChange: 'opacity' }}
    >
      <span className="label block text-cyan-core/70">{kicker}</span>
      <p
        className="mx-auto mt-3 max-w-2xl font-display text-[clamp(1.4rem,4.2vw,2.8rem)] leading-tight font-light text-balance text-ink"
        style={{ textShadow: '0 2px 40px rgba(4,6,15,0.95)' }}
      >
        {children}
      </p>
    </div>
  )
}
