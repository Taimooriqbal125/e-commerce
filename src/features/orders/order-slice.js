import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { selectToken } from '@/features/auth/auth-slice';
import { fetchOrderQuote, fetchOrders, submitOrder } from '@/features/orders/order-service';

const LIST_FALLBACK = 'Could not load your orders. Please try again.';

function getToken(getState) {
  const token = selectToken(getState());

  if (!token) {
    const error = new Error('Your session has expired. Please sign in again.');
    error.fieldErrors = {};
    throw error;
  }

  return token;
}

function toFailure(error, fallbackMessage) {
  return {
    message: error?.message ?? fallbackMessage,
    fieldErrors: error?.fieldErrors ?? {},
    code: error?.code ?? null,
    stockWarnings: error?.stockWarnings ?? [],
  };
}

export const loadOrderQuote = createAsyncThunk(
  'order/loadQuote',
  async ({ items, deals, requestId, signature }, { getState, rejectWithValue }) => {
    try {
      return {
        requestId,
        signature,
        quote: await fetchOrderQuote(getToken(getState), { items, deals }),
      };
    } catch (error) {
      return rejectWithValue({
        requestId,
        signature,
        ...toFailure(error, 'Could not calculate your order total. Please try again.'),
      });
    }
  }
);

export const placeOrder = createAsyncThunk(
  'order/place',
  async (payload, { getState, rejectWithValue }) => {
    try {
      return await submitOrder(getToken(getState), payload);
    } catch (error) {
      return rejectWithValue(toFailure(error, 'Could not place your order. Please try again.'));
    }
  }
);

/**
 * Paged order history.
 *
 * `mode: 'refresh'` loads page 1 and replaces the list (latest request wins via
 * `requestId`); `mode: 'append'` fetches the next page and is only applied when
 * it is exactly the page after the one already shown, so a refresh that lands
 * in between silently drops the stale append.
 */
export const loadOrders = createAsyncThunk(
  'order/loadList',
  async ({ page = 1, mode = 'refresh', requestId = null }, { getState, rejectWithValue }) => {
    try {
      const result = await fetchOrders(getToken(getState), { page });
      return { requestId, mode, page, ...result };
    } catch (error) {
      return rejectWithValue({
        requestId,
        mode,
        page,
        ...toFailure(error, LIST_FALLBACK),
      });
    }
  }
);

const initialState = {
  quoteStatus: 'idle',
  quote: null,
  quoteError: null,
  quoteFieldErrors: {},
  quoteRequestId: null,
  quoteSignature: null,
  quotePendingSignature: null,
  orderStatus: 'idle',
  order: null,
  orderError: null,
  orderFieldErrors: {},
  listStatus: 'idle',
  listRefreshing: false,
  listLoadingMore: false,
  listError: null,
  orders: [],
  pagination: { currentPage: 0, perPage: 15, total: 0, lastPage: 1 },
  listUpdatedAt: null,
  listRequestId: 0,
};

