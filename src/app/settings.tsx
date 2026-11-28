import { Platform, Pressable, Switch, View } from 'react-native';
import { Button, Card, Input, Muted, Screen, Section, styles, Text } from '../components/ui';
import { formatTime, minutesToTime, timeToMinutes } from '../lib/date';
import { initNotifications, sendTestNotification } from '../lib/notifications';
import { ROUTINE_META, ROUTINES, useStore } from '../lib/store';
import { colors, radius, space } from '../lib/theme';

function TimeStepper({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const bump = (d: number) => onChange(minutesToTime(timeToMinutes(value) + d));
  return (
    <View style={[styles.row, { gap: 6 }]}>
      <StepBtn label="−" onPress={() => bump(-15)} />
      <Text style={{ color: colors.text, fontWeight: '700', width: 78, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {formatTime(value)}
      </Text>
      <StepBtn label="+" onPress={() => bump(15)} />
    </View>
  );
}

function NumStepper({ value, onChange, step, min, max, unit }: { value: number; onChange: (v: number) => void; step: number; min: number; max: number; unit: string }) {
  return (
    <View style={[styles.row, { gap: 6 }]}>
      <StepBtn label="−" onPress={() => onChange(Math.max(min, value - step))} />
      <Text style={{ color: colors.text, fontWeight: '700', width: 64, textAlign: 'center' }}>
        {value} {unit}
      </Text>
      <StepBtn label="+" onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

function StepBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={{ width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.cardHi, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function Row({ label, hint, children, last }: { label: string; hint?: string; children: React.ReactNode; last?: boolean }) {
  return (
    <View
      style={[
        styles.row,
        { justifyContent: 'space-between', paddingVertical: space.md, gap: space.md },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>{label}</Text>
        {hint ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export default function Settings() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const sw = { trackColor: { true: colors.accent, false: colors.cardHi }, thumbColor: colors.text };

  return (
    <Screen edges={['bottom']}>
      <Section title="Your name">
        <Input
          defaultValue={settings.name}
          placeholder="What should we call you?"
          onEndEditing={(e) => update({ name: e.nativeEvent.text.trim() })}
          onBlur={(e) => update({ name: ((e.nativeEvent as unknown as { text?: string }).text ?? settings.name).trim() })}
        />
      </Section>

      <Section title="Routine start times">
        <Card style={{ paddingVertical: 0 }}>
          {ROUTINES.map((r, i) => (
            <Row key={r} label={`${ROUTINE_META[r].emoji}  ${ROUTINE_META[r].label}`} last={i === ROUTINES.length - 1}>
              <TimeStepper value={settings.routineTimes[r]} onChange={(v) => update({ routineTimes: { ...settings.routineTimes, [r]: v } })} />
            </Row>
          ))}
        </Card>
      </Section>

      <Section title="Smart reminders">
        <Card style={{ paddingVertical: 0 }}>
          <Row label="Routine reminders" hint="A notification when each routine starts">
            <Switch {...sw} value={settings.routineReminders} onValueChange={(v) => update({ routineReminders: v })} />
          </Row>
          <Row label="Gentle nudge" hint="Only if you haven’t finished that routine yet">
            <Switch {...sw} value={settings.nudges} onValueChange={(v) => update({ nudges: v })} />
          </Row>
          {settings.nudges ? (
            <Row label="Nudge after">
              <NumStepper value={settings.nudgeAfterMinutes} onChange={(v) => update({ nudgeAfterMinutes: v })} step={15} min={15} max={180} unit="min" />
            </Row>
          ) : null}
          <Row label="Evening check-in" hint="Skipped if you’ve already reflected">
            <Switch {...sw} value={settings.reflectionReminder} onValueChange={(v) => update({ reflectionReminder: v })} />
          </Row>
          {settings.reflectionReminder ? (
            <Row label="Check-in time" last>
              <TimeStepper value={settings.reflectionTime} onChange={(v) => update({ reflectionTime: v })} />
            </Row>
          ) : null}
        </Card>
      </Section>

      <Section title="Focus timer">
        <Card style={{ paddingVertical: 0 }}>
          <Row label="Focus length">
            <NumStepper value={settings.focusMinutes} onChange={(v) => update({ focusMinutes: v })} step={5} min={5} max={90} unit="min" />
          </Row>
          <Row label="Break length" last>
            <NumStepper value={settings.breakMinutes} onChange={(v) => update({ breakMinutes: v })} step={1} min={1} max={30} unit="min" />
          </Row>
        </Card>
      </Section>

      {Platform.OS !== 'web' ? (
        <Button
          label="Send a test notification"
          variant="secondary"
          onPress={async () => {
            await initNotifications();
            await sendTestNotification();
          }}
        />
      ) : null}
      <Muted style={{ marginTop: space.md, fontSize: 12, textAlign: 'center' }}>
        Not getting reminders? Check Android Settings → Apps → Momentum → Notifications, and turn off battery
        optimization for the app.
      </Muted>
    </Screen>
  );
}
