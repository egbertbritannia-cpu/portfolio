/**
 * Portfolio Data Model, Deterministic 365-Day Craft Dataset,
 * `localStorage` Personalization Store, and "Ask My Portfolio" Query Engine.
 */

export type DisciplineKey = 'systems' | 'design' | 'creative' | 'oss';

export interface PortfolioProfile {
  name: string;
  roleTitle: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  portraitUrl: string;
  yearsExperience: number;
  projectsShipped: number;
  uptimeOrLatencyMetric: number;
  uptimeOrLatencyUnit: string;
  uptimeOrLatencyLabel: string;
}

export interface ProjectDeliverable {
  date: string;
  item: string;
  metric: string;
}

export interface CaseStudyProject {
  id: string;
  title: string;
  clientOrContext: string;
  year: string;
  discipline: DisciplineKey;
  disciplineLabel: string;
  stack: string;
  flagship?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  accentBg?: string;
  impactMetric: string;
  summary: string;
  challenge: string;
  architecture: string;
  liveUrl: string;
  repoUrl: string;
  deliverables: readonly ProjectDeliverable[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  quantitativeProof: string;
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  organization: string;
}

export interface ShipLogEntry {
  id: string;
  date: string;
  title: string;
  discipline: DisciplineKey;
  metric: string;
  detail: string;
  relatedProjectId?: string;
}

export interface CraftDay {
  dayIndex: number;
  isoDate: string;
  month: number;
  dom: number;
  weekday: number; // 0 = Mon .. 6 = Sun
  commits: number;
  prsMerged: number;
  discipline: DisciplineKey;
  isReleaseDay: boolean;
  milestone?: string;
}

export interface PortfolioAskAnswer {
  question: string;
  numericValue: number;
  formattedMetric: string;
  metricUnitSup?: string;
  headline: string;
  explanation: string;
  evidenceRows: readonly { label: string; value: string; color: string }[];
}

export interface PortfolioState {
  profile: PortfolioProfile;
  projects: CaseStudyProject[];
  experience: ExperienceItem[];
  testimonial: TestimonialItem;
  shipLog: ShipLogEntry[];
}

export const DISCIPLINE_META: Record<
  DisciplineKey,
  { key: DisciplineKey; label: string; color: string }
> = {
  systems: {
    key: 'systems',
    label: 'Systems & Data',
    color: '#4D8EFF',
  },
  design: {
    key: 'design',
    label: 'Design Systems',
    color: '#7CC4FF',
  },
  creative: {
    key: 'creative',
    label: 'Creative Tech',
    color: '#8DA4FF',
  },
  oss: {
    key: 'oss',
    label: 'Open Source',
    color: '#5CE1E6',
  },
};

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profile: {
    name: 'Alex Nguyen',
    roleTitle: '01. Staff Product Engineer & Design Technologist',
    headline: 'Systems precision meets kinetic visual craft.',
    bio: 'I architect sub-frame interactive web applications, high-density data interfaces, and Swiss-inspired design systems in TypeScript, Rust, and WebGL.',
    location: 'Ho Chi Minh City · Remote Worldwide',
    availability: 'Available for Staff Roles & Select Product Advisory',
    email: 'alex.nguyen@blocksblue.dev',
    githubUrl: 'https://github.com',
    linkedinUrl: 'https://linkedin.com',
    portraitUrl: new URL(
      '../assets/images/portrait_creative_engineer_1796922131870.jpg',
      import.meta.url
    ).href,
    yearsExperience: 8,
    projectsShipped: 34,
    uptimeOrLatencyMetric: 16,
    uptimeOrLatencyUnit: 'ms',
    uptimeOrLatencyLabel: 'Frame & Query Budget Across Production UIs',
  },
  projects: [
    {
      id: 'nebula-telemetry',
      title: 'Nebula — Distributed Visual Query & Telemetry Studio',
      clientOrContext: 'Meridian Cloud Platform',
      year: '2026',
      discipline: 'systems',
      disciplineLabel: 'Systems & Data',
      stack: 'TypeScript · Rust WASM · Canvas 2D',
      flagship: true,
      imageUrl: new URL(
        '../assets/images/project_nebula_analytics_1796922122809.jpg',
        import.meta.url
      ).href,
      imageAlt: 'Widescreen workstation displaying Nebula Cobalt Blue geometric telemetry dashboard',
      impactMetric: '-64% p99 query latency across 40M daily events',
      summary:
        'Re-architected an enterprise observability console around zero-allocation columnar buffers and flat high-contrast visual blocks, turning multi-second queries into instant scrubbable timelines.',
      challenge:
        'Legacy SVG charts stalled the main thread for 1,800ms whenever engineers inspected high-cardinality production incidents exceeding 100,000 spans.',
      architecture:
        'Compiled a Rust WebAssembly ring-buffer aggregator paired with an offscreen Canvas 2D block renderer and deterministic AST query bar, keeping every pointer scrub locked under 8ms.',
      liveUrl: '#craft-grid',
      repoUrl: 'https://github.com',
      deliverables: [
        { date: '14 NOV', item: 'Columnar WASM Ring Buffer Engine', metric: '0.7ms scan' },
        { date: '29 OCT', item: 'Deterministic AST Query Compiler', metric: '100% typed' },
        { date: '08 OCT', item: '60fps Multi-Track Block Timeline', metric: '-64% p99' },
        { date: '19 SEP', item: 'WCAG AAA High-Contrast Blue Theme', metric: '7.4:1 ratio' },
      ],
    },
    {
      id: 'blocks-design-system',
      title: 'Blocks UI — Swiss Kinetic Design & Motion System',
      clientOrContext: 'Multi-Product Design Engineering',
      year: '2026',
      discipline: 'design',
      disciplineLabel: 'Design Systems',
      stack: 'TypeScript · CSS Tokens · GSAP Springs',
      imageUrl: new URL(
        '../assets/images/project_kinetic_design_system_1796922123214.jpg',
        import.meta.url
      ).href,
      imageAlt: 'Swiss modernist graphic design specimen sheets in cobalt blue and bone paper',
      impactMetric: 'Adopted by 18 product squads in 9 months',
      summary:
        'A zero-gradient, flat-block component architecture with mathematically solved damped-spring motion tokens, digit-strip odometers, and automated WCAG contrast verification.',
      challenge:
        'Eighteen engineering squads shipped fragmented UI primitives with inconsistent spacing, unverified dark-mode contrast, and layout-thrashing CSS animations.',
      architecture:
        'Authored a strict token contract enforcing compositor-only transforms, tabular numerals, one-axis block reveals, and CI contrast linting across 46 accessible primitives.',
      liveUrl: '#ask-studio',
      repoUrl: 'https://github.com',
      deliverables: [
        { date: '02 DEC', item: 'Damped Spring Motion Solver (15% / 5%)', metric: '60fps locked' },
        { date: '11 AUG', item: 'DOM Digit-Strip Tabular Odometer', metric: '0 layout shift' },
        { date: '24 JUN', item: 'Automated WCAG 2.1 Contrast Gate', metric: '46 components' },
      ],
    },
    {
      id: 'monarch-spatial-synth',
      title: 'Monarch — Spatial WebAudio Synthesizer & Hardware Bridge',
      clientOrContext: 'Creative Audio Instrument',
      year: '2025',
      discipline: 'creative',
      disciplineLabel: 'Creative Tech',
      stack: 'WebAudio AudioWorklet · WebMIDI · Canvas',
      imageUrl: new URL(
        '../assets/images/project_spatial_audio_studio_1796922130187.jpg',
        import.meta.url
      ).href,
      imageAlt: 'Anodized black synthesizer controller with illuminated cobalt blue rectangular pads',
      impactMetric: '0.8ms deterministic DSP jitter at 120 BPM',
      summary:
        'Browser-native polyphonic modulation matrix and hardware MIDI controller bridge engineered for live tactile performance and beat-accurate visual sequencing.',
      challenge:
        'Standard JavaScript timers drift by 15–40ms under UI load, breaking musical tight-grid sequencing when paired with external hardware synthesizers.',
      architecture:
        'Moved clock scheduling and polyphonic filter envelopes into a dedicated SharedArrayBuffer AudioWorklet thread synchronized with a 120 BPM visual block matrix.',
      liveUrl: '#experience',
      repoUrl: 'https://github.com',
      deliverables: [
        { date: '18 JUL', item: 'AudioWorklet Lock-Free DSP Voices', metric: '0.8ms jitter' },
        { date: '03 JUN', item: 'Bi-Directional WebMIDI SysEx Bridge', metric: '128 scenes' },
        { date: '15 MAY', item: '120 BPM Tactile Pad Visualizer', metric: '16-voice poly' },
      ],
    },
    {
      id: 'ledgerflow-ast',
      title: 'LedgerFlow — Sub-Millisecond Client Query & Reconciliation Engine',
      clientOrContext: 'Open-Source Data Tooling',
      year: '2025',
      discipline: 'oss',
      disciplineLabel: 'Open Source',
      stack: 'TypeScript · Zero-Dependency Parser · Vitest',
      accentBg: '#4D8EFF',
      impactMetric: '0.4ms execution on 100,000 structured rows',
      summary:
        'Deterministic natural-language-to-DSL parser and verified fact engine ensuring every displayed metric traces directly back to underlying row IDs with zero floating-point drift.',
      challenge:
        'LLM-generated summaries frequently hallucinated totals or rounded currency figures inconsistently across executive reports.',
      architecture:
        'Separated natural-language intent parsing from integer minor-unit arithmetic execution, guaranteeing 100% traceable row-level auditability.',
      liveUrl: '#ask-studio',
      repoUrl: 'https://github.com',
      deliverables: [
        { date: '22 APR', item: 'Integer Minor-Unit Aggregator', metric: '0.00 drift' },
        { date: '09 MAR', item: 'Deterministic NL Intent Lexer', metric: '0.4ms parse' },
        { date: '14 FEB', item: 'Row-Level Receipt Provenance Linter', metric: '420+ tests' },
      ],
    },
  ],
  experience: [
    {
      id: 'exp-meridian',
      role: 'Staff Product Engineer, Core Interfaces',
      company: 'Meridian Cloud',
      period: '2023 — Present',
      location: 'Remote · Singapore / Ho Chi Minh City',
      summary:
        'Lead frontend architecture and design engineering across real-time telemetry, visual query workspaces, and the company-wide Blocks UI design system.',
      quantitativeProof:
        'Cut p99 dashboard render latency by 64% across 40M+ daily events and unified 18 product squads onto a single WCAG AA/AAA component foundation.',
    },
    {
      id: 'exp-kinetix',
      role: 'Senior Frontend & Creative Technologist',
      company: 'Kinetix Interactive Studio',
      period: '2020 — 2023',
      location: 'Ho Chi Minh City',
      summary:
        'Built interactive data journalism stories, WebGL/Canvas spatial visualizations, and bespoke product launch experiences for global technology brands.',
      quantitativeProof:
        'Delivered 19 interactive flagship launches averaging 4.2 minutes session dwell time (+135% over static editorial benchmarks) at 60fps mobile & desktop parity.',
    },
    {
      id: 'exp-studio-oss',
      role: 'Software Engineer & Open-Source Maintainer',
      company: 'Independent & OSS Collective',
      period: '2018 — 2020',
      location: 'Vietnam',
      summary:
        'Engineered developer tooling, zero-dependency TypeScript parsers, WebAudio instruments, and accessible tabular data components.',
      quantitativeProof:
        'Maintained 6 open-source packages surpassing 280k cumulative npm downloads with 98% automated test coverage.',
    },
  ],
  testimonial: {
    quote:
      'Before Alex joined, our telemetry UI stalled on large production traces and every squad maintained its own brittle CSS. Alex re-engineered our rendering pipeline around Canvas blocks and shipped the Blocks design system—cutting p99 latency by 64% and accelerating UI delivery across all 18 teams.',
    author: 'Elena Vance',
    role: 'VP of Engineering',
    organization: 'Meridian Cloud',
  },
  shipLog: [
    {
      id: 'ship-01',
      date: '04 DEC',
      title: 'Blocks Blue v3.2 Token & Spring Engine',
      discipline: 'design',
      metric: '46 primitives',
      detail: 'Released Cobalt Blue WCAG AAA palette tokens and 15% damped spring motion solver.',
      relatedProjectId: 'blocks-design-system',
    },
    {
      id: 'ship-02',
      date: '14 NOV',
      title: 'Nebula Columnar WASM Ring Buffer',
      discipline: 'systems',
      metric: '0.7ms scan',
      detail: 'Zero-allocation Rust WASM timeline aggregation over 100k+ live telemetry spans.',
      relatedProjectId: 'nebula-telemetry',
    },
    {
      id: 'ship-03',
      date: '02 OCT',
      title: 'DOM Digit-Strip Odometer Component',
      discipline: 'design',
      metric: '0 CLS shift',
      detail: 'Tabular 1.18em vertical digit strip rolling smoothly at giant display scales.',
      relatedProjectId: 'blocks-design-system',
    },
    {
      id: 'ship-04',
      date: '19 AUG',
      title: '53×7 Canvas Contribution & Wave Engine',
      discipline: 'creative',
      metric: '60fps locked',
      detail: 'Interactive 365-day canvas matrix with radial wave filtering and drag range math.',
      relatedProjectId: 'nebula-telemetry',
    },
    {
      id: 'ship-05',
      date: '18 JUL',
      title: 'Monarch AudioWorklet Polyphonic Matrix',
      discipline: 'creative',
      metric: '0.8ms jitter',
      detail: 'SharedArrayBuffer DSP clock & WebMIDI hardware bridge for 16-voice synthesis.',
      relatedProjectId: 'monarch-spatial-synth',
    },
    {
      id: 'ship-06',
      date: '22 APR',
      title: 'LedgerFlow Deterministic AST Query Lexer',
      discipline: 'oss',
      metric: '0.4ms parse',
      detail: 'Zero-dependency natural-language to typed query AST compiler with 420 unit tests.',
      relatedProjectId: 'ledgerflow-ast',
    },
    {
      id: 'ship-07',
      date: '09 FEB',
      title: 'Automated WCAG 2.1 CI Contrast Linter',
      discipline: 'oss',
      metric: '100% pass',
      detail: 'Static luminance verifier preventing low-contrast text regressions in pull requests.',
      relatedProjectId: 'blocks-design-system',
    },
  ],
};

