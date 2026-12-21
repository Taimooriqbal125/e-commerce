import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function HomeHeader({
  userName = 'Guest',
  cartCount = 0,
  onProfilePress,
  onCartPress,
}) {
  return (
    <View style={styles.container}>
      <View style={styles.deliveryBlock}>
        <Text maxFontSizeMultiplier={1.3} style={styles.label}>
          DELIVERING TO
        </Text>
        <Text
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={styles.userName}>
          {userName}
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityLabel="Open profile"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onProfilePress}>
          <Text maxFontSizeMultiplier={1.3} style={styles.actionText}>
            Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityLabel={cartCount > 0 ? `Open cart, ${cartCount} items` : 'Open cart'}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.cartButton}
          onPress={onCartPress}>
          <Ionicons color={Brand.text} name="cart-outline" size={23} />
          {cartCount > 0 ? (
            <View style={styles.cartBadge}>
              <Text maxFontSizeMultiplier={1} style={styles.cartBadgeText}>
                {cartCount > 99 ? '99+' : cartCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 8,
    paddingBottom: 16,
  },
  deliveryBlock: {
    flex: 1,
    minWidth: 0,
    gap: 3,
    paddingRight: 12,
  },
  label: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    color: Brand.textMuted,
  },
  userName: {
    maxWidth: 160,
    flexShrink: 1,
    fontFamily: AppFonts.bold,
    fontSize: 17,
    lineHeight: 22,
    color: Brand.text,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 4,
  },
  actionText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textSecondary,
  },
  cartButton: {
    position: 'relative',
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#D92D20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Brand.surface,
  },
  cartBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 9,
    lineHeight: 12,
    color: Brand.surface,
  },
});
