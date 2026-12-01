import { useState } from 'react';
import { Animated } from 'react-native';

/** Stable Animated.Value (react-native-web has no `useAnimatedValue`). */
export function useAnimValue(initial: number) {
  return useState(() => new Animated.Value(initial))[0];
}
