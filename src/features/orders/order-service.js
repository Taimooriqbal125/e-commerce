/**
 * Order API boundary.
 *
 * Quote, order creation and the order list all require the customer bearer
 * token. Screens and slices only see normalized totals/items here, never raw
 * axios responses.
 */
import axios from 'axios';

import { API_BASE_URL, ORDER_ENDPOINTS, REQUEST_TIMEOUT_MS } from '@/constants/api';
import {
  assertSuccessfulBody,
  AuthError,
  normalizeHttpError,
} from '@/features/auth/auth-service';
import {
  buildCartRequestPayload,
  buildOrderRequestPayload,
} from '@/features/orders/order-payload';

export { buildCartRequestPayload, buildOrderRequestPayload } from '@/features/orders/order-payload';

const QUOTE_FALLBACK = 'Could not calculate your order total. Please try again.';
const ORDER_FALLBACK = 'Could not place your order. Please try again.';
const LIST_FALLBACK = 'Could not load your orders. Please try again.';

function bearerConfig(token) {
  return {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    timeout: REQUEST_TIMEOUT_MS,
  };
}

function normalizeText(value) {
  return (value ?? '').trim();
}

function normalizeMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;

  return Math.round(amount * 100) / 100;
}

function assertCartLines(payload) {
  if (!payload.items?.length && !payload.deals?.length) {
    throw new AuthError('Your cart is empty. Add a product or deal before continuing.', 'items', {
      items: 'Your cart is empty. Add an item or deal before continuing.',
    });
  }
}

function normalizeQuote(payload) {
  const data = payload?.data ?? payload;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AuthError(QUOTE_FALLBACK);
  }

  return {
    subtotal: normalizeMoney(data.subtotal),
    deliveryCharge: normalizeMoney(data.delivery_charge),
    total: normalizeMoney(data.total),
    paymentMethod: normalizeText(data.payment_method) || 'cod',
  };
}

function normalizeOrderItem(item) {
  const menuItemId = Number(item?.menu_item_id);
  if (!Number.isInteger(menuItemId) || menuItemId <= 0) return null;

  return {
    menuItemId,
    name: normalizeText(item?.name),
    quantity: Number(item?.quantity) || 0,
    unitPrice: normalizeMoney(item?.unit_price),
    total: normalizeMoney(item?.total),
    addOns: (Array.isArray(item?.add_ons) ? item.add_ons : [])
      .map((addOn) => ({
        id: addOn?.id == null ? null : String(addOn.id),
        name: normalizeText(addOn?.name),
        extraPrice: normalizeMoney(addOn?.extra_price ?? addOn?.price),
      }))
      .filter((addOn) => addOn.name),
  };
}

function normalizeOrderEntity(data, replayed = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AuthError(ORDER_FALLBACK);
  }

  const items = Array.isArray(data.items)
    ? data.items.map(normalizeOrderItem).filter(Boolean)
    : [];

  return {
    id: data.id ?? null,
    status: normalizeText(data.status),
    paymentMethod: normalizeText(data.payment_method) || 'cod',
    subtotal: normalizeMoney(data.subtotal),
    deliveryCharge: normalizeMoney(data.delivery_charge),
    total: normalizeMoney(data.total),
    deliveryAddress: normalizeText(data.delivery_address),
    deliveryNotes: normalizeText(data.delivery_notes),
    createdAt: normalizeText(data.created_at),
    items,
    deals: Array.isArray(data.deals) ? data.deals : [],
    replayed: Boolean(replayed),
  };
}

function normalizeOrder(payload, replayed) {
  const data = payload?.data ?? payload;

  return normalizeOrderEntity(
    data,
    replayed ?? payload?.replayed ?? data?.replayed ?? false
  );
}

function normalizeOrderList(payload, requestedPage, requestedPerPage) {
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  // A single malformed row must not take down the whole list.
  const orders = rows
    .filter((row) => row && typeof row === 'object' && !Array.isArray(row))
    .map((row) => normalizeOrderEntity(row, false));

  const pagination = payload?.pagination ?? {};
  const lastPage = Number(pagination.last_page);

  return {
    orders,
    pagination: {
      currentPage: Number(pagination.current_page) || requestedPage,
      perPage: Number(pagination.per_page) || requestedPerPage,
      total: Number(pagination.total) || orders.length,
      lastPage: Number.isInteger(lastPage) && lastPage > 0 ? lastPage : requestedPage,
    },
  };
}

