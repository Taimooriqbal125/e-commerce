import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { useToast } from '@/components/ui/toast';
import {
  CATALOG_STALE_MS,
  loadCatalog,
  selectCatalogCategories,
  selectCatalogDeals,
  selectCatalogError,
  selectCatalogItems,
  selectCatalogLastUpdated,
  selectCatalogPendingAction,
  selectCatalogRestaurant,
  selectHasCatalogData,
  selectIsCatalogInitialLoading,
  selectIsCatalogRefreshing,
} from '@/features/catalog/catalog-slice';

const ALL_CATEGORY = { id: 'all', name: 'All' };

/**
 * Shared stale-while-revalidate access to the public catalog. Both Home and
 * Explore use it so the single /catalog request is cached in Redux and reused.
 */
export function useCatalog() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const lastAttemptRef = useRef(0);

  const error = useSelector(selectCatalogError);
  const pendingAction = useSelector(selectCatalogPendingAction);
  const lastUpdated = useSelector(selectCatalogLastUpdated);
  const hasData = useSelector(selectHasCatalogData);
  const isInitialLoading = useSelector(selectIsCatalogInitialLoading);
  const isRefreshing = useSelector(selectIsCatalogRefreshing);
  const categoriesFromApi = useSelector(selectCatalogCategories);
  const items = useSelector(selectCatalogItems);
  const deals = useSelector(selectCatalogDeals);
  const restaurant = useSelector(selectCatalogRestaurant);

  const requestCatalog = useCallback(
    async ({ silent = false } = {}) => {
      try {
        await dispatch(loadCatalog()).unwrap();
      } catch (requestError) {
        // A stale refresh failure keeps the menu visible without a toast.
        if (silent || requestError?.meta?.condition) return;
        showToast({
          message: requestError?.message ?? 'Could not load the menu. Please try again.',
          type: 'error',
        });
      }
    },
    [dispatch, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      if (pendingAction) return;

      const now = Date.now();
      if (now - lastAttemptRef.current < CATALOG_STALE_MS) return;
      if (hasData && lastUpdated && now - lastUpdated < CATALOG_STALE_MS) return;

      lastAttemptRef.current = now;
      requestCatalog({ silent: hasData });
    }, [hasData, lastUpdated, pendingAction, requestCatalog])
  );

  const categories = useMemo(
    () => [ALL_CATEGORY, ...categoriesFromApi],
    [categoriesFromApi]
  );

  // The default "All" view should show full products, not add-ons such as
  // "Add Extra" or "Cheese Slice". The Add-ON chip still reads from `items`.
  const featuredItems = useMemo(() => items.filter((item) => !item.isAddOn), [items]);

  return {
    categories,
    featuredItems,
    items,
    deals,
    catalogUpdatedAt: lastUpdated,
    restaurant,
    error,
    hasData,
    isInitialLoading,
    isRefreshing,
    requestCatalog,
  };
}
