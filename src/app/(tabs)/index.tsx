import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Check, Chip, Muted, ProgressBar, Screen, Section, styles, Title } from '../../components/ui';
import { addDays, dayKey, formatDayLong, formatTime, greeting } from '../../lib/date';
import {
  currentRoutine,
  Habit,
  nextStep,
  ROUTINE_META,
  ROUTINES,
  STARTER_HABITS,
  streakFor,
  useStore,
} from '../../lib/store';
import { startTimer } from '../../lib/timer';
import { colors, radius, space } from '../../lib/theme';

export default function Today() {
  const habits = useStore((s) => s.habits);
  const completions = useStore((s) => s.completions);
  const settings = useStore((s) => s.settings);
  const reflections = useStore((s) => s.reflections);
  const tasks = useStore((s) => s.tasks);
  const timer = useStore((s) => s.timer);
  const toggleHabit = useStore((s) => s.toggleHabit);
  const onboarded = useStore((s) => s.onboarded);

  const now = new Date();
  const today = dayKey(now);
  const doneIds = completions[today] ?? [];
  const doneCount = habits.filter((h) => doneIds.includes(h.id)).length;
  const active = currentRoutine(settings, now);

  const oneThing = reflections[dayKey(addDays(now, -1))]?.tomorrow?.trim();
  const openTask = tasks.find((t) => !t.doneAt && nextStep(t));

  const startTwoMinutes = async (label: string, extra?: { taskId?: string; stepId?: string }) => {
    await startTimer({ kind: 'focus', label, minutes: 2, ...extra });
    router.navigate('/focus');
  };

  if (!habits.length && !onboarded) return <Onboarding />;

  return (
    <Screen>
      <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
        <Title sub={formatDayLong(now)}>{greeting(now)}</Title>
        <Pressable onPress={() => router.push('/settings')} hitSlop={12} style={{ padding: 6 }}>
          <Text style={{ fontSize: 22 }}>⚙️</Text>
        </Pressable>
      </View>

      {timer ? (
        <Pressable onPress={() => router.navigate('/focus')}>
          <Card style={{ marginBottom: space.lg, borderColor: colors.violet, backgroundColor: colors.violetSoft }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>
              ⏳ {timer.kind === 'focus' ? 'Focusing on' : 'Break'}: {timer.label}
            </Text>
            <Muted>Tap to open the timer</Muted>
          </Card>
        </Pressable>
      ) : null}

      <Card style={{ marginBottom: space.xl }}>
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: space.sm }]}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Today’s habits</Text>
          <Text style={{ color: colors.muted, fontWeight: '700' }}>
            {doneCount}/{habits.length}
          </Text>
        </View>
        <ProgressBar value={habits.length ? doneCount / habits.length : 0} color={colors.success} />
        {habits.length > 0 && doneCount === habits.length ? (
          <Muted style={{ marginTop: space.sm }}>🎉 Everything done. Seriously, nice.</Muted>
        ) : null}
      </Card>

      {oneThing || openTask ? (
        <Section title="Your one thing">
          <Card style={{ borderColor: colors.accent, backgroundColor: colors.accentSoft }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 4 }}>
              🎯 {oneThing || nextStep(openTask!)!.text}
            </Text>
            <Muted style={{ marginBottom: space.md }}>
              {oneThing ? 'You picked this last night.' : `Next step of “${openTask!.title}”.`} Don’t finish it. Just
              start it.
            </Muted>
            <Button
              label="▶  Start for 2 minutes"
              onPress={() =>
                oneThing
                  ? startTwoMinutes(oneThing)
                  : startTwoMinutes(nextStep(openTask!)!.text, { taskId: openTask!.id, stepId: nextStep(openTask!)!.id })
              }
            />
          </Card>
        </Section>
      ) : null}

      {ROUTINES.map((r) => {
        const list = habits.filter((h) => h.routine === r);
        if (!list.length) return null;
        const meta = ROUTINE_META[r];
        const done = list.filter((h) => doneIds.includes(h.id)).length;
        return (
          <Section
            key={r}
            title={`${meta.emoji}  ${meta.label} · ${formatTime(settings.routineTimes[r])}`}
            right={
              <Text style={{ color: r === active ? colors.accent : colors.faint, fontWeight: '700', fontSize: 13 }}>
                {r === active ? 'NOW · ' : ''}
                {done}/{list.length}
              </Text>
            }
          >
            <Card style={[{ padding: 0 }, r === active && { borderColor: colors.accent }]}>
              {list.map((h, i) => (
                <HabitRow
                  key={h.id}
                  habit={h}
                  done={doneIds.includes(h.id)}
                  streak={streakFor(completions, h.id, now)}
                  last={i === list.length - 1}
                  onToggle={() => toggleHabit(h.id)}
                  onStart={() => startTwoMinutes(h.name)}
                />
              ))}
            </Card>
          </Section>
        );
      })}

      {!habits.length ? (
        <Card style={{ marginBottom: space.lg }}>
          <Muted>No habits yet. Add one small habit to begin.</Muted>
        </Card>
      ) : null}

      <Button label="+  Add a habit" variant="secondary" onPress={() => router.push('/habit/new')} />
      <Muted style={{ textAlign: 'center', marginTop: space.md, fontSize: 12 }}>
        Long-press a habit to edit it.
      </Muted>
    </Screen>
  );
}

