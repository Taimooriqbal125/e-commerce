import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

function Bar({ width, height = 12, style }) {
  return <View style={[styles.bar, { width, height }, style]} />;
}

/** Static loading placeholder shaped like the product detail content. */
export function ProductDetailSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading product details" style={styles.container}>
      <View style={styles.hero} />

      <View style={styles.productHeading}>
        <View style={styles.titleBlock}>
          <Bar width="76%" height={24} />
          <Bar width="100%" height={12} style={styles.descriptionLine} />
          <Bar width="82%" height={12} />
        </View>
        <Bar width={66} height={20} />
      </View>

      <View style={styles.extrasCard}>
        <View style={styles.extrasHeading}>
          <Bar width={92} height={15} />
          <Bar width={58} height={12} />
        </View>
        <View style={styles.optionRow}>
          <Bar width={84} height={13} />
          <Bar width={62} height={13} />
        </View>
        <View style={[styles.optionRow, styles.lastOption]}>
          <Bar width={112} height={13} />
          <Bar width={62} height={13} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 18,
  },
  bar: {
    borderRadius: 4,
    backgroundColor: Brand.borderSoft,
  },
  hero: {
    width: '100%',
    height: 270,
    borderRadius: 18,
    backgroundColor: Brand.borderSoft,
  },
  productHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 8,
  },
  descriptionLine: {
    marginTop: 2,
  },
  extrasCard: {
    paddingHorizontal: 16,
    paddingTop: 16,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  extrasHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  optionRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  lastOption: {
    borderBottomWidth: 0,
  },
});
