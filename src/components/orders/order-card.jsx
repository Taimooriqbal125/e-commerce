import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import {
  formatMoney,
  formatOrderDate,
  formatPaymentMethod,
} from '@/features/orders/order-format';
import { getOrderStatusMeta } from '@/features/orders/order-status';

/**
 * One row of the order history. Flat bordered card — same weight as
 * FoodCard/ProfileDetailCard: no shadow, no gradient, pressed = slight opacity.
 */
export function OrderCard({ order, onPress }) {
  const items = order.items ?? [];
  const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const summary = items
    .map((item) => {
      if (!item.name) return '';
      const addOns = Array.isArray(item.addOns) ? item.addOns.map((addOn) => addOn.name).filter(Boolean) : [];
      return `${item.name} ×${item.quantity}${addOns.length ? ` (${addOns.join(', ')})` : ''}`;
    })
    .filter(Boolean)
    .join(' · ');
  const statusLabel = getOrderStatusMeta(order.status).label;

  return (
    <Pressable
      accessibilityLabel={`Order ${order.id}, ${statusLabel}, ${formatMoney(order.total)}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <Text maxFontSizeMultiplier={1.3} style={styles.orderId}>
          Order #{order.id}
        </Text>
        <OrderStatusBadge status={order.status} />
      </View>

      <Text maxFontSizeMultiplier={1.4} style={styles.date}>
        {formatOrderDate(order.createdAt)}
      </Text>

      {summary ? (
        <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.summary}>
          {summary}
        </Text>
      ) : null}

      <View style={styles.bottomRow}>
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.meta}>
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · {formatPaymentMethod(order.paymentMethod)}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.total}>
          {formatMoney(order.total)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    padding: 14,
    marginBottom: 10,
  },
  pressed: {
    opacity: 0.96,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  orderId: {
    flex: 1,
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.text,
  },
  date: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.textMuted,
    marginBottom: 8,
  },
  summary: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
    marginBottom: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 10,
  },
  meta: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.textSecondary,
  },
  total: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.primary,
    textAlign: 'right',
  },
});
