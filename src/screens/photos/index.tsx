import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, icons } from '@/components/icon';
import { ZoomableImage } from '@/components/zoomable-image';
import { kbid } from '@/kbid';

/** Full-screen, swipeable, zoomable photos for one lot. */
export function PhotosScreen({ url, initialIndex }: { url: string; initialIndex: number }) {
  // Usually already cached from the lot screen.
  const query = useQuery({ queryKey: ['lot', url], queryFn: ({ signal }) => kbid.lot(url, signal) });
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const images = query.data?.images ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <StatusBar style="light" />
      {images.length > 0 ? (
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(initialIndex, images.length - 1)}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(img) => img.full}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => <ZoomableImage url={item.full} width={width} height={height} onZoomChange={setZoomed} />}
        />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {query.isError ? (
            <Text style={{ color: '#ffffff' }}>Couldn’t load photos.</Text>
          ) : (
            <ActivityIndicator color="#ffffff" />
          )}
        </View>
      )}

      <View
        style={{
          position: 'absolute',
          top: insets.top + 8,
          left: 16,
          right: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.18)',
          }}
        >
          <Icon name={icons.close} size={18} color="#ffffff" />
        </Pressable>
        {images.length > 1 ? (
          <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
            {index + 1} / {images.length}
          </Text>
        ) : null}
        <View style={{ width: 40 }} />
      </View>
    </View>
  );
}
