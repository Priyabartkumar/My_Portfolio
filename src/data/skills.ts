/**
 * Skills — mirrored from the stack section of the previous portfolio.
 * Every entry here is one that already appeared on the site or is used by a
 * project in `projects.ts`. Add to these lists freely; the skills constellation
 * lays itself out from whatever is here.
 */

import type { ClusterId } from './projects'

export interface SkillGroup {
  id: string
  index: string
  title: string
  /** Which neural cluster this group hangs off, for colour + connection. */
  cluster: ClusterId
  skills: string[]
}

export const skillGroups: SkillGroup[] = [
  {
    id: 'languages',
    index: '01',
    title: 'Languages',
    cluster: 'software',
    skills: ['Python', 'JavaScript', 'TypeScript', 'C / C++', 'SQL'],
  },
  {
    id: 'ai-ml',
    index: '02',
    title: 'AI / ML',
    cluster: 'ai',
    skills: [
      'LLMs & Agents',
      'LangChain',
      'PyTorch',
      'TensorFlow',
      'Retrieval (RAG)',
      'Prompt Engineering',
      'Scikit-Learn',
    ],
  },
  {
    id: 'web-api',
    index: '03',
    title: 'Web & API',
    cluster: 'software',
    skills: ['React', 'Next.js', 'FastAPI', 'REST + WebSockets', 'Auth & JWT', 'Tailwind'],
  },
  {
    id: 'data-infra',
    index: '04',
    title: 'Data & Infra',
    cluster: 'data',
    skills: ['MongoDB', 'PostgreSQL', 'Vector DB', 'Docker', 'Linux'],
  },
  {
    id: 'web3',
    index: '05',
    title: 'Blockchain / Web3',
    cluster: 'web3',
    skills: ['Solana', 'Anchor', 'EVM', 'Merkle Proofs', 'Commit–Reveal'],
  },
]

/** Flat list used by the marquee band. */
export const marqueeSkills: string[] = [
  'PyTorch',
  'TensorFlow',
  'LangChain',
  'LLMs',
  'Scikit-Learn',
  'Prompt Engineering',
  'React',
  'Next.js',
  'FastAPI',
  'TypeScript',
  'Docker',
  'PostgreSQL',
  'Solana',
  'Anchor',
  'Tailwind',
]
