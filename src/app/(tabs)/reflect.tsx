import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Input, Muted, Screen, Section, styles, tap, Title } from '../../components/ui';
import { dayKey, formatDayLong, parseDayKey } from '../../lib/date';
import { BLOCKERS, focusMinutesOn, useStore } from '../../lib/store';
import { colors, radius, space } from '../../lib/theme';

const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export default function Reflect() {
  const reflections = useStore((s) => s.reflections);
  const saveReflection = useStore((s) => s.saveReflection);
  const habits = useStore((s) => s.habits);
  const completions = useStore((s) => s.completions);
  const sessions = useStore((s) => s.sessions);

  const today = dayKey();
  const existing = reflections[today];
  const [mood, setMood] = useState(existing?.mood ?? 0);
  const [wins, setWins] = useState(existing?.wins ?? '');
  const [blockers, setBlockers] = useState<string[]>(existing?.blockers ?? []);
  const [blockerNote, setBlockerNote] = useState(existing?.blockerNote ?? '');
  const [tomorrow, setTomorrow] = useState(existing?.tomorrow ?? '');
  const [editing, setEditing] = useState(!existing);

  useEffect(() => {
    if (!existing) setEditing(true);
  }, [existing]);

  const doneToday = habits.filter((h) => completions[today]?.includes(h.id)).length;
  const focusToday = focusMinutesOn(sessions, today);

  const past = Object.values(reflections)
    .filter((r) => r.date !== today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14);

  // Most common blockers over the last 30 reflections: a pattern worth noticing.
  const counts: Record<string, number> = {};
  Object.values(reflections)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30)
    .forEach((r) => r.blockers.forEach((b) => (counts[b] = (counts[b] ?? 0) + 1)));
  const topBlockers = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const save = () => {
    saveReflection({ date: today, mood, wins: wins.trim(), blockers, blockerNote: blockerNote.trim(), tomorrow: tomorrow.trim() });
    tap('success');
    setEditing(false);
  };

  return (
    <Screen>
      <Title sub={formatDayLong(new Date())}>Reflect</Title>

      <Card style={{ marginBottom: space.xl, flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat value={`${doneToday}/${habits.length}`} label="habits" />
        <Stat value={`${focusToday}m`} label="focused" />
        <Stat value={existing ? MOODS[existing.mood - 1] ?? '–' : '–'} label="mood" />
      </Card>

      {editing ? (
        <>
          <Section title="How did today feel?">
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              {MOODS.map((m, i) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    tap();
                    setMood(i + 1);
                  }}
                  style={{
                    padding: 10,
                    borderRadius: radius.md,
                    backgroundColor: mood === i + 1 ? colors.accentSoft : colors.card,
                    borderWidth: 1,
                    borderColor: mood === i + 1 ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 30 }}>{m}</Text>
                </Pressable>
              ))}
            </View>
          </Section>

          <Section title="One thing that went well">
            <Input value={wins} onChangeText={setWins} placeholder="Even small things count" multiline />
          </Section>

          <Section title="What got in the way?">
            <View style={styles.wrap}>
              {BLOCKERS.map((b) => (
                <Chip
                  key={b}
                  label={b}
                  color={colors.violet}
                  active={blockers.includes(b)}
                  onPress={() => setBlockers((cur) => (cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]))}
                />
              ))}
            </View>
            <Input value={blockerNote} onChangeText={setBlockerNote} placeholder="Anything else? (optional)" />
          </Section>

          <Section title="Tomorrow’s one thing">
            <Input value={tomorrow} onChangeText={setTomorrow} placeholder="The single most important thing to start" />
            <Muted style={{ marginTop: space.sm, fontSize: 13 }}>It’ll be waiting for you on the Today screen.</Muted>
          </Section>

          <Button label="Save check-in" disabled={!mood} onPress={save} />
          {!mood ? <Muted style={{ textAlign: 'center', marginTop: space.sm }}>Pick a mood to save</Muted> : null}
        </>
      ) : existing ? (
        <Section title="Today’s check-in" right={<EditLink onPress={() => setEditing(true)} />}>
          <ReflectionCard r={existing} />
        </Section>
      ) : null}

      {topBlockers.length ? (
        <View style={{ marginTop: space.xl }}>
          <Section title="Your usual blockers">
            <Card>
              {topBlockers.map(([b, n]) => (
                <View key={b} style={[styles.row, { justifyContent: 'space-between', paddingVertical: 4 }]}>
                  <Text style={{ color: colors.text }}>{b}</Text>
                  <Text style={{ color: colors.muted, fontWeight: '700' }}>{n}×</Text>
                </View>
              ))}
              <Muted style={{ marginTop: space.sm, fontSize: 13 }}>{tipFor(topBlockers[0][0])}</Muted>
            </Card>
          </Section>
        </View>
      ) : null}

      {past.length ? (
        <View style={{ marginTop: space.xl }}>
          <Section title="Past check-ins">
            <View style={{ gap: space.sm }}>
              {past.map((r) => (
                <ReflectionCard key={r.date} r={r} showDate />
              ))}
            </View>
          </Section>
        </View>
      ) : null}
    </Screen>
  );
}

function tipFor(blocker: string): string {
  switch (blocker) {
    case 'Phone / social media':
      return '💡 Try putting your phone in another room during focus sessions.';
    case 'Task felt too big':
      return '💡 Use Tasks to split it up until the first step takes under 5 minutes.';
    case 'Unclear next step':
      return '💡 Before you stop each day, write down the exact next action.';
    case 'Tired / low energy':
      return '💡 Schedule hard things for your best-energy hours, and protect your sleep.';
    case 'Perfectionism':
      return '💡 Aim for a deliberately bad first draft. You can fix it later.';
    case 'Distractions':
      return '💡 Keep a “later” note open. Jot the distraction down, then get back to the task.';
    case 'Anxious about it':
      return '💡 Commit to only 2 minutes. Anxiety usually fades once you start.';
    default:
      return '💡 Noticing the pattern is the first step to changing it.';
  }
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

function EditLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text style={{ color: colors.accent, fontWeight: '700' }}>Edit</Text>
    </Pressable>
  );
}

function ReflectionCard({ r, showDate }: { r: ReturnType<typeof useStore.getState>['reflections'][string]; showDate?: boolean }) {
  return (
    <Card>
      <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>{showDate ? formatDayLong(parseDayKey(r.date)) : 'Today'}</Text>
        <Text style={{ fontSize: 20 }}>{MOODS[r.mood - 1]}</Text>
      </View>
      {r.wins ? <Muted>✨ {r.wins}</Muted> : null}
      {r.blockers.length || r.blockerNote ? (
        <Muted>🚧 {[...r.blockers, r.blockerNote].filter(Boolean).join(', ')}</Muted>
      ) : null}
      {r.tomorrow ? <Muted>🎯 {r.tomorrow}</Muted> : null}
    </Card>
  );
}
