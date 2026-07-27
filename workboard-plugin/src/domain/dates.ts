/**
 * WorkBoard — Date utilities
 */

import type { DateExpr } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function formatDate(iso: string, locale: 'it' | 'en' = 'it'): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === 'it' ? 'it-IT' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateRange(start: string, end: string, locale: 'it' | 'en' = 'it'): string {
  return `${formatDate(start, locale)} — ${formatDate(end, locale)}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addBusinessDays(iso: string, days: number): string {
  const d = new Date(iso);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  const da = new Date(a).getTime();
  const db = new Date(b).getTime();
  return Math.round((db - da) / MS_PER_DAY);
}

export function isOverdue(dueDate: string): boolean {
  return new Date(dueDate) < new Date(todayISO());
}

export function resolveDateExpr(expr: DateExpr, anchors: Record<string, string>): string | null {
  const anchorDate = anchors[expr.anchor];
  if (!anchorDate) return null;

  if (expr.businessDays) {
    return addBusinessDays(anchorDate, expr.offsetDays);
  }
  return addDays(anchorDate, expr.offsetDays);
}