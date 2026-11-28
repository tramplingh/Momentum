import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addDays, dayKey, parseDayKey, timeToMinutes } from './date';
import { TileColor } from './theme';

export type RoutineKey = 'morning' | 'afternoon' | 'evening';
export const ROUTINES: RoutineKey[] = ['morning', 'afternoon', 'evening'];
export const ROUTINE_META: Record<RoutineKey, { label: string; emoji: string }> = {
  morning: { label: 'Morning', emoji: '🌅' },
  afternoon: { label: 'Afternoon', emoji: '☀️' },
  evening: { label: 'Evening', emoji: '🌙' },
};

export type Habit = {
  id: string;
  name: string;
  emoji: string; // legacy fallback when no icon
  icon?: string; // MaterialCommunityIcons name
  color?: TileColor;
  minutes?: number; // how long one session takes
  days?: number[]; // 0=Sun..6=Sat; empty/undefined = every day
  remind?: boolean; // include in routine reminders (default true)
  routine: RoutineKey;
  createdAt: string; // day key
};

export type Step = { id: string; text: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  createdAt: number;
  steps: Step[];
  doneAt?: number;
};

export type Reflection = {
  date: string; // day key
  mood: number; // 1-5
  wins: string;
  blockers: string[];
  blockerNote: string;
  tomorrow: string;
};

export type FocusSession = {
  id: string;
  label: string;
  startedAt: number;
  minutes: number;
  taskId?: string;
};

export type ActiveTimer = {
  kind: 'focus' | 'break';
  label: string;
  taskId?: string;
  stepId?: string;
  startedAt: number;
  endsAt: number;
  minutes: number;
  notificationId?: string;
};

export type Settings = {
  name: string;
  routineTimes: Record<RoutineKey, string>;
  routineReminders: boolean;
  nudges: boolean;
  nudgeAfterMinutes: number;
  reflectionReminder: boolean;
  reflectionTime: string;
  focusMinutes: number;
  breakMinutes: number;
};

type State = {
  habits: Habit[];
  completions: Record<string, string[]>; // day key -> habit ids
  tasks: Task[];
  reflections: Record<string, Reflection>;
  sessions: FocusSession[];
  timer: ActiveTimer | null;
  settings: Settings;
  onboarded: boolean;
};

