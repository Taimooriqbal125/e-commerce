import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function NotificationPermissionModal({ visible, error, onContinue, onDismiss }) {
  return (
    <Modal animationType="fade" onRequestClose={onDismiss} transparent visible={visible}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.icon}>
            <Ionicons color={Brand.primary} name="notifications-outline" size={30} />
          </View>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
            Stay updated on your order
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={styles.description}>
            Turn on notifications for Jazzy Bites in your device settings to receive order updates.
          </Text>
          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
          <Pressable accessibilityRole="button" onPress={onContinue} style={styles.primaryButton}>
            <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
              Open notification settings
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onDismiss} style={styles.secondaryButton}>
            <Text maxFontSizeMultiplier={1.3} style={styles.secondaryText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, backgroundColor: Brand.surface, borderRadius: 22, padding: 24, alignItems: 'center' },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.peach, marginBottom: 16 },
  title: { fontFamily: AppFonts.bold, fontSize: 20, lineHeight: 28, color: Brand.text, textAlign: 'center' },
  description: { fontFamily: AppFonts.regular, fontSize: 14, lineHeight: 21, color: Brand.textSecondary, textAlign: 'center', marginTop: 10, marginBottom: 22 },
  error: { fontFamily: AppFonts.regular, fontSize: 13, lineHeight: 19, color: Brand.danger, textAlign: 'center', marginBottom: 12 },
  primaryButton: { alignSelf: 'stretch', minHeight: 50, borderRadius: 12, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  primaryText: { fontFamily: AppFonts.semibold, fontSize: 14, color: Brand.surface, textAlign: 'center' },
  secondaryButton: { alignSelf: 'stretch', minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontFamily: AppFonts.semibold, fontSize: 14, color: Brand.textSecondary },
});
