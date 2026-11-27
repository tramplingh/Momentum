import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Card, Empty, Muted, Screen, Section, styles, Title } from '../../components/ui';
import { addDays, dayKey, weekdayShort } from '../../lib/date';
import { bestStreakFor, focusMinutesOn, streakFor, useStore } from '../../lib/store';
import { colors, space } from '../../lib/theme';

const WEEKS = 5;

export default function Progress() {
  const habits = useStore((s) => s.habits);
  const completions = useStore((s) => s.completions);
  const sessions = useStore((s) => s.sessions);
  const tasks = useStore((s) => s.tasks);

  const today = new Date();
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const focus7 = last7.map((d) => focusMinutesOn(sessions, dayKey(d)));
  const maxFocus = Math.max(30, ...focus7);
  const weekFocus = focus7.reduce((a, b) => a + b, 0);

  // Count habit-days only from when each habit was created.
  let possible = 0;
  let achieved = 0;
  for (const d of last7) {
    const k = dayKey(d);
    for (const h of habits) {
      if (h.createdAt > k) continue;
      possible++;
      if (completions[k]?.includes(h.id)) achieved++;
    }
  }
  const weekRate = possible ? Math.round((achieved / possible) * 100) : 0;
  const stepsDone = tasks.reduce((n, t) => n + t.steps.filter((s) => s.done).length, 0);

  // Calendar grid: WEEKS rows, Monday-first, ending with the current week.
  const mondayOffset = (today.getDay() + 6) % 7;
  const gridStart = addDays(today, -mondayOffset - (WEEKS - 1) * 7);

  return (
    <Screen>
      <Title sub="Small steps add up">Progress</Title>

      <Card style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: space.xl }}>
        <Big value={`${weekRate}%`} label="habits, 7 days" />
        <Big value={`${Math.floor(weekFocus / 60)}h ${weekFocus % 60}m`} label="focus, 7 days" />
        <Big value={`${stepsDone}`} label="steps done" />
      </Card>

      <Section title="Focus minutes · last 7 days">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 8 }}>
            {focus7.map((m, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <Text style={{ color: colors.muted, fontSize: 10, marginBottom: 4 }}>{m || ''}</Text>
                <View
                  style={{
                    width: '100%',
                    height: Math.max(3, (m / maxFocus) * 80),
                    borderRadius: 6,
                    backgroundColor: m ? colors.violet : colors.cardHi,
                  }}
                />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            {last7.map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', color: i === 6 ? colors.text : colors.faint, fontSize: 12 }}>
                {weekdayShort(d)}
              </Text>
            ))}
          </View>
        </Card>
      </Section>

      <Section title={`Habits · last ${WEEKS} weeks`}>
        {habits.length ? (
          <View style={{ gap: space.sm }}>
            {habits.map((h) => {
              const streak = streakFor(completions, h.id, today);
              const best = bestStreakFor(completions, h.id);
              return (
                <Pressable key={h.id} onPress={() => router.push(`/habit/${h.id}`)}>
                  <Card>
                    <View style={[styles.row, { justifyContent: 'space-between', marginBottom: space.md }]}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15, flex: 1 }} numberOfLines={1}>
                        {h.emoji}  {h.name}
                      </Text>
                      <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>
                        🔥 {streak}
                        <Text style={{ color: colors.faint }}>  best {best}</Text>
                      </Text>
                    </View>
                    <View style={{ gap: 4 }}>
                      {Array.from({ length: WEEKS }, (_, w) => (
                        <View key={w} style={{ flexDirection: 'row', gap: 4 }}>
                          {Array.from({ length: 7 }, (_, d) => {
                            const day = addDays(gridStart, w * 7 + d);
                            const k = dayKey(day);
                            const future = day > today;
                            const before = k < h.createdAt;
                            const done = completions[k]?.includes(h.id);
                            return (
                              <View
                                key={d}
                                style={{
                                  flex: 1,
                                  aspectRatio: 1,
                                  borderRadius: 4,
                                  backgroundColor: done ? colors.success : future || before ? 'transparent' : colors.cardHi,
                                  borderWidth: k === dayKey(today) ? 1.5 : 0,
                                  borderColor: colors.text,
                                }}
                              />
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Empty emoji="🌱" title="No habits yet" body="Add habits on the Today tab to see your streaks here." />
        )}
      </Section>
      <Muted style={{ textAlign: 'center', fontSize: 12 }}>
        Missed a day? That’s normal. Never miss twice is the real rule.
      </Muted>
    </Screen>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 11 }}>{label}</Text>
    </View>
  );
}
