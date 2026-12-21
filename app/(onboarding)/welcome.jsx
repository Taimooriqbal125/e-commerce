import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnboardingIllustration } from '@/components/onboarding/onboarding-illustration';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { useAppBootstrap } from '@/features/app/app-bootstrap';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

const ONBOARDING_DATA = [
  {
    id: 'discover',
    eyebrow: 'MADE FOR YOUR CRAVINGS',
    title: "Discover food\nyou'll love.",
    description: "Find the dishes you're in the mood for, from local favorites to something new.",
  },
  {
    id: 'delivery',
    eyebrow: 'FRESH TO YOUR DOOR',
    title: 'Good food,\non its way.',
    description: 'Order in a few taps and follow your meal all the way to your doorstep.',
  },
  {
    id: 'offers',
    eyebrow: 'A LITTLE EXTRA',
    title: 'More flavor.\nBetter value.',
    description: 'Find app-only deals and make your next meal even more rewarding.',
  },
];

function BrandMark() {
  return (
    <View style={styles.brandMark}>
      <View style={styles.brandLogoWrap}>
        <Image
          accessibilityLabel="Jazzy Bites logo"
          contentFit="contain"
          source={require('@/assets/images/jazzybites.png')}
          style={styles.brandLogo}
        />
      </View>
      <View style={styles.brandCopy}>
        <Text maxFontSizeMultiplier={1.2} style={styles.brandName}>Discover Dining</Text>
        <Text maxFontSizeMultiplier={1.2} style={styles.brandTagline}>GOOD FOOD, GOOD MOOD</Text>
      </View>
    </View>
  );
}

function ProgressIndicator({ currentIndex, total }) {
  return (
    <View accessibilityLabel={`Slide ${currentIndex + 1} of ${total}`} accessible style={styles.progressWrap}>
      <View style={styles.progressTrack}>
        {Array.from({ length: total }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.progressSegment,
              index === currentIndex && styles.progressSegmentActive,
            ]}
          />
        ))}
      </View>
      <Text maxFontSizeMultiplier={1.2} style={styles.slideCount}>
        0{currentIndex + 1}<Text style={styles.slideCountMuted}> / 0{total}</Text>
      </Text>
    </View>
  );
}

function NextButton({ isLast, isFinishing, onPress }) {
  return (
    <TouchableOpacity
      accessibilityLabel={isLast ? 'Get started' : 'Continue to next slide'}
      accessibilityRole="button"
      accessibilityState={{ busy: isFinishing, disabled: isFinishing }}
      activeOpacity={0.86}
      disabled={isFinishing}
      onPress={onPress}
      style={[styles.nextButton, isFinishing && styles.disabledButton]}>
      {isFinishing ? (
        <ActivityIndicator color={Brand.surface} />
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.2} style={styles.nextButtonText}>
            {isLast ? 'Get Started' : 'Continue'}
          </Text>
          <View style={styles.buttonIconWrap}>
            <Ionicons color={Brand.primary} name={isLast ? 'arrow-up' : 'arrow-forward'} size={18} />
          </View>
        </>
      )}
    </TouchableOpacity>
  );
}