export async function fetchOrderQuote(token, cart) {
  const cartPayload = buildCartRequestPayload(cart);
  assertCartLines(cartPayload);

  let response;

  try {
    response = await axios.post(
      `${API_BASE_URL}${ORDER_ENDPOINTS.quote}`,
      cartPayload,
      bearerConfig(token)
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to calculate your order total.',
      fallbackMessage: QUOTE_FALLBACK,
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, QUOTE_FALLBACK);

  return normalizeQuote(body);
}

export async function submitOrder(token, payload) {
  const cartPayload = buildCartRequestPayload(payload);
  assertCartLines(cartPayload);

  const idempotencyKey = normalizeText(payload?.idempotencyKey);
  const deliveryAddress = normalizeText(payload?.deliveryAddress);

  if (!idempotencyKey) {
    throw new AuthError('Could not prepare your order. Please try again.');
  }

  if (!deliveryAddress) {
    const message = 'Please enter a delivery address.';
    throw new AuthError(message, 'delivery_address', { delivery_address: message });
  }

  const orderBody = buildOrderRequestPayload({
        ...payload,
        idempotencyKey,
        deliveryAddress,
        deliveryNotes: normalizeText(payload?.deliveryNotes),
      });
  let response;

  try {
    try {
      response = await axios.post(`${API_BASE_URL}${ORDER_ENDPOINTS.create}`, orderBody, bearerConfig(token));
    } catch (error) {
      if (!['ECONNABORTED', 'ETIMEDOUT'].includes(error?.code) || error?.response) throw error;
      response = await axios.post(`${API_BASE_URL}${ORDER_ENDPOINTS.create}`, orderBody, bearerConfig(token));
    }
  } catch (error) {
    const apiError = error?.response?.data?.error;
    if (apiError?.code === 'LOW_STOCK_CONFIRMATION_REQUIRED') {
      const stockError = new AuthError(apiError.message || 'Some items have insufficient stock.');
      stockError.code = apiError.code;
      stockError.stockWarnings = (Array.isArray(apiError.details?.warnings) ? apiError.details.warnings : [])
        .filter((warning) => warning && typeof warning === 'object')
        .map((warning) => ({
          menuItems: Array.isArray(warning.menu_items)
            ? warning.menu_items.filter((name) => typeof name === 'string' && name.trim())
            : [],
          stockItem: typeof warning.stock_item === 'string' ? warning.stock_item : '',
          required: warning.required == null ? null : String(warning.required),
          available: warning.available == null ? null : String(warning.available),
          unit: typeof warning.unit === 'string' ? warning.unit : '',
        }));
      throw stockError;
    }
    if (!error?.response) {
      const timeoutError = new AuthError('Could not confirm your order. Retry to check the same order.');
      timeoutError.code = 'ORDER_TIMEOUT';
      throw timeoutError;
    }
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to place your order.',
      fallbackMessage: ORDER_FALLBACK,
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, ORDER_FALLBACK);

  return normalizeOrder(body, body?.replayed);
}

/**
 * Paged order history. Page 1 replaces the list upstream; later pages append.
 */
export async function fetchOrders(token, { page = 1, perPage = 15 } = {}) {
  const requestedPage = Number.isInteger(page) && page > 0 ? page : 1;
  const requestedPerPage = Number.isInteger(perPage) && perPage > 0 ? perPage : 15;

  let response;

  try {
    response = await axios.get(
      `${API_BASE_URL}${ORDER_ENDPOINTS.list}`,
      {
        ...bearerConfig(token),
        params: { page: requestedPage, per_page: requestedPerPage },
      }
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to view your orders.',
      fallbackMessage: LIST_FALLBACK,
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, LIST_FALLBACK);

  return normalizeOrderList(body, requestedPage, requestedPerPage);
}
