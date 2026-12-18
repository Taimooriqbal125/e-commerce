import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

/**
 * Secondary sign-in options.
 *
 * Apple Sign In only exists on iOS, so the Apple button is hidden elsewhere by
 * default. Pass `showApple` to override.
 */
export function SocialButtons({
  onGooglePress,
  onApplePress,
  showApple = Platform.OS === 'ios',
}) {
  return (
    <View style={styles.container}>
      <View style={styles.dividerContainer}>
        <View style={styles.line} />
        <Text maxFontSizeMultiplier={1.3} style={styles.dividerText}>
          or
        </Text>
        <View style={styles.line} />
      </View>

      <View style={styles.buttonsRow}>
        <TouchableOpacity
          accessibilityLabel="Continue with Google"
          accessibilityRole="button"
          activeOpacity={0.7}
          onPress={onGooglePress}
          style={styles.socialButton}>
          <Ionicons name="logo-google" size={18} color="#DB4437" />
          <Text maxFontSizeMultiplier={1.3} style={styles.socialButtonText}>
            Google
          </Text>
        </TouchableOpacity>

        {showApple ? (
          <TouchableOpacity
            accessibilityLabel="Continue with Apple"
            accessibilityRole="button"
            activeOpacity={0.7}
            onPress={onApplePress}
            style={styles.socialButton}>
            <Ionicons name="logo-apple" size={20} color={Brand.text} />
            <Text maxFontSizeMultiplier={1.3} style={styles.socialButtonText}>
              Apple
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 18,
    marginBottom: 4,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: Brand.borderSoft,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontFamily: AppFonts.regular,
    fontSize: 12,
    color: Brand.textMuted,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 18,
  },
  socialButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    gap: 8,
  },
  socialButtonText: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    color: Brand.textSecondary,
  },
});
