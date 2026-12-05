import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { caps } from './lib/capabilities'
import { profile } from './data/profile'
import { useCssScrollVars } from './hooks/useCssScrollVars'
import { useReveal, useScrollTimeline } from './hooks/useScrollTimeline'
import { setSelected } from './state/selection'
import { Nav } from './components/Nav'
import { ScrollProgress } from './components/ScrollProgress'
import { HeroSection } from './components/HeroSection'
import { ExploreSection } from './components/ExploreSection'
import { AboutSection } from './components/AboutSection'
import { SkillsSection } from './components/SkillsSection'
import { ContactSection } from './components/ContactSection'
import { ProjectPanel } from './components/ProjectPanel'
import { Fallback2D } from './components/Fallback2D'

// The 3D bundle is the heavy part; keep it out of the critical path so the
// hero text paints immediately.
const SceneRoot = lazy(() =>
  import('./components/scene/SceneRoot').then((m) => ({ default: m.SceneRoot })),
)

export default function App() {
  if (!caps.webgl) return <FlatSite />
  return <ImmersiveSite />
}

function FlatSite() {
  useReveal()
  return (
    <>
      <Nav />
      <Fallback2D />
      <Footer />
    </>
  )
}

function ImmersiveSite() {
  const [sceneReady, setSceneReady] = useState(false)
  const [sceneFailed, setSceneFailed] = useState(false)

  useScrollTimeline('hero')
  useCssScrollVars()
  useReveal()

  // Opening a project scrolls the explore section into view first, so the
  // camera has something to fly from whichever route was used.
  const openProject = useCallback((id: string) => {
    setSelected(id)
  }, [])

  // Deep link: /#project/sealed-league opens straight into a neuron.
  useEffect(() => {
    const fromHash = () => {
      const m = window.location.hash.match(/^#project\/(.+)$/)
      if (m) setSelected(m[1])
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  if (sceneFailed) return <FlatSite />

  return (
    <>
      <Suspense fallback={null}>
        <SceneRoot
          onOpenProject={openProject}
          onReady={() => setSceneReady(true)}
          onFail={() => setSceneFailed(true)}
        />
      </Suspense>

      <Nav />
      <ScrollProgress />

      <main id="top" className="relative z-10">
        <HeroSection />
        <ExploreSection onOpenProject={openProject} />
        <AboutSection />
        <SkillsSection />
        <ContactSection />
      </main>

      <ProjectPanel />
      <Footer />

      {/* Scene boot: a hairline that retires once the particles exist. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-px origin-left bg-linear-to-r from-transparent via-signal to-transparent transition-opacity duration-700 ${
          sceneReady ? 'opacity-0' : 'opacity-100 anim-pulse'
        }`}
      />
    </>
  )
}

function Footer() {
  return (
    <footer className="relative z-10 flex flex-col items-center justify-between gap-3 border-t border-hairline bg-void px-5 py-6 font-mono text-[0.58rem] tracking-[0.2em] text-ink-faint uppercase sm:flex-row sm:px-8">
      <span>{profile.name}</span>
      <span className="hidden sm:block">React · Three.js · GLSL — written by hand</span>
      <span>{new Date().getFullYear()}</span>
    </footer>
  )
}
