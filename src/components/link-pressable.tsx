import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';

/**
 * Pressable for use under `<Link asChild>`. Link's slot only forwards a static `style`, so the
 * pressed state is tracked here: a dim on iOS, a ripple on Android.
 */
export function LinkPressable({ style, onPressIn, onPressOut, ...rest }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      android_ripple={{ color: colors.separator as string, foreground: true }}
      style={[style, pressed && process.env.EXPO_OS === 'ios' ? { opacity: 0.75 } : null]}
    />
  );
}