type Actions = {
  addHabit: (h: Omit<Habit, 'id' | 'createdAt'>) => void;
  addHabits: (hs: Omit<Habit, 'id' | 'createdAt'>[]) => void;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id'>>) => void;
  deleteHabit: (id: string) => void;
  toggleHabit: (id: string, day?: string) => void;

  addTask: (title: string, steps?: string[]) => string;
  updateTask: (id: string, patch: Partial<Pick<Task, 'title'>>) => void;
  deleteTask: (id: string) => void;
  setTaskDone: (id: string, done: boolean) => void;
  addStep: (taskId: string, text: string) => void;
  toggleStep: (taskId: string, stepId: string) => void;
  deleteStep: (taskId: string, stepId: string) => void;
  moveStep: (taskId: string, stepId: string, dir: -1 | 1) => void;

  saveReflection: (r: Reflection) => void;

  setTimer: (t: ActiveTimer | null) => void;
  logSession: (s: Omit<FocusSession, 'id'>) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  setOnboarded: () => void;
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const defaultSettings: Settings = {
  name: '',
  routineTimes: { morning: '07:30', afternoon: '13:00', evening: '21:00' },
  routineReminders: true,
  nudges: true,
  nudgeAfterMinutes: 45,
  reflectionReminder: true,
  reflectionTime: '21:30',
  focusMinutes: 25,
  breakMinutes: 5,
};

const mapTask = (tasks: Task[], id: string, fn: (t: Task) => Task) =>
  tasks.map((t) => (t.id === id ? fn(t) : t));

export const useStore = create<State & Actions>()(
  persist(
    (set) => ({
      habits: [],
      completions: {},
      tasks: [],
      reflections: {},
      sessions: [],
      timer: null,
      settings: defaultSettings,
      onboarded: false,

      addHabit: (h) =>
        set((s) => ({ habits: [...s.habits, { ...h, id: uid(), createdAt: dayKey() }] })),
      addHabits: (hs) =>
        set((s) => ({
          habits: [...s.habits, ...hs.map((h) => ({ ...h, id: uid(), createdAt: dayKey() }))],
        })),
      updateHabit: (id, patch) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      deleteHabit: (id) =>
        set((s) => {
          const completions: Record<string, string[]> = {};
          for (const [k, ids] of Object.entries(s.completions)) {
            const kept = ids.filter((x) => x !== id);
            if (kept.length) completions[k] = kept;
          }
          return { habits: s.habits.filter((h) => h.id !== id), completions };
        }),
      toggleHabit: (id, day = dayKey()) =>
        set((s) => {
          const current = s.completions[day] ?? [];
          const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
          return { completions: { ...s.completions, [day]: next } };
        }),

      addTask: (title, steps = []) => {
        const id = uid();
        set((s) => ({
          tasks: [
            {
              id,
              title,
              createdAt: Date.now(),
              steps: steps.map((text) => ({ id: uid(), text, done: false })),
            },
            ...s.tasks,
          ],
        }));
        return id;
      },
      updateTask: (id, patch) => set((s) => ({ tasks: mapTask(s.tasks, id, (t) => ({ ...t, ...patch })) })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      setTaskDone: (id, done) =>
        set((s) => ({ tasks: mapTask(s.tasks, id, (t) => ({ ...t, doneAt: done ? Date.now() : undefined })) })),
      addStep: (taskId, text) =>
        set((s) => ({
          tasks: mapTask(s.tasks, taskId, (t) => ({
            ...t,
            steps: [...t.steps, { id: uid(), text, done: false }],
          })),
        })),
      toggleStep: (taskId, stepId) =>
        set((s) => ({
          tasks: mapTask(s.tasks, taskId, (t) => ({
            ...t,
            steps: t.steps.map((st) => (st.id === stepId ? { ...st, done: !st.done } : st)),
          })),
        })),
      deleteStep: (taskId, stepId) =>
        set((s) => ({
          tasks: mapTask(s.tasks, taskId, (t) => ({ ...t, steps: t.steps.filter((st) => st.id !== stepId) })),
        })),
      moveStep: (taskId, stepId, dir) =>
        set((s) => ({
          tasks: mapTask(s.tasks, taskId, (t) => {
            const i = t.steps.findIndex((st) => st.id === stepId);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= t.steps.length) return t;
            const steps = [...t.steps];
            [steps[i], steps[j]] = [steps[j], steps[i]];
            return { ...t, steps };
          }),
        })),

      saveReflection: (r) => set((s) => ({ reflections: { ...s.reflections, [r.date]: r } })),

      setTimer: (timer) => set({ timer }),
      logSession: (sess) => set((s) => ({ sessions: [{ ...sess, id: uid() }, ...s.sessions].slice(0, 2000) })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setOnboarded: () => set({ onboarded: true }),
    }),
    {
      name: 'momentum-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, settings: { ...defaultSettings, ...(p.settings ?? {}) } };
      },
    },
  ),
);

// ---------- Derived helpers ----------

export function isDone(completions: State['completions'], habitId: string, day: string) {
  return completions[day]?.includes(habitId) ?? false;
}

export function isScheduled(h: Pick<Habit, 'days'>, d: Date): boolean {
  return !h.days || h.days.length === 0 || h.days.includes(d.getDay());
}

/** Habits that apply on a given day (scheduled, and already created by then). */
export function habitsForDay(habits: Habit[], d: Date): Habit[] {
  const k = dayKey(d);
  return habits.filter((h) => h.createdAt <= k && isScheduled(h, d));
}

/**
 * Consecutive scheduled days completed, ending today. Unscheduled days are
 * skipped. If today isn't done yet the streak counts back from the previous
 * scheduled day, so it doesn't look "broken" in the morning.
 */
export function streakFor(completions: State['completions'], habit: Habit, today = new Date()): number {
  let d = today;
  let n = 0;
  let first = true;
  for (let guard = 0; guard < 3650; guard++) {
    const k = dayKey(d);
    if (k < habit.createdAt) break;
    if (isScheduled(habit, d)) {
      if (isDone(completions, habit.id, k)) n++;
      else if (!first) break;
    }
    first = false;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreakFor(completions: State['completions'], habit: Habit, today = new Date()): number {
  let best = 0;
  let run = 0;
  let d = parseDayKey(habit.createdAt);
  const end = dayKey(today);
  for (let guard = 0; guard < 3650 && dayKey(d) <= end; guard++) {
    if (isScheduled(habit, d)) {
      if (isDone(completions, habit.id, dayKey(d))) {
        run++;
        best = Math.max(best, run);
      } else if (dayKey(d) !== end) run = 0;
    }
    d = addDays(d, 1);
  }
  return best;
}

/** Share of scheduled habit-days completed over the last `days` days. */
export function completionRate(completions: State['completions'], habits: Habit[], days: number, today = new Date()) {
  let possible = 0;
  let achieved = 0;
  for (let i = 0; i < days; i++) {
    const d = addDays(today, -i);
    for (const h of habitsForDay(habits, d)) {
      possible++;
      if (isDone(completions, h.id, dayKey(d))) achieved++;
    }
  }
  return possible ? achieved / possible : 0;
}

/** Which routine "now" falls in, based on configured start times. */
export function currentRoutine(settings: Settings, now = new Date()): RoutineKey {
  const mins = now.getHours() * 60 + now.getMinutes();
  const t = settings.routineTimes;
  if (mins >= timeToMinutes(t.evening)) return 'evening';
  if (mins >= timeToMinutes(t.afternoon)) return 'afternoon';
  return 'morning';
}

export function focusMinutesOn(sessions: FocusSession[], day: string): number {
  return sessions
    .filter((s) => dayKey(new Date(s.startedAt)) === day)
    .reduce((sum, s) => sum + s.minutes, 0);
}

export function nextStep(task: Task): Step | undefined {
  return task.steps.find((s) => !s.done);
}

export const STARTER_HABITS: Omit<Habit, 'id' | 'createdAt'>[] = [
  { name: 'Drink a glass of water', emoji: '💧', icon: 'cup-water', color: 'peach', minutes: 2, routine: 'morning' },
  { name: 'Make the bed', emoji: '🛏️', icon: 'bed', color: 'blue', minutes: 2, routine: 'morning' },
  { name: 'Pick today’s one thing', emoji: '🎯', icon: 'target', color: 'lilac', minutes: 2, routine: 'morning' },
  { name: 'Meditate to relax', emoji: '🧘', icon: 'meditation', color: 'green', minutes: 5, routine: 'morning' },
  { name: 'Go for a short walk', emoji: '🚶', icon: 'walk', color: 'yellow', minutes: 10, routine: 'afternoon' },
  { name: 'Clear inbox / messages', emoji: '📥', icon: 'email-outline', color: 'blue', minutes: 10, routine: 'afternoon' },
  { name: 'Phone away before bed', emoji: '📵', icon: 'cellphone-off', color: 'pink', minutes: 30, routine: 'evening' },
  { name: 'Read 10 pages', emoji: '📖', icon: 'book-open-variant', color: 'green', minutes: 15, routine: 'evening' },
];

export const BLOCKERS = [
  'Phone / social media',
  'Task felt too big',
  'Unclear next step',
  'Tired / low energy',
  'Perfectionism',
  'Distractions',
  'Anxious about it',
  'Other people / plans',
];
