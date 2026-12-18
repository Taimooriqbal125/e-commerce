import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function PromoBanner({
  tag = "CHEF'S SPECIAL",
  title = 'Good food, better moments.',
  subtitle = 'Discover seasonal culinary craft today.',
  buttonText = 'Explore Menu',
  imageSource,
  onPress,
}) {
  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text maxFontSizeMultiplier={1.3} style={styles.tag}>
          {tag}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.title}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
          {subtitle}
        </Text>

        <TouchableOpacity
          accessibilityLabel={buttonText}
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={onPress}
          style={styles.button}>
          <Text maxFontSizeMultiplier={1.3} style={styles.buttonText}>
            {buttonText}
          </Text>
          <Ionicons color={Brand.primary} name="arrow-forward" size={15} style={styles.buttonIcon} />
        </TouchableOpacity>
      </View>

      <View style={styles.imageContainer}>
        {imageSource ? (
          <Image resizeMode="cover" source={imageSource} style={styles.image} />
        ) : null}
      </View>
    </View>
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
    paddingVertical: 16,
    marginBottom: 20,
    gap: 14,
  },
  textContainer: {
    flex: 1,
  },
  tag: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    color: Brand.primary,
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 17,
    lineHeight: 23,
    color: Brand.text,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Brand.textSecondary,
    marginBottom: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  buttonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
  buttonIcon: {
    marginLeft: 5,
  },
  imageContainer: {
    width: 96,
    height: 96,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Brand.borderSoft,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