const STORAGE_KEY = 'blocks_blue_portfolio_state_v1';

export function loadPortfolioState(): PortfolioState {
  if (typeof window === 'undefined') {
    return structuredClone(DEFAULT_PORTFOLIO_STATE);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PORTFOLIO_STATE);
    const parsed = JSON.parse(raw) as Partial<PortfolioState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return structuredClone(DEFAULT_PORTFOLIO_STATE);
    }
    return {
      profile: { ...DEFAULT_PORTFOLIO_STATE.profile, ...parsed.profile },
      projects:
        Array.isArray(parsed.projects) && parsed.projects.length > 0
          ? parsed.projects
          : structuredClone(DEFAULT_PORTFOLIO_STATE.projects),
      experience:
        Array.isArray(parsed.experience) && parsed.experience.length > 0
          ? parsed.experience
          : structuredClone(DEFAULT_PORTFOLIO_STATE.experience),
      testimonial: parsed.testimonial
        ? { ...DEFAULT_PORTFOLIO_STATE.testimonial, ...parsed.testimonial }
        : structuredClone(DEFAULT_PORTFOLIO_STATE.testimonial),
      shipLog:
        Array.isArray(parsed.shipLog) && parsed.shipLog.length > 0
          ? parsed.shipLog
          : structuredClone(DEFAULT_PORTFOLIO_STATE.shipLog),
    };
  } catch {
    return structuredClone(DEFAULT_PORTFOLIO_STATE);
  }
}

