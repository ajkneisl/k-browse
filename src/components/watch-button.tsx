import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { Icon, icons } from '@/components/icon';
import type { LotSummary } from '@/kbid';
import { useIsWatched, watchlist } from '@/lib/watchlist';
import { colors } from '@/theme/colors';

/**
 * One-tap watchlist toggle. `overlay` sits on a photo (light icon on a dark disc);
 * `inline` sits in a row or card.
 */
export function WatchButton({ lot, variant = 'overlay' }: { lot: LotSummary; variant?: 'overlay' | 'inline' }) {
  const watching = useIsWatched(lot.id);
  const onPress = () => {
    if (process.env.EXPO_OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    watchlist.toggle(lot);
  };
  const iconColor = watching ? colors.star : variant === 'overlay' ? '#ffffff' : colors.secondaryLabel;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={watching ? 'Remove from Watchlist' : 'Add to Watchlist'}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      {({ pressed }) => (
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: variant === 'overlay' ? 'rgba(0,0,0,0.38)' : 'transparent',
            opacity: pressed ? 0.6 : 1,
          }}
        >
          <Icon name={watching ? icons.watching : icons.watch} size={variant === 'overlay' ? 19 : 22} color={iconColor} />
        </View>
      )}
    </Pressable>
  );
}
