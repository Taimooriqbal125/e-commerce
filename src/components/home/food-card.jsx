import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function FoodCard({ imageSource, title, price, onPress, onAddPress }) {
  const [failedImageKey, setFailedImageKey] = useState(null);
  const imageUri = imageSource?.uri ?? null;
  // Tie failures to the source itself so recycled FlatList cells do not carry
  // a previous item's failed state to the next item.
  const imageKey = typeof imageSource === 'number' ? String(imageSource) : imageUri;
  const hasImageSource = Boolean(imageKey);
  const showPlaceholder = !hasImageSource || failedImageKey === imageKey;

  return (
    <Pressable
      accessibilityLabel={`${title}, ${price}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.imageContainer}>
        {showPlaceholder ? (
          <View accessible accessibilityLabel="No image available" style={styles.placeholder}>
            <Ionicons color={Brand.textMuted} name="image-outline" size={28} />
            <Text maxFontSizeMultiplier={1.3} style={styles.placeholderText}>
              No image
            </Text>
          </View>
        ) : (
          <Image
            contentFit="cover"
            onError={() => setFailedImageKey(imageKey)}
            source={imageSource}
            style={styles.foodImage}
            transition={150}
          />
        )}
      </View>

      <View style={styles.contentContainer}>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={styles.title}>
          {title}
        </Text>

        <View style={styles.footer}>
          <Text maxFontSizeMultiplier={1.3} style={styles.price}>
            {price}
          </Text>
          <Pressable
            accessibilityLabel={`Add ${title} to cart`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={(event) => {
              event.stopPropagation?.();
              onAddPress?.();
            }}
            style={styles.addButton}>
            <Text maxFontSizeMultiplier={1.3} style={styles.addButtonText}>
              + Add
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 8,
    backgroundColor: Brand.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cardPressed: {
    opacity: 0.96,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    backgroundColor: Brand.borderSoft,
  },
  foodImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  placeholderText: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    color: Brand.textMuted,
  },
  contentContainer: {
    padding: 12,
    flex: 1,
  },
  title: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.text,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  price: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    color: Brand.primary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: Brand.peach,
  },
  addButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
});
