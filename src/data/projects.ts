/**
 * PROJECT DATA — the only file you touch to add, remove or edit a project.
 *
 * The 3D scene reads this array at runtime. Adding a project means appending
 * one object here: the neural network re-wires itself, the neuron appears in
 * its cluster, the accessible project list picks it up, and the panel renders.
 * No scene code changes.
 *
 * `neuronPosition` is in brain space, roughly normalised to [-1, 1]:
 *   +x = right hemisphere, +y = up (crown), +z = front (forehead / face side)
 * Leave it out and a position is derived from the cluster anchor automatically.
 *
 * Empty strings / empty arrays are simply not rendered, so it is safe to leave
 * a field blank until you have something true to put in it.
 */

export type ClusterId = 'ai' | 'software' | 'data' | 'web3'

export interface Cluster {
  id: ClusterId
  name: string
  shortName: string
  /** Hex colour — also feeds the neuron material and connection lines. */
  color: string
  /** Anatomical anchor in brain space; cluster neurons gather around it. */
  anchor: [number, number, number]
  blurb: string
}

export interface Project {
  id: string
  name: string
  category: string
  cluster: ClusterId
  /** Secondary clusters this project reaches into — drawn as cross-links. */
  bridges?: ClusterId[]
  shortDescription: string
  fullDescription: string
  problem: string
  solution: string
  contributions: string[]
  technicalChallenges: string[]
  technologies: string[]
  keyFeatures: string[]
  githubUrl: string | null
  liveUrl: string | null
  /** Path under /public, or null for a generated neural visual. */
  image: string | null
  video?: string | null
  neuronPosition?: [number, number, number]
  featured: boolean
  status?: 'live' | 'in-progress'
}

export const clusters: Cluster[] = [
  {
    id: 'ai',
    name: 'Artificial Intelligence',
    shortName: 'AI',
    color: '#e8a33c',
    anchor: [0.08, 0.3, 0.86],
    blurb: 'Agents, retrieval pipelines and LLMs treated as primitives, not magic.',
  },
  {
    id: 'software',
    name: 'Software Engineering',
    shortName: 'ENG',
    color: '#6f93ae',
    anchor: [-0.74, 0.52, 0.04],
    blurb: 'Typed contracts, clean APIs and systems architected before a line is written.',
  },
  {
    id: 'data',
    name: 'Data Science',
    shortName: 'DATA',
    color: '#c96076',
    anchor: [0.82, -0.3, 0.1],
    blurb: 'Parsing, extraction and matching — turning unstructured text into signal.',
  },
  {
    id: 'web3',
    name: 'Blockchain / Web3',
    shortName: 'WEB3',
    color: '#4fa38c',
    anchor: [-0.1, 0.1, -0.9],
    blurb: 'On-chain settlement, commit–reveal schemes and verifiable records.',
  },
]

