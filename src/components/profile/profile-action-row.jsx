import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function ProfileActionRow({
  icon,
  label,
  description,
  onPress,
  danger = false,
  disabled = false,
  expanded = false,
  showChevron = true,
}) {
  const color = danger ? Brand.danger : Brand.text;
  const iconColor = danger ? Brand.danger : Brand.primary;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={showChevron ? { expanded, disabled } : { disabled }}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [styles.row, pressed && !disabled && styles.pressed, disabled && styles.disabled]}>
      <Ionicons color={iconColor} name={icon} size={19} style={styles.icon} />
      <View style={styles.textWrap}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.label, { color }]}>
          {label}
        </Text>
        {description ? (
          <Text maxFontSizeMultiplier={1.5} style={styles.description}>
            {description}
          </Text>
        ) : null}
      </View>
      {showChevron ? (
        <Ionicons
          color={Brand.textMuted}
          name={expanded ? 'chevron-up' : 'chevron-forward'}
          size={18}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    width: 22,
    textAlign: 'center',
  },
  textWrap: {
    flex: 1,
  },
  label: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 19,
  },
  description: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.textSecondary,
    marginTop: 2,
  },
});
