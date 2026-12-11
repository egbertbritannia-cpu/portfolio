/**
 * Interactive 53×7 Blue Craft & Contribution Canvas Grid (`src/portfolio/craft-grid-canvas.ts`)
 *
 * Preserves the exact "Blocks" 53×7 contribution matrix & spring magnification mechanics
 * from `InteractiveGrid`, re-engineered with a 5-step Electric Cobalt Blue intensity ramp,
 * radial wave discipline filtering, single-day inspection, and drag-range aggregation.
 */

import {
  DISCIPLINE_META,
  type CraftDay,
  type DisciplineKey,
} from './portfolio-data.js';

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const c = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

/**
 * 5-step Electric Blue intensity ramp (Quiet Slate -> Deep Cobalt -> Signature Blue -> Ice Peak)
 */
export const BLUE_RAMP_HEX: readonly string[] = [
  '#182132', // 0 commits: quiet slate cell
  '#1D3768', // 1..3 commits: low cobalt
  '#2858B0', // 4..7 commits: medium cobalt
  '#4D8EFF', // 8..12 commits: primary signature blue
  '#D6E8FF', // 13+ / release spike: crisp ice blue
];

const BLUE_RAMP_RGB: readonly RGB[] = BLUE_RAMP_HEX.map(hexToRgb);
const DIM_CELL_RGB: RGB = hexToRgb('#131926');
const MONTH_LABELS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DOW_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const JAN1_WEEKDAY_2026 = 3; // Thu

export interface CraftRangeSummary {
  startDay: CraftDay;
  endDay: CraftDay;
  dayCount: number;
  totalCommits: number;
  totalPrs: number;
  releaseCount: number;
}

export interface CraftGridCallbacks {
  onHoverDay: (day: CraftDay | null) => void;
  onSelectDay: (day: CraftDay) => void;
  onSelectRange: (summary: CraftRangeSummary) => void;
}

interface CellVisual {
  day: CraftDay;
  col: number;
  row: number;
  cx: number;
  cy: number;
  curR: number;
  curG: number;
  curB: number;
  targetR: number;
  targetG: number;
  targetB: number;
  waveDelay: number;
  waveElapsed: number;
  hovScale: number;
  targetScale: number;
}

