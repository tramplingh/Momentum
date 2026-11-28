import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { Button, Card, Chip, Empty, HabitTile, Muted, Screen, Section, styles, Text } from '../../components/ui';
import { addDays, dayKey, startOfWeek, weekdayShort } from '../../lib/date';
import {
  bestStreakFor,
  focusMinutesOn,
  Habit,
  habitsForDay,
  isScheduled,
  streakFor,
  useStore,
} from '../../lib/store';
import { BAR_COLORS, colors, radius, space, TILE_COLORS } from '../../lib/theme';

const WEEKS = 5;
const BAR_HEIGHT = 250;

function rateFor(completions: Record<string, string[]>, h: Habit, days: number, today: Date) {
  let possible = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const d = addDays(today, -i);
    const k = dayKey(d);
    if (k < h.createdAt || !isScheduled(h, d)) continue;
    possible++;
    if (completions[k]?.includes(h.id)) done++;
  }
  return possible ? done / possible : 0;
}

export default function Progress() {
  const habits = useStore((s) => s.habits);
  const completions = useStore((s) => s.completions);
  const sessions = useStore((s) => s.sessions);
  const reflections = useStore((s) => s.reflections);
  const settings = useStore((s) => s.settings);
  const [range, setRange] = useState<7 | 30>(7);

  const today = new Date();
  const lastN = (n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
  const last7 = lastN(7);

  // Weekly totals
  let habitChecks = 0;
  for (const d of last7) habitChecks += habitsForDay(habits, d).filter((h) => completions[dayKey(d)]?.includes(h.id)).length;
  const focus7 = last7.map((d) => focusMinutesOn(sessions, dayKey(d)));
  const weekFocus = focus7.reduce((a, b) => a + b, 0);
  const reflected = last7.filter((d) => reflections[dayKey(d)]).length;
  const points = habitChecks * 10 + weekFocus + reflected * 15;
  const bestStreak = Math.max(0, ...habits.map((h) => streakFor(completions, h, today)));
  const maxFocus = Math.max(30, ...focus7);

  const share = () => {
    const lines = habits.map((h) => `• ${h.name}: ${Math.round(rateFor(completions, h, 7, today) * 100)}%`);
    Share.share({
      message: `My week on Momentum 🔥\n${points} points · ${Math.floor(weekFocus / 60)}h ${weekFocus % 60}m focused · best streak ${bestStreak} days\n\n${lines.join('\n')}`,
    }).catch(() => {});
  };

  const gridStart = addDays(startOfWeek(today), -(WEEKS - 1) * 7);
  const wide = habits.length > 4;

  return (
    <Screen>
      <Text style={[styles.title, { marginBottom: space.lg }]}>
        {settings.name ? `${settings.name}’s progress` : 'Your progress'}
        {'\n'}and insights
      </Text>

      <View style={[styles.row, { marginBottom: space.md }]}>
        <Chip label="This week" active={range === 7} onPress={() => setRange(7)} />
        <Chip label="30 days" active={range === 30} onPress={() => setRange(30)} />
      </View>

      {habits.length ? (
        <ScrollView horizontal={wide} scrollEnabled={wide} showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', gap: 12, flex: 1, marginBottom: space.xl }}>
            {habits.map((h, i) => (
              <Bar
                key={h.id}
                value={rateFor(completions, h, range, today)}
                color={BAR_COLORS[i % BAR_COLORS.length]}
                label={h.name}
                width={wide ? 74 : undefined}
                onPress={() => router.push(`/habit/${h.id}`)}
              />
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={{ marginBottom: space.xl }}>
          <Empty emoji="🌱" title="No habits yet" body="Add habits on Today to see your insights here." />
        </View>
      )}

      <Card style={{ padding: 22, marginBottom: space.xl }}>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View>
            <Text style={{ fontSize: 18, fontWeight: '700' }}>Points earned</Text>
            <Muted style={{ fontSize: 13 }}>For this week</Muted>
          </View>
          <Text style={{ fontSize: 26, fontWeight: '700', color: colors.violet }}>
            {points}
            <Text style={{ fontSize: 20, fontWeight: '500', color: colors.text }}> Points</Text>
          </Text>
        </View>
        <View style={[styles.row, { marginTop: space.xl, marginBottom: space.xl }]}>
          <Stat label="Habits done" value={`${habitChecks}`} />
          <View style={divider} />
          <Stat label="Focus" value={`${Math.floor(weekFocus / 60)}h ${weekFocus % 60}m`} />
          <View style={divider} />
          <Stat label="Best streak" value={`${bestStreak}d`} />
        </View>
        <Button label="Share Progress" icon="share-variant-outline" onPress={share} />
        <Muted style={{ fontSize: 12, textAlign: 'center', marginTop: space.sm }}>
          10 pts per habit · 1 pt per focus minute · 15 pts per check-in
        </Muted>
      </Card>

      <Section title="Focus minutes">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 10 }}>
            {focus7.map((m, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 4 }}>{m || ''}</Text>
                <View
                  style={{
                    width: '100%',
                    height: Math.max(8, (m / maxFocus) * 90),
                    borderRadius: 999,
                    backgroundColor: m ? (i === 6 ? colors.accent : colors.brown) : colors.cardHi,
                  }}
                />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            {last7.map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', color: i === 6 ? colors.text : colors.muted, fontSize: 12, fontWeight: i === 6 ? '700' : '500' }}>
                {weekdayShort(d)}
              </Text>
            ))}
          </View>
        </Card>
      </Section>

      <Section title="Habit calendar">
        <View style={{ gap: space.md }}>
          {habits.map((h) => {
            const tile = TILE_COLORS[h.color ?? 'peach'];
            return (
              <Pressable key={h.id} onPress={() => router.push(`/habit/${h.id}`)}>
                <Card>
                  <View style={[styles.row, { gap: 12, marginBottom: space.md }]}>
                    <HabitTile habit={h} size={38} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700', fontSize: 15 }} numberOfLines={1}>
                        {h.name}
                      </Text>
                      <Muted style={{ fontSize: 12 }}>
                        Streak {streakFor(completions, h, today)} · best {bestStreakFor(completions, h, today)}
                      </Muted>
                    </View>
                  </View>
                  <View style={{ gap: 5 }}>
                    {Array.from({ length: WEEKS }, (_, w) => (
                      <View key={w} style={{ flexDirection: 'row', gap: 5 }}>
                        {Array.from({ length: 7 }, (_, d) => {
                          const day = addDays(gridStart, w * 7 + d);
                          const k = dayKey(day);
                          const inactive = day > today || k < h.createdAt || !isScheduled(h, day);
                          const done = completions[k]?.includes(h.id);
                          return (
                            <View
                              key={d}
                              style={{
                                flex: 1,
                                aspectRatio: 1,
                                borderRadius: 7,
                                backgroundColor: done ? tile.fg : inactive ? 'transparent' : tile.bg,
                                borderWidth: k === dayKey(today) ? 2 : inactive && !done ? 1 : 0,
                                borderColor: k === dayKey(today) ? colors.dark : colors.border,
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
      </Section>
      <Muted style={{ textAlign: 'center', fontSize: 12 }}>Missed a day? That’s normal. The real rule is: never miss twice.</Muted>
    </Screen>
  );
}

const divider = { width: 1, alignSelf: 'stretch' as const, backgroundColor: colors.border };

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
      <Text style={{ fontSize: 20, fontWeight: '600', marginTop: 4 }}>{value}</Text>
    </View>
  );
}

function Bar({ value, color, label, width, onPress }: { value: number; color: string; label: string; width?: number; onPress: () => void }) {
  const pct = Math.round(value * 100);
  const fillH = Math.max(56, BAR_HEIGHT * value);
  return (
    <Pressable onPress={onPress} style={{ flex: width ? undefined : 1, width, alignItems: 'center' }}>
      <View style={{ width: '100%', height: BAR_HEIGHT, borderRadius: radius.pill, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
          <Defs>
            <Pattern id="hatch" patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(45)">
              <Rect width={9} height={9} fill="#EEE6E0" />
              <Line x1={0} y1={0} x2={0} y2={9} stroke="#DCD1C9" strokeWidth={3} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#hatch)" />
        </Svg>
        <View
          style={{
            height: fillH,
            backgroundColor: value > 0 ? color : 'transparent',
            borderRadius: radius.pill,
            justifyContent: 'flex-end',
            alignItems: 'center',
            paddingBottom: 18,
          }}
        >
          <Text style={{ color: value > 0 ? colors.white : colors.muted, fontWeight: '700', fontSize: 15 }}>{pct}%</Text>
        </View>
      </View>
      <Text style={{ marginTop: 10, fontSize: 13, fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}
