import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

const requests = [];
axios.post = async (url, body, config) => {
  requests.push({ url, body, config });
  if (url.endsWith('/orders/quote')) {
    const cheeseQuantity = body.items?.[0]?.add_ons?.[0]?.quantity ?? 2;
    const subtotal = 2 * (250 + cheeseQuantity * 50);
    return { data: { data: { subtotal, delivery_charge: 100, total: subtotal + 100, payment_method: 'cod' } } };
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
const { createCheckoutSubmission } = await import('../src/features/orders/checkout-submission.js');

test('quote and order send matching add-on/deal lines using authenticated JSON requests', async () => {
  requests.length = 0;
  const cart = {
    items: [{ id: 87, quantity: 2, addOns: [{ id: '1', quantity: 2 }] }],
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
    items: [{ menu_item_id: 87, quantity: 2, add_ons: [{ id: 1, quantity: 2 }] }],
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

test('quote returns updated server subtotal after cheese quantity changes', async () => {
  requests.length = 0;
  const cart = { items: [{ id: 87, quantity: 2, addOns: [{ id: 1, quantity: 2 }] }] };
  const doubleCheese = await fetchOrderQuote('token', cart);
  cart.items[0].addOns[0].quantity = 1;
  const singleCheese = await fetchOrderQuote('token', cart);
  assert.equal(doubleCheese.subtotal, 700);
  assert.equal(singleCheese.subtotal, 600);
  assert.deepEqual(requests.map((request) => request.body.items[0].add_ons), [
    [{ id: 1, quantity: 2 }], [{ id: 1, quantity: 1 }],
  ]);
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

test('timeout retries the identical body and a new checkout gets a new key', async () => {
  const originalPost = axios.post;
  const bodies = [];
  let keyNumber = 0;
  axios.post = async (url, body) => {
    bodies.push(JSON.parse(JSON.stringify(body)));
    if (bodies.length === 1) throw { code: 'ECONNABORTED' };
    return { data: { data: { id: 901, status: 'pending', items: [] } } };
  };
  const makeCheckout = () => createCheckoutSubmission({
    createKey: () => `checkout-${++keyNumber}`,
    submit: (payload) => submitOrder('token', payload),
  });
  const payload = { items: [{ id: 87, quantity: 2, addOns: [{ id: 1, quantity: 2 }] }], deliveryAddress: 'Test address' };
  try {
    const checkout = makeCheckout();
    const first = checkout.submit(payload);
    assert.equal(await checkout.submit(payload), null);
    await first;
    assert.deepEqual(bodies[0], bodies[1]);
    assert.equal(bodies[0].idempotency_key, 'checkout-1');
    assert.equal(await checkout.submit(payload), null);
    await makeCheckout().submit(payload);
    assert.equal(bodies[2].idempotency_key, 'checkout-2');
  } finally {
    axios.post = originalPost;
  }
});

test('after repeated timeouts a manual retry keeps the original checkout body', async () => {
  const originalPost = axios.post;
  const bodies = [];
  axios.post = async (url, body) => {
    bodies.push(JSON.parse(JSON.stringify(body)));
    if (bodies.length <= 2) throw { code: 'ETIMEDOUT' };
    return { data: { data: { id: 902, status: 'pending', items: [] } } };
  };
  try {
    const checkout = createCheckoutSubmission({ createKey: () => 'same-key', submit: (payload) => submitOrder('token', payload) });
    const payload = { items: [{ id: 87, quantity: 1 }], deliveryAddress: 'First address' };
    await assert.rejects(checkout.submit(payload), { code: 'ORDER_TIMEOUT' });
    assert.equal(checkout.hasPendingRetry(), true);
    await checkout.submit({ ...payload, deliveryAddress: 'Changed address' });
    assert.deepEqual(bodies[0], bodies[1]);
    assert.deepEqual(bodies[0], bodies[2]);
  } finally {
    axios.post = originalPost;
  }
});

test('optional delivery pin is sent only with the order and removed when cleared', async () => {
  requests.length = 0;
  const cart = { items: [{ id: 87, quantity: 1 }] };
  const order = { ...cart, idempotencyKey: 'pin-test', deliveryAddress: 'Test address' };
  await fetchOrderQuote('token', { ...cart, deliveryPin: { latitude: 53.4808, longitude: -2.2426 } });
  await submitOrder('token', { ...order, deliveryPin: { latitude: 53.4808, longitude: -2.2426 } });
  await submitOrder('token', { ...order, deliveryPin: { latitude: 0, longitude: 0 } });
  await submitOrder('token', order);
  await submitOrder('token', { ...order, deliveryPin: null });
  assert.equal('coordinates' in requests[0].body, false);
  assert.deepEqual(requests[1].body.coordinates, { lat: 53.4808, long: -2.2426 });
  assert.deepEqual(requests[2].body.coordinates, { lat: 0, long: 0 });
  assert.equal('coordinates' in requests[3].body, false);
  assert.equal('coordinates' in requests[4].body, false);
});

test('timeout retry preserves pin and idempotency key', async () => {
  const originalPost = axios.post;
  const bodies = [];
  axios.post = async (url, body) => {
    bodies.push(JSON.parse(JSON.stringify(body)));
    if (bodies.length <= 2) throw { code: 'ECONNABORTED' };
    return { data: { data: { id: 903, status: 'pending', items: [] } } };
  };
  try {
    const checkout = createCheckoutSubmission({ createKey: () => 'pin-key', submit: (payload) => submitOrder('token', payload) });
    const payload = { items: [{ id: 87, quantity: 1 }], deliveryAddress: 'Address', deliveryPin: { latitude: 0, longitude: -2.2426 } };
    await assert.rejects(checkout.submit(payload), { code: 'ORDER_TIMEOUT' });
    await checkout.submit({ ...payload, deliveryPin: null });
    assert.deepEqual(bodies[0].coordinates, { lat: 0, long: -2.2426 });
    assert.equal(bodies[0].idempotency_key, 'pin-key');
    assert.deepEqual(bodies[0], bodies[1]);
    assert.deepEqual(bodies[0], bodies[2]);
  } finally {
    axios.post = originalPost;
  }
});
