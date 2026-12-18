import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

const VALUE_BAR_WIDTHS = ['58%', '72%', '45%', '84%'];

/**
 * Static placeholder that follows the real summary/detail card geometry so the
 * switch to live content does not shift the layout. No gradients or animation.
 */
export function ProfileSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading profile details" style={styles.container}>
      <View style={styles.summary}>
        <View style={styles.avatar} />
        <View style={styles.summaryInfo}>
          <View style={[styles.bar, styles.nameBar]} />
          <View style={[styles.bar, styles.emailBar]} />
        </View>
      </View>

      <View style={styles.titleBar} />

      {VALUE_BAR_WIDTHS.map((width, index) => (
        <View
          key={width}
          style={[styles.row, index < VALUE_BAR_WIDTHS.length - 1 && styles.rowBorder]}>
          <View style={styles.icon} />
          <View style={styles.rowInfo}>
            <View style={[styles.bar, styles.labelBar]} />
            <View style={[styles.bar, styles.valueBar, { width }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingBottom: 16,
    marginBottom: 16,
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Brand.borderSoft,
  },
  summaryInfo: {
    flex: 1,
    gap: 8,
  },
  bar: {
    height: 12,
    borderRadius: 4,
    backgroundColor: Brand.borderSoft,
  },
  nameBar: {
    width: '55%',
    height: 18,
  },
  emailBar: {
    width: '38%',
    height: 14,
  },
  titleBar: {
    width: 110,
    height: 16,
    marginBottom: 12,
    borderRadius: 4,
    backgroundColor: Brand.borderSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 11,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  icon: {
    width: 17,
    height: 17,
    marginTop: 2,
    borderRadius: 4,
    backgroundColor: Brand.borderSoft,
  },
  rowInfo: {
    flex: 1,
    gap: 6,
  },
  labelBar: {
    width: 56,
    height: 10,
  },
  valueBar: {
    height: 14,
  },
});
