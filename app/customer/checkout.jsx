import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomInput } from '@/components/auth/custom-input';
import { CheckoutBar } from '@/components/cart/checkout-bar';
import { OrderSummary } from '@/components/cart/order-summary';
import { OrderSuccessModal } from '@/components/checkout/order-success-modal';
import { DeliveryPin } from '@/components/checkout/delivery-pin';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { hasErrors } from '@/features/auth/auth-service';
import {
  clearCart,
  selectCartCount,
  selectCartDeals,
  selectCartItems,
} from '@/features/cart/cart-slice';
import { formatMoney } from '@/features/orders/order-format';
import { createCheckoutSubmission } from '@/features/orders/checkout-submission';
import { notifyOrderPlaced } from '@/features/notifications/order-confirmation-service';
import {
  clearOrderError,
  clearOrderQuote,
  placeOrder,
  resetOrderState,
  selectOrderError,
  selectOrderFieldErrors,
  selectOrderStatus,
} from '@/features/orders/order-slice';
import {
  loadProfile,
  selectProfile,
  selectProfileError,
  selectProfileHasData,
} from '@/features/profile/profile-slice';
import { useOrderQuote } from '@/hooks/use-order-quote';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

/** Server fields that map onto an input on this screen. */
const ORDER_FIELDS = ['delivery_address', 'delivery_notes'];

function validateCheckout({ address }) {
  const errors = {};

  if (!address.trim()) errors.delivery_address = 'Enter your delivery address.';

  return errors;
}

function pickServerFieldErrors(fieldErrors) {
  const picked = {};

  for (const key of ORDER_FIELDS) {
    if (fieldErrors[key]) picked[key] = fieldErrors[key];
  }

  return picked;
}

function hasVisibleFieldError(fieldErrors) {
  return ORDER_FIELDS.some((key) => Boolean(fieldErrors[key]));
}