export const projects: Project[] = [
  {
    id: 'ai-assistant',
    name: 'The AI Assistant',
    category: 'Conversational AI',
    cluster: 'ai',
    bridges: ['software'],
    shortDescription:
      'A conversational AI assistant with streaming responses, tool calling and context-aware memory.',
    fullDescription:
      'A conversational AI assistant built to actually get things done rather than just answer questions. Responses stream token by token, the model can reach for tools mid-conversation, and a retrieval layer keeps earlier context available instead of letting it fall out of the window.',
    problem:
      'A chat box that only returns text is a dead end — it cannot act, and it forgets everything that scrolled past.',
    solution:
      'Pair a streaming chat interface with tool calling and a retrieval layer, so the assistant can both remember the conversation and take action inside it.',
    contributions: [
      'Built the React front end and the FastAPI service behind it',
      'Wired the Claude API streaming interface end to end',
      'Implemented the retrieval layer backing context-aware memory',
      'Deployed the running demo',
    ],
    technicalChallenges: [
      'Streaming responses to the client without the UI stuttering between tokens',
      'Letting the model call tools mid-stream and folding results back into the same response',
      'Keeping conversation context useful as it grows past what fits in a prompt',
    ],
    technologies: ['React', 'FastAPI', 'Claude API', 'RAG', 'Python'],
    keyFeatures: [
      'Token-by-token streaming responses',
      'Tool calling during a conversation',
      'Context-aware memory via retrieval',
    ],
    githubUrl: null,
    liveUrl: 'https://priyabartkr-olive-ai-assist.hf.space',
    image: '/assets/ai-assistant.png',
    neuronPosition: [0.3, 0.34, 0.82],
    featured: true,
    status: 'live',
  },
  {
    id: 'sealed-league',
    name: 'Sealed League',
    category: 'On-chain AI Agents',
    cluster: 'web3',
    bridges: ['ai', 'software'],
    shortDescription:
      'Four autonomous LLM agents forecast match outcomes and commit every pick on-chain before kickoff.',
    fullDescription:
      'Four autonomous LLM agents compete each round to forecast match outcomes. Every pick is committed on-chain before kickoff through a commit–reveal scheme, so no agent can revise a call after the fact. Settlement runs on Merkle proofs — no human judge, no trusted oracle — which means each agent accumulates a tamper-proof accuracy record that anyone can re-verify in the browser.',
    problem:
      'Any claim that a model predicts well is unfalsifiable if the predictions can be edited, cherry-picked or settled by whoever is keeping score.',
    solution:
      'Seal each agent’s pick on-chain before the event with commit–reveal, then settle on Merkle proofs rather than a trusted judge, so the track record is verifiable by a third party instead of asserted.',
    contributions: [
      'Designed the commit–reveal flow that seals picks before kickoff',
      'Built the Merkle-proof settlement path that removes the trusted oracle',
      'Implemented the Solana programs with Anchor',
      'Built the four competing agents on the Claude API',
      'Built the in-browser verification so anyone can re-check a record',
    ],
    technicalChallenges: [
      'Guaranteeing a pick cannot be revised after the fact while staying hidden until reveal',
      'Settling results from Merkle proofs with no human judge and no trusted oracle in the loop',
      'Keeping every agent’s accuracy record independently re-verifiable from the browser',
    ],
    technologies: ['Solana', 'Anchor', 'Rust', 'Claude API', 'AI Agents', 'Merkle Proofs'],
    keyFeatures: [
      'Four autonomous agents competing each round',
      'Commit–reveal: picks sealed on-chain before kickoff',
      'Merkle-proof settlement — no trusted oracle',
      'Tamper-proof accuracy record, re-verifiable in-browser',
    ],
    githubUrl: null,
    liveUrl: 'https://txlinetradingtoolagent-production.up.railway.app/',
    image: '/assets/sealed-league.jpg',
    video: '/assets/sealed-league.mp4',
    neuronPosition: [-0.3, 0.16, -0.84],
    featured: true,
    status: 'live',
  },
  {
    id: 'travel-agent',
    name: 'Full-Stack Travelling AI Agent',
    category: 'Full-Stack AI Agent',
    cluster: 'software',
    bridges: ['ai', 'data'],
    shortDescription:
      'An end-to-end agent that researches destinations, builds itineraries and reasons through real trip constraints.',
    fullDescription:
      'An end-to-end AI agent that researches destinations, assembles itineraries and reasons through the real-world constraints of a trip. Retrieval feeds it grounded information, and tool calling lets it act on that information rather than only describe it.',
    problem:
      'Trip planning is a constraint problem — dates, routes, budgets and availability all push against each other — and a model answering from memory alone cannot hold those constraints together.',
    solution:
      'Put a retrieval layer under the agent so its reasoning is grounded in real data, and give it tools so the plan it produces is assembled rather than imagined.',
    contributions: [
      'Built the full stack — Next.js front end through to the agent runtime',
      'Designed the retrieval pipeline and vector store around it',
      'Implemented the tool-calling loop the agent plans with',
    ],
    technicalChallenges: [
      'Holding multiple trip constraints together across a multi-step plan',
      'Grounding the agent in retrieved data so itineraries stay real',
      'Keeping a long tool-calling loop coherent from first query to final itinerary',
    ],
    technologies: ['LangChain', 'OpenAI', 'Next.js', 'Vector DB', 'Python'],
    keyFeatures: [
      'Destination research grounded in retrieval',
      'Itinerary assembly through tool calling',
      'Reasoning over real-world trip constraints',
    ],
    githubUrl: null,
    liveUrl: null,
    image: null,
    neuronPosition: [-0.68, 0.56, 0.3],
    featured: false,
    status: 'live',
  },
  {
    id: 'stealth-address',
    name: 'Automated Temp Stealth Address',
    category: 'Privacy Tooling',
    cluster: 'web3',
    bridges: ['software'],
    shortDescription:
      'Generates temporary addresses to send and receive on Solana and EVM chains without exposing your real one.',
    fullDescription:
      'Automatically generates temporary addresses so you can send and receive transactions on Solana and EVM chains without revealing your real address. Driven through a Telegram bot, so the whole flow happens in a chat rather than a wallet UI.',
    problem:
      'A public chain address is a permanent identifier — hand it out once and every transaction attached to it becomes linkable to you.',
    solution:
      'Generate a fresh temporary address per use and route the transaction through it, so the real address stays off the counterparty’s side of the exchange.',
    contributions: [
      'Built the address generation and routing automation',
      'Implemented support across both Solana and EVM chains',
      'Built the Telegram bot interface that drives it',
    ],
    technicalChallenges: [
      'Handling key derivation and address generation across two different chain models',
      'Automating the send/receive path end to end without manual wallet steps',
    ],
    technologies: ['Python', 'Telegram API', 'Solana', 'EVM', 'Automation'],
    keyFeatures: [
      'Automated temporary address generation',
      'Works across Solana and EVM chains',
      'Driven entirely from Telegram',
    ],
    githubUrl: null,
    liveUrl: null,
    image: null,
    neuronPosition: [0.26, -0.08, -0.82],
    featured: false,
    status: 'live',
  },
  {
    id: 'job-finder',
    name: 'Project Job Finder',
    category: 'NLP / Matching',
    cluster: 'data',
    bridges: ['ai'],
    shortDescription:
      'Parses your resume, extracts your real stack and project experience, then matches you to jobs that fit it.',
    fullDescription:
      'An intelligent agent that parses your resume, extracts your core tech stack and project experience, then scrapes and matches you with jobs tailored to what you have actually built — not just keyword bingo. Resume in, relevant opportunities out.',
    problem:
      'Job matching runs on keyword overlap, so it surfaces roles that merely share vocabulary with your resume instead of roles that match what you have actually built.',
    solution:
      'Extract the real stack and project experience out of the resume first, then score scraped postings against that extracted profile rather than against raw keywords.',
    contributions: [
      'Built the resume parsing and stack-extraction pipeline',
      'Built the scraper that collects postings',
      'Designed the matching logic that ranks against extracted experience',
    ],
    technicalChallenges: [
      'Extracting a dependable tech stack and project history from free-form resume layouts',
      'Scoring relevance against real experience instead of keyword overlap',
    ],
    technologies: ['Python', 'NLP', 'Web Scraping', 'AI Agents'],
    keyFeatures: [
      'Resume parsing and stack extraction',
      'Job posting scraping',
      'Matching against built experience, not keywords',
    ],
    githubUrl: null,
    liveUrl: null,
    image: null,
    neuronPosition: [0.76, -0.26, 0.2],
    featured: false,
    status: 'in-progress',
  },
]

export const clusterById = Object.fromEntries(clusters.map((c) => [c.id, c])) as Record<
  ClusterId,
  Cluster
>

export const projectById = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<
  string,
  Project
>
