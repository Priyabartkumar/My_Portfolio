import { profile } from '../data/profile'
import { projects } from '../data/projects'

const PILLARS = [
  {
    mark: 'i',
    title: 'Engineer-first',
    body: 'I architect systems before I write a line of code — clean APIs, typed contracts, scalable structure.',
  },
  {
    mark: 'ii',
    title: 'AI as a primitive',
    body: 'From RAG agents to fine-tuning, I treat LLMs as parts in the stack, not magic.',
  },
  {
    mark: 'iii',
    title: `Graduated ${profile.graduationYear}`,
    body: 'Computer Science & Engineering. Hungry, fast-moving, and serious about craft.',
  },
]

export function AboutSection() {
  return (
    <section
      id="about"
      className="relative z-10 border-t border-hairline bg-void/92 px-5 py-24 backdrop-blur-md sm:px-8 sm:py-32"
      aria-label="About"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
          <div data-reveal>
            <span className="label">04 / About</span>
            <h2 className="mt-3 font-display text-[clamp(2.1rem,4.8vw,3.5rem)] leading-[1.04] font-normal text-balance text-ink">
              I build software that
              <span className="text-signal"> thinks</span> — and
              <span className="text-verdigris"> ships fast.</span>
            </h2>
            <p className="mt-6 max-w-xl leading-relaxed text-ink-dim">
              I&rsquo;m {profile.name}, a Computer Science engineer. {profile.intro}
            </p>
            <p className="mt-4 max-w-xl leading-relaxed text-ink-dim">{profile.introSecondary}</p>
          </div>

          <div data-reveal className="self-start" style={{ ['--reveal-delay' as string]: '120ms' }}>
            <dl className="grid grid-cols-2 gap-3">
              <Fact term="Degree" value="B.Tech / CSE" />
              <Fact term="Focus" value="AI · ML · Full-stack" />
              <Fact term="Built" value={`${String(projects.length).padStart(2, '0')} projects`} />
              <Fact term="Status" value={profile.availability} accent />
            </dl>
          </div>
        </div>

        <div className="mt-16 rule" />

        <ul className="mt-12 grid gap-6 sm:grid-cols-3">
          {PILLARS.map((p, i) => (
            <li
              key={p.title}
              data-reveal
              style={{ ['--reveal-delay' as string]: `${i * 110}ms` }}
              className="glass panel-grain relative overflow-hidden rounded-xl p-6"
            >
              <span aria-hidden="true" className="numeral block">
                {p.mark}.
              </span>
              <h3 className="mt-4 font-body text-[0.95rem] font-medium tracking-[-0.01em] text-ink">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-dim">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Fact({ term, value, accent }: { term: string; value: string; accent?: boolean }) {
  return (
    <div
      className={`hairline-box rounded-lg p-4 ${accent ? 'border-cluster-web3/35 bg-cluster-web3/6' : ''}`}
    >
      <dt className="label">{term}</dt>
      <dd
        className={`mt-1.5 font-body text-sm font-medium ${accent ? 'text-cluster-web3' : 'text-ink'}`}
      >
        {value}
      </dd>
    </div>
  )
}
