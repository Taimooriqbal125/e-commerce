import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { OrderSummary } from '@/components/cart/order-summary';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { formatMoney, formatOrderDate } from '@/features/orders/order-format';
import { selectOrderById } from '@/features/orders/order-slice';
import { useOrders } from '@/hooks/use-orders';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons color={Brand.primary} name={icon} size={17} style={styles.infoIcon} />
      <View style={styles.infoText}>
        <Text maxFontSizeMultiplier={1.4} style={styles.infoLabel}>
          {label}
        </Text>
        <Text maxFontSizeMultiplier={1.5} style={styles.infoValue}>
          {value || '—'}
        </Text>
      </View>
    </View>
  );
}

/**
 * Reads the order from the list already fetched into Redux — no single-order
 * endpoint exists yet, so an id that is not in the recent history falls back
 * to a notice with a retry.
 */
export default function OrderDetailScreen() {
  const params = useLocalSearchParams();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();

  const order = useSelector(selectOrderById(rawId));
  const { isInitialLoading, isRefreshing, requestOrders } = useOrders();

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/customer/orders');
  }, []);

  const handleRetry = useCallback(() => {
    requestOrders();
  }, [requestOrders]);

  const items = order?.items ?? [];
  const paymentFooter = order?.paymentMethod === 'cod' ? 'Cash will be collected on delivery.' : null;

  const topBar = useMemo(
    () => (
      <View style={styles.topBar}>
        <TouchableOpacity
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={8}
          onPress={handleBack}
          style={styles.backButton}>
          <Ionicons color={Brand.text} name="chevron-back" size={22} />
        </TouchableOpacity>
      </View>
    ),
    [handleBack]
  );

  if (!order) {
    const isBusy = isInitialLoading || isRefreshing;

    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
          showsVerticalScrollIndicator={false}>
          <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
            {topBar}

            {isBusy ? (
              <View style={styles.busyBlock}>
                <ActivityIndicator color={Brand.primary} size="large" />
              </View>
            ) : (
              <View style={styles.missingBlock}>
                <Ionicons color={Brand.textMuted} name="receipt-outline" size={32} />
                <Text maxFontSizeMultiplier={1.3} style={styles.missingTitle}>
                  Order not found
                </Text>
                <Text maxFontSizeMultiplier={1.5} style={styles.missingText}>
                  This order isn&apos;t in your recent history. Try reloading your orders, or go
                  back to the list.
                </Text>
                <TouchableOpacity
                  accessibilityLabel="Reload orders"
                  accessibilityRole="button"
                  onPress={handleRetry}
                  style={styles.retryButton}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.retryButtonText}>
                    Try again
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={handleBack}
                  style={styles.linkButton}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.linkButtonText}>
                    Back to orders
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
          {topBar}

          <View style={styles.headerBlock}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowRule} />
              <Text maxFontSizeMultiplier={1.3} style={styles.eyebrowText}>
                ORDER
              </Text>
            </View>

            <View style={styles.titleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
                Order #{order.id}
              </Text>
              <OrderStatusBadge status={order.status} />
            </View>

            <Text maxFontSizeMultiplier={1.4} style={styles.date}>
              {formatOrderDate(order.createdAt)}
            </Text>
          </View>

          <View style={styles.section}>
            <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
              Items
            </Text>
            {items.length === 0 ? (
              <Text maxFontSizeMultiplier={1.5} style={styles.sectionEmpty}>
                No item details for this order.
              </Text>
            ) : (
              items.map((item) => (
                <View key={`${item.menuItemId}-${item.name}`} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.itemName}>
                      {item.name || `Item #${item.menuItemId}`}
                    </Text>
                    {item.unitPrice > 0 ? (
                      <Text maxFontSizeMultiplier={1.4} style={styles.itemUnitPrice}>
                        {formatMoney(item.unitPrice)} each
                      </Text>
                    ) : null}
                    {item.addOns?.length ? (
                      <Text maxFontSizeMultiplier={1.4} style={styles.itemAddOns}>
                        {item.addOns.map((addOn) => addOn.name).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                  <Text maxFontSizeMultiplier={1.3} style={styles.itemQuantity}>
                    ×{item.quantity}
                  </Text>
                  <Text maxFontSizeMultiplier={1.3} style={styles.itemTotal}>
                    {formatMoney(item.total)}
                  </Text>
                </View>
              ))
            )}
          </View>

          <OrderSummary
            deliveryCharge={order.deliveryCharge}
            footerText={paymentFooter}
            paymentMethod={order.paymentMethod}
            subtotal={order.subtotal}
            total={order.total}
          />

          <View style={styles.section}>
            <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
              Delivery
            </Text>
            <InfoRow icon="location-outline" label="Delivery Address" value={order.deliveryAddress} />
            {order.deliveryNotes ? (
              <InfoRow
                icon="chatbox-ellipses-outline"
                label="Delivery Notes"
                value={order.deliveryNotes}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 12,
    paddingBottom: 32,
  },
  shell: {
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.surface,
  },
  headerBlock: {
    marginBottom: 18,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  eyebrowRule: {
    width: 20,
    height: 2,
    backgroundColor: Brand.primary,
    marginRight: 8,
  },
  eyebrowText: {
    fontFamily: AppFonts.semibold,
    fontSize: 11,
    color: Brand.primary,
    letterSpacing: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  title: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 22,
    lineHeight: 28,
    color: Brand.text,
  },
  date: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
  },
  section: {
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 16,
    marginTop: 16,
  },
  sectionTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
    marginBottom: 6,
  },
  sectionEmpty: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textMuted,
    paddingVertical: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.text,
  },
  itemUnitPrice: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: Brand.textMuted,
    marginTop: 2,
  },
  itemAddOns: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: Brand.textSecondary,
    marginTop: 2,
  },
  itemQuantity: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
    minWidth: 32,
    textAlign: 'right',
  },
  itemTotal: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.text,
    minWidth: 74,
    textAlign: 'right',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.textMuted,
    marginBottom: 2,
  },
  infoValue: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.text,
  },
  busyBlock: {
    paddingTop: 40,
    minHeight: 240,
    justifyContent: 'flex-start',
  },
  missingBlock: {
    alignItems: 'flex-start',
    paddingTop: 48,
    paddingBottom: 40,
  },
  missingTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
    marginTop: 14,
    marginBottom: 6,
  },
  missingText: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
    maxWidth: 320,
    marginBottom: 20,
  },
  retryButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  retryButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.surface,
  },
  linkButton: {
    minHeight: 40,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
});
