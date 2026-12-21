import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skeleton } from '@/components/ui/skeleton';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function CheckoutBar({
  total,
  onPress,
  label = 'Proceed to Checkout',
  disabled = false,
  loading = false,
  totalLoading = false,
}) {
  const insets = useSafeAreaInsets();
  const isDisabled = disabled || loading;

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.totalContainer}>
        <Text maxFontSizeMultiplier={1.3} style={styles.totalLabel}>
          Total
        </Text>
        {totalLoading ? (
          <Skeleton accessibilityLabel="Calculating total" style={styles.totalSkeleton} />
        ) : (
          <Text maxFontSizeMultiplier={1.3} style={styles.totalValue}>
            {total}
          </Text>
        )}
      </View>

      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.checkoutButton,
          pressed && styles.pressed,
          isDisabled && styles.checkoutButtonDisabled,
        ]}>
        {loading ? (
          <ActivityIndicator color={Brand.surface} size="small" />
        ) : (
          <>
            <Text
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.3}
              minimumFontScale={0.85}
              numberOfLines={1}
              style={styles.checkoutButtonText}>
              {label}
            </Text>
            <Ionicons color={Brand.surface} name="arrow-forward" size={18} style={styles.buttonIcon} />
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Brand.background,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    gap: 12,
  },
  totalContainer: {
    flexShrink: 0,
  },
  totalLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    color: Brand.textSecondary,
    marginBottom: 2,
  },
  totalSkeleton: { width: 80, height: 20, marginVertical: 2 },
  totalValue: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
  },
  checkoutButton: {
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 10,
    flex: 1,
    maxWidth: 280,
    minHeight: 48,
  },
  checkoutButtonDisabled: {
    backgroundColor: Brand.textMuted,
  },
  pressed: {
    opacity: 0.85,
  },
  checkoutButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.surface,
    flexShrink: 1,
  },
  buttonIcon: {
    marginLeft: 6,
  },
});
