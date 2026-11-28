import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { CalendarArt } from '../../components/art';
import {
  Box,
  Button,
  Chip,
  CircleButton,
  confirm,
  HabitTile,
  Icon,
  IconName,
  Input,
  Label,
  Muted,
  Screen,
  styles,
  tap,
  Text,
} from '../../components/ui';
import { ROUTINE_META, ROUTINES, RoutineKey, useStore } from '../../lib/store';
import { colors, radius, shadow, space, TILE_COLORS, TILE_KEYS, TileColor } from '../../lib/theme';

const ICONS: IconName[] = [
  'cup-water', 'meditation', 'walk', 'run', 'bed', 'book-open-variant', 'yoga', 'dumbbell',
  'bike', 'food-apple', 'pill', 'toothbrush', 'shower', 'cellphone-off', 'broom', 'email-outline',
  'laptop', 'pencil-outline', 'notebook-outline', 'brain', 'guitar-acoustic', 'music-note', 'sprout',
  'leaf', 'sleep', 'white-balance-sunny', 'hands-pray', 'target',
];
const MINUTES = [2, 5, 10, 15, 20, 30, 45, 60];
// Displayed Monday-first; values are JS getDay() numbers.
const DAYS = [
  { label: 'M', v: 1 },
  { label: 'T', v: 2 },
  { label: 'W', v: 3 },
  { label: 'T', v: 4 },
  { label: 'F', v: 5 },
  { label: 'S', v: 6 },
  { label: 'S', v: 0 },
];
const ALL_DAYS = DAYS.map((d) => d.v);

