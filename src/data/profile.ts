/**
 * Single source of truth for everything personal.
 * Edit here — no component hard-codes a name, handle or URL.
 */

export const profile = {
  name: 'Priyabart Kumar',
  firstName: 'Priyabart',
  lastName: 'Kumar',
  initials: 'PK',
  role: 'AI/ML & Software Engineer',
  degree: 'B.Tech — Computer Science & Engineering',
  graduationYear: 2025,

  headline: "I Don't Just Write Code. I Build Intelligent Systems.",
  subheadline:
    'Exploring the intersection of Artificial Intelligence, Software Engineering, Data Science, and Web3.',

  intro:
    'I live at the intersection of AI research and shipping real product. I prototype in Python and TypeScript, ship with React, Node.js and FastAPI, and obsess over latency, correctness and craft.',
  introSecondary:
    "When I'm not writing code, I'm breaking it apart to understand why it works. Currently exploring autonomous agents, retrieval pipelines and the strange edges of automation.",

  availability: 'Available for work',
  portrait: '/assets/portrait.webp',

  /** Ships from `public/assets/resume.pdf`; replace that file to update it. */
  resumeUrl: '/assets/resume.pdf',
  /** The name the file lands under in the visitor's downloads folder. */
  resumeFilename: 'Priyabart_Kumar_Resume.pdf',

  email: 'imprkumar@gmail.com',
  links: {
    github: 'https://github.com/Priyabartkumar',
    githubHandle: '@Priyabartkumar',
    x: 'https://x.com/PriyabartK78562',
    xHandle: '@PriyabartK78562',
    /** Set to a real profile URL to show the LinkedIn card; null hides it. */
    linkedin: null as string | null,
    linkedinHandle: null as string | null,
  },
} as const

export type Profile = typeof profile
