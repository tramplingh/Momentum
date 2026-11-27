import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addDays, dayKey, parseDayKey, timeToMinutes } from './date';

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
  emoji: string;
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

/**
 * Consecutive days completed, ending today. If today isn't done yet the streak
 * counts back from yesterday, so it doesn't look "broken" in the morning.
 */
export function streakFor(completions: State['completions'], habitId: string, today = new Date()): number {
  let d = today;
  if (!isDone(completions, habitId, dayKey(d))) d = addDays(d, -1);
  let n = 0;
  while (isDone(completions, habitId, dayKey(d)) && n < 3650) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreakFor(completions: State['completions'], habitId: string): number {
  const days = Object.keys(completions)
    .filter((k) => completions[k].includes(habitId))
    .sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of days) {
    const d = parseDayKey(k);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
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
  { name: 'Drink a glass of water', emoji: '💧', routine: 'morning' },
  { name: 'Make the bed', emoji: '🛏️', routine: 'morning' },
  { name: 'Pick today’s one thing', emoji: '🎯', routine: 'morning' },
  { name: '10 min walk', emoji: '🚶', routine: 'afternoon' },
  { name: 'Clear inbox / messages', emoji: '📥', routine: 'afternoon' },
  { name: 'Phone away 30 min before bed', emoji: '📵', routine: 'evening' },
  { name: 'Read 10 pages', emoji: '📖', routine: 'evening' },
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