export default function CheckoutScreen() {
  const dispatch = useDispatch();
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();

  const cartItems = useSelector(selectCartItems);
  const cartDeals = useSelector(selectCartDeals);
  const cartCount = useSelector(selectCartCount);
  const remoteProfile = useSelector(selectProfile);
  const profileHasData = useSelector(selectProfileHasData);
  const profileError = useSelector(selectProfileError);
  const orderStatus = useSelector(selectOrderStatus);
  const orderError = useSelector(selectOrderError);
  const serverFieldErrors = useSelector(selectOrderFieldErrors);
  const isSubmitting = orderStatus === 'loading';

  const {
    isQuoteReady,
    isQuoteFailed,
    quote: liveQuote,
    quoteError,
    retryQuote,
    refreshQuote,
  } = useOrderQuote();
  const quote = isQuoteReady ? liveQuote : null;

  const [notes, setNotes] = useState('');
  const [deliveryPin, setDeliveryPin] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const locatingRef = useRef(false);
  const handleLocationBusyChange = useCallback((busy) => {
    locatingRef.current = busy;
    setIsLocating(busy);
  }, []);
  // `null` means "not edited yet" — the address then always tracks the profile,
  // so a late profile load prefills the field without an effect. Once the user
  // types, `editedAddress` wins; the edit applies to this order only (never to
  // PATCH /me).
  const [editedAddress, setEditedAddress] = useState(null);
  const savedAddress = remoteProfile?.delivery_address ?? '';
  const address = editedAddress ?? savedAddress;

  const [errors, setErrors] = useState({});
  const [orderNotice, setOrderNotice] = useState(null);
  const [stockWarnings, setStockWarnings] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isRefreshingQuoteBeforeSubmit, setIsRefreshingQuoteBeforeSubmit] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [hasPendingRetry, setHasPendingRetry] = useState(false);

  const addressRef = useRef(null);
  const [stockWarningCart, setStockWarningCart] = useState(null);
  const cartSignature = JSON.stringify({ items: cartItems, deals: cartDeals });
  const submitGuardRef = useRef(false);
  const submissionRef = useRef(null);

  useEffect(() => {
    if (!profileHasData) dispatch(loadProfile());
  }, [dispatch, profileHasData]);

  useEffect(() => {
    dispatch(clearOrderError());
  }, [cartItems, cartDeals, dispatch]);

  const clearFieldErrors = useCallback(() => {
    setErrors((previous) => (hasErrors(previous) ? {} : previous));
    setOrderNotice(null);
    dispatch(clearOrderError());
  }, [dispatch]);

  const handleAddressChange = useCallback(
    (value) => {
      setEditedAddress(value);
      clearFieldErrors();
    },
    [clearFieldErrors]
  );

  const handleNotesChange = useCallback(
    (value) => {
      setNotes(value);
      clearFieldErrors();
    },
    [clearFieldErrors]
  );

  const handleSubmit = useCallback(async () => {
    if (submitGuardRef.current || locatingRef.current || isSubmitting || isRefreshingQuoteBeforeSubmit || (!isQuoteReady && !hasPendingRetry) || cartCount === 0) return;

    const nextErrors = validateCheckout({ address });
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      addressRef.current?.focus();
      return;
    }

    submitGuardRef.current = true;
    setOrderNotice(null);
    setStockWarnings([]);
    setStockWarningCart(null);
    dispatch(clearOrderError());

    const trimmedAddress = address.trim();
    const trimmedNotes = notes.trim();
    try {
      if (!hasPendingRetry) {
        setIsRefreshingQuoteBeforeSubmit(true);
        const quoteRefreshed = await refreshQuote();
        setIsRefreshingQuoteBeforeSubmit(false);
        if (!quoteRefreshed) {
          setOrderNotice('Could not refresh your order total. Please retry before placing your order.');
          return;
        }
      }

      submissionRef.current ??= createCheckoutSubmission({
        createKey: () => Crypto.randomUUID(),
        submit: (payload) => dispatch(placeOrder(payload)).unwrap(),
      });
      const result = await submissionRef.current.submit({
        deliveryAddress: trimmedAddress,
        deliveryNotes: trimmedNotes,
        deliveryPin,
        items: cartItems,
        deals: cartDeals,
        confirmLowStock: false,
      });
      if (!result) return;
      setHasPendingRetry(false);
      setPlacedOrder(result);
      setShowSuccess(true);
      dispatch(clearCart());
      dispatch(clearOrderQuote());
      void notifyOrderPlaced(result);
    } catch (error) {
      setIsRefreshingQuoteBeforeSubmit(false);
      setHasPendingRetry(submissionRef.current?.hasPendingRetry() ?? false);
      if (error?.code === 'LOW_STOCK_CONFIRMATION_REQUIRED') {
        setStockWarningCart(cartSignature);
        setStockWarnings(error.stockWarnings ?? []);
      }
      const fieldErrors = error?.fieldErrors ?? {};
      const pickedFields = pickServerFieldErrors(fieldErrors);

      if (hasErrors(pickedFields)) {
        setErrors((previous) => ({ ...previous, ...pickedFields }));
      }

      // Errors mapped to an input show under it; anything else (item
      // availability, session, server) becomes an order-level notice.
      if (!hasVisibleFieldError(fieldErrors)) {
        setOrderNotice(error?.message ?? 'Could not place your order. Please try again.');
      }
    } finally {
      submitGuardRef.current = false;
    }
  }, [address, cartCount, cartDeals, cartItems, cartSignature, deliveryPin, dispatch, hasPendingRetry, isQuoteReady, isRefreshingQuoteBeforeSubmit, isSubmitting, notes, refreshQuote]);

  const handleSuccessClose = useCallback(() => {
    setShowSuccess(false);
    setPlacedOrder(null);
    setOrderNotice(null);
    setErrors({});
    setEditedAddress(null);
    setDeliveryPin(null);

    dispatch(clearCart());
    dispatch(clearOrderQuote());
    dispatch(resetOrderState());

    router.replace('/customer');
  }, [dispatch]);

  const handleGoToMenu = useCallback(() => {
    router.replace('/customer');
  }, []);

  const displayedErrors = {
    delivery_address: errors.delivery_address ?? serverFieldErrors.delivery_address,
    delivery_notes: errors.delivery_notes ?? serverFieldErrors.delivery_notes,
  };
  const hasVisibleServerError = hasVisibleFieldError(serverFieldErrors);
  const stockWarningIsCurrent = stockWarningCart === cartSignature;
  const displayedOrderNotice = stockWarningCart && !stockWarningIsCurrent
    ? null
    : orderNotice ?? (hasVisibleServerError ? null : orderError);
  const showProfileNotice = !profileHasData && Boolean(profileError);
  const paymentFooter =
    quote && quote.paymentMethod === 'cod' ? 'Cash will be collected on delivery.' : null;

  if (cartCount === 0 && !showSuccess) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
          showsVerticalScrollIndicator={false}>
          <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
            <View style={styles.topBar}>
              <TouchableOpacity
                accessibilityLabel="Go back"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => router.back()}
                style={styles.backButton}>
                <Ionicons color={Brand.text} name="chevron-back" size={22} />
              </TouchableOpacity>
            </View>

            <View style={styles.emptyBlock}>
              <Ionicons color={Brand.textMuted} name="bag-handle-outline" size={32} />
              <Text maxFontSizeMultiplier={1.3} style={styles.emptyTitle}>
                Nothing to check out
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.emptySubtitle}>
                Add items to your cart and your order total will show up here.
              </Text>
              <TouchableOpacity
                accessibilityLabel="Browse the menu"
                accessibilityRole="button"
                onPress={handleGoToMenu}
                style={styles.emptyButton}>
                <Text maxFontSizeMultiplier={1.3} style={styles.emptyButtonText}>
                  Browse the menu
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
            <View style={styles.topBar}>
              <TouchableOpacity
                accessibilityLabel="Go back"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => router.back()}
                style={styles.backButton}>
                <Ionicons color={Brand.text} name="chevron-back" size={22} />
              </TouchableOpacity>
            </View>

            <View style={styles.headerBlock}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowRule} />
                <Text maxFontSizeMultiplier={1.3} style={styles.eyebrowText}>
                  CHECKOUT
                </Text>
              </View>

              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
                Delivery details
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
                {quote ? ` · ${formatMoney(quote.total)}` : ''}
              </Text>
            </View>

            <View style={styles.formBlock}>
              <CustomInput
                autoCapitalize="sentences"
                autoComplete="street-address"
                editable={!isSubmitting && !isRefreshingQuoteBeforeSubmit && !hasPendingRetry}
                error={displayedErrors.delivery_address}
                icon="location-outline"
                label="Delivery Address"
                maxLength={240}
                multiline
                numberOfLines={2}
                onChangeText={handleAddressChange}
                placeholder="House 12, Street 5, Lahore"
                ref={addressRef}
                textContentType="fullStreetAddress"
                value={address}
              />
              {showProfileNotice ? (
                <Text maxFontSizeMultiplier={1.5} style={styles.hintText}>
                  We could not load your saved address — enter it below. It will only be used for
                  this order.
                </Text>
              ) : null}

              <DeliveryPin
                disabled={isSubmitting || isRefreshingQuoteBeforeSubmit || hasPendingRetry}
                onBusyChange={handleLocationBusyChange}
                onChange={setDeliveryPin}
                pin={deliveryPin}
              />

              <CustomInput
                autoCapitalize="sentences"
                editable={!isSubmitting && !isRefreshingQuoteBeforeSubmit && !hasPendingRetry}
                error={displayedErrors.delivery_notes}
                icon="chatbox-ellipses-outline"
                label="Delivery Notes (optional)"
                maxLength={400}
                multiline
                numberOfLines={3}
                onChangeText={handleNotesChange}
                placeholder="Please call on arrival"
                value={notes}
              />

              {displayedOrderNotice ? (
                <View accessibilityLiveRegion="assertive" style={styles.notice}>
                  <Ionicons color={Brand.danger} name="alert-circle-outline" size={18} />
                  <Text maxFontSizeMultiplier={1.5} style={styles.noticeText}>
                    {displayedOrderNotice}
                  </Text>
                </View>
              ) : null}

              {stockWarningIsCurrent && stockWarnings.length > 0 ? (
                <View accessibilityLiveRegion="polite" style={styles.stockDetails}>
                  {stockWarnings.map((warning, index) => (
                    <View key={`${warning.stockItem}-${index}`} style={styles.stockWarning}>
                      <Text maxFontSizeMultiplier={1.3} style={styles.stockTitle}>
                        {warning.menuItems.join(', ') || warning.stockItem || 'Affected item'}
                      </Text>
                      {warning.stockItem && !warning.menuItems.includes(warning.stockItem) ? (
                        <Text maxFontSizeMultiplier={1.5} style={styles.stockText}>
                          Stock item: {warning.stockItem}
                        </Text>
                      ) : null}
                      <Text maxFontSizeMultiplier={1.5} style={styles.stockText}>
                        Available: {warning.available ?? 'Unknown'} {warning.unit}
                        {'  '}|{'  '}Required: {warning.required ?? 'Unknown'} {warning.unit}
                      </Text>
                    </View>
                  ))}
                  <Text maxFontSizeMultiplier={1.5} style={styles.stockText}>
                    Adjust or remove the affected items in your cart and try again.
                  </Text>
                  <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.stockAction}>Edit cart</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
                Your Items
              </Text>
              <View style={styles.itemsList}>
                {cartItems.map((item) => (
                  <View key={item.id} style={styles.itemRow}>
                    <View style={styles.itemNameContainer}>
                      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.itemName}>
                        {item.name}
                      </Text>
                      {item.addOns?.length ? (
                        <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.itemExtras}>
                          {item.addOns.map((option) => `${option.name || 'Add-on'} ×${option.quantity ?? 1} each`).join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                    <Text maxFontSizeMultiplier={1.3} style={styles.itemQuantity}>
                      ×{item.quantity}
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={styles.itemTotal}>
                      {formatMoney(item.price * item.quantity)}
                    </Text>
                  </View>
                ))}
                {cartDeals.map((deal) => (
                  <View key={`deal-${deal.id}`} style={styles.itemRow}>
                    <View style={styles.itemNameContainer}>
                      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.itemName}>
                        {deal.name}
                      </Text>
                      {deal.items?.length ? (
                        <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.itemExtras}>
                          {deal.items.map((entry) => `${entry.name} ×${entry.quantity}`).join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                    <Text maxFontSizeMultiplier={1.3} style={styles.itemQuantity}>
                      ×{deal.quantity}
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={styles.itemTotal}>
                      {formatMoney(deal.price * deal.quantity)}
                    </Text>
                  </View>
                ))}
              </View>

              {isQuoteFailed ? (
                <View accessibilityLiveRegion="polite" style={styles.notice}>
                  <Ionicons color={Brand.danger} name="alert-circle-outline" size={18} />
                  <Text maxFontSizeMultiplier={1.5} style={styles.noticeText}>
                    {quoteError}
                  </Text>
                  <TouchableOpacity
                    accessibilityLabel="Retry order total"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={retryQuote}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.retryText}>
                      Retry
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <OrderSummary
                deliveryCharge={quote?.deliveryCharge ?? null}
                footerText={paymentFooter}
                isLoading={!isQuoteReady && !isQuoteFailed}
                paymentMethod={quote?.paymentMethod ?? null}
                subtotal={quote?.subtotal ?? null}
                total={quote?.total ?? null}
              />
            </View>
          </View>
        </ScrollView>

        <CheckoutBar
          disabled={isLocating || (!isQuoteReady && !hasPendingRetry)}
          label={hasPendingRetry ? 'Retry Order' : 'Place Order'}
          loading={isSubmitting || isRefreshingQuoteBeforeSubmit}
          onPress={handleSubmit}
          totalLoading={!isQuoteReady && !isQuoteFailed}
          total={quote ? formatMoney(quote.total) : '—'}
        />
      </KeyboardAvoidingView>

      <OrderSuccessModal onClose={handleSuccessClose} order={placedOrder} visible={showSuccess} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  stockDetails: { padding: 14, marginBottom: 14, borderWidth: 1, borderColor: Brand.danger, borderRadius: 10, gap: 10 },
  stockWarning: { gap: 3 },
  stockTitle: { fontFamily: AppFonts.semibold, fontSize: 14, color: Brand.text },
  stockText: { fontFamily: AppFonts.regular, fontSize: 13, lineHeight: 19, color: Brand.textSecondary },
  stockAction: { fontFamily: AppFonts.semibold, fontSize: 14, color: Brand.primary, paddingVertical: 8 },
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 12,
    paddingBottom: 24,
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
    marginBottom: 22,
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
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 24,
    lineHeight: 30,
    color: Brand.text,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
  },
  formBlock: {
    width: '100%',
  },
  hintText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: Brand.textMuted,
    marginBottom: 16,
    marginLeft: 4,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Brand.danger,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    backgroundColor: Brand.surface,
  },
  noticeText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.danger,
  },
  retryText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  sectionTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
    marginTop: 4,
    marginBottom: 10,
  },
  itemsList: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingBottom: 4,
    marginBottom: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
  },
  itemName: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.text,
  },
  itemNameContainer: {
    flex: 1,
    minWidth: 0,
  },
  itemExtras: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: Brand.textMuted,
  },
  itemQuantity: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.textSecondary,
    minWidth: 28,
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
  emptyBlock: {
    alignItems: 'flex-start',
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
  },
  emptySubtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
    maxWidth: 300,
    marginBottom: 20,
  },
  emptyButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.surface,
  },
});
