import { Text, type TextStyle } from 'react-native';

import { useNow } from '@/lib/use-now';
import { colors } from '@/theme/colors';

export function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Closing…';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3_600);
  const m = Math.floor((s % 3_600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}

/** A live countdown to a lot/auction close. Turns red under an hour. */
export function CountdownText({
  closesAt,
  fallback,
  isClosed = false,
  style,
}: {
  closesAt?: number;
  fallback?: string;
  isClosed?: boolean;
  style?: TextStyle;
}) {
  if (isClosed) return <Text style={[{ color: colors.secondaryLabel }, style]}>Closed</Text>;
  if (closesAt === undefined) return fallback ? <Text style={[{ color: colors.label }, style]}>{fallback}</Text> : null;
  return <LiveCountdown closesAt={closesAt} style={style} />;
}

function LiveCountdown({ closesAt, style }: { closesAt: number; style?: TextStyle }) {
  const remaining = closesAt - useNow();
  return (
    <Text style={[{ color: remaining < 3_600_000 ? colors.red : colors.label, fontVariant: ['tabular-nums'] }, style]}>
      {formatRemaining(remaining)}
    </Text>
  );
}
