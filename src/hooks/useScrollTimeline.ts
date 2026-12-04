/**
 * One ScrollTrigger drives the whole cinematic. It writes into the shared
 * `scroll` object; nothing here causes a React render.
 */

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { clamp01, remap, scroll, setStage, smoothstep, stageFor } from '../lib/scrollState'
import { caps } from '../lib/capabilities'

gsap.registerPlugin(ScrollTrigger)

export function useScrollTimeline(cinematicId: string) {
  useEffect(() => {
    const el = document.getElementById(cinematicId)
    if (!el) return

    // Reduced motion: present the brain already formed and skip the choreography.
    if (caps.reducedMotion) {
      scroll.t = 1
      scroll.morph = 1
      scroll.push = 1
      scroll.charge = 1
      scroll.reveal = 1
      setStage('explore')
    }

    const apply = (raw: number) => {
      const t = clamp01(raw)
      scroll.t = t
      // Portrait holds, bursts through the middle, brain settles at the end.
      scroll.morph = smoothstep(remap(t, 0.24, 0.72))
      scroll.push = smoothstep(remap(t, 0.0, 0.42))
      scroll.charge = smoothstep(remap(t, 0.62, 1.0))
      // The crisp hero photograph hands off to its particle twin.
      scroll.reveal = smoothstep(remap(t, 0.015, 0.13))
      setStage(stageFor(t))
    }

    const cinematic = caps.reducedMotion
      ? null
      : ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        })

    // Page-wide progress for the side rail.
    const page = ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        scroll.page = self.progress
      },
    })

    // Fonts and the portrait image both shift layout; re-measure once settled.
    const refresh = () => ScrollTrigger.refresh()
    const timer = window.setTimeout(refresh, 400)
    if (document.fonts?.ready) void document.fonts.ready.then(refresh)

    return () => {
      window.clearTimeout(timer)
      cinematic?.kill()
      page.kill()
    }
  }, [cinematicId])
}

/** Reveal-on-scroll for ordinary DOM sections. */
export function useReveal() {
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!nodes.length) return

    if (caps.reducedMotion) {
      nodes.forEach((n) => n.setAttribute('data-seen', 'true'))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.setAttribute('data-seen', 'true')
          io.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )

    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])
}
