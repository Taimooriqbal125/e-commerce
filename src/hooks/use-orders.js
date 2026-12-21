import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { useToast } from '@/components/ui/toast';
import {
  loadOrders,
  selectCanLoadMoreOrders,
  selectIsOrdersInitialLoading,
  selectIsOrdersLoadingMore,
  selectIsOrdersRefreshing,
  selectOrders,
  selectOrdersHasData,
  selectOrdersLastUpdated,
  selectOrdersListError,
  selectOrdersPagination,
} from '@/features/orders/order-slice';

/** Order history is refetched on focus after this window. */
export const ORDERS_STALE_MS = 120_000;

/**
 * Shared across hook instances (the tab and the detail screen can both be
 * mounted) so every refresh carries a globally monotonic id and the slice can
 * drop any response older than the latest request.
 */
let nextRequestId = 0;

function createRequestId() {
  nextRequestId += 1;
  return nextRequestId;
}

/**
 * Stale-while-revalidate access to the customer order list, mirroring
 * `useCatalog`: page 1 loads on focus when the list is missing or old, and
 * `loadMoreOrders` walks the remaining pages for infinite scroll.
 */
export function useOrders({ autoRefresh = true } = {}) {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const lastAttemptRef = useRef(0);

  const orders = useSelector(selectOrders);
  const error = useSelector(selectOrdersListError);
  const hasData = useSelector(selectOrdersHasData);
  const lastUpdated = useSelector(selectOrdersLastUpdated);
  const pagination = useSelector(selectOrdersPagination);
  const isInitialLoading = useSelector(selectIsOrdersInitialLoading);
  const isRefreshing = useSelector(selectIsOrdersRefreshing);
  const isLoadingMore = useSelector(selectIsOrdersLoadingMore);
  const canLoadMore = useSelector(selectCanLoadMoreOrders);

  const requestOrders = useCallback(
    async ({ silent = false } = {}) => {
      try {
        await dispatch(
          loadOrders({ page: 1, mode: 'refresh', requestId: createRequestId() })
        ).unwrap();
      } catch (requestError) {
        // A stale refresh failure keeps the visible list without a toast; the
        // screen shows an inline Retry notice instead.
        if (silent || requestError?.message == null) return;
        showToast({
          message: requestError.message,
          type: 'error',
        });
      }
    },
    [dispatch, showToast]
  );

  const loadMoreOrders = useCallback(async () => {
    if (isLoadingMore || isRefreshing || !canLoadMore) return;

    try {
      await dispatch(
        loadOrders({
          page: pagination.currentPage + 1,
          mode: 'append',
          requestId: null,
        })
      ).unwrap();
    } catch (requestError) {
      showToast({
        message: requestError?.message ?? 'Could not load more orders. Please try again.',
        type: 'error',
      });
    }
  }, [canLoadMore, dispatch, isLoadingMore, isRefreshing, pagination.currentPage, showToast]);

  useFocusEffect(
    useCallback(() => {
      if (!autoRefresh) return;
      if (isRefreshing || isInitialLoading || isLoadingMore) return;

      const now = Date.now();
      if (now - lastAttemptRef.current < ORDERS_STALE_MS) return;
      if (hasData && lastUpdated && now - lastUpdated < ORDERS_STALE_MS) return;

      lastAttemptRef.current = now;
      requestOrders({ silent: hasData });
    }, [autoRefresh, hasData, isInitialLoading, isLoadingMore, isRefreshing, lastUpdated, requestOrders])
  );

  return {
    orders,
    error,
    hasData,
    isInitialLoading,
    isRefreshing,
    isLoadingMore,
    canLoadMore,
    requestOrders,
    loadMoreOrders,
  };
}
