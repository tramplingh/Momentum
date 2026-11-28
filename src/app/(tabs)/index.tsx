import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BellArt, CalendarArt, TargetArt } from '../../components/art';
import {
  Button,
  Card,
  Check,
  Fab,
  HabitTile,
  Icon,
  Input,
  Muted,
  Screen,
  Section,
  styles,
  Text,
} from '../../components/ui';
import { addDays, dayKey, formatDayFull, formatTime, greetingShort, startOfWeek, weekdayName } from '../../lib/date';
import { initNotifications, notificationsGranted, requestReschedule } from '../../lib/notifications';
import {
  currentRoutine,
  Habit,
  habitsForDay,
  nextStep,
  ROUTINE_META,
  ROUTINES,
  STARTER_HABITS,
  streakFor,
  useStore,
} from '../../lib/store';
import { startTimer } from '../../lib/timer';
import { colors, radius, shadow, space } from '../../lib/theme';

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
  const todayKey = dayKey(now);
  const [selected, setSelected] = useState(todayKey);
  const [granted, setGranted] = useState(true);

  useFocusEffect(
    useCallback(() => {
      notificationsGranted().then(setGranted);
    }, []),
  );

  if (!habits.length && !onboarded) return <Onboarding />;

  const selDate = new Date(`${selected}T12:00:00`);
  const isToday = selected === todayKey;
  const isFuture = selected > todayKey;
  const dayHabits = habitsForDay(habits, selDate);
  const doneIds = completions[selected] ?? [];
  const active = currentRoutine(settings, now);

  const oneThing = reflections[dayKey(addDays(now, -1))]?.tomorrow?.trim();
  const openTask = tasks.find((t) => !t.doneAt && nextStep(t));
  const focusTarget = oneThing
    ? { label: oneThing, note: 'You picked this last night.' }
    : openTask
      ? { label: nextStep(openTask)!.text, note: `Next step of “${openTask.title}”.`, taskId: openTask.id, stepId: nextStep(openTask)!.id }
      : null;

  const startFor = async (label: string, minutes: number, extra?: { taskId?: string; stepId?: string }) => {
    await startTimer({ kind: 'focus', label, minutes, ...extra });
    router.navigate('/focus');
  };

  const weekStart = startOfWeek(now);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <Screen overlay={<Fab onPress={() => router.push('/habit/new')} />}>
      {/* Header */}
      <View style={[styles.row, { alignItems: 'flex-start', marginBottom: space.xl }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {greetingShort(now)}
            {settings.name ? `, ${settings.name}` : ''}
          </Text>
          <Text style={styles.sub}>{formatDayFull(now)}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} style={avatar}>
          {settings.name ? (
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.brown }}>{settings.name[0].toUpperCase()}</Text>
          ) : (
            <Text style={{ fontSize: 26 }}>🐯</Text>
          )}
        </Pressable>
      </View>

      {/* Week strip */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.xl }}>
        {week.map((d) => {
          const k = dayKey(d);
          const sel = k === selected;
          const list = habitsForDay(habits, d);
          const allDone = list.length > 0 && list.every((h) => completions[k]?.includes(h.id));
          return (
            <Pressable key={k} onPress={() => setSelected(k)} style={{ alignItems: 'center', gap: 8 }}>
              <Text style={{ color: sel ? colors.text : colors.muted, fontSize: 13, fontWeight: sel ? '700' : '500' }}>
                {weekdayName(d)}
              </Text>
              <View
                style={[
                  {
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: sel ? colors.dark : colors.card,
                  },
                  !sel && shadow,
                ]}
              >
                <Text style={{ fontSize: 16, fontWeight: '600', color: sel ? colors.white : k === todayKey ? colors.accent : colors.text }}>
                  {d.getDate()}
                </Text>
              </View>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: allDone ? colors.accent : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>

      {timer ? (
        <Pressable onPress={() => router.navigate('/focus')} style={{ marginBottom: space.lg }}>
          <Card style={[styles.row, { gap: space.md, backgroundColor: colors.dark }]}>
            <Icon name="timer-sand" color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.white, fontWeight: '700' }} numberOfLines={1}>
                {timer.kind === 'focus' ? 'Focusing: ' : 'Break: '}
                {timer.label}
              </Text>
              <Text style={{ color: colors.faint, fontSize: 13 }}>Tap to open the timer</Text>
            </View>
            <Icon name="chevron-right" color={colors.white} />
          </Card>
        </Pressable>
      ) : null}

      {/* Promo cards */}
      {!granted ? (
        <PromoCard
          title="Set the reminder"
          body="Never miss your morning routine! Set a reminder to stay on track."
          action="Set Now"
          art={<BellArt size={96} />}
          onPress={async () => {
            const ok = await initNotifications();
            setGranted(ok);
            if (ok) requestReschedule();
            else router.push('/settings');
          }}
        />
      ) : null}
      {isToday && focusTarget ? (
        <PromoCard
          title={focusTarget.label}
          kicker="YOUR ONE THING"
          body={`${focusTarget.note} Don’t finish it. Just start it.`}
          action="Start 2 min"
          art={<TargetArt size={90} />}
          onPress={() => startFor(focusTarget.label, 2, { taskId: focusTarget.taskId, stepId: focusTarget.stepId })}
        />
      ) : null}

      {/* Routines */}
      {ROUTINES.map((r) => {
        const list = dayHabits.filter((h) => h.routine === r);
        if (!list.length) return null;
        const meta = ROUTINE_META[r];
        const done = list.filter((h) => doneIds.includes(h.id)).length;
        return (
          <Section
            key={r}
            title={`${meta.label} routine`}
            right={
              <Text style={{ color: isToday && r === active ? colors.accent : colors.muted, fontWeight: '600' }}>
                {isToday && r === active ? 'Now · ' : ''}
                {formatTime(settings.routineTimes[r])} · {done}/{list.length}
              </Text>
            }
          >
            {list.map((h, i) => (
              <HabitRow
                key={h.id}
                habit={h}
                done={doneIds.includes(h.id)}
                streak={streakFor(completions, h, isFuture ? now : selDate)}
                first={i === 0}
                last={i === list.length - 1}
                disabled={isFuture}
                canStart={isToday}
                onToggle={() => toggleHabit(h.id, selected)}
                onStart={() => startFor(h.name, h.minutes ?? 2)}
              />
            ))}
          </Section>
        );
      })}

      {!dayHabits.length ? (
        <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <CalendarArt size={110} />
          <Text style={{ fontSize: 17, fontWeight: '700', marginTop: space.sm }}>
            {habits.length ? 'Nothing scheduled this day' : 'No habits yet'}
          </Text>
          <Muted style={{ textAlign: 'center', marginTop: 4 }}>Tap + to add a small habit.</Muted>
        </Card>
      ) : (
        <Muted style={{ textAlign: 'center', fontSize: 12 }}>
          {isFuture ? 'You can check these off when the day comes.' : 'Long-press a habit to edit it. Tap the time to start a timer.'}
        </Muted>
      )}
    </Screen>
  );
}

