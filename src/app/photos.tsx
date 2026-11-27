import { useLocalSearchParams } from 'expo-router';

import { PhotosScreen } from '@/screens/photos';

/** Full-screen photo viewer for a lot. */
export default function PhotosRoute() {
  const { url, index } = useLocalSearchParams<{ url: string; index?: string }>();
  return <PhotosScreen url={url} initialIndex={Number(index ?? 0)} />;
}
