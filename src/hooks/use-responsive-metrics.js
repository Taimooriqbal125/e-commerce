import { useWindowDimensions } from 'react-native';

const COMPACT_HEIGHT = 700;
const SMALL_WIDTH = 360;
const MAX_CONTENT_WIDTH = 520;

/**
 * Shared breakpoints for phone/tablet layouts.
 *
 * `isCompact` targets short screens (small Android phones, iPhone SE) where
 * vertical space is scarce. `isSmall` targets narrow screens where horizontal
 * padding should shrink.
 */
export function useResponsiveMetrics() {
  const { width, height, fontScale } = useWindowDimensions();

  return {
    width,
    height,
    fontScale,
    isCompact: height < COMPACT_HEIGHT,
    isSmall: width < SMALL_WIDTH,
    contentPadding: width < SMALL_WIDTH ? 16 : 24,
    maxContentWidth: MAX_CONTENT_WIDTH,
  };
}