export default function WelcomeScreen() {
  const { completeOnboarding } = useAppBootstrap();
  const { width, height, isCompact, contentPadding, maxContentWidth } = useResponsiveMetrics();
  const listRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const [pagerWidth, setPagerWidth] = useState(width);
  const isLastSlide = currentIndex === ONBOARDING_DATA.length - 1;
  const contentWidth = Math.min(pagerWidth - contentPadding * 2, maxContentWidth);
  const illustrationHeight = Math.max(218, Math.min(isCompact ? 252 : 310, height * 0.37));

  const finishOnboarding = async () => {
    if (isFinishing) return;
    setIsFinishing(true);
    try {
      await completeOnboarding();
    } finally {
      router.replace('/login');
    }
  };

  const goToIndex = (index) => {
    const nextIndex = Math.max(0, Math.min(index, ONBOARDING_DATA.length - 1));
    setCurrentIndex(nextIndex);
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  };

  const handleNext = () => {
    if (isLastSlide) {
      finishOnboarding();
      return;
    }
    goToIndex(currentIndex + 1);
  };

  const handleScroll = (event) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / pagerWidth);
    const clamped = Math.max(0, Math.min(nextIndex, ONBOARDING_DATA.length - 1));
    setCurrentIndex((previous) => (previous === clamped ? previous : clamped));
  };

  const handleScrollToIndexFailed = (info) => {
    listRef.current?.scrollToOffset({ offset: info.index * pagerWidth, animated: true });
    setCurrentIndex(info.index);
  };

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <View style={[styles.topBar, { paddingHorizontal: contentPadding }]}>
          <BrandMark />
          <TouchableOpacity
            accessibilityLabel="Skip onboarding"
            accessibilityRole="button"
            disabled={isFinishing}
            hitSlop={10}
            onPress={finishOnboarding}
            style={styles.skipButton}>
            <Text maxFontSizeMultiplier={1.2} style={styles.skipText}>Skip</Text>
            <Ionicons color={Brand.textSecondary} name="chevron-forward" size={14} />
          </TouchableOpacity>
        </View>

        <View style={styles.mainContainer}>
          <FlatList
            ref={listRef}
            bounces={false}
            data={ONBOARDING_DATA}
            decelerationRate="fast"
            getItemLayout={(_, index) => ({ length: pagerWidth, offset: pagerWidth * index, index })}
            horizontal
            keyExtractor={(item) => item.id}
            onLayout={(event) => setPagerWidth(event.nativeEvent.layout.width)}
            onMomentumScrollEnd={handleScroll}
            onScroll={handleScroll}
            onScrollToIndexFailed={handleScrollToIndexFailed}
            pagingEnabled
            renderItem={({ item, index }) => (
              <View style={[styles.slide, { width: pagerWidth, paddingHorizontal: contentPadding }]}>
                <View style={[styles.illustrationCard, { width: contentWidth, height: illustrationHeight }]}>
                  <View style={styles.illustrationTopLabel}>
                    <View style={styles.liveDot} />
                    <Text maxFontSizeMultiplier={1.1} style={styles.illustrationTopLabelText}>
                      {item.eyebrow}
                    </Text>
                  </View>
                  <OnboardingIllustration variant={index} />
                </View>

                <View style={[styles.copyBlock, { width: contentWidth }]}>
                  <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.slideTitle}>
                    {item.title}
                  </Text>
                  <Text maxFontSizeMultiplier={1.4} style={styles.slideDescription}>
                    {item.description}
                  </Text>
                </View>
              </View>
            )}
            scrollEnabled={!isFinishing}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            snapToInterval={pagerWidth}
            style={styles.pager}
          />

          <View style={[styles.bottomArea, { paddingHorizontal: contentPadding }]}>
            <ProgressIndicator currentIndex={currentIndex} total={ONBOARDING_DATA.length} />
            <NextButton isFinishing={isFinishing} isLast={isLastSlide} onPress={handleNext} />
            <Text maxFontSizeMultiplier={1.2} style={styles.footerNote}>
              {isLastSlide ? 'Your next favorite meal is one tap away' : 'Swipe to explore'}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  topBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  brandMark: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandCopy: {
    flexShrink: 1,
    minWidth: 0,
  },
  brandLogo: {
    width: 36,
    height: 36,
  },
  brandLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.text,
  },
  brandTagline: {
    fontFamily: AppFonts.semibold,
    fontSize: 8,
    lineHeight: 12,
    letterSpacing: 1.15,
    color: Brand.textMuted,
  },
  skipButton: {
    minHeight: 44,
    minWidth: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    paddingHorizontal: 8,
    flexShrink: 0,
  },
  skipText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textSecondary,
    flexShrink: 0,
  },
  mainContainer: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 12,
  },
  illustrationCard: {
    alignSelf: 'center',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFAF8',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#F6E8E3',
    overflow: 'hidden',
  },
  illustrationTopLabel: {
    position: 'absolute',
    zIndex: 1,
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E7E3',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.primary,
  },
  illustrationTopLabelText: {
    fontFamily: AppFonts.semibold,
    fontSize: 8,
    letterSpacing: 0.65,
    color: Brand.textSecondary,
  },
  copyBlock: {
    marginTop: 22,
    alignSelf: 'center',
  },
  slideTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 31,
    lineHeight: 39,
    letterSpacing: -0.8,
    color: Brand.text,
    marginBottom: 9,
  },
  slideDescription: {
    maxWidth: 430,
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: Brand.textSecondary,
  },
  bottomArea: {
    width: '100%',
    paddingTop: 8,
    paddingBottom: 4,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    width: 26,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#E9E9E9',
  },
  progressSegmentActive: {
    width: 38,
    backgroundColor: Brand.primary,
  },
  slideCount: {
    fontFamily: AppFonts.semibold,
    fontSize: 11,
    color: Brand.text,
  },
  slideCountMuted: {
    fontFamily: AppFonts.medium,
    color: Brand.textMuted,
  },
  nextButton: {
    width: '100%',
    minHeight: 58,
    paddingHorizontal: 20,
    borderRadius: 17,
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  disabledButton: {
    opacity: 0.7,
  },
  nextButtonText: {
    flex: 1,
    textAlign: 'center',
    marginLeft: 34,
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.surface,
  },
  buttonIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: Brand.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerNote: {
    marginTop: 11,
    textAlign: 'center',
    fontFamily: AppFonts.medium,
    fontSize: 10,
    lineHeight: 15,
    color: Brand.textMuted,
  },
});
