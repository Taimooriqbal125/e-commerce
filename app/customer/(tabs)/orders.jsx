import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderCard } from '@/components/orders/order-card';
import { OrderSkeleton } from '@/components/orders/order-skeleton';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { useOrders } from '@/hooks/use-orders';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

const EMPTY_ORDERS = [];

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

export default function CustomerOrdersScreen() {
  const { contentPadding } = useResponsiveMetrics();
  const {
    orders,
    error,
    hasData,
    isInitialLoading,
    isRefreshing,
    isLoadingMore,
    canLoadMore,
    requestOrders,
    loadMoreOrders,
  } = useOrders();

  const handleRefresh = useCallback(() => requestOrders(), [requestOrders]);

  const handleOrderPress = useCallback((order) => {
    router.push(`/customer/order/${order.id}`);
  }, []);

  const handleLoadMore = useCallback(() => {
    loadMoreOrders();
  }, [loadMoreOrders]);

  const listHeader = useMemo(
    () => (
      <View>
        <View style={styles.headerContainer}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
            Orders
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
            Your delivery and order history
          </Text>
        </View>

        {isRefreshing ? (
          <Text maxFontSizeMultiplier={1.5} style={styles.refreshText}>
            Updating orders...
          </Text>
        ) : null}
        {error && hasData ? (
          <NoticeRow
            disabled={isRefreshing}
            message="Couldn't refresh. Showing saved orders."
            onPress={handleRefresh}
          />
        ) : null}
        {error && !hasData ? (
          <NoticeRow message="Couldn't load your orders." onPress={handleRefresh} />
        ) : null}

        {hasData ? (
          <View style={styles.resultsHeader}>
            <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
              History
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.countText}>
              {orders.length} {orders.length === 1 ? 'ORDER' : 'ORDERS'}
            </Text>
          </View>
        ) : null}
      </View>
    ),
    [error, handleRefresh, hasData, isRefreshing, orders.length]
  );

  const renderOrder = useCallback(
    ({ item }) => <OrderCard order={item} onPress={() => handleOrderPress(item)} />,
    [handleOrderPress]
  );

  const renderFooter = useCallback(() => {
    if (!isLoadingMore) return null;

    return (
      <View style={styles.footer}>
        <ActivityIndicator color={Brand.primary} size="small" />
      </View>
    );
  }, [isLoadingMore]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <FlatList
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: contentPadding, paddingTop: Platform.OS === 'web' ? 88 : 12 },
        ]}
        data={isInitialLoading ? EMPTY_ORDERS : orders}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          isInitialLoading ? null : (
            <View style={styles.emptyState}>
              <Text maxFontSizeMultiplier={1.3} style={styles.emptyTitle}>
                {error && !hasData ? 'No orders to show' : 'No orders yet'}
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.emptyText}>
                {error && !hasData
                  ? 'Check your connection and try again.'
                  : 'Orders you place will show up here with live status.'}
              </Text>
              <TouchableOpacity
                accessibilityLabel="Browse the menu"
                accessibilityRole="button"
                onPress={() => router.push('/customer')}
                style={styles.emptyButton}>
                <Text maxFontSizeMultiplier={1.3} style={styles.emptyButtonText}>
                  Browse the menu
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
        ListFooterComponent={renderFooter}
        ListHeaderComponent={isInitialLoading ? <OrderSkeleton /> : listHeader}
        onEndReached={canLoadMore ? handleLoadMore : undefined}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            colors={[Brand.primary]}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
            tintColor={Brand.primary}
          />
        }
        renderItem={renderOrder}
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
    flexGrow: 1,
    paddingBottom: 24,
  },
  headerContainer: {
    marginBottom: 16,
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
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.danger,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
    gap: 10,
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
    maxWidth: 300,
    marginBottom: 20,
  },
  emptyButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.surface,
  },
  footer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
