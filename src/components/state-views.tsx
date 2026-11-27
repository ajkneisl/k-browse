import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Icon, type IconName, icons } from '@/components/icon';
import { colors } from '@/theme/colors';

export function LoadingView() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <ActivityIndicator />
    </View>
  );
}

export function MessageView({
  icon,
  title,
  message,
  action,
}: {
  icon: IconName;
  title: string;
  message?: string;
  action?: { title: string; onPress: () => void };
}) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 }}>
      <Icon name={icon} size={44} color={colors.tertiaryLabel} />
      <Text style={{ fontSize: 20, fontWeight: '700', color: colors.label, textAlign: 'center' }}>{title}</Text>
      {message ? (
        <Text selectable style={{ fontSize: 15, color: colors.secondaryLabel, textAlign: 'center' }}>
          {message}
        </Text>
      ) : null}
      {action ? (
        <Pressable
          onPress={action.onPress}
          style={({ pressed }) => ({
            marginTop: 8,
            paddingHorizontal: 20,
            paddingVertical: 10,
            borderRadius: 999,
            backgroundColor: colors.tint,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text style={{ color: colors.onTint, fontSize: 15, fontWeight: '600' }}>{action.title}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <MessageView
      icon={icons.offline}
      title="Couldn't Load"
      message={error instanceof Error ? error.message : String(error)}
      action={{ title: 'Try Again', onPress: onRetry }}
    />
  );
}

/** Spinner at the end of a paged list. */
export function ListFooter({ loading, error, onRetry }: { loading: boolean; error?: unknown; onRetry: () => void }) {
  if (loading) return <ActivityIndicator style={{ padding: 20 }} />;
  if (!error) return null;
  return (
    <Pressable onPress={onRetry} style={{ padding: 20, alignItems: 'center' }}>
      <Text selectable style={{ color: colors.red, fontSize: 13, textAlign: 'center' }}>
        {error instanceof Error ? error.message : String(error)} Tap to retry.
      </Text>
    </Pressable>
  );
}
