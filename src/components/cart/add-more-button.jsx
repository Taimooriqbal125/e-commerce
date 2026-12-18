import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function AddMoreButton({ onPress, label = 'Add More Items' }) {
  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    router.push('/customer');
  };

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={handlePress}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}>
      <Ionicons color={Brand.primary} name="add" size={16} style={styles.icon} />
      <Text maxFontSizeMultiplier={1.3} style={styles.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 12,
    marginVertical: 10,
    gap: 6,
  },
  pressed: {
    opacity: 0.6,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
});