export default function HabitEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const habit = useStore((s) => s.habits.find((h) => h.id === id));
  const { addHabit, updateHabit, deleteHabit } = useStore.getState();

  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState<string>(habit?.icon ?? 'target');
  const [color, setColor] = useState<TileColor>(habit?.color ?? 'peach');
  const [routine, setRoutine] = useState<RoutineKey>(habit?.routine ?? 'morning');
  const [goalOn, setGoalOn] = useState((habit?.minutes ?? 2) > 2);
  const [minutes, setMinutes] = useState(habit?.minutes ?? 2);
  const [days, setDays] = useState<number[]>(habit?.days?.length ? habit.days : ALL_DAYS);
  const [remind, setRemind] = useState(habit?.remind ?? true);
  const [openPicker, setOpenPicker] = useState<'routine' | 'minutes' | null>(null);

  const customDays = days.length < 7;

  if (!isNew && !habit) {
    return (
      <Screen>
        <Muted>This habit no longer exists.</Muted>
      </Screen>
    );
  }

  const save = () => {
    const n = name.trim();
    if (!n || !days.length) return;
    const data = {
      name: n,
      emoji: habit?.emoji ?? '🎯',
      icon,
      color,
      routine,
      minutes: goalOn ? minutes : 2,
      days: days.length === 7 ? undefined : days,
      remind,
    };
    if (isNew) addHabit(data);
    else updateHabit(id, data);
    router.back();
  };

  const toggleDay = (v: number) => {
    tap();
    setDays((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={styles.title}>{isNew ? 'New habit' : 'Edit habit'}</Text>
        <CircleButton icon="close" onPress={() => router.back()} />
      </View>

      <View style={{ alignItems: 'center', marginVertical: space.sm }}>
        <View>
          <CalendarArt size={150} />
          <View style={{ position: 'absolute', right: 0, bottom: 6 }}>
            <HabitTile habit={{ icon, color, emoji: '' }} size={44} />
          </View>
        </View>
      </View>

      <Label>Name your habit</Label>
      <Input value={name} onChangeText={setName} placeholder="e.g. Morning meditation" autoFocus={isNew} />

      <Label>Icon & colour</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {ICONS.map((ic) => {
          const on = ic === icon;
          return (
            <Pressable
              key={ic}
              onPress={() => setIcon(ic)}
              style={{
                width: 48,
                height: 48,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? TILE_COLORS[color].bg : colors.card,
                borderWidth: on ? 2 : 0,
                borderColor: TILE_COLORS[color].fg,
              }}
            >
              <Icon name={ic} size={24} color={on ? TILE_COLORS[color].fg : colors.muted} />
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: space.md }}>
        {TILE_KEYS.map((k) => (
          <Pressable
            key={k}
            onPress={() => setColor(k)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: TILE_COLORS[k].bg,
              borderWidth: 2.5,
              borderColor: color === k ? TILE_COLORS[k].fg : 'transparent',
            }}
          />
        ))}
      </View>

      <Label right={<Box checked={goalOn} onPress={() => setGoalOn((v) => !v)} />}>Set a goal</Label>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PillField
          label={`${ROUTINE_META[routine].label}`}
          icon={routine === 'morning' ? 'white-balance-sunny' : routine === 'afternoon' ? 'weather-partly-cloudy' : 'weather-night'}
          onPress={() => setOpenPicker((p) => (p === 'routine' ? null : 'routine'))}
        />
        <PillField
          label={goalOn ? `${minutes} min a day` : 'Add amount'}
          placeholder={!goalOn}
          icon="chevron-down"
          onPress={() => {
            setGoalOn(true);
            setOpenPicker((p) => (p === 'minutes' ? null : 'minutes'));
          }}
        />
      </View>
      {openPicker === 'routine' ? (
        <View style={[styles.wrap, { marginTop: space.md }]}>
          {ROUTINES.map((r) => (
            <Chip
              key={r}
              label={ROUTINE_META[r].label}
              active={routine === r}
              onPress={() => {
                setRoutine(r);
                setOpenPicker(null);
              }}
            />
          ))}
        </View>
      ) : null}
      {openPicker === 'minutes' ? (
        <View style={[styles.wrap, { marginTop: space.md }]}>
          {MINUTES.map((m) => (
            <Chip
              key={m}
              label={`${m} min`}
              active={minutes === m}
              onPress={() => {
                setMinutes(m);
                setOpenPicker(null);
              }}
            />
          ))}
        </View>
      ) : null}
      <Muted style={{ fontSize: 13, marginTop: space.sm }}>
        {goalOn ? 'Tap the time on Today to start a timer for this habit.' : 'No goal set: it’ll default to a 2-minute start.'}
      </Muted>

      <Label right={<Box checked={customDays} onPress={() => setDays(customDays ? ALL_DAYS : [1, 2, 3, 4, 5])} />}>Repeat days</Label>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {DAYS.map((d) => {
          const on = days.includes(d.v);
          return (
            <Pressable
              key={d.v}
              onPress={() => toggleDay(d.v)}
              style={[
                {
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.dark : colors.card,
                },
                !on && shadow,
              ]}
            >
              <Text style={{ color: on ? colors.white : colors.text, fontWeight: '600' }}>{d.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Muted style={{ fontSize: 13, marginTop: space.sm }}>
        {!days.length ? 'Pick at least one day.' : days.length === 7 ? 'Every day' : `${days.length} days a week`}
      </Muted>

      <View style={[styles.row, { justifyContent: 'space-between', marginTop: space.lg }]}>
        <Text style={{ color: colors.muted, fontSize: 15 }}>Get reminders</Text>
        <Switch
          value={remind}
          onValueChange={setRemind}
          trackColor={{ true: colors.accent, false: colors.cardHi }}
          thumbColor={colors.white}
        />
      </View>

      <Button style={{ marginTop: space.xl }} label="Save Habit" disabled={!name.trim() || !days.length} onPress={save} />
      {!isNew ? (
        <Button
          style={{ marginTop: space.sm }}
          label="Delete habit"
          variant="danger"
          onPress={() =>
            confirm('Delete habit?', 'This also removes its history.', () => {
              router.back();
              deleteHabit(id);
            })
          }
        />
      ) : null}
    </Screen>
  );
}

function PillField({ label, icon, onPress, placeholder }: { label: string; icon: IconName; onPress: () => void; placeholder?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.card,
        borderRadius: radius.md,
        paddingHorizontal: 16,
        paddingVertical: 15,
      }}
    >
      <Text style={{ color: placeholder ? colors.faint : colors.text, fontSize: 15 }}>{label}</Text>
      <Icon name={icon} size={20} color={colors.muted} />
    </Pressable>
  );
}
