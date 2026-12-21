import { StyleSheet, Text, View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { formatMoney, formatPaymentMethod } from '@/features/orders/order-format';

function SummaryRow({ label, value, valueStyle, labelStyle, isLoading }) {
  return (
    <View style={styles.row}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.label, labelStyle]}>
        {label}
      </Text>
      {isLoading ? (
        <Skeleton accessibilityLabel={`Loading ${label}`} style={styles.valueSkeleton} />
      ) : (
        <Text maxFontSizeMultiplier={1.3} style={[styles.value, valueStyle]}>
          {value}
        </Text>
      )}
    </View>
  );
}

/**
 * Totals block shared by cart and checkout.
 *
 * Values come straight from the quote endpoint, so they are passed as raw
 * numbers and formatted here — no screen-level totals math.
 */
export function OrderSummary({
  subtotal,
  deliveryCharge,
  discount,
  total,
  paymentMethod,
  isLoading = false,
  footerText,
}) {
  const placeholder = '—';

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text maxFontSizeMultiplier={1.3} style={styles.title}>
          Order Summary
        </Text>
      </View>

      <SummaryRow
        isLoading={isLoading}
        label="Subtotal"
        value={subtotal == null ? placeholder : formatMoney(subtotal)}
      />
      <SummaryRow
        isLoading={isLoading}
        label="Delivery Fee"
        value={deliveryCharge == null ? placeholder : formatMoney(deliveryCharge)}
      />
      <SummaryRow
        isLoading={isLoading}
        label="Payment Method"
        value={formatPaymentMethod(paymentMethod)}
        valueStyle={styles.paymentValue}
      />
      {discount != null ? (
        <SummaryRow
          label="Discount"
          value={formatMoney(discount)}
          valueStyle={styles.discountValue}
        />
      ) : null}

      <View style={styles.divider} />

      <SummaryRow
        isLoading={isLoading}
        label="Total"
        labelStyle={styles.totalLabel}
        value={total == null ? placeholder : formatMoney(total)}
        valueStyle={styles.totalValue}
      />

      {footerText ? (
        <Text maxFontSizeMultiplier={1.5} style={styles.footerText}>
          {footerText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 16,
    marginTop: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  title: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 12,
  },
  label: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
    flex: 1,
  },
  valueSkeleton: { width: 72, height: 16 },
  value: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.text,
    textAlign: 'right',
  },
  paymentValue: {
    fontFamily: AppFonts.semibold,
  },
  discountValue: {
    color: Brand.primary,
  },
  divider: {
    height: 1,
    backgroundColor: Brand.borderSoft,
    marginVertical: 10,
  },
  totalLabel: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
  },
  totalValue: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.primary,
  },
  footerText: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: Brand.textMuted,
    marginTop: 2,
  },
});
