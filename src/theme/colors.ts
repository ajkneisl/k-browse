import { Color } from 'expo-router';
import { Platform } from 'react-native';

/** Native semantic colors: UIKit on iOS, Material 3 dynamic colors on Android. Adapt to dark mode. */
export const colors = {
  label: Platform.select({ ios: Color.ios.label, android: Color.android.dynamic.onSurface, default: '#000000' })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#3c3c43',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.outline,
    default: '#8e8e93',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: '#c6c6c8',
  })!,
  /** Screen background behind grouped cards. */
  background: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surface,
    default: '#f2f2f7',
  })!,
  /** Card / row surface. */
  card: Platform.select({
    ios: Color.ios.secondarySystemGroupedBackground,
    android: Color.android.dynamic.surfaceContainer,
    default: '#ffffff',
  })!,
  /** Image placeholders and chips. */
  fill: Platform.select({
    ios: Color.ios.tertiarySystemFill,
    android: Color.android.dynamic.surfaceContainerHighest,
    default: '#e5e5ea',
  })!,
  tint: Platform.select({ ios: Color.ios.systemBlue, android: Color.android.dynamic.primary, default: '#007aff' })!,
  onTint: Platform.select({ ios: '#ffffff', android: Color.android.dynamic.onPrimary, default: '#ffffff' })!,
  red: Platform.select({ ios: Color.ios.systemRed, android: Color.android.dynamic.error, default: '#ff3b30' })!,
  green: Platform.select({ ios: Color.ios.systemGreen, default: '#2e7d32' })!,
  /** Watchlist star. */
  star: Platform.select({ ios: Color.ios.systemYellow, default: '#f5b400' })!,
};
