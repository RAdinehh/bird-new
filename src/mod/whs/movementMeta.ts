import type { MovementType } from './store';

export interface MovementDisplayMeta {
  label: string;
  tone: 'green' | 'amber' | 'blue';
  accent: 'accent' | 'warn';
}

export function getMovementMeta(type: MovementType): MovementDisplayMeta {
  if (type === 'in') return { label: 'ورود', tone: 'green', accent: 'accent' };
  if (type === 'adjust') return { label: 'اصلاح', tone: 'blue', accent: 'accent' };
  return { label: 'خروج', tone: 'amber', accent: 'warn' };
}
