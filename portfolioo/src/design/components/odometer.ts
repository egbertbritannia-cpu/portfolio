/**
 * DOM Digit-Strip Odometer Component (`src/design/components/odometer.ts`)
 *
 * Smoothly rolls tabular digit strips to a formatted number
 * and lands on the exact final digits. Uses a 1.18em vertical slot pitch so
 * adjacent digits in the strip never bleed into the visible window at giant display sizes.
 */

import gsap from 'gsap';
import { isReducedMotion } from '../motion.js';

const STRIP_REPEAT_COUNT = 30;
const SLOT_HEIGHT_EM = 1.18;
const DIGITS_30_HTML = Array.from(
  { length: STRIP_REPEAT_COUNT },
  (_, i) => `<i>${i % 10}</i>`
).join('');

interface OdometerRollOptions {
  /** Roll duration in seconds (default: 0.62) */
  dur?: number;
  /** Base delay in seconds (default: 0) */
  delay?: number;
}

interface DigitSlot {
  wrapper: HTMLSpanElement;
  strip: HTMLSpanElement;
  pos: number;
}

interface SeparatorSlot {
  el: HTMLSpanElement;
  digitIndexBefore: number;
}

export class Odometer {
  private template = '0';
  private digits: DigitSlot[] = [];
  private separators: SeparatorSlot[] = [];

  constructor(public readonly el: HTMLElement, template: string) {
    el.classList.add('odo');
    this.build(template);

    const initialValue = Number((el.dataset.v ?? template).replace(/\D/g, ''));
    if (initialValue > 0) this.setDigits(initialValue);
  }

  /**
   * Build the DOM digit-strip columns and separator characters from a template string.
   */
  private build(template: string): void {
    for (const slot of this.digits) gsap.killTweensOf(slot);
    this.template = template;
    this.el.innerHTML = '';
    this.digits = [];
    this.separators = [];

    for (const ch of template) {
      if (/\d/.test(ch)) {
        const wrapper = document.createElement('span');
        wrapper.className = 'dg';
        const strip = document.createElement('span');
        strip.className = 'st';
        strip.innerHTML = DIGITS_30_HTML;
        wrapper.appendChild(strip);
        this.el.appendChild(wrapper);
        this.digits.push({ wrapper, strip, pos: 0 });
      } else {
        const sep = document.createElement('span');
        sep.className = 'sp';
        sep.textContent = ch;
        this.el.appendChild(sep);
        this.separators.push({ el: sep, digitIndexBefore: this.digits.length });
      }
    }

    for (let k = 0; k < this.digits.length; k++) {
      this.applyTransform(k);
    }
  }

  private applyTransform(index: number): void {
    const slot = this.digits[index];
    if (!slot) return;
    const offsetEm = (-slot.pos * SLOT_HEIGHT_EM).toFixed(4);
    slot.strip.style.transform = `translate3d(0, ${offsetEm}em, 0)`;
  }

  private updateLeadingZeros(numericValue: number): void {
    const intVal = Math.max(0, Math.floor(Math.abs(numericValue)));
    const str = String(intVal);
    const count = this.digits.length;
    const leadingCount = count - str.length;
    this.digits.forEach((slot, k) => {
      slot.wrapper.classList.toggle('z', k < leadingCount && k < count - 1);
    });
    this.separators.forEach((sep) => {
      sep.el.classList.toggle('z', sep.digitIndexBefore <= leadingCount);
    });
  }

  private setDigits(value: number): void {
    const digits = String(value).padStart(this.digits.length, '0').slice(-this.digits.length);
    this.digits.forEach((slot, index) => {
      gsap.killTweensOf(slot);
      slot.pos = Number(digits[index] ?? 0);
      this.applyTransform(index);
    });
    this.updateLeadingZeros(value);
  }

  /**
   * Roll to the digits in the formatted value, retaining its separators or symbols.
   */
  public rollToFormatted(formatted: string, options: OdometerRollOptions = {}): void {
    const template = formatted.replace(/\d/g, '0');
    if (template !== this.template) this.build(template);
    const digits = formatted.replace(/\D/g, '');
    const value = Number(digits);
    if (isReducedMotion()) {
      this.setDigits(value);
      return;
    }

    this.updateLeadingZeros(value);
    const dur = options.dur ?? 0.62;
    const baseDelay = options.delay ?? 0;

    this.digits.forEach((slot, k) => {
      const toDigit = Number(digits[k] ?? 0);
      const fromDigit = ((slot.pos % 10) + 10) % 10;
      gsap.killTweensOf(slot);
      slot.pos = fromDigit;
      gsap.to(slot, {
        pos: toDigit + 10,
        duration: dur,
        delay: baseDelay + k * 0.045,
        ease: 'power4.out',
        onUpdate: () => this.applyTransform(k),
        onComplete: () => {
          slot.pos = toDigit;
          this.applyTransform(k);
        },
      });
    });
  }

}

/**
 * Initialize all `.od` elements inside `root` as `Odometer` instances.
 */
export function initOdometers(root: ParentNode): Odometer[] {
  return Array.from(root.querySelectorAll<HTMLElement>('.od'), (el) => {
    const value = el.dataset.v ?? el.textContent ?? '0';
    return new Odometer(el, value.replace(/\d/g, '0'));
  });
}
