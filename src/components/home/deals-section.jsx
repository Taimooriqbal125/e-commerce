import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function DealsSection({ deals = [], onAdd }) {
  if (deals.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.heading}>
          Deals
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {deals.map((deal) => (
          <View key={deal.id} style={styles.card}>
            {deal.imageUrl ? (
              <Image contentFit="cover" source={{ uri: deal.imageUrl }} style={styles.image} />
            ) : (
              <View style={[styles.image, styles.imageFallback]}>
                <Ionicons color={Brand.textMuted} name="pricetag-outline" size={25} />
              </View>
            )}
            <View style={styles.cardContent}>
              <View style={styles.dealTitleRow}>
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={styles.dealName}>
                  {deal.name}
                </Text>
                <Text maxFontSizeMultiplier={1.3} style={styles.price}>
                  {deal.priceLabel}
                </Text>
              </View>
              {deal.description ? (
                <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.description}>
                  {deal.description}
                </Text>
              ) : null}
              {deal.items.length > 0 ? (
                <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.included}>
                  {deal.items.map((item) => `${item.name} ×${item.quantity}`).join(' · ')}
                </Text>
              ) : null}
              <TouchableOpacity
                accessibilityLabel={`Add deal ${deal.name} to cart`}
                accessibilityRole="button"
                onPress={() => onAdd?.(deal)}
                style={styles.addButton}>
                <Ionicons color={Brand.primary} name="add" size={17} />
                <Text maxFontSizeMultiplier={1.3} style={styles.addButtonText}>
                  Add Deal
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heading: {
    fontFamily: AppFonts.semibold,
    fontSize: 16,
    color: Brand.text,
  },
  card: {
    width: 252,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: Brand.surface,
  },
  image: {
    width: '100%',
    height: 96,
    backgroundColor: Brand.borderSoft,
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    padding: 10,
  },
  dealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dealName: {
    flex: 1,
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.text,
  },
  price: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: Brand.primary,
  },
  description: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 15,
    color: Brand.textSecondary,
    marginTop: 5,
  },
  included: {
    fontFamily: AppFonts.medium,
    fontSize: 10,
    lineHeight: 14,
    color: Brand.textMuted,
    marginTop: 7,
  },
  addButton: {
    minHeight: 34,
    alignSelf: 'flex-end',
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: Brand.peach,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginTop: 10,
  },
  addButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
});
