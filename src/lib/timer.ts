import { cancelNotification, scheduleTimerEnd } from './notifications';
import { useStore } from './store';

export async function startTimer(opts: {
  kind: 'focus' | 'break';
  label: string;
  minutes: number;
  taskId?: string;
  stepId?: string;
}) {
  const prev = useStore.getState().timer;
  if (prev) await cancelNotification(prev.notificationId);
  const startedAt = Date.now();
  const endsAt = startedAt + opts.minutes * 60_000;
  useStore.getState().setTimer({ ...opts, startedAt, endsAt });
  const notificationId = await scheduleTimerEnd(endsAt, opts.label, opts.kind).catch(() => undefined);
  const cur = useStore.getState().timer;
  if (cur && cur.startedAt === startedAt) useStore.getState().setTimer({ ...cur, notificationId });
}

/** Adds minutes to the running timer. */
export async function extendTimer(minutes: number) {
  const t = useStore.getState().timer;
  if (!t) return;
  await cancelNotification(t.notificationId);
  const endsAt = Math.max(t.endsAt, Date.now()) + minutes * 60_000;
  const notificationId = await scheduleTimerEnd(endsAt, t.label, t.kind).catch(() => undefined);
  useStore.getState().setTimer({ ...t, endsAt, minutes: t.minutes + minutes, notificationId });
}

/** Stops the timer and logs focus time actually spent (if at least 1 minute). */
export async function stopTimer() {
  const { timer, logSession, setTimer } = useStore.getState();
  if (!timer) return 0;
  await cancelNotification(timer.notificationId);
  const spentMs = Math.min(Date.now(), timer.endsAt) - timer.startedAt;
  const minutes = Math.round(spentMs / 60_000);
  if (timer.kind === 'focus' && minutes >= 1) {
    logSession({ label: timer.label, startedAt: timer.startedAt, minutes, taskId: timer.taskId });
  }
  setTimer(null);
  return minutes;
}