function HabitRow({
  habit,
  done,
  streak,
  last,
  onToggle,
  onStart,
}: {
  habit: Habit;
  done: boolean;
  streak: number;
  last: boolean;
  onToggle: () => void;
  onStart: () => void;
}) {
  return (
    <Pressable
      onLongPress={() => router.push(`/habit/${habit.id}`)}
      style={[
        styles.row,
        { padding: space.md, paddingHorizontal: space.lg, gap: space.md },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <Check done={done} onPress={onToggle} />
      <Text style={{ fontSize: 22 }}>{habit.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: done ? colors.muted : colors.text,
            fontSize: 16,
            fontWeight: '600',
            textDecorationLine: done ? 'line-through' : 'none',
          }}
        >
          {habit.name}
        </Text>
        {streak > 0 ? <Text style={{ color: colors.accent, fontSize: 12, marginTop: 2 }}>🔥 {streak} day streak</Text> : null}
      </View>
      {!done ? (
        <Pressable
          onPress={onStart}
          hitSlop={8}
          style={{ backgroundColor: colors.violetSoft, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6 }}
        >
          <Text style={{ color: colors.violet, fontWeight: '700', fontSize: 12 }}>▶ 2 min</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

function Onboarding() {
  const addHabits = useStore((s) => s.addHabits);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const [picked, setPicked] = useState<Set<number>>(() => new Set([0, 2, 5]));
  const toggle = (i: number) =>
    setPicked((p) => {
      const n = new Set(p);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });
  const grouped = useMemo(() => STARTER_HABITS.map((h, i) => ({ h, i })), []);

  return (
    <Screen>
      <Title sub="Welcome to Momentum">Start tiny.</Title>
      <Muted style={{ marginBottom: space.lg, fontSize: 16, lineHeight: 23 }}>
        Procrastination usually isn’t laziness. Starting just feels too big. Momentum keeps every step small enough
        that starting is easy. Pick 2 or 3 habits to begin with. You can change them any time.
      </Muted>
      <View style={styles.wrap}>
        {grouped.map(({ h, i }) => (
          <Chip key={i} label={`${h.emoji} ${h.name}`} active={picked.has(i)} onPress={() => toggle(i)} />
        ))}
      </View>
      <View style={{ height: space.lg }} />
      <Button
        label={picked.size ? `Start with ${picked.size} habit${picked.size > 1 ? 's' : ''}` : 'Skip for now'}
        onPress={() => {
          addHabits(STARTER_HABITS.filter((_, i) => picked.has(i)));
          setOnboarded();
        }}
      />
    </Screen>
  );
}
