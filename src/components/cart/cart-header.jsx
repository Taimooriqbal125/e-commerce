import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function CartHeader({ itemCount = 0 }) {
  return (
    <View style={styles.container}>
      <View style={styles.copy}>
        <Text maxFontSizeMultiplier={1.3} style={styles.label}>
          YOUR ORDER
        </Text>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
          My Cart
        </Text>
      </View>
      <Text maxFontSizeMultiplier={1.3} style={styles.count}>
        {itemCount} {itemCount === 1 ? 'item' : 'items'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  copy: {
    gap: 4,
  },
  label: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    color: Brand.textMuted,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    lineHeight: 26,
    color: Brand.text,
  },
  count: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textSecondary,
    paddingBottom: 2,
  },
});
