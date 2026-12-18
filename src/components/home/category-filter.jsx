import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

const DEFAULT_CATEGORIES = [
  { id: '1', name: 'All', icon: 'grid' },
  { id: '2', name: 'Burgers', icon: 'fast-food' },
  { id: '3', name: 'Pizza', icon: 'pizza' },
  { id: '4', name: 'Pasta', icon: 'leaf' },
  { id: '5', name: 'Desserts', icon: 'ice-cream' },
  { id: '6', name: 'Drinks', icon: 'cafe' },
];

export function CategoryFilter({
  categories = DEFAULT_CATEGORIES,
  selectedId,
  onSelect,
  onViewAllPress,
  title = 'Popular Categories',
  viewAllLabel = 'View All',
}) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
          {title}
        </Text>
        {onViewAllPress ? (
          <TouchableOpacity
            accessibilityLabel={viewAllLabel}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onViewAllPress}>
            <Text maxFontSizeMultiplier={1.3} style={styles.viewAllText}>
              {viewAllLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        horizontal
        showsHorizontalScrollIndicator={false}>
        {categories.map((item) => {
          const isSelected = selectedId === item.id;

          return (
            <TouchableOpacity
              key={item.id}
              accessibilityLabel={`${item.name} category`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              activeOpacity={0.8}
              onPress={() => onSelect?.(item.id)}
              style={styles.categoryItem}>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.categoryText, isSelected && styles.selectedText]}>
                {item.name}
              </Text>
              <View style={[styles.indicator, isSelected && styles.indicatorActive]} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: Brand.text,
  },
  viewAllText: {
    fontFamily: AppFonts.semibold,
    fontSize: 12,
    color: Brand.primary,
  },
  listContent: {
    paddingRight: 4,
  },
  categoryItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textMuted,
  },
  selectedText: {
    fontFamily: AppFonts.semibold,
    color: Brand.text,
  },
  indicator: {
    width: 24,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'transparent',
    marginTop: 6,
  },
  indicatorActive: {
    backgroundColor: Brand.primary,
  },
});
