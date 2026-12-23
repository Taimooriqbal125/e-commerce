import assert from 'node:assert/strict';
import test from 'node:test';
import { configureStore } from '@reduxjs/toolkit';

import { calculateConfiguredAmount } from '../src/features/cart/cart-pricing.js';
import cartReducer, {
  addCartItem,
  addDeal,
  selectCartCount,
  selectCartDeals,
  selectCartIsEmpty,
  selectCartItems,
  updateItem,
} from '../src/features/cart/cart-slice.js';
import {
  normalizeAddOnGroups,
  normalizeCatalogDeals,
} from '../src/features/catalog/catalog-normalizers.js';
import {
  buildCartRequestPayload,
  buildOrderRequestPayload,
} from '../src/features/orders/order-payload.js';

const cheese = { id: '1', name: 'Cheese', extraPrice: 50 };
const patty = { id: '2', name: 'Extra Patty', extraPrice: 150 };
const burger = { id: '87', name: 'Patty Burger', basePrice: 250, quantity: 1 };

test('configured product amounts match the menu price rules', () => {
  assert.equal(calculateConfiguredAmount(250, [], 1), 250);
  assert.equal(calculateConfiguredAmount(250, [cheese], 1), 300);
  assert.equal(calculateConfiguredAmount(250, [patty], 1), 400);
  assert.equal(calculateConfiguredAmount(250, [cheese, patty], 1), 450);
  assert.equal(calculateConfiguredAmount(250, [cheese], 2), 600);
});

test('products without add-on groups remain plain and empty deal catalogs stay hidden', () => {
  assert.deepEqual(normalizeAddOnGroups({ id: 12 }, '12'), []);
  assert.deepEqual(normalizeAddOnGroups({ add_on_groups: [] }, '12'), []);
  assert.deepEqual(normalizeCatalogDeals([]), []);
});

test('zero stock does not remove an extra from product options', () => {
  const groups = normalizeAddOnGroups({ add_on_groups: [{ name: 'Extras', options: [
    { id: 1, name: 'Cheese', extra_price: 50, stock: 0, available: 0 },
  ] }] }, '87');
  assert.equal(groups[0].options[0].id, '1');
});

test('Patty Burger extras normalize to named options with their API prices', () => {
  assert.deepEqual(
    normalizeAddOnGroups(
      {
        add_on_groups: [
          {
            name: 'Extras',
            options: [
              { id: 1, name: 'Cheese', extra_price: 50 },
              { id: 2, name: 'Extra Patty', extra_price: 150 },
            ],
          },
        ],
      },
      '87'
    ),
    [
      {
        id: '87-group-0',
        name: 'Extras',
        options: [
          { id: '1', name: 'Cheese', extraPrice: 50, extraPriceLabel: 'Rs. 50' },
          { id: '2', name: 'Extra Patty', extraPrice: 150, extraPriceLabel: 'Rs. 150' },
        ],
      },
    ]
  );
});

test('deal catalog normalization keeps deal ID, price, image, and included quantities', () => {
  assert.deepEqual(
    normalizeCatalogDeals([
      {
        id: 501,
        name: 'Burger Bundle',
        description: 'A meal for two',
        deal_price: 799,
        image_url: 'https://example.test/deal.png',
        items: [{ menu_item: { name: 'Patty Burger' }, quantity: 2 }],
      },
      { id: 502, name: 'Expired Deal', status: 'expired', price: 99 },
    ]),
    [
      {
        id: '501',
        name: 'Burger Bundle',
        description: 'A meal for two',
        price: 799,
        priceLabel: 'Rs. 799',
        imageUrl: 'https://example.test/deal.png',
        items: [{ name: 'Patty Burger', quantity: 2 }],
      },
    ]
  );
});

test('quote/order payload builder omits empty extras and sorts selected IDs', () => {
  assert.deepEqual(buildCartRequestPayload({ items: [burger] }), {
    items: [{ menu_item_id: 87, quantity: 1 }],
  });
  assert.deepEqual(
    buildCartRequestPayload({ items: [{ ...burger, addOnIds: ['1'] }] }),
    { items: [{ menu_item_id: 87, quantity: 1, add_ons: [{ id: 1, quantity: 1 }] }] }
  );
  assert.deepEqual(
    buildCartRequestPayload({ items: [{ ...burger, addOnIds: ['2'] }] }),
    { items: [{ menu_item_id: 87, quantity: 1, add_ons: [{ id: 2, quantity: 1 }] }] }
  );
  assert.deepEqual(
    buildCartRequestPayload({ items: [{ ...burger, quantity: 2, addOnIds: ['1'] }] }),
    { items: [{ menu_item_id: 87, quantity: 2, add_ons: [{ id: 1, quantity: 1 }] }] }
  );
  assert.deepEqual(
    buildCartRequestPayload({
      items: [{ ...burger, quantity: 2, addOnIds: ['2', '1'] }],
    }),
    { items: [{ menu_item_id: 87, quantity: 2, add_ons: [{ id: 1, quantity: 1 }, { id: 2, quantity: 1 }] }] }
  );
});

