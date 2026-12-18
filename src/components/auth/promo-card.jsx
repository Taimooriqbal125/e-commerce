import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function PromoCard({
  tag,
  title,
  subtitle,
  onPress,
  iconName = 'time-outline',
  iconColor = Brand.primary,
  inlineBadge,
  showChevron = false,
}) {
  const label = [tag, title, subtitle].filter(Boolean).join('. ');

  const content = (
    <>
      <View style={styles.iconContainer}>
        <Ionicons color={iconColor} name={iconName} size={20} />
      </View>

      <View style={styles.textContainer}>
        {tag ? (
          <Text maxFontSizeMultiplier={1.3} style={styles.tag}>
            {tag}
          </Text>
        ) : null}

        <View style={styles.titleRow}>
          {title ? (
            <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.title}>
              {title}
            </Text>
          ) : null}

          {inlineBadge ? (
            <Text maxFontSizeMultiplier={1.2} style={styles.badgeText}>
              {inlineBadge}
            </Text>
          ) : null}
        </View>

        {subtitle ? (
          <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {showChevron ? (
        <Ionicons name="chevron-forward" size={18} color={Brand.textMuted} style={styles.chevron} />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={styles.container}>{content}</View>;
  }

  return (
    <TouchableOpacity
      accessibilityLabel={label}
      accessibilityRole="button"
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.container}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
    paddingVertical: 14,
    width: '100%',
    marginTop: 10,
  },
  iconContainer: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  tag: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    color: Brand.primary,
    letterSpacing: 1,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
    gap: 8,
  },
  title: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.text,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.textSecondary,
  },
  badgeText: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    color: Brand.textMuted,
  },
  chevron: {
    marginLeft: 8,
  },
});
