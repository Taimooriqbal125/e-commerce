/**
 * Catalog API boundary.
 *
 * `/catalog` is public — no bearer token is attached. The response carries
 * restaurant/app metadata plus categories with their menu items, so the screens
 * flatten it once here instead of parsing raw API shapes in UI code.
 */
import axios from 'axios';

import { API_BASE_URL, CATALOG_ENDPOINTS, REQUEST_TIMEOUT_MS } from '@/constants/api';
import { normalizeAddOnGroups, normalizeCatalogDeals } from '@/features/catalog/catalog-normalizers';
import {
  assertSuccessfulBody,
  AuthError,
  normalizeHttpError,
} from '@/features/auth/auth-service';

const FALLBACK_MESSAGE = 'Could not load the menu. Please try again.';
const DETAIL_FALLBACK_MESSAGE = 'Could not load this item. Please try again.';

function normalizeText(value) {
  return (value ?? '').trim();
}

function normalizePrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price)) return 0;

  return Math.round(price * 100) / 100;
}

function formatPrice(price) {
  return `Rs. ${price.toLocaleString('en-US')}`;
}

// Matches names such as "Add-ON", "Add On", and "Extra" without relying on a
// single backend category id.
function isAddOnCategory(name) {
  return /add[\s-]?on|extra/i.test(name);
}

function normalizeRestaurant(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  return {
    id: value.id ?? null,
    name: normalizeText(value.name),
    contact: normalizeText(value.contact),
    city: normalizeText(value.city),
    address: normalizeText(value.address),
    logoUrl: normalizeText(value.logo_url) || null,
  };
}

function normalizeCatalog(payload) {
  const data = payload?.data ?? payload;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AuthError('The server returned an invalid menu. Please try again.');
  }

  const categories = [];
  const items = [];
  const rawCategories = Array.isArray(data.categories) ? data.categories : [];

  rawCategories.forEach((category) => {
    const menuItems = Array.isArray(category?.menu_items) ? category.menu_items : [];

    // Empty categories would produce dead filter chips, so skip them.
    if (menuItems.length === 0) return;

    const categoryId = String(category.id ?? '');
    if (!categoryId) return;

    const categoryName = normalizeText(category.name) || 'Menu';
    const isAddOn = isAddOnCategory(categoryName);

    categories.push({
      id: categoryId,
      name: categoryName,
      description: normalizeText(category.description),
      isAddOn,
    });

    menuItems.forEach((menuItem) => {
      const id = String(menuItem?.id ?? '');
      const name = normalizeText(menuItem?.name);
      if (!id || !name) return;

      const price = normalizePrice(menuItem.price);
      items.push({
        id,
        name,
        price,
        priceLabel: formatPrice(price),
        imageUrl: normalizeText(menuItem.image_url) || null,
        categoryId,
        categoryName,
        isAddOn,
      });
    });
  });

  return {
    restaurant: normalizeRestaurant(data.restaurant),
    categories,
    items,
    deals: normalizeCatalogDeals(data.deals),
  };
}

function normalizeMenuItem(payload) {
  const data = payload?.data ?? payload;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AuthError('The server returned an invalid item. Please try again.');
  }

  const id = String(data.id ?? '');
  const name = normalizeText(data.name);
  if (!id || !name) {
    throw new AuthError('The server returned an invalid item. Please try again.');
  }

  const price = normalizePrice(data.price);
  const addOnGroups = normalizeAddOnGroups(data, id);

  return {
    id,
    categoryId: data.category_id == null ? null : String(data.category_id),
    name,
    description: normalizeText(data.description),
    price,
    priceLabel: formatPrice(price),
    imageUrl: normalizeText(data.image_url) || null,
    addOnGroups,
  };
}

export async function fetchCatalog(dealCategory) {
  let response;

  try {
    response = await axios.get(`${API_BASE_URL}${CATALOG_ENDPOINTS.catalog}`, {
      headers: { Accept: 'application/json' },
      params: dealCategory ? { deal_category: dealCategory } : undefined,
      timeout: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: FALLBACK_MESSAGE,
      fallbackMessage: FALLBACK_MESSAGE,
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, FALLBACK_MESSAGE);

  return normalizeCatalog(body);
}

export async function fetchMenuItem(id) {
  let response;

  try {
    response = await axios.get(`${API_BASE_URL}${CATALOG_ENDPOINTS.menuItem(id)}`, {
      headers: { Accept: 'application/json' },
      timeout: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error?.response?.status === 404) {
      throw new AuthError('This product is no longer available.');
    }
    throw normalizeHttpError(error, {
      unauthorizedMessage: DETAIL_FALLBACK_MESSAGE,
      fallbackMessage: DETAIL_FALLBACK_MESSAGE,
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, DETAIL_FALLBACK_MESSAGE);

  return normalizeMenuItem(body);
}