test('deal-only and mixed carts serialize a separate deals array', () => {
  const deal = { id: '501', quantity: 1, name: 'Family Bundle' };
  assert.deepEqual(buildCartRequestPayload({ deals: [deal] }), {
    deals: [{ deal_id: 501, quantity: 1 }],
  });
  assert.deepEqual(
    buildCartRequestPayload({
      items: [{ ...burger, addOnIds: ['1', '2'] }],
      deals: [deal],
    }),
    {
      items: [{ menu_item_id: 87, quantity: 1, add_ons: [{ id: 1, quantity: 1 }, { id: 2, quantity: 1 }] }],
      deals: [{ deal_id: 501, quantity: 1 }],
    }
  );
});

test('order request uses the exact same configured product/deal lines as quote', () => {
  const cart = {
    items: [{ ...burger, quantity: 2, addOnIds: ['1'] }],
    deals: [{ id: '501', quantity: 1 }],
  };
  const quotedLines = buildCartRequestPayload(cart);
  const orderRequest = buildOrderRequestPayload({
    ...cart,
    idempotencyKey: 'mock-order-key',
    deliveryAddress: 'Test address',
    deliveryNotes: '',
    confirmLowStock: false,
  });

  assert.deepEqual(
    { items: orderRequest.items, deals: orderRequest.deals },
    quotedLines
  );
  assert.equal(orderRequest.idempotency_key, 'mock-order-key');
  assert.equal(orderRequest.delivery_address, 'Test address');
});

test('one product cannot become duplicate lines with different configurations', () => {
  assert.throws(
    () =>
      buildCartRequestPayload({
        items: [
          { ...burger, addOnIds: [] },
          { ...burger, addOnIds: ['1'] },
        ],
      }),
    /Edit the existing product/
  );
});

test('cart merges matching extras regardless of selection order and blocks another configuration', () => {
  const store = configureStore({ reducer: { cart: cartReducer } });
  const first = store.dispatch(
    addCartItem({ ...burger, addOns: [cheese, patty], addOnIds: ['2', '1'] })
  );
  const sameConfiguration = store.dispatch(
    addCartItem({ ...burger, addOns: [patty, cheese], addOnIds: ['1', '2'] })
  );
  const conflict = store.dispatch(addCartItem({ ...burger, addOnIds: [], addOns: [] }));

  assert.equal(first.status, 'added');
  assert.equal(sameConfiguration.status, 'added');
  assert.equal(conflict.status, 'configuration-conflict');
  assert.equal(selectCartItems(store.getState()).length, 1);
  assert.equal(selectCartItems(store.getState())[0].quantity, 2);
  assert.deepEqual(selectCartItems(store.getState())[0].addOnIds, ['1', '2']);
});

test('editing a cart item replaces selected extras, and deals merge by catalog ID', () => {
  const store = configureStore({ reducer: { cart: cartReducer } });
  store.dispatch(addCartItem({ ...burger, addOns: [cheese], addOnIds: ['1'] }));
  store.dispatch(updateItem({ ...burger, quantity: 3, addOns: [patty], addOnIds: ['2'] }));
  store.dispatch(addDeal({ id: 501, name: 'Family Bundle', price: 799, quantity: 1 }));
  store.dispatch(addDeal({ id: 501, name: 'Family Bundle', price: 799, quantity: 1 }));

  assert.equal(selectCartItems(store.getState())[0].quantity, 3);
  assert.deepEqual(selectCartItems(store.getState())[0].addOnIds, ['2']);
  assert.equal(selectCartDeals(store.getState())[0].quantity, 2);
  assert.equal(selectCartCount(store.getState()), 5);
  assert.equal(selectCartIsEmpty(store.getState()), false);
});


test('per-unit add-on quantities survive editing and serialize for quote and order', () => {
  const store = configureStore({ reducer: { cart: cartReducer } });
  store.dispatch(addCartItem({ ...burger, quantity: 2, addOns: [{ ...cheese, quantity: 2 }] }));
  let item = selectCartItems(store.getState())[0];
  assert.equal(item.addOns[0].quantity, 2);
  assert.equal(calculateConfiguredAmount(item.basePrice, item.addOns, item.quantity), 700);
  const cart = { items: [item] };
  assert.deepEqual(buildCartRequestPayload(cart), {
    items: [{ menu_item_id: 87, quantity: 2, add_ons: [{ id: 1, quantity: 2 }] }],
  });
  assert.deepEqual(buildOrderRequestPayload(cart).items, buildCartRequestPayload(cart).items);
  assert.equal(store.dispatch(addCartItem({ ...burger, addOns: [{ ...cheese, quantity: 1 }] })).status, 'configuration-conflict');
  store.dispatch(updateItem({ ...item, addOns: [{ ...cheese, quantity: 1 }] }));
  item = selectCartItems(store.getState())[0];
  assert.equal(item.addOns[0].quantity, 1);
  assert.equal(calculateConfiguredAmount(item.basePrice, item.addOns, item.quantity), 600);
  assert.deepEqual(buildCartRequestPayload({ items: [item] }).items[0].add_ons, [{ id: 1, quantity: 1 }]);
});

test('legacy saved add_on_ids use quantity one and only the new format is sent', () => {
  const payload = buildCartRequestPayload({ items: [{ ...burger, add_on_ids: [1, 2] }] });
  assert.deepEqual(payload.items[0].add_ons, [{ id: 1, quantity: 1 }, { id: 2, quantity: 1 }]);
  assert.equal('add_on_ids' in payload.items[0], false);
});