const avatar = {
  width: 52,
  height: 52,
  borderRadius: 26,
  backgroundColor: '#FFD66B',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderWidth: 3,
  borderColor: colors.card,
  ...shadow,
};

function PromoCard({
  title,
  kicker,
  body,
  action,
  art,
  onPress,
}: {
  title: string;
  kicker?: string;
  body: string;
  action: string;
  art: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.accentSoft,
        borderRadius: radius.lg,
        padding: 20,
        marginBottom: space.xl,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View style={{ flex: 1, paddingRight: space.sm }}>
        {kicker ? <Text style={{ fontSize: 11, fontWeight: '700', color: colors.violet, letterSpacing: 1 }}>{kicker}</Text> : null}
        <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 4 }} numberOfLines={2}>
          {title}
        </Text>
        <Text style={{ color: '#5E4A3E', fontSize: 14, lineHeight: 19, marginBottom: space.md }}>{body}</Text>
        <Button label={action} variant="dark" small onPress={onPress} style={{ alignSelf: 'flex-start' }} />
      </View>
      {art}
    </View>
  );
}

function HabitRow({
  habit,
  done,
  streak,
  first,
  last,
  disabled,
  canStart,
  onToggle,
  onStart,
}: {
  habit: Habit;
  done: boolean;
  streak: number;
  first: boolean;
  last: boolean;
  disabled: boolean;
  canStart: boolean;
  onToggle: () => void;
  onStart: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
      {/* timeline */}
      <View style={{ width: 34, alignItems: 'center' }}>
        <View style={[dash, { opacity: first ? 0 : 1 }]} />
        <Check done={done} onPress={onToggle} disabled={disabled} size={22} />
        <View style={[dash, { opacity: last ? 0 : 1 }]} />
      </View>
      <Pressable
        onLongPress={() => router.push(`/habit/${habit.id}`)}
        onPress={disabled ? undefined : onToggle}
        style={[
          styles.card,
          { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 14, marginVertical: 6, marginLeft: 8, gap: 14 },
        ]}
      >
        <HabitTile habit={habit} size={46} />
        <View style={{ flex: 1 }}>
          <Text
            style={{ fontSize: 16, fontWeight: '600', color: done ? colors.muted : colors.text, textDecorationLine: done ? 'line-through' : 'none' }}
            numberOfLines={2}
          >
            {habit.name}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
            {streak > 0 ? `Streak ${streak} day${streak > 1 ? 's' : ''}` : 'Start your streak'}
          </Text>
        </View>
        <Pressable
          disabled={!canStart || done}
          onPress={onStart}
          hitSlop={10}
          style={{ borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 14, alignItems: 'center', gap: 2, minWidth: 52 }}
        >
          <Icon name={canStart && !done ? 'play-circle' : 'clock-outline'} size={20} color={canStart && !done ? colors.accent : colors.dark} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>{habit.minutes ?? 2} min</Text>
        </Pressable>
      </Pressable>
    </View>
  );
}

