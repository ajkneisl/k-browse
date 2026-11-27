import { Image } from 'expo-image';
import { useState } from 'react';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

/** A photo that pinches and double-taps to zoom, and pans while zoomed. */
export function ZoomableImage({
  url,
  width,
  height,
  onZoomChange,
}: {
  url: string;
  width: number;
  height: number;
  onZoomChange?: (zoomed: boolean) => void;
}) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);

  const report = (value: boolean) => {
    setZoomed(value);
    onZoomChange?.(value);
  };

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      scale.value = Math.min(MAX_SCALE, Math.max(1, savedScale.value * e.scale));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value < 1.05) {
        scale.value = withTiming(1);
        x.value = withTiming(0);
        y.value = withTiming(0);
        savedX.value = 0;
        savedY.value = 0;
        savedScale.value = 1;
      } else {
        savedScale.value = scale.value;
      }
      scheduleOnRN(report, savedScale.value > 1);
    },
  });

  // Only pans while zoomed, so the pager underneath can swipe between photos otherwise.
  const pan = usePanGesture({
    enabled: zoomed,
    onUpdate: (e) => {
      'worklet';
      const maxX = (width * (scale.value - 1)) / 2;
      const maxY = (height * (scale.value - 1)) / 2;
      x.value = Math.min(maxX, Math.max(-maxX, savedX.value + e.translationX));
      y.value = Math.min(maxY, Math.max(-maxY, savedY.value + e.translationY));
    },
    onDeactivate: () => {
      'worklet';
      savedX.value = x.value;
      savedY.value = y.value;
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      const zoomIn = savedScale.value <= 1;
      const target = zoomIn ? DOUBLE_TAP_SCALE : 1;
      scale.value = withTiming(target);
      savedScale.value = target;
      x.value = withTiming(0);
      y.value = withTiming(0);
      savedX.value = 0;
      savedY.value = 0;
      scheduleOnRN(report, zoomIn);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height }, animatedStyle]}>
        <Image source={url} contentFit="contain" style={{ flex: 1 }} accessibilityIgnoresInvertColors />
      </Animated.View>
    </GestureDetector>
  );
}
