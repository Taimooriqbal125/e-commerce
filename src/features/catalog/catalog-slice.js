import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { fetchCatalog } from '@/features/catalog/catalog-service';

/** Stale catalog data stays on screen while a background refresh runs. */
export const CATALOG_STALE_MS = 120_000;

export const loadCatalog = createAsyncThunk(
  'catalog/load',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCatalog();
    } catch (error) {
      return rejectWithValue({
        message: error?.message ?? 'Could not load the menu. Please try again.',
        fieldErrors: error?.fieldErrors ?? {},
      });
    }
  }
);

const initialState = {
  status: 'idle',
  pendingAction: null,
  catalog: null,
  error: null,
  lastUpdated: null,
};

const EMPTY_LIST = [];

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    clearCatalogError(state) {
      state.error = null;
      if (state.status === 'failed') {
        state.status = 'idle';
        state.pendingAction = null;
      }
    },
    resetCatalogState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadCatalog.pending, (state) => {
        state.status = 'loading';
        state.pendingAction = 'load';
        state.error = null;
      })
      .addCase(loadCatalog.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.pendingAction = null;
        state.catalog = action.payload ?? null;
        state.lastUpdated = Date.now();
        state.error = null;
      })
      .addCase(loadCatalog.rejected, (state, action) => {
        state.status = 'failed';
        state.pendingAction = null;
        state.error = action.payload?.message ?? 'Could not load the menu. Please try again.';
      });
  },
});

export const { clearCatalogError, resetCatalogState } = catalogSlice.actions;

export const selectCatalogStatus = (state) => state.catalog.status;
export const selectCatalogPendingAction = (state) => state.catalog.pendingAction;
export const selectCatalog = (state) => state.catalog.catalog;
export const selectCatalogError = (state) => state.catalog.error;
export const selectCatalogLastUpdated = (state) => state.catalog.lastUpdated;
export const selectHasCatalogData = (state) => Boolean(state.catalog.catalog);
export const selectIsCatalogInitialLoading = (state) =>
  state.catalog.pendingAction === 'load' && !state.catalog.catalog;
export const selectIsCatalogRefreshing = (state) =>
  state.catalog.pendingAction === 'load' && Boolean(state.catalog.catalog);
export const selectCatalogCategories = (state) => state.catalog.catalog?.categories ?? EMPTY_LIST;
export const selectCatalogItems = (state) => state.catalog.catalog?.items ?? EMPTY_LIST;
export const selectCatalogDeals = (state) => state.catalog.catalog?.deals ?? EMPTY_LIST;
export const selectCatalogRestaurant = (state) => state.catalog.catalog?.restaurant ?? null;

export default catalogSlice.reducer;
