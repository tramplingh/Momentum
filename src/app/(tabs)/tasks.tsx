import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Empty, Input, Muted, ProgressBar, Screen, Section, styles, Title } from '../../components/ui';
import { nextStep, Task, useStore } from '../../lib/store';
import { colors, space } from '../../lib/theme';

export default function Tasks() {
  const tasks = useStore((s) => s.tasks);
  const addTask = useStore((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [showDone, setShowDone] = useState(false);

  const open = tasks.filter((t) => !t.doneAt);
  const done = tasks.filter((t) => t.doneAt).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));

  const create = () => {
    const t = title.trim();
    if (!t) return;
    const id = addTask(t);
    setTitle('');
    router.push(`/task/${id}`);
  };

  return (
    <Screen>
      <Title sub="Break it down until it’s easy to start">Tasks</Title>

      <Section title="Something you’ve been putting off?">
        <Input value={title} onChangeText={setTitle} placeholder="e.g. Clean my room, apply for jobs…" onSubmitEditing={create} returnKeyType="done" />
        <View style={{ height: space.sm }} />
        <Button label="Break it down →" disabled={!title.trim()} onPress={create} />
      </Section>

      <Section title={`In progress · ${open.length}`}>
        {open.length ? (
          <View style={{ gap: space.sm }}>
            {open.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </View>
        ) : (
          <Empty emoji="🧩" title="Nothing here yet" body="Add a big task above and split it into tiny steps." />
        )}
      </Section>

      {done.length ? (
        <Section
          title={`Done · ${done.length}`}
          right={
            <Pressable onPress={() => setShowDone((v) => !v)} hitSlop={8}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{showDone ? 'Hide' : 'Show'}</Text>
            </Pressable>
          }
        >
          {showDone ? (
            <View style={{ gap: space.sm }}>
              {done.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </View>
          ) : null}
        </Section>
      ) : null}
    </Screen>
  );
}

function TaskCard({ task }: { task: Task }) {
  const total = task.steps.length;
  const doneCount = task.steps.filter((s) => s.done).length;
  const next = nextStep(task);
  return (
    <Pressable onPress={() => router.push(`/task/${task.id}`)}>
      <Card style={task.doneAt ? { opacity: 0.6 } : undefined}>
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: space.sm }]}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 }} numberOfLines={2}>
            {task.doneAt ? '✅ ' : ''}
            {task.title}
          </Text>
          <Text style={{ color: colors.muted, fontWeight: '700', marginLeft: space.sm }}>
            {doneCount}/{total}
          </Text>
        </View>
        <ProgressBar value={total ? doneCount / total : 0} color={colors.violet} height={6} />
        <Muted style={{ marginTop: space.sm }} >
          {task.doneAt ? 'Completed' : next ? `Next: ${next.text}` : total ? 'All steps done. Mark it complete!' : 'No steps yet. Tap to break it down.'}
        </Muted>
      </Card>
    </Pressable>
  );
}
