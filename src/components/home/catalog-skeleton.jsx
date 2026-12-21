import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

function Bar({ width, height = 12, style }) {
  return <View style={[styles.bar, { width, height }, style]} />;
}

function CategoryBars() {
  return (
    <View style={styles.categoryRow}>
      <Bar width={48} height={16} />
      <Bar width={72} height={16} />
      <Bar width={64} height={16} />
    </View>
  );
}

function CardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.cardImage} />
      <View style={styles.cardBody}>
        <Bar width="86%" height={16} />
        <View style={styles.cardFooter}>
          <Bar width="38%" height={14} />
          <Bar width="24%" height={14} />
        </View>
      </View>
    </View>
  );
}

function CardGrid() {
  return (
    <View style={styles.grid}>
      <CardSkeleton />
      <CardSkeleton />
    </View>
  );
}

function DealSkeleton() {
  return (
    <View style={styles.dealCard}>
      <View style={styles.dealImage} />
      <View style={styles.dealBody}>
        <View style={styles.dealTitleRow}>
          <Bar width="60%" height={15} />
          <Bar width="24%" height={15} />
        </View>
        <Bar width="85%" height={11} />
        <Bar width="60%" height={11} />
        <Bar width={58} height={26} style={styles.dealAction} />
      </View>
    </View>
  );
}

/** Placeholder for all Home sections while /catalog is first loading. */
export function HomeSkeleton() {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let mounted = true;
    let animation;
    const updateMotion = (reduceMotion) => {
      animation?.stop();
      opacity.setValue(1);
      if (reduceMotion || !mounted) return;
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true, isInteraction: false }),
          Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true, isInteraction: false }),
        ])
      );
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

  return (
    <Animated.View accessible accessibilityLabel="Loading home and menu" accessibilityState={{ busy: true }} style={[styles.container, { opacity }]}>
      <View style={styles.homeHeader}>
        <View style={styles.headerBlock}>
          <Bar width={76} height={10} />
          <Bar width={132} height={20} />
        </View>
        <Bar width={48} height={14} />
        <Bar width={32} height={32} />
      </View>
      <View style={styles.search}>
        <Bar width={20} height={20} />
        <Bar width="50%" height={14} />
        <Bar width={42} height={14} style={styles.searchAction} />
      </View>
      <View style={styles.promo}>
        <View style={styles.promoText}>
          <Bar width={90} height={10} />
          <Bar width="92%" height={20} />
          <Bar width="70%" height={12} />
          <Bar width={80} height={14} />
        </View>
        <View style={styles.promoImage} />
      </View>
      <Bar width={160} height={20} />
      <CategoryBars />
      <Bar width={60} height={20} style={styles.sectionBar} />
      <View style={styles.dealsRow}>
        <DealSkeleton />
        <DealSkeleton />
      </View>
      <Bar width={144} height={20} style={styles.sectionBar} />
      <CardGrid />
    </Animated.View>
  );
}

/** Static placeholder for the Explore screen while /catalog is first loading. */
export function ExploreSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading menu" style={styles.container}>
      <View style={styles.headerBlock}>
        <Bar width={140} height={28} />
        <Bar width={196} height={14} />
      </View>
      <Bar width="100%" height={1} style={styles.rule} />
      <CategoryBars />
      <Bar width={168} height={18} style={styles.sectionBar} />
      <CardGrid />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  bar: {
    borderRadius: 4,
    backgroundColor: Brand.borderSoft,
  },
  headerBlock: {
    gap: 6,
    paddingTop: 8,
    paddingBottom: 16,
  },
  homeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  search: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
    marginBottom: 20,
  },
  searchAction: {
    marginLeft: 'auto',
  },
  rule: {
    marginBottom: 20,
  },
  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingVertical: 16,
    marginBottom: 20,
    gap: 14,
  },
  promoText: {
    flex: 1,
    gap: 8,
  },
  promoImage: {
    width: 96,
    height: 96,
    borderRadius: 8,
    backgroundColor: Brand.borderSoft,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 20,
    paddingVertical: 10,
  },
  sectionBar: {
    marginBottom: 12,
  },
  dealsRow: {
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 20,
    gap: 12,
  },
  dealCard: {
    width: 252,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  dealImage: {
    height: 96,
    backgroundColor: Brand.borderSoft,
  },
  dealBody: {
    padding: 10,
    gap: 7,
  },
  dealTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dealAction: {
    alignSelf: 'flex-end',
    borderRadius: 999,
    marginTop: 3,
  },
  grid: {
    flexDirection: 'row',
  },
  card: {
    flex: 1,
    margin: 8,
    backgroundColor: Brand.surface,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.borderSoft,
  },
  cardImage: {
    height: 140,
    width: '100%',
    backgroundColor: Brand.borderSoft,
  },
  cardBody: {
    padding: 12,
    gap: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