const orderSlice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    clearOrderQuote(state) {
      state.quoteStatus = 'idle';
      state.quote = null;
      state.quoteError = null;
      state.quoteFieldErrors = {};
      state.quoteRequestId = null;
      state.quoteSignature = null;
      state.quotePendingSignature = null;
    },
    clearOrderError(state) {
      state.orderError = null;
      state.orderFieldErrors = {};
      if (state.orderStatus === 'failed') state.orderStatus = 'idle';
    },
    resetOrderState() {
      // Fresh arrays/objects so the shared `initialState` never aliases live
      // state after a reset (append mutates `orders` in place).
      return {
        ...initialState,
        orders: [],
        pagination: { ...initialState.pagination },
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadOrderQuote.pending, (state, action) => {
        state.quoteStatus = 'loading';
        state.quoteRequestId = action.meta.arg.requestId;
        state.quotePendingSignature = action.meta.arg.signature ?? null;
        state.quoteError = null;
        state.quoteFieldErrors = {};
      })
      .addCase(loadOrderQuote.fulfilled, (state, action) => {
        if (action.payload.requestId !== state.quoteRequestId) return;

        state.quoteStatus = 'succeeded';
        state.quote = action.payload.quote;
        state.quoteSignature = action.payload.signature ?? null;
        state.quotePendingSignature = null;
        state.quoteError = null;
        state.quoteFieldErrors = {};
      })
      .addCase(loadOrderQuote.rejected, (state, action) => {
        if (action.payload?.requestId !== state.quoteRequestId) return;

        state.quoteStatus = 'failed';
        state.quote = null;
        state.quoteSignature = null;
        state.quotePendingSignature = null;
        state.quoteError =
          action.payload?.message ?? 'Could not calculate your order total. Please try again.';
        state.quoteFieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(placeOrder.pending, (state) => {
        state.orderStatus = 'loading';
        state.orderError = null;
        state.orderFieldErrors = {};
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.orderStatus = 'succeeded';
        state.order = action.payload ?? null;
        state.orderError = null;
        state.orderFieldErrors = {};
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.orderStatus = 'failed';
        state.orderError = action.payload?.message ?? 'Could not place your order. Please try again.';
        state.orderFieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(loadOrders.pending, (state, action) => {
        const page = action.meta.arg.page ?? 1;
        const requestId = action.meta.arg.requestId ?? null;

        if (page <= 1) {
          state.listRequestId = requestId ?? state.listRequestId + 1;
          state.listStatus = 'loading';
          // Refreshing over existing data must not blank the screen.
          state.listRefreshing = state.orders.length > 0;
          state.listError = null;
        } else {
          state.listLoadingMore = true;
        }
      })
      .addCase(loadOrders.fulfilled, (state, action) => {
        const { requestId, mode, page, orders, pagination } = action.payload;

        if (mode === 'append') {
          state.listLoadingMore = false;

          // Only the exact next page may be appended; anything else is stale.
          if (page !== state.pagination.currentPage + 1) return;

          const seen = new Set(state.orders.map((order) => order.id));
          for (const order of orders) {
            if (order.id == null || !seen.has(order.id)) {
              state.orders.push(order);
              if (order.id != null) seen.add(order.id);
            }
          }

          if (pagination.currentPage > state.pagination.currentPage) {
            state.pagination = pagination;
          } else {
            // The server did not advance the page — treat history as exhausted
            // so `onEndReached` cannot request the same page forever.
            state.pagination = { ...state.pagination, lastPage: state.pagination.currentPage };
          }
          state.listUpdatedAt = Date.now();
          return;
        }

        // A newer refresh already started — this response is outdated.
        if (requestId != null && requestId !== state.listRequestId) return;

        state.orders = orders;
        state.pagination = pagination;
        state.listStatus = 'succeeded';
        state.listRefreshing = false;
        state.listUpdatedAt = Date.now();
        state.listError = null;
      })
      .addCase(loadOrders.rejected, (state, action) => {
        const mode = action.payload?.mode ?? action.meta.arg.mode ?? 'refresh';
        const requestId = action.payload?.requestId ?? null;

        if (mode === 'append') {
          state.listLoadingMore = false;
          return;
        }

        if (requestId != null && requestId !== state.listRequestId) return;

        state.listStatus = 'failed';
        state.listRefreshing = false;
        state.listError = action.payload?.message ?? LIST_FALLBACK;
      });
  },
});

export const { clearOrderQuote, clearOrderError, resetOrderState } = orderSlice.actions;

export const selectOrderQuoteStatus = (state) => state.order.quoteStatus;
export const selectOrderQuote = (state) => state.order.quote;
export const selectOrderQuoteError = (state) => state.order.quoteError;
export const selectOrderQuoteFieldErrors = (state) => state.order.quoteFieldErrors;
export const selectOrderQuoteSignature = (state) => state.order.quoteSignature;
export const selectOrderQuotePendingSignature = (state) => state.order.quotePendingSignature;
export const selectOrderStatus = (state) => state.order.orderStatus;
export const selectOrder = (state) => state.order.order;
export const selectOrderError = (state) => state.order.orderError;
export const selectOrderFieldErrors = (state) => state.order.orderFieldErrors;
export const selectIsOrderSubmitting = (state) => state.order.orderStatus === 'loading';

export const selectOrders = (state) => state.order.orders;
export const selectOrdersPagination = (state) => state.order.pagination;
export const selectOrdersListStatus = (state) => state.order.listStatus;
export const selectOrdersListError = (state) => state.order.listError;
export const selectOrdersLastUpdated = (state) => state.order.listUpdatedAt;
export const selectOrdersHasData = (state) => state.order.orders.length > 0;
export const selectIsOrdersInitialLoading = (state) =>
  state.order.listStatus === 'loading' && state.order.orders.length === 0;
export const selectIsOrdersRefreshing = (state) => state.order.listRefreshing;
export const selectIsOrdersLoadingMore = (state) => state.order.listLoadingMore;
export const selectCanLoadMoreOrders = (state) =>
  state.order.orders.length > 0 &&
  state.order.listStatus !== 'failed' &&
  state.order.pagination.currentPage < state.order.pagination.lastPage;
export const selectOrderById = (orderId) => (state) => {
  const id = Number(orderId);
  return state.order.orders.find((order) => order.id === id) ?? null;
};

export default orderSlice.reducer;
