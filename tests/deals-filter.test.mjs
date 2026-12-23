import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

import { createDealsRequest, filterMenuItems, getDealFilter, getVisibleDeals } from '../src/features/catalog/deals-request.js';

const { fetchCatalog } = await import('../src/features/catalog/catalog-service.js');

function response(name) {
  return { data: { data: {
    restaurant: { name: 'Restaurant' },
    categories: [{ id: 5, name: 'Menu', menu_items: [{ id: 7, name: 'Burger', price: 250 }] }],
    deals: name ? [{ id: 1, name, price: 500 }] : [],
  } } };
}

test('all three filters use the catalog client and preserve other catalog sections', async () => {
  const originalGet = axios.get;
  const urls = [];
  axios.get = async (url, config) => {
    urls.push(axios.getUri({ url, params: config.params }));
    return response('Deal');
  };
  try {
    const results = [];
    const request = createDealsRequest(fetchCatalog, (state) => results.push(state));
    await request.load('all');
    await request.load('burgers');
    await request.load('pizza');
    assert.deepEqual(urls.map((url) => new URL(url).search), ['', '?deal_category=burgers', '?deal_category=pizza']);
    assert.ok(urls.every((url) => new URL(url).pathname.endsWith('/catalog')));
    assert.equal(results.at(-1).deals[0].name, 'Deal');
    const catalog = await fetchCatalog('pizza');
    assert.equal(catalog.items[0].name, 'Burger');
    assert.equal(catalog.restaurant.name, 'Restaurant');
  } finally {
    axios.get = originalGet;
  }
});

test('rapid switching ignores older results and displays an empty latest result', async () => {
  const originalGet = axios.get;
  const pending = [];
  const states = [];
  axios.get = () => new Promise((resolve) => pending.push(resolve));
  try {
    const request = createDealsRequest(fetchCatalog, (state) => states.push(state));
    const all = request.load('all');
    const burgers = request.load('burgers');
    const pizza = request.load('pizza');
    pending[2](response(null));
    await pizza;
    pending[1](response('Old burger deal'));
    pending[0](response('Old all deal'));
    await Promise.all([all, burgers]);
    assert.equal(states.at(-1).filter, 'pizza');
    assert.equal(states.at(-1).status, 'succeeded');
    assert.deepEqual(states.at(-1).deals, []);
    assert.equal(states.filter((state) => state.status === 'succeeded').length, 1);
  } finally {
    axios.get = originalGet;
  }
});

test('a late Burger response cannot replace cached All deals after switching back', async () => {
  let finishBurger;
  let state;
  const request = createDealsRequest(() => new Promise((resolve) => { finishBurger = resolve; }), (next) => { state = next; });
  const pending = request.load('burgers');
  const allDeals = [{ id: '1', name: 'Family Deal' }, { id: '2', name: 'Student Deal' }];
  request.cancel();
  finishBurger({ deals: [{ id: '3', name: 'Late Burger Deal' }] });
  await pending;
  assert.equal(state.status, 'loading');
  assert.deepEqual(getVisibleDeals('all', allDeals, state), allDeals);
});

test('menu category selection controls the supplied uncategorized deals and preserves menu items', async () => {
  const originalGet = axios.get;
  const requests = [];
  let hasBurgerDeal = false;
  axios.get = async (url, config) => {
    const filter = config.params?.deal_category;
    requests.push(filter ?? null);
    return { data: { data: {
      categories: [
        { id: 1, name: 'Add-ON', menu_items: [{ id: 101, name: 'Add Extra', price: 50 }, { id: 100, name: 'Cheese Slice', price: 100 }] },
        { id: 2, name: 'Burger', menu_items: [{ id: 87, name: 'Patty Burger', price: 250 }] },
        { id: 3, name: 'Drink', menu_items: [{ id: 90, name: 'Water', price: 100 }] },
        { id: 4, name: 'Pizza', menu_items: [{ id: 91, name: 'Pizza', price: 500 }] },
      ],
      deals: filter === 'burgers'
        ? (hasBurgerDeal ? [{ id: 3, name: 'Burger Deal', category: 'burgers', price: 500 }] : [])
        : [{ id: 1, name: 'Family Deal', category: null, price: 800 }, { id: 2, name: 'Student Deal', category: null, price: 400 }],
    } } };
  };
  try {
    const catalog = await fetchCatalog();
    const categories = [{ id: 'all', name: 'All' }, ...catalog.categories];
    assert.deepEqual(categories.map(({ name }) => name), ['All', 'Add-ON', 'Burger', 'Drink', 'Pizza']);
    assert.deepEqual(filterMenuItems(catalog.items, 'all').map(({ name }) => name), ['Patty Burger', 'Water', 'Pizza']);
    assert.deepEqual(filterMenuItems(catalog.items, '1').map(({ name }) => name), ['Add Extra', 'Cheese Slice']);
    assert.deepEqual(filterMenuItems(catalog.items, 'all', 'extra'), []);
    assert.deepEqual(filterMenuItems(catalog.items, '1', 'extra').map(({ name }) => name), ['Add Extra']);
    assert.equal(filterMenuItems([{ name: 'Extra Special Burger', categoryName: 'Burger', categoryId: '2', isAddOn: false }], 'all').length, 1);
    assert.deepEqual(getVisibleDeals(getDealFilter('all', categories), catalog.deals).map(({ name }) => name), ['Family Deal', 'Student Deal']);

    let state;
    const request = createDealsRequest(fetchCatalog, (next) => { state = next; });
    const burgerFilter = getDealFilter('2', categories);
    assert.equal(burgerFilter, 'burgers');
    await request.load(burgerFilter);
    assert.deepEqual(filterMenuItems(catalog.items, '2').map(({ name }) => name), ['Patty Burger']);
    assert.deepEqual(getVisibleDeals(burgerFilter, catalog.deals, state), []);
    assert.deepEqual(getVisibleDeals(getDealFilter('all', categories), catalog.deals, state).map(({ name }) => name), ['Family Deal', 'Student Deal']);
    assert.equal(getDealFilter('3', categories), null);
    assert.equal(getDealFilter('4', categories), 'pizza');
    assert.deepEqual(getVisibleDeals(null, catalog.deals, state), []);

    hasBurgerDeal = true;
    await request.load(burgerFilter);
    assert.deepEqual(getVisibleDeals(burgerFilter, catalog.deals, state).map(({ name }) => name), ['Burger Deal']);
    assert.deepEqual(requests, [null, 'burgers', 'burgers']);
  } finally {
    axios.get = originalGet;
  }
});
