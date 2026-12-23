import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExploreSkeleton } from '@/components/home/catalog-skeleton';
import { CategoryFilter } from '@/components/home/category-filter';
import { DealsSection } from '@/components/home/deals-section';
import { FoodCard } from '@/components/home/food-card';
import { SearchBar } from '@/components/home/search-bar';
import { useToast } from '@/components/ui/toast';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { addCartItem, addDeal } from '@/features/cart/cart-slice';
import { getDealFilter } from '@/features/catalog/deals-request';
import { useCatalog } from '@/hooks/use-catalog';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

const EMPTY_ITEMS = [];
// The two-column row has -8 margins on both sides; include that compensation
// so a fixed cell keeps the same width as a normal flex-grown card.
const CARD_ROW_GUTTER_COMPENSATION = 16;

function NoticeRow({ message, onPress, disabled }) {
  return (
    <View style={styles.noticeRow}>
      <Text maxFontSizeMultiplier={1.5} style={styles.noticeText}>
        {message}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={styles.retryButton}>
        <Text maxFontSizeMultiplier={1.5} style={styles.retryText}>
          Retry
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function CustomerExploreScreen() {
  const dispatch = useDispatch();
  const { contentPadding, width } = useResponsiveMetrics();
  const cardCellWidth = (width - contentPadding * 2 + CARD_ROW_GUTTER_COMPENSATION) / 2;
  const { showToast } = useToast();
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const {
    categories,
    error: catalogError,
    catalogUpdatedAt,
    deals,
    featuredItems,
    hasData: hasCatalogData,
    isInitialLoading,
    isRefreshing,
    items,
    requestCatalog,
  } = useCatalog();

  const selectedCategoryName = useMemo(() => {
    const category = categories.find((item) => item.id === selectedCategory);
    return category?.name ?? 'All';
  }, [categories, selectedCategory]);

  const filteredItems = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    // Full products only by default; add-ons remain reachable via their chip.
    const sourceItems = selectedCategory === 'all' ? featuredItems : items;

    return sourceItems.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.categoryId === selectedCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [featuredItems, items, searchText, selectedCategory]);

  const handleCategorySelect = useCallback((categoryId) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleFoodPress = useCallback((item) => {
    router.push(`/customer/food/${item.id}`);
  }, []);

  const handleAddPress = useCallback(
    (item) => {
      const result = dispatch(addCartItem(item));
      showToast({
        message:
          result.status === 'configuration-conflict'
            ? `Edit ${item.name}'s extras in your cart before adding a different version.`
            : `${item.name} added to cart`,
        type: result.status === 'configuration-conflict' ? 'error' : 'success',
      });
    },
    [dispatch, showToast]
  );

  const handleAddDeal = useCallback(
    (deal) => {
      dispatch(addDeal(deal));
      showToast({ message: `${deal.name} added to cart`, type: 'success' });
    },
    [dispatch, showToast]
  );

  const handleFilterPress = useCallback(() => {
    showToast({ message: 'Filters are not available yet', type: 'error' });
  }, [showToast]);

  const handleRefresh = useCallback(() => requestCatalog(), [requestCatalog]);

  const listHeader = useMemo(
    () => (
      <View>
        <View style={styles.headerContainer}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
            Explore
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
            Find your next favorite meal
          </Text>
        </View>

        <SearchBar
          onChangeText={setSearchText}
          onFilterPress={handleFilterPress}
          placeholder="Search burgers, pizza, pasta..."
          value={searchText}
        />

        <CategoryFilter
          categories={categories}
          onSelect={handleCategorySelect}
          selectedId={selectedCategory}
          title="Categories"
        />
        <DealsSection
          key={selectedCategory}
          allDeals={deals}
          filter={getDealFilter(selectedCategory, categories)}
          onAdd={handleAddDeal}
          refreshKey={catalogUpdatedAt}
        />

        {isRefreshing && hasCatalogData ? (
          <Text maxFontSizeMultiplier={1.5} style={styles.refreshText}>
            Updating menu...
          </Text>
        ) : null}
        {catalogError && hasCatalogData ? (
          <NoticeRow
            disabled={isRefreshing}
            message="Couldn't refresh. Showing saved menu."
            onPress={() => requestCatalog()}
          />
        ) : null}
        {catalogError && !hasCatalogData ? (
          <NoticeRow
            disabled={isRefreshing}
            message="Couldn't load the menu."
            onPress={() => requestCatalog()}
          />
        ) : null}

        <View style={styles.resultsHeader}>
          <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
            {selectedCategoryName}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.countText}>
            {filteredItems.length} {filteredItems.length === 1 ? 'ITEM' : 'ITEMS'}
          </Text>
        </View>
      </View>
    ),
    [
      catalogError,
      categories,
      catalogUpdatedAt,
      deals,
      filteredItems.length,
      handleCategorySelect,
      handleAddDeal,
      handleFilterPress,
      hasCatalogData,
      isRefreshing,
      requestCatalog,
      searchText,
      selectedCategory,
      selectedCategoryName,
    ]
  );

  const renderFoodItem = useCallback(
    ({ item }) => (
      <View style={{ width: cardCellWidth }}>
        <FoodCard
          imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
          onAddPress={() => handleAddPress(item)}
          onPress={() => handleFoodPress(item)}
          price={item.priceLabel}
          title={item.name}
        />
      </View>
    ),
    [cardCellWidth, handleAddPress, handleFoodPress]
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <FlatList
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: contentPadding,
            paddingTop: Platform.OS === 'web' ? 88 : 12,
          },
        ]}
        data={isInitialLoading ? EMPTY_ITEMS : filteredItems}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          isInitialLoading ? null : (
            <View style={styles.emptyState}>
              <Text maxFontSizeMultiplier={1.3} style={styles.emptyTitle}>
                No items found
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.emptyText}>
                Try a different search or category.
              </Text>
            </View>
          )
        }
        ListHeaderComponent={isInitialLoading ? <ExploreSkeleton /> : listHeader}
        numColumns={2}
        refreshControl={
          <RefreshControl
            colors={[Brand.primary]}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
            tintColor={Brand.primary}
          />
        }
        renderItem={renderFoodItem}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  listContent: {
    paddingBottom: 24,
    flexGrow: 1,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginHorizontal: -8,
  },
  headerContainer: {
    marginBottom: 20,
  },
  title: {
    fontFamily: AppFonts.extrabold,
    fontSize: 28,
    lineHeight: 34,
    color: Brand.text,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textSecondary,
  },
  refreshText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginBottom: 8,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  noticeText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.danger,
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retryText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: AppFonts.extrabold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
  },
  countText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
    color: Brand.textMuted,
    letterSpacing: 0.5,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: Brand.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textSecondary,
    textAlign: 'center',
  },
});
