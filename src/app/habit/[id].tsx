import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Chip, confirm, Input, Muted, Screen, Section, styles } from '../../components/ui';
import { ROUTINE_META, ROUTINES, RoutineKey, useStore } from '../../lib/store';
import { colors, radius, space } from '../../lib/theme';

const EMOJIS = ['💧', '🛏️', '🎯', '🚶', '🧘', '📖', '✍️', '🏋️', '🥗', '💊', '🦷', '📵', '🧹', '📥', '💻', '🎸', '🌱', '😴', '☀️', '🙏'];

export default function HabitEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const habit = useStore((s) => s.habits.find((h) => h.id === id));
  const { addHabit, updateHabit, deleteHabit } = useStore.getState();

  const [name, setName] = useState(habit?.name ?? '');
  const [emoji, setEmoji] = useState(habit?.emoji ?? '🎯');
  const [routine, setRoutine] = useState<RoutineKey>(habit?.routine ?? 'morning');

  if (!isNew && !habit) {
    return (
      <Screen edges={['bottom']}>
        <Muted>This habit no longer exists.</Muted>
      </Screen>
    );
  }

  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (isNew) addHabit({ name: n, emoji, routine });
    else updateHabit(id, { name: n, emoji, routine });
    router.back();
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: isNew ? 'New habit' : 'Edit habit' }} />

      <Section title="Habit">
        <Input value={name} onChangeText={setName} placeholder="e.g. Stretch for 2 minutes" autoFocus={isNew} onSubmitEditing={save} />
        <Muted style={{ marginTop: space.sm, fontSize: 13 }}>
          Keep it so small it feels almost silly. “Put on running shoes” beats “Run 5k”.
        </Muted>
      </Section>

      <Section title="Icon">
        <View style={[styles.wrap, { gap: 8 }]}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              style={{
                width: 46,
                height: 46,
                borderRadius: radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: emoji === e ? colors.accentSoft : colors.card,
                borderWidth: 1,
                borderColor: emoji === e ? colors.accent : colors.border,
              }}
            >
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Routine">
        <View style={styles.wrap}>
          {ROUTINES.map((r) => (
            <Chip key={r} label={`${ROUTINE_META[r].emoji} ${ROUTINE_META[r].label}`} active={routine === r} onPress={() => setRoutine(r)} />
          ))}
        </View>
      </Section>

      <View style={{ gap: space.sm }}>
        <Button label={isNew ? 'Add habit' : 'Save'} disabled={!name.trim()} onPress={save} />
        {!isNew ? (
          <Button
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
      </View>
    </Screen>
  );
}
