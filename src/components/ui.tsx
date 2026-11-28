import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { ComponentProps, ReactNode } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Habit } from '../lib/store';
import { colors, fonts, radius, shadow, space, TILE_COLORS } from '../lib/theme';
import { Text } from './Text';

export { Text };

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 22, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

export function tap(kind: 'light' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function confirm(title: string, message: string, onYes: () => void, yesLabel = 'Delete') {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  overlay,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
  overlay?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, { flex: 1 }]}>{children}</View>
      )}
      {overlay}
    </SafeAreaView>
  );
}

export function Title({ children, sub, right }: { children: ReactNode; sub?: string; right?: ReactNode }) {
  return (
    <View style={[styles.row, { marginBottom: space.xl, alignItems: 'flex-start' }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{children}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between', marginBottom: space.sm, marginTop: space.lg }]}>
      <Text style={{ color: colors.muted, fontSize: 15 }}>{children}</Text>
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger';
  small?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', small, disabled, icon, style }: ButtonProps) {
  const bg = { primary: colors.accent, secondary: colors.card, dark: colors.brown, ghost: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: colors.white, secondary: colors.text, dark: colors.white, ghost: colors.muted, danger: colors.danger }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        variant === 'secondary' && shadow,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={small ? 16 : 20} color={fg} /> : null}
      <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
}) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={[styles.chip, active && { backgroundColor: colors.dark }]}
    >
      {icon ? <Icon name={icon} size={16} color={active ? colors.white : colors.muted} /> : null}
      <Text style={[styles.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

/** Round white button with a single icon, like the ✕ in the header. */
export function CircleButton({ icon, onPress, size = 48, style }: { icon: IconName; onPress: () => void; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      hitSlop={8}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
        shadow,
        style,
      ]}
    >
      <Icon name={icon} size={size * 0.45} />
    </Pressable>
  );
}

export function Fab({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel="Add habit"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Icon name="plus" size={30} color={colors.white} />
    </Pressable>
  );
}

export function Check({ done, onPress, size = 26, disabled }: { done: boolean; onPress: () => void; size?: number; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done, disabled }}
      disabled={disabled}
      hitSlop={12}
      onPress={() => {
        tap(done ? 'light' : 'success');
        onPress();
      }}
      style={[
        styles.check,
        { width: size, height: size, borderRadius: size / 2, opacity: disabled ? 0.4 : 1 },
        done && { backgroundColor: colors.accent, borderColor: colors.accent },
      ]}
    >
      {done ? <Icon name="check" size={size * 0.62} color={colors.white} /> : null}
    </Pressable>
  );
}

/** A small square checkbox (used for form toggles like "Set a goal"). */
export function Box({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      hitSlop={10}
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: checked ? colors.dark : colors.faint,
        backgroundColor: checked ? colors.dark : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {checked ? <Icon name="check" size={16} color={colors.white} /> : null}
    </Pressable>
  );
}

export function HabitTile({ habit, size = 46 }: { habit: Pick<Habit, 'icon' | 'emoji' | 'color'>; size?: number }) {
  const c = TILE_COLORS[habit.color ?? 'peach'];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: c.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {habit.icon ? (
        <Icon name={habit.icon as IconName} size={size * 0.52} color={c.fg} />
      ) : (
        <Text style={{ fontSize: size * 0.45 }}>{habit.emoji}</Text>
      )}
    </View>
  );
}

export function ProgressBar({ value, color = colors.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={[styles.track, { height, borderRadius: height }]}>
      <View
        style={{
          width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`,
          height,
          borderRadius: height,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function Input(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.faint}
      {...props}
      style={[styles.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, props.style]}
    />
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Empty({ emoji, title, body }: { emoji: string; title: string; body: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
      <Text style={{ fontSize: 40, marginBottom: space.sm }}>{emoji}</Text>
      <Text style={{ fontSize: 17, fontWeight: '700' }}>{title}</Text>
      <Muted style={{ textAlign: 'center', marginTop: space.xs }}>{body}</Muted>
    </Card>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 120 },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.6, lineHeight: 38 },
  sub: { color: colors.muted, fontSize: 15, marginTop: 4 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  sectionTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 18,
    ...shadow,
  },
  button: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: { paddingVertical: 10, paddingHorizontal: 18 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    marginRight: space.sm,
    marginBottom: space.sm,
  },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  check: {
    borderWidth: 1.5,
    borderColor: colors.faint,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { backgroundColor: colors.cardHi, overflow: 'hidden', width: '100%' },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 16,
    fontFamily: fonts.medium,
  },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  fab: {
    position: 'absolute',
    right: 22,
    bottom: 22,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 8px 20px rgba(91, 42, 16, 0.35)',
  },
});
