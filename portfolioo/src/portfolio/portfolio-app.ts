/**
 * "Blocks Blue" Interactive Personal Portfolio Application (`src/portfolio/portfolio-app.ts`)
 *
 * Combines flat saturated Cobalt Blue geometric blocks, GSAP one-axis spring reveals,
 * kinetic split headlines, DOM digit-strip odometers, the 53×7 Blue Craft Canvas Grid,
 * dotted-leader tabular ship logs, an instant "Ask My Portfolio" query block, and
 * slide-over Case Study & Profile Customizer drawers.
 */

import gsap from 'gsap';
import { animateKineticTextIn } from '../design/components/kinetic-text.js';
import { Odometer, initOdometers, type OdometerElement } from '../design/components/odometer.js';
import { SOFT, isReducedMotion } from '../design/motion.js';
import {
  BLUE_RAMP_HEX,
  CraftGridCanvas,
  type CraftRangeSummary,
} from './craft-grid-canvas.js';
import {
  DISCIPLINE_META,
  PORTFOLIO_SAMPLE_QUESTIONS,
  answerPortfolioQuestion,
  buildCraftYearDays,
  loadPortfolioState,
  resetPortfolioState,
  savePortfolioState,
  type CaseStudyProject,
  type CraftDay,
  type DisciplineKey,
  type PortfolioState,
  type ShipLogEntry,
} from './portfolio-data.js';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCraftDayHeading(day: CraftDay): string {
  return `${WEEKDAY_NAMES[day.weekday] ?? 'Mon'} ${day.dom} ${MONTH_NAMES[day.month] ?? 'Jan'} 2026`;
}

export class BlocksBluePortfolioApp {
  private readonly root: HTMLElement;
  private state: PortfolioState;
  private readonly craftDays: readonly CraftDay[];
  private craftGrid: CraftGridCanvas | null = null;

  private activeWorkFilter: DisciplineKey | 'all' = 'all';
  private activeGridLens: DisciplineKey | 'all' = 'all';
  private activeAskQuestion: string = PORTFOLIO_SAMPLE_QUESTIONS[0]!;
  private pinnedCraftDay: CraftDay;
  private rangeOdo: Odometer | null = null;
  private askOdo: Odometer | null = null;

  private drawerOpen = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = loadPortfolioState();
    this.craftDays = buildCraftYearDays();
    this.pinnedCraftDay =
      [...this.craftDays].reverse().find((d) => d.isReleaseDay) ?? this.craftDays[300]!;

