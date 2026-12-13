/** A damped spring with 5% overshoot for panel reveals. */
const overshoot = 0.05;
const logOvershoot = Math.log(overshoot);
const damping = -logOvershoot / Math.sqrt(Math.PI ** 2 + logOvershoot ** 2);
const root = Math.sqrt(1 - damping ** 2);
const phase = Math.atan(damping / root);
const frequency = 1.5 * Math.PI + phase;
const decay = damping * (frequency / root);

export function SOFT(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return 1 - (Math.exp(-decay * progress) * Math.cos(frequency * progress - phase)) / Math.cos(phase);
}

export function isReducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
