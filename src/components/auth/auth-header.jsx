import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

/**
 * Header block shared by auth screens.
 * Brand name/tagline are optional for multi-tenant pre-auth screens.
 */
export function AuthHeader({
  title,
  subtitle,
  brandName,
  tagline,
  iconName = 'storefront-outline',
}) {
  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Ionicons color={Brand.primary} name={iconName} size={24} />
      </View>

      {brandName ? (
        <Text maxFontSizeMultiplier={1.3} style={styles.brandName}>
          {brandName}
        </Text>
      ) : null}

      {tagline ? (
        <Text maxFontSizeMultiplier={1.3} style={styles.tagline}>
          {tagline}
        </Text>
      ) : null}

      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
        {title}
      </Text>

      <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Brand.peach,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandName: {
    fontFamily: AppFonts.extrabold,
    fontSize: 12,
    color: Brand.textSecondary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  tagline: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    color: Brand.textMuted,
    letterSpacing: 1,
    marginBottom: 14,
  },
  title: {
    fontFamily: AppFonts.extrabold,
    fontSize: 28,
    lineHeight: 36,
    color: Brand.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: Brand.textSecondary,
    textAlign: 'center',
  },
});
