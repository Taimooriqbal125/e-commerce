import { StyleSheet, View } from 'react-native';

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

/** Static placeholder for the Home screen while /catalog is first loading. */
export function HomeSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading menu" style={styles.container}>
      <View style={styles.headerBlock}>
        <Bar width={76} height={10} />
        <Bar width={132} height={20} />
      </View>
      <Bar width="100%" height={1} style={styles.rule} />
      <View style={styles.promo}>
        <View style={styles.promoText}>
          <Bar width={90} height={10} />
          <Bar width="92%" height={20} />
          <Bar width="70%" height={12} />
        </View>
        <View style={styles.promoImage} />
      </View>
      <CategoryBars />
      <Bar width={144} height={20} style={styles.sectionBar} />
      <CardGrid />
    </View>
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
