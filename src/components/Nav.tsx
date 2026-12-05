import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/profile'
import { DownloadIcon } from './ContactSection'

const LINKS = [
  { href: '#work', label: 'Neurons' },
  { href: '#about', label: 'About' },
  { href: '#stack', label: 'Stack' },
  { href: '#contact', label: 'Contact' },
]

export function Nav() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setHidden(y > lastY.current && y > 160 && !open)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded focus:bg-signal focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-void"
      >
        Skip to projects
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <nav
          aria-label="Primary"
          className="flex items-center justify-between border-b border-hairline bg-void/55 px-5 py-3.5 backdrop-blur-xl sm:px-8"
        >
          <a
            href="#top"
            className="group flex items-center gap-2.5 font-mono text-xs tracking-[0.2em] text-ink"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-signal anim-pulse" />
              <span className="absolute -inset-1 rounded-full border border-signal/40" />
            </span>
            [{profile.initials}]
          </a>

          <ul className="hidden items-center gap-7 md:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="font-mono text-[0.68rem] tracking-[0.22em] text-ink-dim uppercase transition-colors hover:text-signal"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2.5">
            <a
              href={profile.resumeUrl}
              download={profile.resumeFilename}
              className="hidden items-center gap-1.5 rounded-full border border-signal/35 px-3.5 py-1.5 font-mono text-[0.6rem] tracking-[0.2em] text-signal uppercase transition-colors hover:bg-signal/12 sm:flex"
            >
              <DownloadIcon />
              Résumé
            </a>

            <a
              href="#contact"
              className="hidden items-center gap-2 rounded-full border border-cluster-web3/35 bg-cluster-web3/8 px-3.5 py-1.5 font-mono text-[0.6rem] tracking-[0.2em] text-cluster-web3 uppercase transition-colors hover:bg-cluster-web3/16 md:flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-cluster-web3 anim-pulse" />
              Available
            </a>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded border border-hairline md:hidden"
            >
              <span
                className={`block h-px w-4 bg-ink transition-transform ${open ? 'translate-y-[6px] rotate-45' : ''}`}
              />
              <span className={`block h-px w-4 bg-ink transition-opacity ${open ? 'opacity-0' : ''}`} />
              <span
                className={`block h-px w-4 bg-ink transition-transform ${open ? '-translate-y-[6px] -rotate-45' : ''}`}
              />
            </button>
          </div>
        </nav>

        <div
          id="mobile-nav"
          hidden={!open}
          className="border-b border-hairline bg-void/95 px-5 py-6 backdrop-blur-xl md:hidden"
        >
          <ul className="flex flex-col gap-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="font-display text-lg text-ink"
                >
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={profile.resumeUrl}
                download={profile.resumeFilename}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 font-display text-lg text-ink"
              >
                Résumé <DownloadIcon />
              </a>
            </li>
            <li>
              <a
                href={`mailto:${profile.email}`}
                onClick={() => setOpen(false)}
                className="font-mono text-xs tracking-[0.2em] text-signal uppercase"
              >
                {profile.email}
              </a>
            </li>
          </ul>
        </div>
      </header>
    </>
  )
}