export function savePortfolioState(state: PortfolioState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetPortfolioState(): PortfolioState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return structuredClone(DEFAULT_PORTFOLIO_STATE);
}

/**
 * Deterministically builds 365 days of engineering & design craft activity for 2026
 * (2026 starts on Thursday -> weekday index 3 when Mon = 0).
 */
export function buildCraftYearDays(): CraftDay[] {
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const jan1Weekday = 3; // Thu 1 Jan 2026 (Mon=0)
  const disciplines: DisciplineKey[] = ['systems', 'design', 'creative', 'oss'];

  const releaseMilestones = new Map<number, { discipline: DisciplineKey; note: string }>([
    [14, { discipline: 'oss', note: 'Shipped WCAG 2.1 CI Contrast Linter v1.0' }],
    [44, { discipline: 'oss', note: 'Released LedgerFlow Row-Provenance Engine' }],
    [78, { discipline: 'systems', note: 'Nebula Distributed Query Alpha Benchmark' }],
    [111, { discipline: 'oss', note: 'LedgerFlow 0.4ms AST Compiler Public Release' }],
    [148, { discipline: 'creative', note: 'Monarch 120 BPM Tactile Pad Sequencer' }],
    [174, { discipline: 'design', note: 'Blocks UI 46-Primitive Token Architecture' }],
    [198, { discipline: 'creative', note: 'Monarch AudioWorklet 0.8ms DSP Milestone' }],
    [230, { discipline: 'creative', note: '53×7 Canvas Contribution & Wave Engine' }],
    [274, { discipline: 'design', note: 'DOM Digit-Strip Odometer Component' }],
    [301, { discipline: 'systems', note: 'Nebula Multi-Track 60fps Block Timeline' }],
    [317, { discipline: 'systems', note: 'Nebula Columnar WASM Ring Buffer (-64% p99)' }],
    [337, { discipline: 'design', note: 'Blocks Blue v3.2 Palette & Spring Release' }],
  ]);

  const out: CraftDay[] = [];
  let dayIdx = 0;

  for (let m = 0; m < 12; m++) {
    const count = monthDays[m]!;
    for (let dom = 1; dom <= count; dom++) {
      const weekday = (jan1Weekday + dayIdx) % 7;
      const isWeekend = weekday >= 5;
      const hash = (dayIdx * 73 + m * 31 + dom * 17) % 97;

      const milestoneEntry = releaseMilestones.get(dayIdx);
      let commits = 0;
      if (milestoneEntry) {
        commits = 14 + (hash % 7);
      } else if (isWeekend) {
        commits = hash % 10 < 4 ? 0 : 1 + (hash % 5);
      } else {
        commits = hash % 12 === 0 ? 0 : 2 + (hash % 10);
      }

      const discipline: DisciplineKey = milestoneEntry
        ? milestoneEntry.discipline
        : disciplines[(Math.floor(dayIdx / 14) + (hash % 3)) % disciplines.length]!;

      const prsMerged = commits >= 10 ? 3 : commits >= 6 ? 2 : commits >= 3 ? 1 : 0;
      const mm = String(m + 1).padStart(2, '0');
      const dd = String(dom).padStart(2, '0');

      out.push({
        dayIndex: dayIdx,
        isoDate: `2026-${mm}-${dd}`,
        month: m,
        dom,
        weekday,
        commits,
        prsMerged,
        discipline,
        isReleaseDay: Boolean(milestoneEntry),
        milestone: milestoneEntry?.note,
      });

      dayIdx++;
    }
  }

  return out;
}

