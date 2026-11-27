import { Link } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { RemoteImage } from '@/components/remote-image';
import type { LotImage } from '@/kbid';
import { colors } from '@/theme/colors';

/** Swipeable 4:3 photo strip. Tapping a photo opens the full-screen viewer. */
export function Gallery({ images, lotURL }: { images: LotImage[]; lotURL: string }) {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const height = Math.round((width * 3) / 4);

  if (images.length === 0) return <RemoteImage style={{ width, height }} />;

  return (
    <View>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(img) => img.full}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index }) => (
          <Link href={{ pathname: '/photos', params: { url: lotURL, index: String(index) } }} asChild>
            <Pressable accessibilityLabel={`Photo ${index + 1} of ${images.length}`}>
              <RemoteImage url={item.full} style={{ width, height }} />
            </Pressable>
          </Link>
        )}
      />
      {images.length > 1 ? (
        <View
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: 'rgba(0,0,0,0.55)',
          }}
        >
          <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
            {page + 1} / {images.length}
          </Text>
        </View>
      ) : null}
      <View style={{ height: 1, backgroundColor: colors.separator }} />
    </View>
  );
}
