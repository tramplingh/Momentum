import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Check, confirm, Input, Muted, ProgressBar, Screen, Section, styles, Text } from '../../components/ui';
import { nextStep, useStore } from '../../lib/store';
import { startTimer } from '../../lib/timer';
import { colors, space } from '../../lib/theme';

const PROMPTS = [
  'What’s the very first physical action? (open laptop, get the bag…)',
  'What would take less than 5 minutes?',
  'What info or thing do you need before you can start?',
  'What would a “bad first draft” of this look like?',
];

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const task = useStore((s) => s.tasks.find((t) => t.id === id));
  const { addStep, toggleStep, deleteStep, moveStep, setTaskDone, deleteTask, updateTask } = useStore.getState();
  const [text, setText] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [promptIdx, setPromptIdx] = useState(0);

  if (!task) {
    return (
      <Screen edges={['bottom']}>
        <Muted>This task no longer exists.</Muted>
      </Screen>
    );
  }

  const next = nextStep(task);
  const doneCount = task.steps.filter((s) => s.done).length;
  const add = () => {
    const t = text.trim();
    if (!t) return;
    addStep(task.id, t);
    setText('');
    setPromptIdx((i) => (i + 1) % PROMPTS.length);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: 'Task' }} />
      {editingTitle ? (
        <Input
          autoFocus
          defaultValue={task.title}
          onEndEditing={(e) => {
            const v = e.nativeEvent.text.trim();
            if (v) updateTask(task.id, { title: v });
            setEditingTitle(false);
          }}
          onBlur={() => setEditingTitle(false)}
          style={{ fontSize: 22, fontWeight: '700', marginBottom: space.md }}
        />
      ) : (
        <Pressable onPress={() => setEditingTitle(true)}>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: space.md }}>{task.title}</Text>
        </Pressable>
      )}
      <ProgressBar value={task.steps.length ? doneCount / task.steps.length : 0} color={colors.violet} />
      <Muted style={{ marginTop: 6, marginBottom: space.xl }}>
        {doneCount} of {task.steps.length} steps done
      </Muted>

      {next && !task.doneAt ? (
        <Card style={{ borderColor: colors.accent, backgroundColor: colors.accentSoft, marginBottom: space.xl }}>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>NEXT STEP</Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginVertical: space.sm }}>{next.text}</Text>
          <View style={[styles.row, { gap: space.sm }]}>
            <Button
              style={{ flex: 1 }}
              label="▶  2 min start"
              onPress={async () => {
                await startTimer({ kind: 'focus', label: next.text, minutes: 2, taskId: task.id, stepId: next.id });
                router.navigate('/focus');
              }}
            />
            <Button style={{ flex: 1 }} variant="secondary" label="✓ Done" onPress={() => toggleStep(task.id, next.id)} />
          </View>
        </Card>
      ) : null}

      <Section title="Steps">
        {task.steps.length ? (
          <Card style={{ padding: 0, marginBottom: space.md }}>
            {task.steps.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.row,
                  { padding: space.md, gap: space.md },
                  i < task.steps.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                ]}
              >
                <Check size={26} done={s.done} onPress={() => toggleStep(task.id, s.id)} />
                <Text
                  style={{
                    flex: 1,
                    color: s.done ? colors.muted : colors.text,
                    textDecorationLine: s.done ? 'line-through' : 'none',
                    fontSize: 15,
                  }}
                >
                  {s.text}
                </Text>
                <Pressable hitSlop={6} onPress={() => moveStep(task.id, s.id, -1)}>
                  <Text style={{ color: colors.faint, fontSize: 16 }}>↑</Text>
                </Pressable>
                <Pressable hitSlop={6} onPress={() => moveStep(task.id, s.id, 1)}>
                  <Text style={{ color: colors.faint, fontSize: 16 }}>↓</Text>
                </Pressable>
                <Pressable hitSlop={6} onPress={() => deleteStep(task.id, s.id)}>
                  <Text style={{ color: colors.faint, fontSize: 16 }}>✕</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        ) : null}
        <Input value={text} onChangeText={setText} placeholder="Add a tiny step…" onSubmitEditing={add} returnKeyType="done" blurOnSubmit={false} />
        <Muted style={{ marginTop: space.sm, fontSize: 13 }}>💡 {PROMPTS[promptIdx]}</Muted>
        <View style={{ height: space.sm }} />
        <Button label="Add step" variant="secondary" disabled={!text.trim()} onPress={add} />
      </Section>

      <View style={{ gap: space.sm }}>
        <Button
          label={task.doneAt ? 'Reopen task' : '🎉  Mark whole task done'}
          variant={task.doneAt ? 'secondary' : 'primary'}
          onPress={() => setTaskDone(task.id, !task.doneAt)}
        />
        <Button
          label="Delete task"
          variant="danger"
          onPress={() =>
            confirm('Delete task?', task.title, () => {
              router.back();
              deleteTask(task.id);
            })
          }
        />
      </View>
    </Screen>
  );
}
