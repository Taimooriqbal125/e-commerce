import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { formatMoney, formatPaymentMethod } from '@/features/orders/order-format';

/**
 * Confirmation shown after a successful `POST /orders`.
 *
 * The order object comes from the API (`id`, `total`, `paymentMethod`), so the
 * screen copies it in while the cart is still intact; dismissal is what clears
 * the cart and sends the customer home.
 */
export function OrderSuccessModal({ visible = false, order, onClose }) {
  const orderId = order?.id ?? null;

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible={visible}>
      <View accessibilityViewIsModal style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons color={Brand.primary} name="checkmark" size={34} />
          </View>

          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
            Order placed
          </Text>

          <Text maxFontSizeMultiplier={1.5} style={styles.body}>
            {orderId != null
              ? `Your order #${orderId} has been received and is being prepared.`
              : 'Your order has been received and is being prepared.'}
          </Text>

          {order?.items?.length ? (
            <View style={styles.itemList}>
              {order.items.map((item, index) => (
                <View key={`${item.menuItemId}-${index}`} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.itemName}>
                      {item.name} ×{item.quantity}
                    </Text>
                    {item.addOns?.length ? (
                      <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.itemExtras}>
                        {item.addOns.map((addOn) => addOn.name).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.details}>
            <View style={styles.detailRow}>
              <Text maxFontSizeMultiplier={1.3} style={styles.detailLabel}>
                Total
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={styles.detailValue}>
                {formatMoney(order?.total)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text maxFontSizeMultiplier={1.3} style={styles.detailLabel}>
                Payment Method
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={styles.detailValue}>
                {formatPaymentMethod(order?.paymentMethod)}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityLabel="Back to Home"
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
            <Text maxFontSizeMultiplier={1.3} style={styles.buttonText}>
              Back to Home
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Brand.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Brand.peach,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    lineHeight: 26,
    color: Brand.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  body: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
    textAlign: 'center',
    marginBottom: 18,
  },
  details: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingVertical: 12,
    marginBottom: 20,
    gap: 8,
  },
  itemList: {
    width: '100%',
    maxHeight: 132,
    marginBottom: 14,
    gap: 7,
  },
  itemRow: {
    width: '100%',
  },
  itemInfo: {
    gap: 2,
  },
  itemName: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.text,
  },
  itemExtras: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 15,
    color: Brand.textSecondary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    color: Brand.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.text,
    textAlign: 'right',
  },
  button: {
    width: '100%',
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.surface,
  },
  submittingBox: {
    backgroundColor: Brand.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    paddingHorizontal: 28,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 12,
    maxWidth: 300,
  },
  submittingText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
    textAlign: 'center',
  },
});
