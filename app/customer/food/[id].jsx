import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@/components/ui/toast';
import { ProductDetailSkeleton } from '@/components/catalog/product-detail-skeleton';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import {
  addCartItem,
  selectCartItems,
  updateItem,
} from '@/features/cart/cart-slice';
import { calculateConfiguredAmount } from '@/features/cart/cart-pricing';
import { getCartAddOns } from '@/features/cart/cart-add-ons';
import { fetchMenuItem } from '@/features/catalog/catalog-service';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

function formatPrice(price) {
  return `Rs. ${Number(price ?? 0).toLocaleString('en-US')}`;
}

function ScreenMessage({ title, message, actionLabel, onAction }) {
  return (
    <View style={styles.messageContainer}>
      <Ionicons color={Brand.textMuted} name="fast-food-outline" size={38} />
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.messageTitle}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.5} style={styles.messageBody}>
        {message}
      </Text>
      {actionLabel ? (
        <TouchableOpacity accessibilityRole="button" onPress={onAction} style={styles.retryButton}>
          <Text maxFontSizeMultiplier={1.3} style={styles.retryButtonText}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function FoodScreen() {
  const { id: routeId, cartKey: routeCartKey } = useLocalSearchParams();
  const id = Array.isArray(routeId) ? routeId[0] : routeId;
  const editKey = Array.isArray(routeCartKey) ? routeCartKey[0] : routeCartKey;
  const validId = /^\d+$/.test(id ?? '') && Number(id) > 0;
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const editingItem = cartItems.find((cartItem) => cartItem.cartKey === editKey) ?? null;
  const { showToast } = useToast();
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const [detail, setDetail] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [failedImageUrl, setFailedImageUrl] = useState(null);
  const [quantity, setQuantity] = useState(editingItem?.quantity ?? 1);
  const [addOnQuantities, setAddOnQuantities] = useState(() =>
    Object.fromEntries(getCartAddOns(editingItem).map(({ id: optionId, quantity: count }) => [optionId, count]))
  );

  useEffect(() => {
    if (!validId) return undefined;

    let active = true;

    fetchMenuItem(id)
      .then((result) => {
        if (!active) return;
        setDetail({ id, status: 'succeeded', item: result });
        setQuantity(editingItem?.quantity ?? 1);
        const availableOptionIds = new Set(
          result.addOnGroups.flatMap((group) => group.options.map((option) => option.id))
        );
        setAddOnQuantities(Object.fromEntries(
          getCartAddOns(editingItem)
            .filter((option) => availableOptionIds.has(option.id))
            .map((option) => [option.id, option.quantity])
        ));
      })
      .catch((requestError) => {
        if (active) {
          setDetail({
            id,
            status: 'failed',
            error: requestError?.message ?? 'Could not load this item. Please try again.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, editingItem, id, validId]);

  const currentDetail = detail?.id === id ? detail : null;
  const item = currentDetail?.item ?? null;
  const loading = validId && (!currentDetail || currentDetail.status === 'loading');
  const error = validId
    ? currentDetail?.status === 'failed'
      ? currentDetail.error
      : null
    : 'This product link is not valid.';
  const imageFailed = failedImageUrl === item?.imageUrl;

  const selectedOptions = item?.addOnGroups.flatMap((group) =>
    group.options.filter((option) => addOnQuantities[option.id] > 0)
      .map((option) => ({ ...option, quantity: addOnQuantities[option.id] }))
  ) ?? [];
  const extrasAmount = selectedOptions.reduce(
    (total, option) => total + Number(option.extraPrice ?? 0) * option.quantity,
    0
  );
  const itemAmount = item ? calculateConfiguredAmount(item.price, selectedOptions, quantity) : 0;

  const changeAddOnQuantity = (optionId, change) => {
    setAddOnQuantities((previous) => ({
      ...previous,
      [optionId]: Math.max(0, (previous[optionId] ?? 0) + change),
    }));
  };

  const handleAddToCart = () => {
    if (!item) return;
    const cartItem = {
      id: item.id,
      name: item.name,
      basePrice: item.price,
      price: calculateConfiguredAmount(item.price, selectedOptions),
      imageUrl: item.imageUrl,
      addOns: selectedOptions,
      addOnIds: selectedOptions.map((option) => option.id),
      quantity,
    };

    if (editingItem && editingItem.id === item.id) {
      dispatch(updateItem(cartItem));
      showToast({ message: `${item.name} updated in cart`, type: 'success' });
      router.back();
      return;
    }

    const result = dispatch(addCartItem(cartItem));
    if (result.status === 'configuration-conflict') {
      showToast({
        message: `You already have ${item.name} with different extras. Edit that cart item to change its selection.`,
        type: 'error',
      });
      return;
    }

    showToast({ message: `${item.name} added to cart`, type: 'success' });
  };

  const handleRetry = () => {
    setDetail({ id, status: 'loading' });
    setAttempt((value) => value + 1);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
        <View style={[styles.topBar, { paddingHorizontal: contentPadding }]}>
          <TouchableOpacity
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.back()}
            style={styles.backButton}>
            <Ionicons color={Brand.text} name="chevron-back" size={22} />
          </TouchableOpacity>
          <Text maxFontSizeMultiplier={1.3} style={styles.topBarTitle}>
            Product Details
          </Text>
          <View style={styles.topBarSpacer} />
        </View>

        {loading ? (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
            showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
              <ProductDetailSkeleton />
            </View>
          </ScrollView>
        ) : error ? (
          <ScreenMessage
            actionLabel={validId ? 'Try again' : 'Back to menu'}
            message={error}
            onAction={validId ? handleRetry : () => router.back()}
            title={
              !validId || error.includes('no longer available')
                ? 'Product unavailable'
                : 'Could not load product'
            }
          />
        ) : item ? (
          <>
            <ScrollView
              contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
              showsVerticalScrollIndicator={false}>
              <View style={styles.content}>
                <View style={styles.heroImage}>
                  {item.imageUrl && !imageFailed ? (
                    <Image
                      accessibilityLabel={`${item.name} image`}
                      contentFit="cover"
                      onError={() => setFailedImageUrl(item.imageUrl)}
                      source={{ uri: item.imageUrl }}
                      style={StyleSheet.absoluteFill}
                      transition={180}
                    />
                  ) : (
                    <View accessible accessibilityLabel="No image available" style={styles.imageFallback}>
                      <Ionicons color={Brand.textMuted} name="image-outline" size={42} />
                      <Text maxFontSizeMultiplier={1.3} style={styles.imageFallbackText}>
                        No image available
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.productHeader}>
                  <View style={styles.titleColumn}>
                    <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.name}>
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text maxFontSizeMultiplier={1.5} style={styles.description}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                  <Text maxFontSizeMultiplier={1.3} style={styles.price}>
                    {item.priceLabel}
                  </Text>
                </View>

                <View style={styles.quantityRow}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.quantityLabel}>
                    Quantity
                  </Text>
                  <View style={styles.quantityControl}>
                    <Pressable
                      accessibilityLabel="Decrease quantity"
                      accessibilityRole="button"
                      disabled={quantity <= 1}
                      onPress={() => setQuantity((value) => Math.max(1, value - 1))}
                      style={styles.quantityButton}>
                      <Ionicons color={Brand.primary} name="remove" size={18} />
                    </Pressable>
                    <Text accessibilityLiveRegion="polite" style={styles.quantityValue}>
                      {quantity}
                    </Text>
                    <Pressable
                      accessibilityLabel="Increase quantity"
                      accessibilityRole="button"
                      onPress={() => setQuantity((value) => value + 1)}
                      style={styles.quantityButton}>
                      <Ionicons color={Brand.primary} name="add" size={18} />
                    </Pressable>
                  </View>
                </View>

                {item.addOnGroups.length > 0 ? (
                  <View style={styles.extrasCard}>
                    {item.addOnGroups.map((group) => (
                      <View key={group.id} style={styles.group}>
                        <View style={styles.groupHeading}>
                          <Text maxFontSizeMultiplier={1.3} style={styles.groupTitle}>
                            {group.name}
                          </Text>
                          <Text maxFontSizeMultiplier={1.3} style={styles.optionalLabel}>
                            Quantity per item
                          </Text>
                        </View>
                        {group.options.map((option, index) => (
                          <View
                            key={option.id}
                            style={[
                              styles.optionRow,
                              index === group.options.length - 1 && styles.lastOptionRow,
                            ]}>
                            <View style={styles.optionNameContainer}>
                              <Text maxFontSizeMultiplier={1.3} style={styles.optionName}>
                                {option.name}
                              </Text>
                            </View>
                            <Text maxFontSizeMultiplier={1.3} style={styles.optionPrice}>
                              + {option.extraPriceLabel}
                            </Text>
                            <View style={styles.quantityControl}>
                              <Pressable accessibilityLabel={`Remove one ${option.name} per item`}
                                accessibilityRole="button" disabled={!addOnQuantities[option.id]}
                                onPress={() => changeAddOnQuantity(option.id, -1)} style={styles.quantityButton}>
                                <Ionicons color={Brand.primary} name="remove" size={18} />
                              </Pressable>
                              <Text accessibilityLiveRegion="polite" style={styles.quantityValue}>
                                {addOnQuantities[option.id] ?? 0}
                              </Text>
                              <Pressable accessibilityLabel={`Add one ${option.name} per item`}
                                accessibilityRole="button" onPress={() => changeAddOnQuantity(option.id, 1)}
                                style={styles.quantityButton}>
                                <Ionicons color={Brand.primary} name="add" size={18} />
                              </Pressable>
                            </View>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : null}

                <View accessibilityLabel="Price breakdown" style={styles.priceBreakdown}>
                  <Text maxFontSizeMultiplier={1.3} style={styles.breakdownTitle}>
                    Price details
                  </Text>
                  <View style={styles.breakdownRow}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownLabel}>
                      Base price
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownValue}>
                      {formatPrice(item.price)}
                    </Text>
                  </View>
                  {item.addOnGroups.length > 0 ? (
                    <View style={styles.breakdownRow}>
                      <Text maxFontSizeMultiplier={1.3} style={styles.breakdownLabel}>
                        Extras{quantity > 1 ? ` × ${quantity}` : ''}
                      </Text>
                      <Text maxFontSizeMultiplier={1.3} style={styles.breakdownValue}>
                        {formatPrice(extrasAmount * quantity)}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.breakdownRow}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownLabel}>
                      Quantity
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownValue}>
                      {quantity}
                    </Text>
                  </View>
                  <View style={styles.breakdownTotalRow}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownTotalLabel}>
                      Item total
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={styles.breakdownTotalValue}>
                      {formatPrice(itemAmount)}
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={[styles.footer, { paddingHorizontal: contentPadding }]}>
              <TouchableOpacity
                accessibilityLabel={`${editingItem ? 'Update' : 'Add'} ${item.name} to cart for ${formatPrice(itemAmount)}`}
                accessibilityRole="button"
                onPress={handleAddToCart}
                style={styles.addButton}>
                <Text maxFontSizeMultiplier={1.3} style={styles.addButtonText}>
                  {editingItem ? 'Update Cart' : 'Add to Cart'}
                </Text>
                <Text maxFontSizeMultiplier={1.3} style={styles.addButtonPrice}>
                  {formatPrice(itemAmount)}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  shell: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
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
  topBarTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.text,
  },
  topBarSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 18,
  },
  content: {
    width: '100%',
    gap: 18,
  },
  heroImage: {
    width: '100%',
    height: 270,
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: Brand.borderSoft,
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imageFallbackText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textMuted,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleColumn: {
    flex: 1,
  },
  name: {
    fontFamily: AppFonts.bold,
    fontSize: 23,
    lineHeight: 30,
    color: Brand.text,
    marginBottom: 6,
  },
  description: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
  },
  price: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 26,
    color: Brand.primary,
  },
  quantityRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  quantityLabel: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.text,
  },
  quantityControl: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 10,
    backgroundColor: Brand.surface,
  },
  quantityButton: {
    width: 38,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityValue: {
    minWidth: 28,
    textAlign: 'center',
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.text,
  },
  extrasCard: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  priceBreakdown: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Brand.borderSoft,
    borderRadius: 12,
    backgroundColor: Brand.surface,
    gap: 8,
  },
  breakdownTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.text,
    marginBottom: 2,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breakdownLabel: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    color: Brand.textSecondary,
  },
  breakdownValue: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.text,
  },
  breakdownTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 9,
    marginTop: 2,
  },
  breakdownTotalLabel: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.text,
  },
  breakdownTotalValue: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    color: Brand.primary,
  },
  group: {
    paddingTop: 12,
  },
  groupHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  groupTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.text,
  },
  optionalLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    color: Brand.textMuted,
  },
  optionRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  lastOptionRow: {
    borderBottomWidth: 0,
  },
  optionName: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    color: Brand.textSecondary,
  },
  optionNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: Brand.textMuted,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.surface,
  },
  checkboxSelected: {
    borderColor: Brand.primary,
    backgroundColor: Brand.primary,
  },
  optionPrice: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.primary,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    backgroundColor: Brand.background,
  },
  addButton: {
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: 13,
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.surface,
  },
  addButtonPrice: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    color: Brand.surface,
  },
  messageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  messageTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: Brand.text,
    marginTop: 14,
    marginBottom: 6,
    textAlign: 'center',
  },
  messageBody: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    marginTop: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Brand.peach,
  },
  retryButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.primary,
  },
});
