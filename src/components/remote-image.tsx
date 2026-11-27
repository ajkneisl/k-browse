import { Image, type ImageContentFit } from 'expo-image';
import { useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Icon, icons } from '@/components/icon';
import { colors } from '@/theme/colors';

/** A cached remote photo with a neutral placeholder while loading or when missing. */
export function RemoteImage({
  url,
  style,
  contentFit = 'cover',
  recyclingKey,
}: {
  url?: string;
  style?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
  recyclingKey?: string;
}) {
  const [failed, setFailed] = useState<string | undefined>();
  const showIcon = !url || failed === url;
  return (
    <View style={[{ backgroundColor: colors.fill, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {showIcon ? (
        <Icon name={url ? icons.photoError : icons.photo} color={colors.tertiaryLabel} />
      ) : (
        <Image
          source={url}
          recyclingKey={recyclingKey ?? url}
          contentFit={contentFit}
          transition={150}
          onError={() => setFailed(url)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}
    </View>
  );
}