    this.renderApp();
    this.bindGlobalKeys();
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.drawerOpen) {
        this.closeDrawer();
      }
    });
  }

  private renderResilientImageHtml(
    src: string | undefined,
    alt: string,
    fallbackTitle: string,
    fallbackMeta: string
  ): string {
    if (!src) {
      return `
        <div class="media-fallback">
          <div style="font-size:22px;font-weight:600;color:var(--bone);font-family:var(--font-display)">${escapeHtml(fallbackTitle)}</div>
          <div style="margin-top:8px;color:var(--blue-ice)">${escapeHtml(fallbackMeta)}</div>
        </div>
      `;
    }
    return `
      <img
        src="${escapeHtml(src)}"
        alt="${escapeHtml(alt)}"
        referrerpolicy="no-referrer"
        loading="lazy"
        data-fallback-img="1"
      />
      <div class="media-fallback" style="display:none">
        <div style="font-size:20px;font-weight:600;color:var(--bone);font-family:var(--font-display)">${escapeHtml(fallbackTitle)}</div>
        <div style="margin-top:6px;color:var(--blue-ice)">${escapeHtml(fallbackMeta)}</div>
      </div>
    `;
  }

  private wireImageFallbacks(scope: ParentNode): void {
    scope.querySelectorAll<HTMLImageElement>('img[data-fallback-img="1"]').forEach((img) => {
      img.addEventListener('error', () => {
        img.style.display = 'none';
        const next = img.nextElementSibling as HTMLElement | null;
        if (next) {
          next.style.display = 'flex';
        }
      });
    });
  }

  public renderApp(): void {
    if (this.craftGrid) {
      this.craftGrid.destroy();
      this.craftGrid = null;
    }

    const { profile, experience, testimonial, shipLog } = this.state;
    const totalYearCommits = this.craftDays.reduce((acc, d) => acc + d.commits, 0);
    const totalYearCommitsFormatted = totalYearCommits.toLocaleString('en-US');
    const releaseDaysCount = this.craftDays.filter((d) => d.isReleaseDay).length;

    const initialAsk = answerPortfolioQuestion(
      this.activeAskQuestion,
      this.state,
      this.craftDays
    );

    const rampSquaresHtml = BLUE_RAMP_HEX.map(
      (hex) => `<i class="ramp-sq" style="background:${hex}"></i>`
    ).join('');

    const experienceHtml = experience
      .map(
        (item) => `
          <article class="exp-role-block">
            <div class="exp-role-header">
              <h3 class="exp-role-title">${escapeHtml(item.role)}</h3>
              <span class="exp-role-period">${escapeHtml(item.period)}</span>
            </div>
            <div class="exp-role-org">
              <span>${escapeHtml(item.company)}</span>
              <span aria-hidden="true"> · </span>
              <span>${escapeHtml(item.location)}</span>
            </div>
            <p class="exp-role-outcome">${escapeHtml(item.summary)}</p>
            <p class="exp-role-outcome" style="color:var(--blue-ice);font-family:var(--font-mono);font-size:13px;margin-top:10px">
              Impact: ${escapeHtml(item.quantitativeProof)}
            </p>
          </article>
        `
      )
      .join('');

    const shipLogRowsHtml = shipLog
      .map((entry) => {
        const disc = DISCIPLINE_META[entry.discipline];
        return `
          <button
            type="button"
            class="rc-row"
            data-ship-id="${escapeHtml(entry.id)}"
            title="Inspect technical specification"
          >
            <i class="rc-swatch" style="background:${disc.color}"></i>
            <span class="rc-date">${escapeHtml(entry.date)}</span>
            <span class="rc-name">${escapeHtml(entry.title)}</span>
            <span class="rc-leader"></span>
            <span class="rc-metric">${escapeHtml(entry.metric)}</span>
          </button>
        `;
      })
      .join('');

    const askPromptsHtml = PORTFOLIO_SAMPLE_QUESTIONS.map(
      (q) => `
        <button
          type="button"
          class="ask-prompt-btn"
          data-ask-prompt="${escapeHtml(q)}"
          aria-pressed="${q === this.activeAskQuestion ? 'true' : 'false'}"
        >
          ${escapeHtml(q)}
        </button>
      `
    ).join('');

    this.root.innerHTML = `
      <!-- Strict 3-Zone Top Bar Contract -->
      <header class="portfolio-topbar" data-testid="portfolio-topbar">
        <div class="portfolio-topbar-inner">
          <a href="#overview" class="topbar-brand" id="brand-wordmark">${escapeHtml(profile.name)}</a>

          <nav class="topbar-nav" aria-label="Primary navigation">
            <a href="#selected-work" class="topbar-link" data-nav-link="selected-work">Selected Work</a>
            <a href="#craft-grid" class="topbar-link" data-nav-link="craft-grid">Craft Grid</a>
            <a href="#experience" class="topbar-link" data-nav-link="experience">Experience</a>
            <a href="#ask-studio" class="topbar-link" data-nav-link="ask-studio">Ask &amp; Contact</a>
          </nav>

          <button type="button" class="blk-btn blk-btn-primary" id="topbar-contact-cta">
            Get in Touch
          </button>
        </div>
      </header>

      <main class="portfolio-shell" id="overview">
        <!-- Section 01: Split-Screen Flat Blocks Hero + Full-Width Odometer KPI Strip -->
        <section class="portfolio-section" aria-label="Introduction">
          <div class="hero-split-grid">
            <div class="flat-block block-blue hero-primary-block" data-ax="b" id="hero-blue-block">
              <div>
                <div class="editorial-kicker-ink">${escapeHtml(profile.roleTitle)}</div>
                <h1 class="hero-headline split" id="hero-kinetic-headline">${escapeHtml(profile.headline)}</h1>
                <p class="hero-lead">${escapeHtml(profile.bio)}</p>
                <div class="hero-meta-line">
                  <span>${escapeHtml(profile.location)}</span>
                  <span aria-hidden="true">·</span>
                  <span>${escapeHtml(profile.availability)}</span>
                </div>
              </div>

              <div class="hero-actions">
                <a href="#selected-work" class="blk-btn blk-btn-ink">
                  Explore Selected Work →
                </a>
                <button type="button" class="blk-btn blk-btn-outline-ink" id="open-resume-btn">
                  Resume Summary
                </button>
                <button type="button" class="blk-btn blk-btn-outline-ink" id="open-profile-editor-btn">
                  Customize Profile
                </button>
              </div>
            </div>

            <div class="flat-block hero-portrait-block" data-ax="b" id="hero-portrait-card">
              <div class="hero-portrait-media">
                ${this.renderResilientImageHtml(
                  profile.portraitUrl,
                  `Editorial studio portrait of ${profile.name}`,
                  profile.name,
                  'Product Engineering & Design Systems'
                )}
              </div>
              <div class="hero-portrait-caption">
                <div>
                  <div class="mono" style="font-size:12px;color:var(--muted-on-bone)">DIRECT CHANNEL</div>
                  <div style="font-size:15px;font-weight:600;margin-top:2px">${escapeHtml(profile.email)}</div>
                </div>
                <button type="button" class="blk-btn blk-btn-ink" id="hero-copy-email-btn" style="padding:8px 14px;min-height:38px;font-size:12px">
                  Copy Email
                </button>
              </div>
            </div>
          </div>

          <!-- Full-Width 4-Column Odometer KPI Row Below Hero Split -->
          <div class="kpi-strip" aria-label="Key career metrics">
            <div class="kpi-block">
              <div class="kpi-number">
                <span class="od" data-v="${escapeHtml(String(profile.yearsExperience))}">${escapeHtml(String(profile.yearsExperience))}</span><sup>+ yrs</sup>
              </div>
              <div class="kpi-label">Shipping Production Web &amp; Data Systems</div>
            </div>

            <div class="kpi-block">
              <div class="kpi-number">
                <span class="od" data-v="${escapeHtml(String(profile.projectsShipped))}">${escapeHtml(String(profile.projectsShipped))}</span><sup>shipped</sup>
              </div>
              <div class="kpi-label">Products, Design Systems &amp; OSS Tools</div>
            </div>

            <div class="kpi-block">
              <div class="kpi-number">
                <span class="od" data-v="${escapeHtml(totalYearCommitsFormatted)}">${escapeHtml(totalYearCommitsFormatted)}</span><sup>commits</sup>
              </div>
              <div class="kpi-label">Verified Across 365 Days &amp; ${releaseDaysCount} Major Releases</div>
            </div>

            <div class="kpi-block">
              <div class="kpi-number">
                <span class="od" data-v="${escapeHtml(String(profile.uptimeOrLatencyMetric))}">${escapeHtml(String(profile.uptimeOrLatencyMetric))}</span><sup>${escapeHtml(profile.uptimeOrLatencyUnit)}</sup>
              </div>
              <div class="kpi-label">${escapeHtml(profile.uptimeOrLatencyLabel)}</div>
            </div>
          </div>
        </section>

        <!-- Section 02: Selected Work — Asymmetric Flat Blocks Bento Grid -->
        <section class="portfolio-section" id="selected-work" aria-labelledby="work-heading">
          <div class="section-header-row">
            <div>
              <div class="editorial-kicker">02. Selected Case Studies</div>
              <h2 class="section-title" id="work-heading">Architectural software built for speed and clarity.</h2>
              <p class="section-subtitle">Click any block to inspect the engineering problem, system architecture, and traceable deliverables.</p>
            </div>

            <div class="segmented-bar" role="group" aria-label="Filter projects by discipline" id="work-filter-bar">
              <button type="button" class="seg-btn" data-work-filter="all" aria-pressed="true">All Work</button>
              <button type="button" class="seg-btn" data-work-filter="systems" aria-pressed="false">Systems &amp; Data</button>
              <button type="button" class="seg-btn" data-work-filter="design" aria-pressed="false">Design Systems</button>
              <button type="button" class="seg-btn" data-work-filter="creative" aria-pressed="false">Creative Tech</button>
              <button type="button" class="seg-btn" data-work-filter="oss" aria-pressed="false">Open Source</button>
            </div>
          </div>

          <div class="bento-work-grid" id="bento-work-grid"></div>
        </section>

        <!-- Section 03: 365 Squares of Craft — 53×7 Blue Contribution & Ship Canvas -->
        <section class="portfolio-section" id="craft-grid" aria-labelledby="craft-heading">
          <div class="section-header-row">
            <div>
              <div class="editorial-kicker">03. 365 Squares of Craft</div>
              <h2 class="section-title" id="craft-heading">Every square is a day of shipping code and design.</h2>
              <p class="section-subtitle">Hover to magnify · click any day to inspect milestones · drag across weeks to sum commits · filter by discipline wave.</p>
            </div>
          </div>

          <div class="craft-grid-panel">
            <div class="craft-toolbar">
              <div class="segmented-bar" role="group" aria-label="Filter 365-day grid by discipline" id="grid-lens-bar">
                <button type="button" class="seg-btn" data-grid-lens="all" aria-pressed="true">All Activity</button>
                <button type="button" class="seg-btn" data-grid-lens="systems" aria-pressed="false">Systems &amp; Data</button>
                <button type="button" class="seg-btn" data-grid-lens="design" aria-pressed="false">Design Systems</button>
                <button type="button" class="seg-btn" data-grid-lens="creative" aria-pressed="false">Creative Tech</button>
                <button type="button" class="seg-btn" data-grid-lens="oss" aria-pressed="false">Open Source</button>
              </div>

              <button type="button" class="blk-btn blk-btn-outline-bone" id="reset-grid-range-btn" style="min-height:40px;padding:8px 14px;font-size:12px;display:none">
                Clear Drag Selection
              </button>
            </div>

            <div class="craft-canvas-wrap">
              <canvas id="portfolio-craft-canvas" class="craft-canvas" width="1228" height="208" aria-label="365-day contribution and release matrix"></canvas>
            </div>

            <div class="craft-legend-row">
              <span>53 × 7 calendar matrix · outlined squares mark production releases</span>
              <span class="intensity-ramp">
                <span>Quiet</span>
                ${rampSquaresHtml}
                <span>Peak Ship Day</span>
              </span>
            </div>

            <div class="craft-readout-grid">
              <div class="craft-day-card" id="craft-day-readout"></div>

              <div class="craft-range-card" id="craft-range-readout">
                <div class="mono" style="font-size:12px;font-weight:600" id="craft-range-kicker">ANNUAL CRAFT TOTAL · 365 DAYS</div>
                <div class="tabular" style="font-size:52px;font-weight:300;letter-spacing:-0.045em;line-height:1;display:flex;align-items:flex-start">
                  <span id="craft-range-odo">${escapeHtml(totalYearCommitsFormatted)}</span>
                  <sup class="mono" style="font-size:13px;font-weight:600;margin:0.32em 0 0 0.25em">commits</sup>
                </div>
                <div class="mono" style="font-size:12.5px" id="craft-range-sub">
                  Drag across any span of squares above to calculate sprint velocity
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Section 04: Experience, Attributable Proof & Traceable Ship Log (.rc) -->
        <section class="portfolio-section" id="experience" aria-labelledby="exp-heading">
          <div class="section-header-row">
            <div>
              <div class="editorial-kicker">04. Experience &amp; Ship Log</div>
              <h2 class="section-title" id="exp-heading">Proven impact across product squads and open source.</h2>
            </div>
          </div>

          <div class="exp-two-col">
            <div>
              ${experienceHtml}

              <!-- Attributable Testimonial Placed Directly Adjacent to Engineering Claims -->
              <aside class="testimonial-block" aria-label="Colleague recommendation">
                <p class="testimonial-quote">“${escapeHtml(testimonial.quote)}”</p>
                <div class="testimonial-author">
                  <strong>${escapeHtml(testimonial.author)}</strong>
                  <span aria-hidden="true"> · </span>
                  <span>${escapeHtml(testimonial.role)}, ${escapeHtml(testimonial.organization)}</span>
                </div>
              </aside>
            </div>

            <div class="shiplog-block">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:14px;margin-bottom:10px">
                <div>
                  <div class="mono" style="font-size:12px;font-weight:600">TRACEABLE RELEASE LEDGER</div>
                  <h3 style="font-size:24px;font-weight:500;letter-spacing:-0.025em;margin-top:2px">Recent Production Ships</h3>
                </div>
                <span class="mono tabular" style="font-size:12px;font-weight:600">${shipLog.length} VERIFIED</span>
              </div>
              <p style="font-size:14px;margin-bottom:14px;color:#182438">
                Select any row to open its architectural notes and linked case study.
              </p>
              <div id="shiplog-rows">${shipLogRowsHtml}</div>
            </div>
          </div>
        </section>

        <!-- Section 05: "Ask My Portfolio" Deterministic Query Block & Direct Contact -->
        <section class="portfolio-section" id="ask-studio" aria-labelledby="ask-heading">
          <div class="section-header-row">
            <div>
              <div class="editorial-kicker">05. Interactive Query &amp; Contact</div>
              <h2 class="section-title" id="ask-heading">Ask my portfolio anything, or start a conversation.</h2>
            </div>
          </div>

          <div class="ask-contact-grid">
            <div class="ask-studio-block">
              <div style="display:flex;flex-direction:column;gap:16px">
                <div class="mono" style="font-size:12.5px;font-weight:600">ASK MY PORTFOLIO · INSTANT DETERMINISTIC ENGINE</div>

                <form class="ask-input-bar" id="portfolio-ask-form">
                  <input
                    type="text"
                    class="ask-input"
                    id="portfolio-ask-input"
                    autocomplete="off"
                    placeholder="Ask about stack, latency wins, design systems, commits, or availability…"
                    value="${escapeHtml(this.activeAskQuestion)}"
                    aria-label="Ask a question about this portfolio"
                  />
                  <button type="submit" class="blk-btn blk-btn-ink" style="border:0;padding:0 24px">
                    Ask ↵
                  </button>
                </form>

                <div class="ask-prompt-list" id="ask-prompt-list">
                  ${askPromptsHtml}
                </div>
              </div>

              <div class="ask-answer-card" id="ask-answer-card">
                <div class="ask-answer-big">
                  <span id="ask-answer-odo">${escapeHtml(initialAsk.formattedMetric)}</span>
                  <sup class="mono" id="ask-answer-sup" style="font-size:13px;color:var(--blue-ice);margin-left:8px">${escapeHtml(initialAsk.metricUnitSup ?? '')}</sup>
                </div>
                <div style="font-size:19px;font-weight:500;letter-spacing:-0.015em;color:var(--bone)" id="ask-answer-headline">
                  ${escapeHtml(initialAsk.headline)}
                </div>
                <p style="font-size:14.5px;color:var(--muted-on-ink);line-height:1.55" id="ask-answer-explanation">
                  ${escapeHtml(initialAsk.explanation)}
                </p>
                <div id="ask-evidence-list" style="margin-top:6px;border-top:1px solid var(--rule-dark);padding-top:10px">
                  ${this.renderAskEvidenceRowsHtml(initialAsk.evidenceRows)}
                </div>
              </div>
            </div>

            <div class="contact-block">
              <div>
                <div class="editorial-kicker-ink">DIRECT INQUIRY</div>
                <h3 style="font-size:30px;font-weight:500;letter-spacing:-0.03em;line-height:1.1">
                  Let’s build high-craft software together.
                </h3>
                <p style="font-size:15.5px;line-height:1.55;margin-top:12px">
                  Reach out directly via email or leave a project brief below. Replies within 24 hours.
                </p>

                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">
                  <button type="button" class="blk-btn blk-btn-ink" id="contact-copy-email-btn">
                    Copy ${escapeHtml(profile.email)}
                  </button>
                  <a href="${escapeHtml(profile.githubUrl)}" target="_blank" rel="noopener noreferrer" class="blk-btn blk-btn-outline-ink">
                    GitHub ↗
                  </a>
                  <a href="${escapeHtml(profile.linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="blk-btn blk-btn-outline-ink">
                    LinkedIn ↗
                  </a>
                </div>
              </div>

              <form class="contact-form" id="direct-contact-form">
                <input
                  type="text"
                  name="senderName"
                  required
                  class="contact-field"
                  placeholder="Your name &amp; organization"
                  aria-label="Your name and organization"
                />
                <input
                  type="email"
                  name="senderEmail"
                  required
                  class="contact-field"
                  placeholder="your@email.com"
                  aria-label="Your email address"
                />
                <textarea
                  name="message"
                  rows="3"
                  required
                  class="contact-field"
                  placeholder="Tell me about the role, system, or product you are building…"
                  aria-label="Project or role details"
                ></textarea>
                <button type="submit" class="blk-btn blk-btn-ink" style="width:100%">
                  Send Brief →
                </button>
                <div id="contact-form-feedback" class="mono" style="font-size:12.5px;font-weight:600;display:none"></div>
              </form>
            </div>
          </div>
        </section>

        <footer class="portfolio-footer">
          <div>
            <span>© 2026 ${escapeHtml(profile.name)}</span>
            <span aria-hidden="true"> · </span>
            <span>Blocks Blue Design System</span>
          </div>
          <div class="footer-links">
            <a href="#overview">Top ↑</a>
            <a href="#selected-work">Work</a>
            <a href="#craft-grid">365 Grid</a>
            <button type="button" id="footer-edit-profile-btn" class="mono" style="font-size:12.5px">Customize Profile</button>
          </div>
        </footer>
      </main>

      <!-- Slide-Over Drawer Backdrop & Panel -->
      <div class="drawer-backdrop" id="drawer-backdrop"></div>
      <aside class="blocks-drawer" id="blocks-drawer" aria-hidden="true" aria-label="Detail panel">
        <div class="drawer-header">
          <div>
            <div class="mono" style="font-size:11.5px;font-weight:600;color:var(--muted-on-bone)" id="drawer-kicker">CASE STUDY</div>
            <h3 style="font-size:22px;font-weight:500;letter-spacing:-0.02em;margin-top:2px" id="drawer-title">Details</h3>
          </div>
          <button type="button" class="blk-btn blk-btn-ink" id="drawer-close-btn" style="min-height:38px;padding:8px 14px;font-size:12px">
            Close ✕
          </button>
        </div>
        <div class="drawer-scroll" id="drawer-content"></div>
      </aside>
    `;

    this.wireImageFallbacks(this.root);
    this.renderWorkBentoCards();
    this.renderCraftDayCard(this.pinnedCraftDay, false);
    this.initAnimationsAndOdometers();
    this.mountCraftCanvas();
    this.bindInteractions();
  }

  private renderAskEvidenceRowsHtml(
    rows: readonly { label: string; value: string; color: string }[]
  ): string {
    return rows
      .map(
        (r) => `
          <div class="rc-row" style="color:var(--bone);border-bottom-color:var(--rule-dark);padding:8px 2px">
            <i class="rc-swatch" style="background:${escapeHtml(r.color)};border-color:var(--ink)"></i>
            <span>${escapeHtml(r.label)}</span>
            <span class="rc-leader" style="border-bottom-color:rgba(242,245,250,0.28)"></span>
            <span class="rc-metric" style="color:var(--blue-ice)">${escapeHtml(r.value)}</span>
          </div>
        `
      )
      .join('');
  }

  private renderWorkBentoCards(): void {
    const gridEl = this.root.querySelector<HTMLElement>('#bento-work-grid');
    if (!gridEl) return;

    const visibleProjects =
      this.activeWorkFilter === 'all'
        ? this.state.projects
        : this.state.projects.filter((p) => p.discipline === this.activeWorkFilter);

    gridEl.innerHTML = visibleProjects
      .map((project, idx) => {
        const isFlagship = Boolean(project.flagship) && this.activeWorkFilter === 'all' && idx === 0;
        const cardCls = isFlagship ? 'work-card work-card-flagship' : 'work-card';

        const mediaSectionHtml = project.imageUrl
          ? `
            <div class="work-card-media">
              ${this.renderResilientImageHtml(
                project.imageUrl,
                project.imageAlt ?? project.title,
                project.title,
                project.stack
              )}
            </div>
          `
          : `
            <div class="work-card-typographic-art" style="background:${escapeHtml(project.accentBg ?? '#4D8EFF')};color:var(--ink)">
              <div class="mono" style="font-size:12px;font-weight:600">${escapeHtml(project.clientOrContext)} · DETERMINISTIC ENGINE</div>
              <div class="tabular" style="font-size:46px;font-weight:300;letter-spacing:-0.045em;line-height:1;margin:18px 0">
                0.4<span class="mono" style="font-size:16px;font-weight:600;margin-left:4px">ms AST</span>
              </div>
              <div class="mono" style="font-size:12px">100,000 rows · 0.00 floating-point drift · 420+ unit assertions</div>
            </div>
          `;

        return `
          <button
            type="button"
            class="${cardCls}"
            data-project-id="${escapeHtml(project.id)}"
            aria-label="Open case study: ${escapeHtml(project.title)}"
          >
            ${mediaSectionHtml}
            <div class="work-card-body">
              <div>
                <!-- Zero-Pill Clean Unboxed Metadata with Typographic Separators -->
                <div class="work-meta-unboxed">
                  <span>${escapeHtml(project.disciplineLabel)}</span>
                  <span aria-hidden="true">·</span>
                  <span>${escapeHtml(project.year)}</span>
                  <span aria-hidden="true">·</span>
                  <span>${escapeHtml(project.stack)}</span>
                </div>
                <h3 class="work-title">${escapeHtml(project.title)}</h3>
                <p class="work-summary" style="margin-top:12px">${escapeHtml(project.summary)}</p>
              </div>

              <div class="work-impact-bar">
                <span class="work-impact-metric">${escapeHtml(project.impactMetric)}</span>
                <span class="work-open-cue">Inspect Case Study →</span>
              </div>
            </div>
          </button>
        `;
      })
      .join('');

    this.wireImageFallbacks(gridEl);

    gridEl.querySelectorAll<HTMLButtonElement>('[data-project-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.projectId;
        const found = this.state.projects.find((p) => p.id === pid);
        if (found) {
          this.openProjectDrawer(found);
        }
      });
    });

    if (!isReducedMotion()) {
      gsap.fromTo(
        gridEl.children,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.28, stagger: 0.05, ease: 'power3.out' }
      );
    }
  }

  private renderCraftDayCard(day: CraftDay, isHoverPreview: boolean): void {
    const cardEl = this.root.querySelector<HTMLElement>('#craft-day-readout');
    if (!cardEl) return;

    const disc = DISCIPLINE_META[day.discipline];
    const statusLabel = isHoverPreview
      ? 'HOVERING SQUARE'
      : day.isReleaseDay
        ? 'PINNED PRODUCTION RELEASE DAY'
        : 'INSPECTED DAY';

    cardEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <span class="mono" style="font-size:12px;font-weight:600;color:var(--muted-on-bone)">${statusLabel}</span>
        <span class="mono" style="font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:8px">
          <i style="width:10px;height:10px;background:${disc.color};border:1px solid var(--ink);display:inline-block"></i>
          ${escapeHtml(disc.label)}
        </span>
      </div>

      <div>
        <div style="font-size:28px;font-weight:400;letter-spacing:-0.03em;line-height:1.1">
          ${escapeHtml(formatCraftDayHeading(day))}
        </div>
        <div style="font-size:15px;margin-top:6px;color:#1e293b">
          ${
            day.milestone
              ? `<strong>Milestone:</strong> ${escapeHtml(day.milestone)}`
              : day.commits > 0
                ? `Focused ${escapeHtml(disc.label.toLowerCase())} iteration and code review.`
                : 'Rest & architectural reading day — zero commits pushed.'
          }
        </div>
      </div>

      <div class="mono tabular" style="font-size:12.5px;color:var(--muted-on-bone);display:flex;gap:12px;flex-wrap:wrap">
        <span><strong>${day.commits}</strong> commits</span>
        <span aria-hidden="true">·</span>
        <span><strong>${day.prsMerged}</strong> PRs merged</span>
        ${day.isReleaseDay ? '<span aria-hidden="true">·</span><span style="color:#1d4ed8;font-weight:600">Production Release</span>' : ''}
      </div>
    `;
  }

  private renderCraftRangeSummary(summary: CraftRangeSummary | null): void {
    const kickerEl = this.root.querySelector<HTMLElement>('#craft-range-kicker');
    const subEl = this.root.querySelector<HTMLElement>('#craft-range-sub');
    const resetBtn = this.root.querySelector<HTMLButtonElement>('#reset-grid-range-btn');

    if (!kickerEl || !subEl) return;

    if (!summary) {
      const totalYearCommits = this.craftDays.reduce((acc, d) => acc + d.commits, 0);
      kickerEl.textContent = 'ANNUAL CRAFT TOTAL · 365 DAYS';
      subEl.textContent = 'Drag across any span of squares above to calculate sprint velocity';
      this.rangeOdo?.rollToFormatted(totalYearCommits.toLocaleString('en-US'), { dur: 0.5 });
      if (resetBtn) resetBtn.style.display = 'none';
      return;
    }

    kickerEl.textContent = `SELECTED SPRINT · ${summary.dayCount} DAYS`;
    subEl.textContent = `${formatCraftDayHeading(summary.startDay)} → ${formatCraftDayHeading(summary.endDay)} · ${summary.totalPrs} PRs · ${summary.releaseCount} releases`;
    this.rangeOdo?.rollToFormatted(summary.totalCommits.toLocaleString('en-US'), { dur: 0.45 });
    if (resetBtn) resetBtn.style.display = 'inline-flex';
  }

  private initAnimationsAndOdometers(): void {
    // Initialize KPI strip digit-strip odometers
    const odos = initOdometers(this.root);
    odos.forEach((odo, i) => {
      const targetStr = odo.el.dataset.v ?? '0';
      odo.rollToFormatted(targetStr, { delay: 0.08 + i * 0.06, dur: 0.68 });
    });

    // Dedicated Odometers for Craft Range & Ask Answer
    const rangeOdoEl = this.root.querySelector<OdometerElement>('#craft-range-odo');
    if (rangeOdoEl) {
      const initialText = rangeOdoEl.textContent ?? '0';
      this.rangeOdo = new Odometer(rangeOdoEl, initialText.replace(/\d/g, '0'));
      this.rangeOdo.rollToFormatted(initialText, { dur: 0.65 });
    }

    const askOdoEl = this.root.querySelector<OdometerElement>('#ask-answer-odo');
    if (askOdoEl) {
      const initialText = askOdoEl.textContent ?? '0';
      this.askOdo = new Odometer(askOdoEl, initialText.replace(/\d/g, '0'));
      this.askOdo.rollToFormatted(initialText, { dur: 0.55 });
    }

    // One-axis flat block reveal + kinetic split headline on Hero
    const rm = isReducedMotion();
    const heroBlock = this.root.querySelector<HTMLElement>('#hero-blue-block');
    const portraitBlock = this.root.querySelector<HTMLElement>('#hero-portrait-card');
    const headlineEl = this.root.querySelector<HTMLElement>('#hero-kinetic-headline');

    if (!rm && heroBlock && portraitBlock && headlineEl) {
      const tl = gsap.timeline();
      tl.fromTo(
        [heroBlock, portraitBlock],
        { scaleY: 0.92, opacity: 0 },
        { scaleY: 1, opacity: 1, duration: 0.48, stagger: 0.07, ease: SOFT },
        0
      );
      animateKineticTextIn(headlineEl, tl, 0.12, { stagger: 0.014, duration: 0.36 });
    }
  }

  private mountCraftCanvas(): void {
    const canvas = this.root.querySelector<HTMLCanvasElement>('#portfolio-craft-canvas');
    if (!canvas) return;

    this.craftGrid = new CraftGridCanvas(canvas, this.craftDays, {
      onHoverDay: (day) => {
        if (day) {
          this.renderCraftDayCard(day, true);
        } else {
          this.renderCraftDayCard(this.pinnedCraftDay, false);
        }
      },
      onSelectDay: (day) => {
        this.pinnedCraftDay = day;
        this.renderCraftDayCard(day, false);
        this.renderCraftRangeSummary(null);
      },
      onSelectRange: (summary) => {
        this.renderCraftRangeSummary(summary);
      },
    });
  }

  private copyEmailWithFeedback(btn: HTMLButtonElement): void {
    const email = this.state.profile.email;
    const prevText = btn.textContent ?? 'Copy Email';
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(email);
    }
    btn.textContent = 'Copied Email ✓';
    window.setTimeout(() => {
      btn.textContent = prevText;
    }, 1800);
  }

  private bindInteractions(): void {
    // Top bar CTA -> scroll to contact & focus sender input
    this.root.querySelector('#topbar-contact-cta')?.addEventListener('click', () => {
      const target = this.root.querySelector<HTMLElement>('#ask-studio');
      target?.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth' });
      const firstInput = this.root.querySelector<HTMLInputElement>(
        '#direct-contact-form input[name="senderName"]'
      );
      window.setTimeout(() => firstInput?.focus(), 350);
    });

    // Copy email buttons
    const heroCopyBtn = this.root.querySelector<HTMLButtonElement>('#hero-copy-email-btn');
    heroCopyBtn?.addEventListener('click', () => this.copyEmailWithFeedback(heroCopyBtn));

    const contactCopyBtn = this.root.querySelector<HTMLButtonElement>('#contact-copy-email-btn');
    contactCopyBtn?.addEventListener('click', () => this.copyEmailWithFeedback(contactCopyBtn));

    // Resume drawer & Profile customizer buttons
    this.root.querySelector('#open-resume-btn')?.addEventListener('click', () => {
      this.openResumeDrawer();
    });
    this.root.querySelector('#open-profile-editor-btn')?.addEventListener('click', () => {
      this.openProfileEditorDrawer();
    });
    this.root.querySelector('#footer-edit-profile-btn')?.addEventListener('click', () => {
      this.openProfileEditorDrawer();
    });

    // Selected Work discipline filter buttons
    const workFilterBtns = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('[data-work-filter]')
    );
    workFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = (btn.dataset.workFilter ?? 'all') as DisciplineKey | 'all';
        this.activeWorkFilter = filter;
        workFilterBtns.forEach((b) =>
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
        );
        this.renderWorkBentoCards();
      });
    });

    // 53×7 Craft Grid discipline wave buttons
    const gridLensBtns = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('[data-grid-lens]')
    );
    gridLensBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const lens = (btn.dataset.gridLens ?? 'all') as DisciplineKey | 'all';
        this.activeGridLens = lens;
        gridLensBtns.forEach((b) =>
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
        );
        this.craftGrid?.setDisciplineLens(lens, 0.1 + idx * 0.18);
      });
    });

    this.root.querySelector('#reset-grid-range-btn')?.addEventListener('click', () => {
      this.craftGrid?.clearRangeSelection();
      this.renderCraftRangeSummary(null);
    });

    // Traceable Ship Log rows
    this.root.querySelectorAll<HTMLButtonElement>('[data-ship-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shipId;
        const entry = this.state.shipLog.find((s) => s.id === id);
        if (entry) {
          this.openShipLogDrawer(entry);
        }
      });
    });

    // "Ask My Portfolio" form & prompt buttons
    const askForm = this.root.querySelector<HTMLFormElement>('#portfolio-ask-form');
    const askInput = this.root.querySelector<HTMLInputElement>('#portfolio-ask-input');

    askForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (askInput) {
        this.executeAsk(askInput.value);
      }
    });

    const promptBtns = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('[data-ask-prompt]')
    );
    promptBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.askPrompt ?? '';
        if (askInput) askInput.value = q;
        promptBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        this.executeAsk(q);
      });
    });

    // Direct contact brief form
    const contactForm = this.root.querySelector<HTMLFormElement>('#direct-contact-form');
    const feedbackEl = this.root.querySelector<HTMLElement>('#contact-form-feedback');
    contactForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(contactForm);
      const senderName = String(fd.get('senderName') ?? '').trim();
      const senderEmail = String(fd.get('senderEmail') ?? '').trim();
      const message = String(fd.get('message') ?? '').trim();
      if (!senderName || !senderEmail || !message) return;

      try {
        const existing = JSON.parse(
          window.localStorage.getItem('blocks_blue_inquiries_v1') ?? '[]'
        ) as unknown[];
        existing.push({
          senderName,
          senderEmail,
          message,
          sentAt: new Date().toISOString(),
        });
        window.localStorage.setItem('blocks_blue_inquiries_v1', JSON.stringify(existing));
      } catch {
        // Ignore storage errors
      }

      contactForm.reset();
      if (feedbackEl) {
        feedbackEl.style.display = 'block';
        feedbackEl.textContent = `Brief recorded for ${this.state.profile.name} — thank you, ${senderName}.`;
      }
    });

    // Drawer close controls
    this.root.querySelector('#drawer-close-btn')?.addEventListener('click', () => {
      this.closeDrawer();
    });
    this.root.querySelector('#drawer-backdrop')?.addEventListener('click', () => {
      this.closeDrawer();
    });
  }

  private executeAsk(question: string): void {
    this.activeAskQuestion = question;
    const res = answerPortfolioQuestion(question, this.state, this.craftDays);

    const supEl = this.root.querySelector<HTMLElement>('#ask-answer-sup');
    const headEl = this.root.querySelector<HTMLElement>('#ask-answer-headline');
    const expEl = this.root.querySelector<HTMLElement>('#ask-answer-explanation');
    const evEl = this.root.querySelector<HTMLElement>('#ask-evidence-list');

    if (supEl) supEl.textContent = res.metricUnitSup ?? '';
    if (headEl) headEl.textContent = res.headline;
    if (expEl) expEl.textContent = res.explanation;
    if (evEl) evEl.innerHTML = this.renderAskEvidenceRowsHtml(res.evidenceRows);

    this.askOdo?.rollToFormatted(res.formattedMetric, { dur: 0.52 });
  }

  private openDrawerShell(kicker: string, title: string, innerHtml: string): void {
    const backdrop = this.root.querySelector<HTMLElement>('#drawer-backdrop');
    const drawer = this.root.querySelector<HTMLElement>('#blocks-drawer');
    const kickerEl = this.root.querySelector<HTMLElement>('#drawer-kicker');
    const titleEl = this.root.querySelector<HTMLElement>('#drawer-title');
    const contentEl = this.root.querySelector<HTMLElement>('#drawer-content');

    if (!backdrop || !drawer || !kickerEl || !titleEl || !contentEl) return;

    kickerEl.textContent = kicker;
    titleEl.textContent = title;
    contentEl.innerHTML = innerHtml;
    this.wireImageFallbacks(contentEl);

    backdrop.classList.add('open');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    this.drawerOpen = true;
  }

  private closeDrawer(): void {
    const backdrop = this.root.querySelector<HTMLElement>('#drawer-backdrop');
    const drawer = this.root.querySelector<HTMLElement>('#blocks-drawer');
    backdrop?.classList.remove('open');
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    this.drawerOpen = false;
  }

  private openProjectDrawer(project: CaseStudyProject): void {
    const deliverablesHtml = project.deliverables
      .map(
        (d) => `
          <div class="rc-row" style="cursor:default">
            <i class="rc-swatch" style="background:var(--blue-primary)"></i>
            <span class="rc-date">${escapeHtml(d.date)}</span>
            <span class="rc-name">${escapeHtml(d.item)}</span>
            <span class="rc-leader"></span>
            <span class="rc-metric">${escapeHtml(d.metric)}</span>
          </div>
        `
      )
      .join('');

    const mediaHtml = project.imageUrl
      ? `
        <div class="drawer-media-frame">
          ${this.renderResilientImageHtml(
            project.imageUrl,
            project.imageAlt ?? project.title,
            project.title,
            project.stack
          )}
        </div>
      `
      : '';

    this.openDrawerShell(
      `${project.disciplineLabel.toUpperCase()} · ${project.year}`,
      project.title,
      `
        ${mediaHtml}

        <div style="padding:18px 20px;background:var(--blue-primary);color:var(--ink)">
          <div class="mono" style="font-size:11.5px;font-weight:600">VERIFIED OUTCOME</div>
          <div style="font-size:20px;font-weight:600;margin-top:4px">${escapeHtml(project.impactMetric)}</div>
          <div class="mono" style="font-size:12px;margin-top:6px">${escapeHtml(project.clientOrContext)} · ${escapeHtml(project.stack)}</div>
        </div>

        <div>
          <h4 class="mono" style="font-size:12px;font-weight:600;color:var(--muted-on-bone);margin-bottom:6px">01. PROBLEM &amp; CONSTRAINT</h4>
          <p style="font-size:15.5px;line-height:1.6">${escapeHtml(project.challenge)}</p>
        </div>

        <div>
          <h4 class="mono" style="font-size:12px;font-weight:600;color:var(--muted-on-bone);margin-bottom:6px">02. SYSTEM ARCHITECTURE</h4>
          <p style="font-size:15.5px;line-height:1.6">${escapeHtml(project.architecture)}</p>
        </div>

        <div>
          <h4 class="mono" style="font-size:12px;font-weight:600;color:var(--muted-on-bone);margin-bottom:8px">03. KEY DELIVERABLES</h4>
          <div>${deliverablesHtml}</div>
        </div>
      `
    );
  }

  private openShipLogDrawer(entry: ShipLogEntry): void {
    const linked = entry.relatedProjectId
      ? this.state.projects.find((p) => p.id === entry.relatedProjectId)
      : undefined;
    const disc = DISCIPLINE_META[entry.discipline];

    this.openDrawerShell(
      `RELEASE SPECIFICATION · ${entry.date} 2026`,
      entry.title,
      `
        <div style="padding:20px 22px;background:var(--ink);color:var(--bone)">
          <div class="mono" style="font-size:12px;color:${disc.color}">${escapeHtml(disc.label)} · ${escapeHtml(entry.metric)}</div>
          <p style="font-size:16px;line-height:1.6;margin-top:10px">${escapeHtml(entry.detail)}</p>
        </div>

        ${
          linked
            ? `
              <div style="padding:20px 22px;background:var(--paper);border:1.5px solid var(--ink)">
                <div class="mono" style="font-size:11.5px;font-weight:600">PART OF CASE STUDY</div>
                <div style="font-size:18px;font-weight:600;margin-top:4px">${escapeHtml(linked.title)}</div>
                <p style="font-size:14.5px;margin-top:8px">${escapeHtml(linked.summary)}</p>
                <button type="button" class="blk-btn blk-btn-primary" id="drawer-jump-project-btn" style="margin-top:16px">
                  Open Full Case Study →
                </button>
              </div>
            `
            : ''
        }
      `
    );

    if (linked) {
      this.root.querySelector('#drawer-jump-project-btn')?.addEventListener('click', () => {
        this.openProjectDrawer(linked);
      });
    }
  }

  private openResumeDrawer(): void {
    const { profile, experience } = this.state;
    const expRows = experience
      .map(
        (e) => `
          <div style="padding:14px 0;border-bottom:1px solid var(--rule-light)">
            <div style="display:flex;justify-content:space-between;font-weight:600">
              <span>${escapeHtml(e.role)} · ${escapeHtml(e.company)}</span>
              <span class="mono" style="font-size:12px">${escapeHtml(e.period)}</span>
            </div>
            <p style="font-size:14px;margin-top:6px">${escapeHtml(e.quantitativeProof)}</p>
          </div>
        `
      )
      .join('');

    this.openDrawerShell(
      'CURRICULUM VITAE SUMMARY',
      `${profile.name} — Resume Brief`,
      `
        <div style="padding:20px 22px;background:var(--ink);color:var(--bone)">
          <div style="font-size:20px;font-weight:500">${escapeHtml(profile.name)}</div>
          <div class="mono" style="font-size:12.5px;color:var(--blue-ice);margin-top:4px">${escapeHtml(profile.roleTitle.replace(/^\d+\.\s*/, ''))}</div>
          <div class="mono" style="font-size:12px;color:var(--muted-on-ink);margin-top:8px">${escapeHtml(profile.location)} · ${escapeHtml(profile.email)}</div>
        </div>

        <div>
          <h4 class="mono" style="font-size:12px;font-weight:600;margin-bottom:6px">EXPERIENCE HIGHLIGHTS</h4>
          ${expRows}
        </div>

        <div>
          <h4 class="mono" style="font-size:12px;font-weight:600;margin-bottom:6px">CORE CAPABILITIES</h4>
          <p style="font-size:14.5px;line-height:1.6">
            TypeScript · Rust (WebAssembly) · React · HTML5 Canvas &amp; WebGL · Design Systems &amp; Motion Tokens (GSAP) · WebAudio DSP · High-Cardinality Data Visualization
          </p>
        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap">
          <button type="button" class="blk-btn blk-btn-primary" id="print-resume-btn">
            Print / Save PDF
          </button>
        </div>
      `
    );

    this.root.querySelector('#print-resume-btn')?.addEventListener('click', () => {
      window.print();
    });
  }

  private openProfileEditorDrawer(): void {
    const p = this.state.profile;
    this.openDrawerShell(
      'LOCAL PERSONALIZATION · SAVED IN BROWSER',
      'Customize Your Portfolio',
      `
        <p style="font-size:14.5px;line-height:1.55">
          Update your personal details below to make this Blocks Blue portfolio yours immediately. Changes persist locally in your browser.
        </p>

        <form id="profile-editor-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="editor-field-group">
            <label class="editor-label" for="ed-name">Your Name (Top Bar &amp; Footer)</label>
            <input id="ed-name" name="name" class="editor-input" required value="${escapeHtml(p.name)}" />
          </div>

          <div class="editor-field-group">
            <label class="editor-label" for="ed-role">Editorial Role Kicker</label>
            <input id="ed-role" name="roleTitle" class="editor-input" required value="${escapeHtml(p.roleTitle)}" />
          </div>

          <div class="editor-field-group">
            <label class="editor-label" for="ed-headline">Hero Display Headline</label>
            <input id="ed-headline" name="headline" class="editor-input" required value="${escapeHtml(p.headline)}" />
          </div>

          <div class="editor-field-group">
            <label class="editor-label" for="ed-bio">Short Bio</label>
            <textarea id="ed-bio" name="bio" rows="3" class="editor-input" required>${escapeHtml(p.bio)}</textarea>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div class="editor-field-group">
              <label class="editor-label" for="ed-location">Location</label>
              <input id="ed-location" name="location" class="editor-input" required value="${escapeHtml(p.location)}" />
            </div>
            <div class="editor-field-group">
              <label class="editor-label" for="ed-email">Contact Email</label>
              <input id="ed-email" name="email" type="email" class="editor-input" required value="${escapeHtml(p.email)}" />
            </div>
          </div>

          <div class="editor-field-group">
            <label class="editor-label" for="ed-avail">Availability Note</label>
            <input id="ed-avail" name="availability" class="editor-input" required value="${escapeHtml(p.availability)}" />
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div class="editor-field-group">
              <label class="editor-label" for="ed-years">Years of Experience</label>
              <input id="ed-years" name="yearsExperience" type="number" min="1" max="50" class="editor-input" required value="${escapeHtml(String(p.yearsExperience))}" />
            </div>
            <div class="editor-field-group">
              <label class="editor-label" for="ed-shipped">Projects Shipped</label>
              <input id="ed-shipped" name="projectsShipped" type="number" min="1" max="500" class="editor-input" required value="${escapeHtml(String(p.projectsShipped))}" />
            </div>
          </div>

          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px">
            <button type="submit" class="blk-btn blk-btn-primary">
              Save &amp; Apply Changes
            </button>
            <button type="button" class="blk-btn blk-btn-outline-ink" id="reset-profile-defaults-btn">
              Reset to Default
            </button>
          </div>
        </form>
      `
    );

    const form = this.root.querySelector<HTMLFormElement>('#profile-editor-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      this.state = {
        ...this.state,
        profile: {
          ...this.state.profile,
          name: String(fd.get('name') ?? this.state.profile.name).trim(),
          roleTitle: String(fd.get('roleTitle') ?? this.state.profile.roleTitle).trim(),
          headline: String(fd.get('headline') ?? this.state.profile.headline).trim(),
          bio: String(fd.get('bio') ?? this.state.profile.bio).trim(),
          location: String(fd.get('location') ?? this.state.profile.location).trim(),
          email: String(fd.get('email') ?? this.state.profile.email).trim(),
          availability: String(fd.get('availability') ?? this.state.profile.availability).trim(),
          yearsExperience: Math.max(1, Number(fd.get('yearsExperience')) || 8),
          projectsShipped: Math.max(1, Number(fd.get('projectsShipped')) || 34),
        },
      };
      savePortfolioState(this.state);
      this.closeDrawer();
      this.renderApp();
    });

    this.root.querySelector('#reset-profile-defaults-btn')?.addEventListener('click', () => {
      this.state = resetPortfolioState();
      this.closeDrawer();
      this.renderApp();
    });
  }
}
