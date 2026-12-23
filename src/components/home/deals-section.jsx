import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { fetchCatalog } from '@/features/catalog/catalog-service';
import { createDealsRequest, getVisibleDeals } from '@/features/catalog/deals-request';

export function DealsSection({ onAdd, refreshKey, filter, allDeals }) {
  const [result, setResult] = useState(null);
  const request = useMemo(() => createDealsRequest(fetchCatalog, setResult), []);

  useEffect(() => {
    if (filter && filter !== 'all') request.load(filter);
    return () => request.cancel();
  }, [request, filter, refreshKey]);

  if (!filter) return null;
  if (filter !== 'all' && result?.filter === filter && result.status === 'failed') {
    return (
      <Pressable accessibilityRole="button" onPress={() => request.load(filter)}>
        <Text accessibilityLiveRegion="polite" style={styles.notice}>Could not load deals. Tap to retry.</Text>
      </Pressable>
    );
  }
  const deals = getVisibleDeals(filter, allDeals, result);
  if (!deals?.length) return null;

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
              <Pressable
                accessibilityLabel={`Add deal ${deal.name} to cart`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => onAdd?.(deal)}
                style={styles.addButton}>
                <Text maxFontSizeMultiplier={1.3} style={styles.addButtonText}>
                  + Add
                </Text>
              </Pressable>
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
  notice: { fontFamily: AppFonts.regular, fontSize: 13, color: Brand.textSecondary, paddingVertical: 8 },
  card: {
    width: 252,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 12,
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
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: Brand.peach,
    marginTop: 10,
  },
  addButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
});
