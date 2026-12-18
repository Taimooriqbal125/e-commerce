import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { selectCartCount } from '@/features/cart/cart-slice';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SPRING_CONFIG = {
  damping: 18,
  stiffness: 180,
  mass: 0.9,
};

function TabBarItem({ isFocused, descriptor, iconName, label, tabWidth, onPress, onLongPress, reduceMotion, badgeCount = 0 }) {
  const scale = useSharedValue(1);
  const focusProgress = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focusProgress.set(reduceMotion ? withTiming(isFocused ? 1 : 0, { duration: 180 }) : withSpring(isFocused ? 1 : 0, SPRING_CONFIG));
  }, [focusProgress, isFocused, reduceMotion]);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animatedIconProps = useAnimatedProps(() => ({
    color: interpolateColor(focusProgress.value, [0, 1], [Brand.textMuted, Brand.primary]),
  }));

  const animatedLabelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(focusProgress.value, [0, 1], [Brand.textMuted, Brand.primary]),
    opacity: 0.72 + focusProgress.value * 0.28,
  }));

  const handlePressIn = () => {
    scale.set(reduceMotion ? 1 : withSpring(0.92, { damping: 18, stiffness: 260 }));
  };

  const handlePressOut = () => {
    scale.set(reduceMotion ? 1 : withSpring(1, SPRING_CONFIG));
  };

  return (
    <AnimatedPressable
      accessibilityLabel={descriptor.options.tabBarAccessibilityLabel ?? (badgeCount > 0 ? `${label}, ${badgeCount} items` : label)}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      hitSlop={8}
      onLongPress={onLongPress}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.tabItem, { width: tabWidth }, animatedContainerStyle]}>
      <View style={styles.iconWrap}>
        <AnimatedIcon animatedProps={animatedIconProps} iconName={iconName} size={24} />
        {badgeCount > 0 ? (
          <View style={styles.cartBadge}>
            <Animated.Text maxFontSizeMultiplier={1} style={styles.cartBadgeText}>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Animated.Text>
          </View>
        ) : null}
      </View>
      <Animated.Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.15}
        minimumFontScale={0.85}
        numberOfLines={1}
        style={[styles.label, animatedLabelStyle]}>
        {label}
      </Animated.Text>
    </AnimatedPressable>
  );
}

function AnimatedIcon({ animatedProps, iconName, size }) {
  return <AnimatedMaterialIcon animatedProps={animatedProps} color={Brand.textMuted} name={iconName} size={size} />;
}

const AnimatedMaterialIcon = Animated.createAnimatedComponent(MaterialIcons);

function CustomTabBar({ state, descriptors, emitter, navigateToTab, tabs }) {
  const cartCount = useSelector(selectCartCount);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const tabsByName = useMemo(() => {
    const map = {};
    tabs.forEach((tab) => {
      map[tab.name] = tab;
    });
    return map;
  }, [tabs]);

  const horizontalPadding = 12;
  const barWidth = Math.max(0, windowWidth - horizontalPadding * 2);
  const tabWidth = state.routes.length > 0 ? barWidth / state.routes.length : barWidth;

  const indicatorX = useSharedValue(0);
  const indicatorWidth = Math.max(44, Math.min(tabWidth - 12, 72));
  const indicatorTargetX = (state.index * tabWidth) + (tabWidth - indicatorWidth) / 2;

  useEffect(() => {
    const target = indicatorTargetX;
    indicatorX.set(reduceMotion ? withTiming(target, { duration: 180 }) : withSpring(target, SPRING_CONFIG));
  }, [indicatorTargetX, indicatorX, reduceMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorWidth,
  }));

  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 10);

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <View
        style={[
          styles.bar,
          {
            paddingBottom: bottomPadding,
            paddingHorizontal: horizontalPadding,
          },
        ]}>
        <View style={styles.tabRow}>
          <Animated.View style={[styles.indicator, indicatorStyle]} />
          {state.routes.map((route, index) => {
            const descriptor = descriptors[route.key];
            const tabConfig = tabsByName[route.name] || {};
            const isFocused = state.index === index;
            const label = tabConfig.label || descriptor.options.title || route.name;
            const iconName = tabConfig.icon?.md || 'circle';

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TabBarItem
                key={route.key}
                descriptor={descriptor}
                iconName={iconName}
                isFocused={isFocused}
                label={label}
                badgeCount={route.name === 'cart' ? cartCount : 0}
                onLongPress={onLongPress}
                onPress={onPress}
                reduceMotion={reduceMotion}
                tabWidth={tabWidth}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

/**
 * Shared tab bar for all role (tabs) layouts.
 * Native: custom themed animated bottom tab bar.
 * Web: resolved by `app-tabs.web.jsx`.
 *
 * @param {{ tabs: Array<{ name: string, label: string, href?: string, icon?: { sf?: string, md?: string } }> }} props
 */
export default function AppTabs({ tabs }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={(props) => <CustomTabBar {...props} tabs={tabs} />}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'transparent',
  },
  bar: {
    backgroundColor: Brand.surface,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 14,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 60,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 2,
    height: 52,
    borderRadius: 16,
    backgroundColor: Brand.peach,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 2,
    minHeight: 56,
  },
  iconWrap: {
    position: 'relative',
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#D92D20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Brand.surface,
  },
  cartBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 9,
    lineHeight: 12,
    color: Brand.surface,
  },
  label: {
    fontFamily: AppFonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
});