export const PORTFOLIO_SAMPLE_QUESTIONS: readonly string[] = [
  'Core tech stack & languages?',
  'Biggest latency & performance win?',
  'Design systems impact?',
  'Commits across 365 days?',
  'Availability & location?',
];

/**
 * Instant (<1ms) deterministic query executor for the "Ask My Portfolio" block.
 */
export function answerPortfolioQuestion(
  rawQuestion: string,
  state: PortfolioState,
  craftDays: readonly CraftDay[]
): PortfolioAskAnswer {
  const q = rawQuestion.trim().toLowerCase();
  const totalCommits = craftDays.reduce((acc, d) => acc + d.commits, 0);
  const activeDays = craftDays.filter((d) => d.commits > 0).length;
  const totalPrs = craftDays.reduce((acc, d) => acc + d.prsMerged, 0);

  const byDiscipline = (key: DisciplineKey): number =>
    craftDays.filter((d) => d.discipline === key).reduce((acc, d) => acc + d.commits, 0);

  if (q.includes('latency') || q.includes('performance') || q.includes('win') || q.includes('fast')) {
    return {
      question: rawQuestion,
      numericValue: 64,
      formattedMetric: '64',
      metricUnitSup: '% FASTER P99',
      headline: 'Reduced p99 query & render latency by 64% across 40M+ daily telemetry events.',
      explanation:
        'Achieved on Nebula at Meridian Cloud by replacing main-thread SVG trees with a Rust WASM columnar ring buffer and offscreen Canvas 2D flat-block rendering.',
      evidenceRows: [
        { label: 'Nebula WASM Ring Buffer Scan', value: '0.7ms', color: '#4D8EFF' },
        { label: 'LedgerFlow 100k-Row AST Query', value: '0.4ms', color: '#5CE1E6' },
        { label: 'Monarch AudioWorklet DSP Jitter', value: '0.8ms', color: '#8DA4FF' },
      ],
    };
  }

  if (q.includes('design') || q.includes('system') || q.includes('ui') || q.includes('wcag')) {
    return {
      question: rawQuestion,
      numericValue: 18,
      formattedMetric: '18',
      metricUnitSup: 'SQUADS ADOPTED',
      headline: 'Blocks UI design system adopted by 18 product squads across 46 accessible primitives.',
      explanation:
        'Enforces zero-gradient flat color blocks, compositor-only damped springs (15% & 5% overshoot), tabular numerals, and automated WCAG 2.1 AA/AAA CI contrast checks.',
      evidenceRows: [
        { label: 'Accessible UI Primitives', value: '46 components', color: '#7CC4FF' },
        { label: 'Primary Cobalt Contrast on Ink', value: '6.13 : 1 AA+', color: '#4D8EFF' },
        { label: 'Spring Motion Frame Budget', value: '60 fps locked', color: '#8DA4FF' },
      ],
    };
  }

  if (
    q.includes('availab') ||
    q.includes('hire') ||
    q.includes('contact') ||
    q.includes('location') ||
    q.includes('remote') ||
    q.includes('where')
  ) {
    return {
      question: rawQuestion,
      numericValue: state.profile.yearsExperience,
      formattedMetric: String(state.profile.yearsExperience),
      metricUnitSup: 'YRS EXPERIENCE',
      headline: `${state.profile.availability} — based in ${state.profile.location}.`,
      explanation: `Direct contact via ${state.profile.email}. Experienced leading distributed frontend & design-engineering architecture across APAC, US, and European time zones.`,
      evidenceRows: [
        { label: 'Base & Timezone', value: state.profile.location, color: '#4D8EFF' },
        { label: 'Production Launches Shipped', value: `${state.profile.projectsShipped} systems`, color: '#7CC4FF' },
        { label: 'Direct Email', value: state.profile.email, color: '#5CE1E6' },
      ],
    };
  }

  if (q.includes('commit') || q.includes('365') || q.includes('activity') || q.includes('grid') || q.includes('github')) {
    return {
      question: rawQuestion,
      numericValue: totalCommits,
      formattedMetric: totalCommits.toLocaleString('en-US'),
      metricUnitSup: 'COMMITS / YR',
      headline: `${totalCommits.toLocaleString('en-US')} commits and ${totalPrs} merged PRs across ${activeDays} active days.`,
      explanation:
        'Balanced across Systems & Data, Design Systems, Creative WebAudio/Canvas engineering, and Open-Source TypeScript tooling.',
      evidenceRows: [
        { label: 'Systems & Data Engineering', value: `${byDiscipline('systems')} commits`, color: '#4D8EFF' },
        { label: 'Design Systems & Motion', value: `${byDiscipline('design')} commits`, color: '#7CC4FF' },
        { label: 'Creative Tech & Open Source', value: `${byDiscipline('creative') + byDiscipline('oss')} commits`, color: '#5CE1E6' },
      ],
    };
  }

  // Default / Core tech stack & overview
  return {
    question: rawQuestion || 'Core tech stack & languages?',
    numericValue: state.profile.projectsShipped,
    formattedMetric: String(state.profile.projectsShipped),
    metricUnitSup: 'SHIPPED SYSTEMS',
    headline: 'TypeScript, Rust (WASM), HTML5 Canvas / WebGL, React, CSS Architecture & WebAudio DSP.',
    explanation: `${state.profile.name} brings ${state.profile.yearsExperience}+ years shipping high-density data platforms, deterministic query engines, and tactile kinetic design systems.`,
    evidenceRows: [
      { label: 'Languages & Runtime', value: 'TypeScript · Rust · Node.js', color: '#4D8EFF' },
      { label: 'Graphics & Motion', value: 'Canvas 2D · WebGL · GSAP', color: '#7CC4FF' },
      { label: 'Architecture Focus', value: 'Design Systems · Data UI', color: '#5CE1E6' },
    ],
  };
}
