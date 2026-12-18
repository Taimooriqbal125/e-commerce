import { StyleSheet, Text, View } from 'react-native';

import { AppFonts } from '@/constants/fonts';
import { getOrderStatusMeta } from '@/features/orders/order-status';

/** Small tinted status label shared by the order list and detail screen. */
export function OrderStatusBadge({ status }) {
  const meta = getOrderStatusMeta(status);

  return (
    <View style={[styles.badge, { backgroundColor: meta.background }]}>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={[styles.text, { color: meta.text }]}>
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    flexShrink: 1,
  },
  text: {
    fontFamily: AppFonts.semibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
  },
});
