// Branded loading screen shown on every launch, on top of the app.
// It picks up exactly where the native splash leaves off (same background, same logo,
// same size and position), runs for at least `minDuration` ms, then fades away to
// reveal whatever screen is underneath (onboarding on a first visit).
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { C, Logo } from './ui';
import { useAnimValue } from './useAnimValue';

const native = Platform.OS !== 'web';
const FADE_MS = 600;

export function LoadingScreen({ ready, minDuration, onFinish }: { ready: boolean; minDuration: number; onFinish: () => void }) {
  const startedAt = useRef(0);
  const overlay = useAnimValue(1);
  const logoIn = useAnimValue(0);
  const progress = useAnimValue(0);

  // Intro: hand over from the native splash, then ease the logo and progress bar in.
  useEffect(() => {
    startedAt.current = Date.now();
    SplashScreen.hide();
    Animated.parallel([
      Animated.timing(logoIn, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.timing(progress, { toValue: 0.9, duration: 2700, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ]).start();
  }, [logoIn, progress]);

  // Outro: once the app is ready and the minimum time has passed, finish the bar and fade out.
  useEffect(() => {
    if (!ready) return;
    const elapsed = startedAt.current ? Date.now() - startedAt.current : 0;
    const wait = Math.max(0, minDuration - elapsed - 250);
    const t = setTimeout(() => {
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: native }),
        Animated.timing(overlay, { toValue: 0, duration: FADE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      ]).start(({ finished }) => finished && onFinish());
    }, wait);
    return () => clearTimeout(t);
  }, [ready, minDuration, overlay, progress, onFinish]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: overlay }]} accessibilityLabel="Loading FYT">
      <Animated.View
        style={{
          opacity: logoIn.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
          transform: [{ scale: logoIn.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }],
        }}
      >
        <Logo width={200} tagline />
      </Animated.View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, { transform: [{ scaleX: progress }] }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  track: { position: 'absolute', bottom: '22%', width: 120, height: 3, borderRadius: 2, backgroundColor: C.card2, overflow: 'hidden' },
  fill: { flex: 1, backgroundColor: C.accent, borderRadius: 2, transformOrigin: 'left' },
});
