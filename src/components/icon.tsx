import { type AndroidSymbol, type SFSymbol, SymbolView } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';

/** An SF Symbol on iOS and its Material Symbol counterpart on Android. */
export type IconName = { ios: SFSymbol; android: AndroidSymbol };

export const icons = {
  watch: { ios: 'star', android: 'bookmark_add' },
  watching: { ios: 'star.fill', android: 'bookmark_added' },
  list: { ios: 'list.bullet', android: 'view_list' },
  cards: { ios: 'rectangle.portrait', android: 'view_day' },
  grid: { ios: 'square.grid.2x2', android: 'grid_view' },
  filter: { ios: 'line.3.horizontal.decrease.circle', android: 'filter_list' },
  filterOn: { ios: 'line.3.horizontal.decrease.circle.fill', android: 'filter_list' },
  more: { ios: 'ellipsis.circle', android: 'more_vert' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  safari: { ios: 'safari', android: 'open_in_browser' },
  region: { ios: 'map', android: 'public' },
  sort: { ios: 'arrow.up.arrow.down', android: 'sort' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on' },
  phone: { ios: 'phone', android: 'call' },
  photo: { ios: 'photo', android: 'photo' },
  photoError: { ios: 'photo.badge.exclamationmark', android: 'broken_image' },
  previous: { ios: 'chevron.up', android: 'keyboard_arrow_up' },
  next: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  clock: { ios: 'clock', android: 'schedule' },
  search: { ios: 'magnifyingglass', android: 'search' },
  recent: { ios: 'clock.arrow.circlepath', android: 'history' },
  close: { ios: 'xmark', android: 'close' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  shipping: { ios: 'shippingbox', android: 'local_shipping' },
  card: { ios: 'creditcard', android: 'credit_card' },
  tag: { ios: 'tag', android: 'sell' },
  offline: { ios: 'wifi.exclamationmark', android: 'wifi_off' },
  gavel: { ios: 'hammer', android: 'gavel' },
} satisfies Record<string, IconName>;

export function Icon({
  name,
  size = 20,
  color = colors.secondaryLabel,
  style,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  return <SymbolView name={name} size={size} tintColor={color} resizeMode="scaleAspectFit" style={style} />;
}
