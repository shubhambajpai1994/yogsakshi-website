/**
 * Group class schedule (GET /api/class-schedule/group), shared by the header mega menu
 * ("4 Daily Batch Slots") and the Home schedule section. Like live, it renders the built-in
 * default schedule immediately and swaps in the API data when it arrives; one request per page
 * load is shared by every consumer (module-level cache).
 * OWNER: Public-frontend dev.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { ClassSchedule } from '@shared/types';
import { api } from '@/lib/api';

export const DEFAULT_SCHEDULE: ClassSchedule = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  batches: [
    { time: '6:00 AM', info: 'Certified Yoga Instructor', slot: '6:00 - 7:00 AM' },
    { time: '7:00 AM', info: 'Certified Yoga Instructor', slot: '7:00 - 8:00 AM' },
    { time: '8:30 AM', info: 'Sakshi (Holistic Wellness Coach)', slot: '8:30 - 9:30 AM' },
    { time: '6:30 PM', info: 'Sakshi (Holistic Wellness Coach)', slot: '6:30 - 7:30 PM' },
  ],
};

interface ScheduleState {
  schedule: ClassSchedule;
  loading: boolean;
  error: string | null;
}

let state: ScheduleState = { schedule: DEFAULT_SCHEDULE, loading: true, error: null };
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => state;

function isSchedule(v: unknown): v is ClassSchedule {
  if (!v || typeof v !== 'object') return false;
  const s = v as ClassSchedule;
  return (
    Array.isArray(s.days) &&
    Array.isArray(s.batches) &&
    s.batches.every((b) => b && typeof b.time === 'string' && typeof b.slot === 'string')
  );
}

function load() {
  if (started) return;
  started = true;
  api
    .getClassSchedule()
    .then((data) => {
      state = isSchedule(data) && data.batches.length > 0
        ? { schedule: data, loading: false, error: null }
        : { ...state, loading: false };
    })
    .catch(() => {
      state = { ...state, loading: false, error: 'Class schedule is unavailable. Please contact us before booking.' };
    })
    .finally(emit);
}

/** Re-fetch on next use (e.g. after the admin edits the schedule). */
export function invalidateClassSchedule() {
  started = false;
}

export function useClassSchedule(): ScheduleState {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

const DAY_SHORT: Record<string, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};
const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

/**
 * ["Monday",…,"Friday"] → "Mon - Fri" (consecutive run), otherwise "Mon, Wed, Fri".
 * `short` = 3-letter names (Home schedule); long form = "Monday - Friday".
 */
export function formatDays(days: string[], short = true): string {
  const idx = days.map((d) => DAY_ORDER.indexOf(d.trim().toLowerCase())).filter((i) => i >= 0);
  if (idx.length === 0) return days.join(', ');
  const name = (i: number) => (short ? DAY_SHORT[DAY_ORDER[i]] : DAY_ORDER[i][0].toUpperCase() + DAY_ORDER[i].slice(1));
  const sorted = [...new Set(idx)].sort((a, b) => a - b);
  const consecutive = sorted.every((v, i) => i === 0 || v === sorted[i - 1] + 1);
  if (sorted.length === 1) return name(sorted[0]);
  if (consecutive && sorted.length > 2) return `${name(sorted[0])} - ${name(sorted[sorted.length - 1])}`;
  return sorted.map(name).join(', ');
}