const dash = {
  flex: 1,
  width: 1,
  borderWidth: 1,
  borderStyle: 'dashed' as const,
  borderColor: colors.faint,
  borderRadius: 1,
};

function Onboarding() {
  const addHabits = useStore((s) => s.addHabits);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const updateSettings = useStore((s) => s.updateSettings);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Set<number>>(() => new Set([0, 2, 6]));
  const toggle = (i: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: space.lg }}>
        <CalendarArt size={150} />
      </View>
      <Text style={[styles.title, { textAlign: 'center', marginTop: space.md }]}>Start tiny.</Text>
      <Muted style={{ textAlign: 'center', fontSize: 16, lineHeight: 23, marginTop: space.sm, marginBottom: space.xl }}>
        Procrastination usually isn’t laziness. Starting just feels too big. Momentum keeps every step small.
      </Muted>

      <Text style={{ color: colors.muted, fontSize: 15, marginBottom: space.sm }}>What should we call you?</Text>
      <Input value={name} onChangeText={setName} placeholder="Your name" />

      <Text style={{ color: colors.muted, fontSize: 15, marginTop: space.xl, marginBottom: space.sm }}>Pick 2–3 habits to start</Text>
      <View>
        {STARTER_HABITS.map((h, i) => {
          const on = picked.has(i);
          return (
            <Pressable
              key={i}
              onPress={() => toggle(i)}
              style={[styles.card, styles.row, { padding: 12, marginBottom: 10, gap: 14 }, on && { borderWidth: 2, borderColor: colors.accent, padding: 10 }]}
            >
              <HabitTile habit={h} size={42} />
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '600' }}>{h.name}</Text>
              <Check done={on} onPress={() => toggle(i)} size={22} />
            </Pressable>
          );
        })}
      </View>

      <Button
        style={{ marginTop: space.lg }}
        label={picked.size ? `Start with ${picked.size} habit${picked.size > 1 ? 's' : ''}` : 'Skip for now'}
        onPress={() => {
          if (name.trim()) updateSettings({ name: name.trim() });
          addHabits(STARTER_HABITS.filter((_, i) => picked.has(i)));
          setOnboarded();
        }}
      />
    </Screen>
  );
}
