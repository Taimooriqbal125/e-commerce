import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { selectCartDeals, selectCartItems } from '@/features/cart/cart-slice';
import { getCartAddOns } from '@/features/cart/cart-add-ons';
import {
  clearOrderQuote,
  loadOrderQuote,
  selectOrderQuote,
  selectOrderQuoteError,
  selectOrderQuotePendingSignature,
  selectOrderQuoteSignature,
  selectOrderQuoteStatus,
} from '@/features/orders/order-slice';

let nextQuoteRequestId = 0;

/**
 * Stable fingerprint of the current cart payload.
 *
 * The API payload is `[menu_item_id, quantity]` pairs, so this is the exact
 * input the quote is calculated from — changing any quantity changes it.
 */
function buildCartSignature(items, deals) {
  return JSON.stringify({
    items: items
      .map((item) => ({
        id: item.id,
        quantity: item.quantity,
        addOns: getCartAddOns(item).map(({ id, quantity }) => ({ id, quantity })),
      }))
      .sort((left, right) => String(left.id).localeCompare(String(right.id), undefined, { numeric: true })),
    deals: deals
      .map((deal) => ({ id: deal.id, quantity: deal.quantity }))
      .sort((left, right) => String(left.id).localeCompare(String(right.id), undefined, { numeric: true })),
  });
}

/**
 * Loads the live order quote for the current cart and keeps it in sync.
 *
 * - Requests only when the cart signature changes (or on explicit retry).
 * - Latest request wins: the slice ignores stale responses by request id, so
 *   rapid quantity taps cannot leave an outdated total on screen.
 * - A quote is only "ready" when its signature matches the cart, which is what
 *   gates the checkout action.
 */
export function useOrderQuote() {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const deals = useSelector(selectCartDeals);
  const quote = useSelector(selectOrderQuote);
  const quoteStatus = useSelector(selectOrderQuoteStatus);
  const quoteError = useSelector(selectOrderQuoteError);
  const quoteSignature = useSelector(selectOrderQuoteSignature);
  const pendingSignature = useSelector(selectOrderQuotePendingSignature);

  const signature = useMemo(() => buildCartSignature(items, deals), [deals, items]);
  const lastRequestedRef = useRef(null);

  const requestQuote = useCallback(() => {
    if (items.length === 0 && deals.length === 0) return null;

    nextQuoteRequestId += 1;
    return dispatch(
      loadOrderQuote({ items, deals, requestId: nextQuoteRequestId, signature })
    );
  }, [deals, dispatch, items, signature]);

  useEffect(() => {
    if (items.length === 0 && deals.length === 0) {
      lastRequestedRef.current = '';
      if (quoteStatus !== 'idle' || quote || quoteSignature) dispatch(clearOrderQuote());
      return;
    }

    if (quoteSignature === signature || pendingSignature === signature) return;
    if (lastRequestedRef.current === signature) return;

    lastRequestedRef.current = signature;
    requestQuote();
  }, [deals.length, dispatch, items.length, pendingSignature, quote, quoteSignature, quoteStatus, requestQuote, signature]);

  const hasCartLines = items.length > 0 || deals.length > 0;
  const isQuoteReady = hasCartLines && Boolean(quote) && quoteSignature === signature;
  const isQuoteLoading =
    hasCartLines && !isQuoteReady && (quoteStatus === 'loading' || pendingSignature === signature);
  const isQuoteFailed = hasCartLines && !isQuoteReady && !isQuoteLoading && quoteStatus === 'failed';

  const refreshQuote = useCallback(async () => {
    const action = await requestQuote();
    return Boolean(action && loadOrderQuote.fulfilled.match(action));
  }, [requestQuote]);

  return {
    items,
    deals,
    signature,
    quote,
    quoteStatus,
    quoteError,
    isQuoteReady,
    isQuoteLoading,
    isQuoteFailed,
    retryQuote: requestQuote,
    refreshQuote,
  };
}
