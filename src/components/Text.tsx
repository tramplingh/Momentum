import { Text as RNText, StyleSheet, TextProps, TextStyle } from 'react-native';
import { colors, fonts } from '../lib/theme';

/**
 * Text that uses the Urbanist font. Custom fonts on Android ignore fontWeight,
 * so we translate fontWeight into the matching font file.
 */
export function fontFor(weight?: TextStyle['fontWeight']): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight == null ? 400 : weight);
  if (w >= 800) return fonts.heavy;
  if (w >= 700) return fonts.bold;
  if (w >= 600) return fonts.medium;
  return fonts.regular;
}

export function Text({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const { fontWeight, ...others } = flat;
  return <RNText {...rest} style={[{ color: colors.text }, others, { fontFamily: fontFor(fontWeight) }]} />;
}
