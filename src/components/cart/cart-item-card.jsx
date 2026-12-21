import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

function CartItemImage({ source }) {
  const [status, setStatus] = useState('loading');

  return (
    <View style={styles.image}>
      {status !== 'error' ? (
        <Image
          contentFit="cover"
          onDisplay={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          source={source}
          style={StyleSheet.absoluteFill}
          transition={150}
        />
      ) : (
        <View accessible accessibilityLabel="Image unavailable" style={[StyleSheet.absoluteFill, styles.imagePlaceholder]}>
          <Ionicons color={Brand.textMuted} name="image-outline" size={22} />
        </View>
      )}
      {status === 'loading' ? (
        <Skeleton accessibilityLabel="Loading item image" style={StyleSheet.absoluteFill} />
      ) : null}
    </View>
  );
}

export function CartItemCard({
  imageSource,
  title,
  subtitle,
  price,
  quantity = 1,
  onIncrease,
  onDecrease,
  onDelete,
  onEdit,
}) {
  return (
    <View style={styles.container}>
      {imageSource ? (
        <CartItemImage key={imageSource.uri} source={imageSource} />
      ) : (
        <View accessible accessibilityLabel="No image available" style={[styles.image, styles.imagePlaceholder]}>
          <Ionicons color={Brand.textMuted} name="image-outline" size={22} />
        </View>
      )}

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.price}>
            {price}
          </Text>
        </View>

        {subtitle ? (
          <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}

        <View style={styles.actionRow}>
          <View style={styles.stepper}>
            <Pressable
              accessibilityLabel={`Decrease quantity for ${title}`}
              accessibilityRole="button"
              hitSlop={4}
              onPress={onDecrease}
              style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}>
              <Text maxFontSizeMultiplier={1.2} style={styles.stepperSymbol}>
                −
              </Text>
            </Pressable>

            <Text maxFontSizeMultiplier={1.3} style={styles.stepperValue}>
              {quantity}
            </Text>

            <Pressable
              accessibilityLabel={`Increase quantity for ${title}`}
              accessibilityRole="button"
              hitSlop={4}
              onPress={onIncrease}
              style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}>
              <Text maxFontSizeMultiplier={1.2} style={styles.stepperSymbol}>
                +
              </Text>
            </Pressable>
          </View>

          <View style={styles.rightActions}>
            {onEdit ? (
              <Pressable
                accessibilityLabel={`Edit ${title}`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={onEdit}
                style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                <Ionicons color={Brand.primary} name="create-outline" size={15} />
                <Text maxFontSizeMultiplier={1.3} style={styles.editText}>
                  Edit
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityLabel={`Remove ${title} from cart`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onDelete}
              style={({ pressed }) => pressed && styles.pressed}>
              <Ionicons color={Brand.textMuted} name="trash-outline" size={18} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: Brand.borderSoft,
    marginRight: 14,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: Brand.textSecondary,
    marginBottom: 8,
  },
  title: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.text,
    flex: 1,
  },
  price: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    lineHeight: 19,
    color: Brand.primary,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  editText: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    color: Brand.primary,
  },
  stepperButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSymbol: {
    fontFamily: AppFonts.medium,
    fontSize: 18,
    lineHeight: 22,
    color: Brand.primary,
  },
  stepperValue: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.text,
    minWidth: 18,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
