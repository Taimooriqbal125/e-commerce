import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfileSummaryCard({ name, email }) {
  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text maxFontSizeMultiplier={1.2} style={styles.avatarText}>
          {getInitials(name)}
        </Text>
      </View>
      <View style={styles.info}>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.name}>
          {name || 'User'}
        </Text>
        <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={styles.email}>
          {email || 'No email'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingBottom: 16,
    marginBottom: 16,
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    color: Brand.primary,
  },
  info: {
    flex: 1,
  },
  name: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
    marginBottom: 2,
  },
  email: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textSecondary,
  },
});
