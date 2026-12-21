import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';

import { Brand } from '@/constants/brand';

export function Skeleton({ style, accessibilityLabel = 'Loading' }) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let mounted = true;
    let animation;
    const updateMotion = (reduceMotion) => {
      animation?.stop();
      opacity.setValue(1);
      if (reduceMotion || !mounted) return;
      animation = Animated.loop(Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true, isInteraction: false }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true, isInteraction: false }),
      ]));
      animation.start();
    };
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', updateMotion);
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) updateMotion(enabled);
    }).catch(() => {});
    return () => {
      mounted = false;
      subscription.remove();
      animation?.stop();
    };
  }, [opacity]);

  return <Animated.View accessible accessibilityLabel={accessibilityLabel} accessibilityState={{ busy: true }} style={[styles.bar, style, { opacity }]} />;
}

const styles = StyleSheet.create({
  bar: { backgroundColor: Brand.borderSoft, borderRadius: 4 },
});