export class CraftGridCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly callbacks: CraftGridCallbacks;
  private readonly cells: CellVisual[] = [];

  private readonly logicalWidth = 1228;
  private readonly logicalHeight = 208;
  private readonly gridOriginX = 36;
  private readonly gridOriginY = 28;
  private readonly pitch = 22.4;
  private readonly cellSize = 18.6;

  private activeLens: DisciplineKey | 'all' = 'all';
  private hoveredIdx = -1;
  private selectedIdx = -1;
  private dragStartIdx = -1;
  private dragEndIdx = -1;
  private isDragging = false;
  private didDragRange = false;
  private rafId: number | null = null;
  private lastTs = 0;

  constructor(
    canvas: HTMLCanvasElement,
    days: readonly CraftDay[],
    callbacks: CraftGridCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.setupBackingStore();
    this.initCells(days);
    this.bindPointerEvents();
    this.startLoop();
  }

  private setupBackingStore(): void {
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    this.canvas.width = Math.round(this.logicalWidth * dpr);
    this.canvas.height = Math.round(this.logicalHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private bucketForCommits(commits: number, isReleaseDay: boolean): 0 | 1 | 2 | 3 | 4 {
    if (isReleaseDay || commits >= 13) return 4;
    if (commits <= 0) return 0;
    if (commits <= 3) return 1;
    if (commits <= 7) return 2;
    return 3;
  }

  private initCells(days: readonly CraftDay[]): void {
    this.cells.length = 0;
    for (const d of days) {
      const offset = d.dayIndex + JAN1_WEEKDAY_2026;
      const col = Math.floor(offset / 7);
      const row = offset % 7;
      const cx = this.gridOriginX + col * this.pitch + this.cellSize / 2;
      const cy = this.gridOriginY + row * this.pitch + this.cellSize / 2;
      const bucket = this.bucketForCommits(d.commits, d.isReleaseDay);
      const rgb = BLUE_RAMP_RGB[bucket]!;

      this.cells.push({
        day: d,
        col,
        row,
        cx,
        cy,
        curR: rgb[0],
        curG: rgb[1],
        curB: rgb[2],
        targetR: rgb[0],
        targetG: rgb[1],
        targetB: rgb[2],
        waveDelay: 0,
        waveElapsed: 1,
        hovScale: 1,
        targetScale: 1,
      });
    }

    // Pre-select the latest major release day so readout is immediately rich
    const releaseCell = [...this.cells].reverse().find((c) => c.day.isReleaseDay);
    if (releaseCell) {
      this.selectedIdx = releaseCell.day.dayIndex;
    }
  }

  public setDisciplineLens(lens: DisciplineKey | 'all', originNormX = 0.25): void {
    this.activeLens = lens;
    const waveOriginX = this.logicalWidth * originNormX;
    const waveOriginY = 0;

    for (const cell of this.cells) {
      const dist = Math.hypot(cell.cx - waveOriginX, cell.cy - waveOriginY);
      cell.waveDelay = dist * 0.00028;
      cell.waveElapsed = 0;

      if (lens === 'all') {
        const bucket = this.bucketForCommits(cell.day.commits, cell.day.isReleaseDay);
        const rgb = BLUE_RAMP_RGB[bucket]!;
        cell.targetR = rgb[0];
        cell.targetG = rgb[1];
        cell.targetB = rgb[2];
      } else if (cell.day.discipline === lens && cell.day.commits > 0) {
        const metaRgb = hexToRgb(DISCIPLINE_META[lens].color);
        const intensity = Math.min(1, 0.48 + cell.day.commits / 14);
        const mixed = mixRgb(DIM_CELL_RGB, metaRgb, intensity);
        cell.targetR = mixed[0];
        cell.targetG = mixed[1];
        cell.targetB = mixed[2];
      } else {
        cell.targetR = DIM_CELL_RGB[0];
        cell.targetG = DIM_CELL_RGB[1];
        cell.targetB = DIM_CELL_RGB[2];
      }
    }
  }

  public clearRangeSelection(): void {
    this.dragStartIdx = -1;
    this.dragEndIdx = -1;
    this.didDragRange = false;
  }

  private toLogicalCoords(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.logicalWidth / Math.max(1, rect.width);
    const scaleY = this.logicalHeight / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  private hitTest(lx: number, ly: number): number {
    const col = Math.floor((lx - this.gridOriginX) / this.pitch);
    const row = Math.floor((ly - this.gridOriginY) / this.pitch);
    if (col < 0 || col > 52 || row < 0 || row > 6) return -1;
    const idx = col * 7 + row - JAN1_WEEKDAY_2026;
    return idx >= 0 && idx < this.cells.length ? idx : -1;
  }

  private updateHoverScales(lx: number, ly: number, hitIdx: number): void {
    for (const cell of this.cells) {
      if (hitIdx < 0) {
        cell.targetScale = 1;
        continue;
      }
      const dist = Math.hypot(cell.cx - lx, cell.cy - ly);
      if (cell.day.dayIndex === hitIdx) {
        cell.targetScale = 1.24;
      } else if (dist < 48) {
        cell.targetScale = 1 + 0.12 * (1 - dist / 48);
      } else {
        cell.targetScale = 1;
      }
    }
  }

  private emitRangeSummary(): void {
    if (this.dragStartIdx < 0 || this.dragEndIdx < 0) return;
    const lo = Math.min(this.dragStartIdx, this.dragEndIdx);
    const hi = Math.max(this.dragStartIdx, this.dragEndIdx);
    const slice = this.cells.slice(lo, hi + 1).map((c) => c.day);
    if (slice.length === 0) return;

    this.callbacks.onSelectRange({
      startDay: slice[0]!,
      endDay: slice[slice.length - 1]!,
      dayCount: slice.length,
      totalCommits: slice.reduce((acc, d) => acc + d.commits, 0),
      totalPrs: slice.reduce((acc, d) => acc + d.prsMerged, 0),
      releaseCount: slice.filter((d) => d.isReleaseDay).length,
    });
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = this.toLogicalCoords(e);
      const hit = this.hitTest(x, y);
      this.updateHoverScales(x, y, hit);

      if (hit !== this.hoveredIdx) {
        this.hoveredIdx = hit;
        this.callbacks.onHoverDay(hit >= 0 ? this.cells[hit]!.day : null);
      }

      if (this.isDragging && hit >= 0 && hit !== this.dragEndIdx) {
        this.dragEndIdx = hit;
        if (Math.abs(this.dragEndIdx - this.dragStartIdx) >= 1) {
          this.didDragRange = true;
          this.emitRangeSummary();
        }
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const { x, y } = this.toLogicalCoords(e);
      const hit = this.hitTest(x, y);
      if (hit >= 0) {
        this.isDragging = true;
        this.didDragRange = false;
        this.dragStartIdx = hit;
        this.dragEndIdx = hit;
      }
    });

    window.addEventListener('pointerup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.didDragRange && this.dragStartIdx >= 0) {
        this.selectedIdx = this.dragStartIdx;
        this.clearRangeSelection();
        const chosen = this.cells[this.selectedIdx];
        if (chosen) {
          this.callbacks.onSelectDay(chosen.day);
        }
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredIdx = -1;
      this.updateHoverScales(-999, -999, -1);
      this.callbacks.onHoverDay(null);
    });
  }

  private startLoop(): void {
    const tick = (ts: number): void => {
      const dt = this.lastTs > 0 ? Math.min(0.05, (ts - this.lastTs) / 1000) : 1 / 60;
      this.lastTs = ts;
      this.stepAndDraw(dt);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private stepAndDraw(dt: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);

    // Month header labels aligned to first day of each month
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#9AA7BD';
    ctx.textBaseline = 'top';
    let seenMonth = -1;
    for (const cell of this.cells) {
      if (cell.day.month !== seenMonth && cell.day.dom === 1) {
        seenMonth = cell.day.month;
        const x = this.gridOriginX + cell.col * this.pitch;
        ctx.fillText(MONTH_LABELS[seenMonth] ?? '', x, 4);
      }
    }

    // Weekday labels along left edge
    ctx.textBaseline = 'middle';
    for (let r = 0; r < 7; r++) {
      if (r % 2 === 0) {
        const y = this.gridOriginY + r * this.pitch + this.cellSize / 2;
        ctx.fillText(DOW_LABELS[r] ?? '', 6, y);
      }
    }

    const loSel =
      this.didDragRange && this.dragStartIdx >= 0 && this.dragEndIdx >= 0
        ? Math.min(this.dragStartIdx, this.dragEndIdx)
        : -1;
    const hiSel =
      this.didDragRange && this.dragStartIdx >= 0 && this.dragEndIdx >= 0
        ? Math.max(this.dragStartIdx, this.dragEndIdx)
        : -1;

    // Step and draw 365 flat square blocks
    for (const cell of this.cells) {
      if (cell.waveElapsed < cell.waveDelay) {
        cell.waveElapsed += dt;
      } else {
        const lerp = Math.min(1, dt * 14);
        cell.curR += (cell.targetR - cell.curR) * lerp;
        cell.curG += (cell.targetG - cell.curG) * lerp;
        cell.curB += (cell.targetB - cell.curB) * lerp;
      }

      cell.hovScale += (cell.targetScale - cell.hovScale) * Math.min(1, dt * 18);

      const s = this.cellSize * cell.hovScale;
      const x = cell.cx - s / 2;
      const y = cell.cy - s / 2;

      ctx.fillStyle = `rgb(${Math.round(cell.curR)}, ${Math.round(cell.curG)}, ${Math.round(cell.curB)})`;
      ctx.fillRect(x, y, s, s);

      // Crisp border highlight on release milestones, active range, or selected day
      const inRange = loSel >= 0 && cell.day.dayIndex >= loSel && cell.day.dayIndex <= hiSel;
      const isSelected = cell.day.dayIndex === this.selectedIdx && !this.didDragRange;
      const isHovered = cell.day.dayIndex === this.hoveredIdx;

      if (inRange || isSelected || isHovered) {
        ctx.strokeStyle = '#F2F5FA';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      } else if (cell.day.isReleaseDay && this.activeLens === 'all') {
        ctx.strokeStyle = '#4D8EFF';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      }
    }
  }
}
