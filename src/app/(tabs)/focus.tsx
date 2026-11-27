import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, Input, Muted, ProgressBar, Screen, Section, styles, tap, Title } from '../../components/ui';
import { dayKey, formatCountdown } from '../../lib/date';
import { focusMinutesOn, nextStep, useStore } from '../../lib/store';
import { extendTimer, startTimer, stopTimer } from '../../lib/timer';
import { colors, space } from '../../lib/theme';

const LENGTHS = [2, 10, 25, 45];

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

export default function Focus() {
  const timer = useStore((s) => s.timer);
  const sessions = useStore((s) => s.sessions);
  const tasks = useStore((s) => s.tasks);
  const settings = useStore((s) => s.settings);
  const toggleStep = useStore((s) => s.toggleStep);
  const now = useNow(!!timer);

  const [label, setLabel] = useState('');
  const [minutes, setMinutes] = useState(settings.focusMinutes);
  const [pick, setPick] = useState<{ taskId: string; stepId: string } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const todayMin = focusMinutesOn(sessions, dayKey());
  const todaySessions = sessions.filter((s) => dayKey(new Date(s.startedAt)) === dayKey());
  const suggestions = tasks
    .filter((t) => !t.doneAt)
    .map((t) => ({ task: t, step: nextStep(t) }))
    .filter((x) => x.step)
    .slice(0, 4);

  if (timer) {
    const remaining = timer.endsAt - now;
    const finished = remaining <= 0;
    const total = timer.endsAt - timer.startedAt;
    const progress = 1 - Math.max(0, remaining) / total;
    const isStarter = timer.kind === 'focus' && timer.minutes <= 2;
    const tint = timer.kind === 'focus' ? colors.accent : colors.success;

    const finish = async () => {
      const m = await stopTimer();
      tap('success');
      setFlash(m >= 1 && timer.kind === 'focus' ? `Logged ${m} min of focus. 👏` : null);
    };
    const keepGoing = async (mins: number) => {
      await stopTimer();
      await startTimer({ kind: 'focus', label: timer.label, minutes: mins, taskId: timer.taskId, stepId: timer.stepId });
    };
    const takeBreak = async () => {
      await stopTimer();
      await startTimer({ kind: 'break', label: 'Break', minutes: settings.breakMinutes });
    };
    const stepDone = async () => {
      if (timer.taskId && timer.stepId) toggleStep(timer.taskId, timer.stepId);
      await finish();
    };

    return (
      <Screen>
        <Title sub={timer.kind === 'focus' ? 'Focusing on' : 'Recharge'}>{timer.label}</Title>
        <Card style={{ alignItems: 'center', paddingVertical: 40, marginBottom: space.lg }}>
          <Text style={{ color: finished ? colors.success : colors.text, fontSize: 72, fontWeight: '200', fontVariant: ['tabular-nums'] }}>
            {finished ? '00:00' : formatCountdown(remaining)}
          </Text>
          <View style={{ width: '100%', marginTop: space.lg }}>
            <ProgressBar value={progress} color={tint} height={6} />
          </View>
          <Muted style={{ marginTop: space.md, textAlign: 'center' }}>
            {finished
              ? timer.kind === 'break'
                ? 'Break’s over. Ready for another round?'
                : isStarter
                  ? 'You started. That was the hardest part. Want to keep going?'
                  : 'Session complete. Nice work.'
              : timer.kind === 'break'
                ? 'Stand up, stretch, drink some water. Not your phone.'
                : isStarter
                  ? 'Only 2 minutes. You can stop after that, no guilt.'
                  : 'One thing at a time. If a distraction pops up, note it and come back.'}
          </Muted>
        </Card>

        {finished ? (
          <View style={{ gap: space.sm }}>
            {timer.kind === 'focus' ? (
              <>
                <Button label={`Keep going: ${settings.focusMinutes} min`} onPress={() => keepGoing(settings.focusMinutes)} />
                {timer.stepId ? <Button label="✓  Mark step done" variant="secondary" onPress={stepDone} /> : null}
                <Button label={`Take a ${settings.breakMinutes} min break`} variant="secondary" onPress={takeBreak} />
                <Button label="Finish" variant="ghost" onPress={finish} />
              </>
            ) : (
              <>
                <Button label={`Another ${settings.focusMinutes} min`} onPress={() => keepGoing(settings.focusMinutes)} />
                <Button label="Done for now" variant="ghost" onPress={finish} />
              </>
            )}
          </View>
        ) : (
          <View style={{ gap: space.sm }}>
            {isStarter ? (
              <Button label={`I’m in the zone: make it ${settings.focusMinutes} min`} onPress={() => extendTimer(settings.focusMinutes - 2)} />
            ) : (
              <Button label="+5 min" variant="secondary" onPress={() => extendTimer(5)} />
            )}
            {timer.stepId ? <Button label="✓  Step done" variant="secondary" onPress={stepDone} /> : null}
            <Button label="Stop" variant="ghost" onPress={finish} />
          </View>
        )}
      </Screen>
    );
  }

  const canStart = label.trim().length > 0;
  return (
    <Screen>
      <Title sub={`${todayMin} min focused today`}>Focus</Title>

      {flash ? (
        <Card style={{ marginBottom: space.lg, borderColor: colors.success, backgroundColor: colors.successSoft }}>
          <Text style={{ color: colors.text, fontWeight: '600' }}>{flash}</Text>
        </Card>
      ) : null}

      <Section title="What will you work on?">
        <Input
          value={label}
          onChangeText={(t) => {
            setLabel(t);
            setPick(null);
          }}
          placeholder="e.g. Write the first paragraph"
          returnKeyType="done"
        />
        {suggestions.length ? (
          <View style={[styles.wrap, { marginTop: space.md }]}>
            {suggestions.map(({ task, step }) => (
              <Chip
                key={step!.id}
                label={`🧩 ${step!.text}`}
                color={colors.violet}
                active={pick?.stepId === step!.id}
                onPress={() => {
                  setLabel(step!.text);
                  setPick({ taskId: task.id, stepId: step!.id });
                }}
              />
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="How long?">
        <View style={styles.wrap}>
          {LENGTHS.map((m) => (
            <Chip key={m} label={m === 2 ? '2 min · just start' : `${m} min`} active={minutes === m} onPress={() => setMinutes(m)} />
          ))}
        </View>
        <Muted>
          Can’t get going? Pick 2 minutes. Once you’ve started, keeping going is a lot easier than starting.
        </Muted>
      </Section>

      <Button
        label="▶  Start"
        disabled={!canStart}
        onPress={async () => {
          setFlash(null);
          await startTimer({ kind: 'focus', label: label.trim(), minutes, ...(pick ?? {}) });
          setLabel('');
          setPick(null);
        }}
      />

      {todaySessions.length ? (
        <View style={{ marginTop: space.xl }}>
          <Section title="Today’s sessions">
            <Card style={{ padding: 0 }}>
              {todaySessions.map((s, i) => (
                <View
                  key={s.id}
                  style={[
                    styles.row,
                    { padding: space.md, paddingHorizontal: space.lg, justifyContent: 'space-between' },
                    i < todaySessions.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={{ color: colors.text, flex: 1 }} numberOfLines={1}>
                    {s.label}
                  </Text>
                  <Text style={{ color: colors.muted, fontWeight: '700' }}>{s.minutes} min</Text>
                </View>
              ))}
            </Card>
          </Section>
        </View>
      ) : null}
    </Screen>
  );
}
