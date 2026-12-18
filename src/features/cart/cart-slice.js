import { createSlice } from '@reduxjs/toolkit';

import { calculateConfiguredAmount } from './cart-pricing.js';

function normalizeText(value) {
  return (value ?? '').trim();
}

function normalizePrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price)) return 0;

  return Math.round(price * 100) / 100;
}

function normalizeQuantity(value) {
  const quantity = Number(value);
  if (!Number.isFinite(quantity) || quantity < 1) return 1;

  return Math.floor(quantity);
}

function formatPriceLabel(price) {
  return `Rs. ${price.toLocaleString('en-US')}`;
}

function normalizeAddOns(addOns = []) {
  if (!Array.isArray(addOns)) return [];

  return addOns
    .map((option) => ({
      id: String(option?.id ?? ''),
      name: normalizeText(option?.name),
      extraPrice: normalizePrice(option?.extraPrice ?? option?.extra_price),
    }))
    .filter((option) => option.id && option.name)
    .sort((left, right) => left.id.localeCompare(right.id, undefined, { numeric: true }));
}

function toCartItem(item) {
  const id = String(item?.id ?? '');
  const name = normalizeText(item?.name);

  if (!id || !name) return null;

  const addOns = normalizeAddOns(item.addOns);
  const addOnIds = addOns.length
    ? addOns.map((option) => option.id)
    : [...new Set((Array.isArray(item.addOnIds) ? item.addOnIds : []).map(String))].sort();
  const basePrice = normalizePrice(item.basePrice ?? item.price);
  const price = addOns.length
    ? calculateConfiguredAmount(basePrice, addOns)
    : normalizePrice(item.price);

  return {
    id,
    cartKey: id,
    name,
    basePrice,
    price,
    priceLabel: formatPriceLabel(price),
    imageUrl: normalizeText(item.imageUrl) || null,
    addOnIds,
    addOns,
    quantity: normalizeQuantity(item.quantity),
  };
}

function sameAddOns(left = [], right = []) {
  const leftIds = [...left].map(String).sort();
  const rightIds = [...right].map(String).sort();
  return leftIds.length === rightIds.length && leftIds.every((id, index) => id === rightIds[index]);
}

function toCartDeal(deal) {
  const id = String(deal?.id ?? deal?.dealId ?? '');
  const name = normalizeText(deal?.name);
  if (!id || !name) return null;

  return {
    id,
    name,
    description: normalizeText(deal.description),
    price: normalizePrice(deal.price),
    priceLabel: normalizeText(deal.priceLabel) || formatPriceLabel(normalizePrice(deal.price)),
    imageUrl: normalizeText(deal.imageUrl) || null,
    items: Array.isArray(deal.items) ? deal.items : [],
    quantity: normalizeQuantity(deal.quantity),
  };
}

const initialState = {
  items: [],
  deals: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem(state, action) {
      const nextItem = toCartItem(action.payload);
      if (!nextItem) return;

      const existing = state.items.find((item) => item.id === nextItem.id);
      if (existing) {
        if (!sameAddOns(existing.addOnIds, nextItem.addOnIds)) return;
        existing.quantity += nextItem.quantity;
        return;
      }

      state.items.push(nextItem);
    },
    updateItem(state, action) {
      const nextItem = toCartItem(action.payload);
      if (!nextItem) return;

      const index = state.items.findIndex((item) => item.id === nextItem.id);
      if (index < 0) return;

      state.items[index] = nextItem;
    },
    incrementItem(state, action) {
      const id = String(action.payload);
      const item = state.items.find((entry) => entry.id === id);
      if (item) item.quantity += 1;
    },
    decrementItem(state, action) {
      const id = String(action.payload);
      const item = state.items.find((entry) => entry.id === id);
      if (item && item.quantity > 1) item.quantity -= 1;
    },
    removeItem(state, action) {
      const id = String(action.payload);
      state.items = state.items.filter((item) => item.id !== id);
    },
    addDeal(state, action) {
      const nextDeal = toCartDeal(action.payload);
      if (!nextDeal) return;

      const existing = state.deals.find((deal) => deal.id === nextDeal.id);
      if (existing) {
        existing.quantity += nextDeal.quantity;
        return;
      }

      state.deals.push(nextDeal);
    },
    incrementDeal(state, action) {
      const id = String(action.payload);
      const deal = state.deals.find((entry) => entry.id === id);
      if (deal) deal.quantity += 1;
    },
    decrementDeal(state, action) {
      const id = String(action.payload);
      const deal = state.deals.find((entry) => entry.id === id);
      if (deal && deal.quantity > 1) deal.quantity -= 1;
    },
    removeDeal(state, action) {
      const id = String(action.payload);
      state.deals = state.deals.filter((deal) => deal.id !== id);
    },
    clearCart() {
      return initialState;
    },
  },
});

/** Adds a product only if its configuration matches the existing product line. */
export const addCartItem = (item) => (dispatch, getState) => {
  const nextItem = toCartItem(item);
  if (!nextItem) return { status: 'invalid' };

  const existing = getState().cart.items.find((entry) => entry.id === nextItem.id);
  if (existing && !sameAddOns(existing.addOnIds, nextItem.addOnIds)) {
    return { status: 'configuration-conflict' };
  }

  dispatch(cartSlice.actions.addItem(nextItem));
  return { status: 'added' };
};

export const {
  addItem,
  updateItem,
  incrementItem,
  decrementItem,
  removeItem,
  addDeal,
  incrementDeal,
  decrementDeal,
  removeDeal,
  clearCart,
} = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartDeals = (state) => state.cart.deals ?? [];
export const selectCartCount = (state) =>
  state.cart.items.reduce((total, item) => total + item.quantity, 0) +
  (state.cart.deals ?? []).reduce((total, deal) => total + deal.quantity, 0);
export const selectCartSubtotal = (state) =>
  state.cart.items.reduce((total, item) => total + item.price * item.quantity, 0) +
  (state.cart.deals ?? []).reduce((total, deal) => total + deal.price * deal.quantity, 0);
export const selectCartIsEmpty = (state) =>
  state.cart.items.length === 0 && (state.cart.deals ?? []).length === 0;

export default cartSlice.reducer;
