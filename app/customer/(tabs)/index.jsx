import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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

import { HomeSkeleton } from '@/components/home/catalog-skeleton';
import { CategoryFilter } from '@/components/home/category-filter';
import { DealsSection } from '@/components/home/deals-section';
import { FoodCard } from '@/components/home/food-card';
import { HomeHeader } from '@/components/home/home-header';
import { PromoBanner } from '@/components/home/promo-banner';
import { SearchBar } from '@/components/home/search-bar';
import { useToast } from '@/components/ui/toast';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { addCartItem, addDeal, selectCartCount } from '@/features/cart/cart-slice';
import {
  loadProfile,
  PROFILE_STALE_MS,
  selectProfile,
  selectProfileHasData,
  selectProfileLastUpdated,
  selectProfilePendingAction,
} from '@/features/profile/profile-slice';
import { useCatalog } from '@/hooks/use-catalog';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

const EMPTY_ITEMS = [];
const ADDRESS_MAX_LENGTH = 28;
// The two-column row has -8 margins on both sides; include that compensation
// so a fixed cell keeps the same width as a normal flex-grown card.
const CARD_ROW_GUTTER_COMPENSATION = 16;

function truncateAddress(address) {
  const value = (address ?? '').trim();
  if (!value) return null;
  if (value.length <= ADDRESS_MAX_LENGTH) return value;

  return `${value.slice(0, ADDRESS_MAX_LENGTH).trimEnd()}…`;
}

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

export default function CustomerHomeScreen() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { contentPadding, width } = useResponsiveMetrics();
  const cardCellWidth = (width - contentPadding * 2 + CARD_ROW_GUTTER_COMPENSATION) / 2;
  const lastProfileAttemptRef = useRef(0);

  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const {
    categories,
    error: catalogError,
    deals,
    featuredItems,
    hasData: hasCatalogData,
    isInitialLoading,
    isRefreshing,
    items,
    requestCatalog,
  } = useCatalog();

  const cartCount = useSelector(selectCartCount);
  const profile = useSelector(selectProfile);
  const profileHasData = useSelector(selectProfileHasData);
  const profileLastUpdated = useSelector(selectProfileLastUpdated);
  const profilePending = useSelector(selectProfilePendingAction);

  const requestProfile = useCallback(
    async ({ silent = false } = {}) => {
      try {
        await dispatch(loadProfile()).unwrap();
      } catch (error) {
        if (silent || error?.meta?.condition) return;
        showToast({
          message: error?.message ?? 'Could not load your delivery address.',
          type: 'error',
        });
      }
    },
    [dispatch, showToast]
  );

  // The header address uses the existing profile cache with the same 2-minute
  // stale-while-revalidate window as the Profile screen.
  useFocusEffect(
    useCallback(() => {
      if (profilePending) return;

      const now = Date.now();
      if (now - lastProfileAttemptRef.current < PROFILE_STALE_MS) return;
      if (profileHasData && profileLastUpdated && now - profileLastUpdated < PROFILE_STALE_MS) {
        return;
      }

      lastProfileAttemptRef.current = now;
      requestProfile({ silent: profileHasData });
    }, [profileHasData, profileLastUpdated, profilePending, requestProfile])
  );

  const handleProfilePress = useCallback(() => {
    router.push('/customer/profile');
  }, []);

  const handleCartPress = useCallback(() => {
    router.push('/customer/cart');
  }, []);

  const handleSearchSubmit = useCallback(() => {}, []);

  const handleFilterPress = useCallback(() => {}, []);

  const handlePromoPress = useCallback(() => {
    router.push('/customer/explore');
  }, []);

  const handleViewAllPress = useCallback(() => {
    router.push('/customer/explore');
  }, []);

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
        type: result.status === 'configuration-conflict' ? 'info' : 'success',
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

  const handleRefresh = useCallback(() => requestCatalog(), [requestCatalog]);

  const visibleItems = useMemo(() => {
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

  const deliveryLabel = truncateAddress(profile?.delivery_address) ?? 'Guest';

  const listHeader = useMemo(
    () => (
      <View>
        <HomeHeader
          cartCount={cartCount}
          onCartPress={handleCartPress}
          onProfilePress={handleProfilePress}
          userName={deliveryLabel}
        />
        <SearchBar
          onChangeText={setSearchText}
          onFilterPress={handleFilterPress}
          onSubmit={handleSearchSubmit}
          value={searchText}
        />
        <PromoBanner
          imageSource={{
            uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=80',
          }}
          onPress={handlePromoPress}
        />
        <CategoryFilter
          categories={categories}
          onSelect={handleCategorySelect}
          onViewAllPress={handleViewAllPress}
          selectedId={selectedCategory}
        />
        <DealsSection deals={deals} onAdd={handleAddDeal} />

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

        <View style={styles.popularHeader}>
          <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
            Popular Near You
          </Text>
          <TouchableOpacity
            accessibilityLabel="View all food"
            accessibilityRole="button"
            hitSlop={8}
            onPress={handleViewAllPress}>
            <Text maxFontSizeMultiplier={1.3} style={styles.viewAllText}>
              View all
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    ),
    [
      cartCount,
      catalogError,
      categories,
      deals,
      deliveryLabel,
      handleCartPress,
      handleCategorySelect,
      handleAddDeal,
      handleFilterPress,
      handleProfilePress,
      handlePromoPress,
      handleSearchSubmit,
      handleViewAllPress,
      hasCatalogData,
      isRefreshing,
      requestCatalog,
      searchText,
      selectedCategory,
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
            paddingTop: Platform.OS === 'web' ? 88 : 8,
          },
        ]}
        data={isInitialLoading ? EMPTY_ITEMS : visibleItems}
        keyExtractor={(item) => item.id}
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
        ListHeaderComponent={isInitialLoading ? <HomeSkeleton /> : listHeader}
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
  popularHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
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
