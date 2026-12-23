import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import { PromoCard } from '@/components/auth/promo-card';
import { AddMoreButton } from '@/components/cart/add-more-button';
import { CartHeader } from '@/components/cart/cart-header';
import { CartItemCard } from '@/components/cart/cart-item-card';
import { CheckoutBar } from '@/components/cart/checkout-bar';
import { OrderSummary } from '@/components/cart/order-summary';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import {
  decrementDeal,
  decrementItem,
  incrementDeal,
  incrementItem,
  removeDeal,
  removeItem,
  selectCartCount,
  selectCartDeals,
  selectCartIsEmpty,
  selectCartItems,
} from '@/features/cart/cart-slice';
import { formatMoney } from '@/features/orders/order-format';
import { getCartAddOns } from '@/features/cart/cart-add-ons';
import { useOrderQuote } from '@/hooks/use-order-quote';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

export default function CartScreen() {
  const dispatch = useDispatch();
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();

  const cartItems = useSelector(selectCartItems);
  const cartDeals = useSelector(selectCartDeals);
  const cartCount = useSelector(selectCartCount);
  const cartIsEmpty = useSelector(selectCartIsEmpty);
  const { isQuoteReady, isQuoteFailed, quote, quoteError, retryQuote } =
    useOrderQuote();

  const totals = useMemo(
    () => (isQuoteReady ? quote : null),
    [isQuoteReady, quote]
  );

  const handleIncrease = useCallback((id) => dispatch(incrementItem(id)), [dispatch]);
  const handleDecrease = useCallback((id) => dispatch(decrementItem(id)), [dispatch]);
  const handleDelete = useCallback((id) => dispatch(removeItem(id)), [dispatch]);
  const handleEdit = useCallback((item) => {
    router.push({
      pathname: '/customer/food/[id]',
      params: { id: item.id, cartKey: item.cartKey },
    });
  }, []);

  const handleCheckout = useCallback(() => {
    if (!isQuoteReady) return;
    router.push('/customer/checkout');
  }, [isQuoteReady]);

  const handleDeliveryPress = useCallback(() => {}, []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: contentPadding },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
          <CartHeader itemCount={cartCount} />

          {cartIsEmpty ? (
            <View style={styles.emptyContainer}>
              <Ionicons color={Brand.textMuted} name="basket-outline" size={32} />
              <Text maxFontSizeMultiplier={1.3} style={styles.emptyTitle}>
                Your cart is empty
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.emptySubtitle}>
                Browse the menu to get started.
              </Text>
              <AddMoreButton />
            </View>
          ) : (
            <>
              {cartItems.map((item) => (
                <CartItemCard
                  key={`item-${item.id}`}
                  imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
                  onDelete={() => handleDelete(item.id)}
                  onDecrease={() => handleDecrease(item.id)}
                  onEdit={() => handleEdit(item)}
                  onIncrease={() => handleIncrease(item.id)}
                  price={item.priceLabel}
                  quantity={item.quantity}
                  subtitle={getCartAddOns(item).map((option) => `${option.name || `Add-on ${option.id}`} ×${option.quantity} each`).join(' · ')}
                  title={item.name}
                />
              ))}

              {cartDeals.map((deal) => (
                <CartItemCard
                  key={`deal-${deal.id}`}
                  imageSource={deal.imageUrl ? { uri: deal.imageUrl } : undefined}
                  onDelete={() => dispatch(removeDeal(deal.id))}
                  onDecrease={() => dispatch(decrementDeal(deal.id))}
                  onIncrease={() => dispatch(incrementDeal(deal.id))}
                  price={deal.priceLabel}
                  quantity={deal.quantity}
                  subtitle={deal.items?.map((entry) => `${entry.name} ×${entry.quantity}`).join(' · ')}
                  title={deal.name}
                />
              ))}

              <AddMoreButton />

              <PromoCard
                iconName="bicycle-outline"
                inlineBadge="25-35 MIN"
                onPress={handleDeliveryPress}
                showChevron
                subtitle="Select address at checkout"
                title="Delivery"
              />

              {isQuoteFailed ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={styles.quoteNotice}
                  testID="quote-error">
                  <Ionicons color={Brand.danger} name="alert-circle-outline" size={18} />
                  <Text maxFontSizeMultiplier={1.5} style={styles.quoteNoticeText}>
                    {quoteError}
                  </Text>
                  <Pressable
                    accessibilityLabel="Retry order total"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={retryQuote}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.quoteRetryText}>
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <OrderSummary
                deliveryCharge={totals?.deliveryCharge ?? null}
                isLoading={!isQuoteReady && !isQuoteFailed}
                subtotal={totals?.subtotal ?? null}
                total={totals?.total ?? null}
                paymentMethod={totals?.paymentMethod ?? null}
              />

              <View style={styles.bottomSpacer} />
            </>
          )}
        </View>
      </ScrollView>

      {!cartIsEmpty ? (
        <CheckoutBar
          disabled={!isQuoteReady}
          label="Proceed to Checkout"
          onPress={handleCheckout}
          totalLoading={!isQuoteReady && !isQuoteFailed}
          total={isQuoteReady ? formatMoney(quote.total) : '—'}
        />
      ) : null}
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
    paddingBottom: 20,
  },
  shell: {
    width: '100%',
    alignSelf: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    paddingTop: 48,
    paddingBottom: 40,
  },
  emptyTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
    marginTop: 14,
    marginBottom: 6,
    textAlign: 'left',
  },
  emptySubtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
    textAlign: 'left',
    maxWidth: 280,
  },
  quoteNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Brand.danger,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
    backgroundColor: Brand.surface,
  },
  quoteNoticeText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: Brand.danger,
  },
  quoteRetryText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  bottomSpacer: {
    height: 20,
  },
});
