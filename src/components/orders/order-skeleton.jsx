import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

function Bar({ width, height = 12, style }) {
  return <View style={[styles.bar, { width, height }, style]} />;
}

function OrderRowSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Bar width={116} height={14} />
        <Bar width={68} height={16} />
      </View>
      <Bar width={148} height={10} style={styles.gap} />
      <Bar width="82%" height={12} style={styles.gap} />
      <View style={styles.bottomRow}>
        <Bar width={128} height={11} />
        <Bar width={80} height={15} />
      </View>
    </View>
  );
}

/**
 * Static placeholder for the Orders screen while page 1 first loads.
 * Header bars mirror the real screen title so nothing jumps when data lands.
 */
export function OrderSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading orders" style={styles.container}>
      <View style={styles.headerBlock}>
        <Bar width={92} height={28} />
        <Bar width={184} height={14} />
      </View>
      <Bar width="100%" height={1} style={styles.rule} />
      <OrderRowSkeleton />
      <OrderRowSkeleton />
      <OrderRowSkeleton />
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
    gap: 8,
    paddingTop: 8,
    paddingBottom: 16,
  },
  rule: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    padding: 14,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  gap: {
    marginTop: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
  },
});
