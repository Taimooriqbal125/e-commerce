import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

const requests = [];
axios.post = async (url, body, config) => {
  requests.push({ url, body, config });
  if (url.endsWith('/orders/quote')) {
    return { data: { data: { subtotal: 700, delivery_charge: 100, total: 800, payment_method: 'cod' } } };
  }

  return {
    data: {
      data: {
        id: 901,
        status: 'pending',
        payment_method: 'cod',
        subtotal: 700,
        delivery_charge: 100,
        total: 800,
        items: [
          {
            menu_item_id: 87,
            name: 'Patty Burger',
            quantity: 2,
            unit_price: 350,
            total: 700,
            add_ons: [{ id: 1, name: 'Cheese', extra_price: 50 }],
          },
        ],
      },
    },
  };
};

const { fetchOrderQuote, submitOrder } = await import('../src/features/orders/order-service.js');

test('quote and order send matching add-on/deal lines using authenticated JSON requests', async () => {
  requests.length = 0;
  const cart = {
    items: [{ id: 87, quantity: 2, addOnIds: ['1'] }],
    deals: [{ id: 501, quantity: 1 }],
  };

  const quote = await fetchOrderQuote('mock-customer-token', cart);
  const order = await submitOrder('mock-customer-token', {
    ...cart,
    idempotencyKey: 'mock-order-uuid',
    deliveryAddress: 'Test address',
    confirmLowStock: false,
  });

  assert.equal(quote.total, 800);
  assert.equal(order.total, 800);
  assert.deepEqual(requests[0].body, {
    items: [{ menu_item_id: 87, quantity: 2, add_on_ids: [1] }],
    deals: [{ deal_id: 501, quantity: 1 }],
  });
  assert.deepEqual(
    { items: requests[1].body.items, deals: requests[1].body.deals },
    requests[0].body
  );
  assert.equal(requests[1].body.idempotency_key, 'mock-order-uuid');
  assert.equal(requests[1].body.delivery_address, 'Test address');
  assert.equal(requests[1].body.confirm_low_stock, false);
  for (const request of requests) {
    assert.equal(request.config.headers.Authorization, 'Bearer mock-customer-token');
    assert.equal(request.config.headers.Accept, 'application/json');
    assert.equal(request.config.headers['Content-Type'], 'application/json');
  }
  assert.deepEqual(order.items[0].addOns, [{ id: '1', name: 'Cheese', extraPrice: 50 }]);
});

test('deal-only quote sends only the deals collection', async () => {
  requests.length = 0;
  await fetchOrderQuote('mock-customer-token', { items: [], deals: [{ id: 501, quantity: 2 }] });
  assert.deepEqual(requests[0].body, { deals: [{ deal_id: 501, quantity: 2 }] });
});

test('order preserves low stock details for checkout', async () => {
  const originalPost = axios.post;
  axios.post = async () => {
    throw { response: { data: { error: {
      code: 'LOW_STOCK_CONFIRMATION_REQUIRED',
      message: 'Some items have insufficient tracked stock.',
      details: { warnings: [{ menu_items: ['Cold Drinks'], stock_item: 'Cold Drinks', required: '4', available: '0', unit: 'Piece' }] },
    } } } };
  };
  try {
    await assert.rejects(submitOrder('token', {
      items: [{ id: 87, quantity: 4 }], idempotencyKey: 'key', deliveryAddress: 'Address',
    }), (error) => {
      assert.equal(error.code, 'LOW_STOCK_CONFIRMATION_REQUIRED');
      assert.deepEqual(error.stockWarnings, [{ menuItems: ['Cold Drinks'], stockItem: 'Cold Drinks', required: '4', available: '0', unit: 'Piece' }]);
      return true;
    });
  } finally {
    axios.post = originalPost;
  }
});
