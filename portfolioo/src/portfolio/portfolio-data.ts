import { portfolioData, type ExperienceItem, type SocialLink } from './profile-content.js';

export type DisciplineKey = 'systems' | 'design' | 'creative' | 'oss';

export interface PortfolioProfile {
  name: string;
  roleTitle: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  email: string;
  portraitUrl: string;
  resumeUrl: string;
  socials: SocialLink[];
}

export interface CaseStudyProject {
  id: string;
  title: string;
  category: string;
  role: string;
  year: string;
  discipline: DisciplineKey;
  stack: string[];
  flagship: boolean;
  tagline: string;
  summary: string;
  highlights: string[];
  liveUrl?: string;
  repoUrl?: string;
}

export interface CraftDay {
  dayIndex: number;
  isoDate: string;
  month: number;
  dom: number;
  weekday: number;
  commits: number;
  prsMerged: number;
  discipline: DisciplineKey;
  isReleaseDay: boolean;
  milestone?: string;
}

export interface PortfolioAskAnswer {
  question: string;
  formattedMetric: string;
  metricUnitSup: string;
  headline: string;
  explanation: string;
  evidenceRows: readonly { label: string; value: string; color: string }[];
}

export interface PortfolioState {
  profile: PortfolioProfile;
  projects: CaseStudyProject[];
  experience: ExperienceItem[];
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

const { profile: sourceProfile, projects, experience, skills } = portfolioData;

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profile: {
    name: sourceProfile.name,
    roleTitle: sourceProfile.role,
    headline: sourceProfile.headline,
    bio: sourceProfile.subheadline,
    location: sourceProfile.location,
    availability: sourceProfile.availability,
    email: sourceProfile.email,
    portraitUrl: sourceProfile.avatarUrl,
    resumeUrl: sourceProfile.resumeUrl,
    socials: sourceProfile.socials,
  },
  projects: projects.map((project, index) => ({
    id: project.slug,
    title: project.title,
    category: project.category,
    role: project.role,
    year: project.year,
    discipline: project.category === 'Research' ? 'creative' : 'systems',
    stack: project.stack,
    flagship: index === 0,
    tagline: project.tagline,
    summary: project.description,
    highlights: project.highlights,
    liveUrl: project.liveUrl,
    repoUrl: project.repoUrl,
  })),
  experience,
};

const STORAGE_KEY = 'blocks_blue_portfolio_profile_v2';

export function loadPortfolioState(): PortfolioState {
  const state = structuredClone(DEFAULT_PORTFOLIO_STATE);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state.profile = { ...state.profile, ...JSON.parse(raw) };
  } catch {
    // Defaults also work when storage is unavailable.
  }
  return state;
}

export function savePortfolioState(state: PortfolioState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.profile));
  } catch {
    // Ignore storage quota and access errors.
  }
}

export function resetPortfolioState(): PortfolioState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Defaults also work when storage is unavailable.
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
    [14, { discipline: 'oss', note: 'Sample release milestone' }],
    [44, { discipline: 'oss', note: 'Sample release milestone' }],
    [78, { discipline: 'systems', note: 'Sample release milestone' }],
    [111, { discipline: 'oss', note: 'Sample release milestone' }],
    [148, { discipline: 'creative', note: 'Sample release milestone' }],
    [174, { discipline: 'design', note: 'Sample release milestone' }],
    [198, { discipline: 'creative', note: 'Sample release milestone' }],
    [230, { discipline: 'creative', note: 'Sample release milestone' }],
    [274, { discipline: 'design', note: 'Sample release milestone' }],
    [301, { discipline: 'systems', note: 'Sample release milestone' }],
    [317, { discipline: 'systems', note: 'Sample release milestone' }],
    [337, { discipline: 'design', note: 'Sample release milestone' }],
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

export const PORTFOLIO_SAMPLE_QUESTIONS = [
  'What is your tech stack?',
  'What research projects are featured?',
  'What is your education and experience?',
  'Where are you based and how can I reach you?',
] as const;

export function answerPortfolioQuestion(
  rawQuestion: string,
  state: PortfolioState
): PortfolioAskAnswer {
  const question = rawQuestion || PORTFOLIO_SAMPLE_QUESTIONS[0];
  const { profile, projects, experience } = state;
  const q = question.toLowerCase();
  const color = DISCIPLINE_META.systems.color;

  if (/location|based|contact|reach|availab|where/.test(q)) {
    return {
      question,
      formattedMetric: '↗',
      metricUnitSup: '',
      headline: profile.availability,
      explanation: profile.location,
      evidenceRows: [{ label: 'Email', value: profile.email, color }],
    };
  }

  if (/education|experience|university|scholarship/.test(q)) {
    return {
      question,
      formattedMetric: String(experience.length),
      metricUnitSup: 'ENTRIES',
      headline: 'Education and software engineering experience',
      explanation: profile.bio,
      evidenceRows: experience.map((item) => ({ label: item.company, value: item.role, color })),
    };
  }

  if (/research|project|latency|performance|work/.test(q)) {
    const selected = q.includes('research')
      ? projects.filter((project) => project.category === 'Research')
      : projects;

    return {
      question,
      formattedMetric: String(selected.length),
      metricUnitSup: 'PROJECTS',
      headline: 'Selected software and research projects',
      explanation: 'Open a case study to see the methodology, results, and technology stack.',
      evidenceRows: selected.map((project) => ({
        label: project.title,
        value: project.role,
        color,
      })),
    };
  }

  return {
    question,
    formattedMetric: String(skills.length),
    metricUnitSup: 'SKILL GROUPS',
    headline: 'Applied AI, data, and backend engineering',
    explanation: profile.bio,
    evidenceRows: skills.map((skill) => ({
      label: skill.category,
      value: skill.items.join(' · '),
      color,
    })),
  };
}
