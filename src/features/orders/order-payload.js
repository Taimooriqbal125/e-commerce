function normalizeOrderItems(items) {
  if (!Array.isArray(items)) return [];

  const rows = items
    .map((item) => {
      const normalized = {
        menu_item_id: Number(item?.id),
        quantity: Number(item?.quantity),
      };
      const addOnIds = [...new Set((Array.isArray(item?.addOnIds) ? item.addOnIds : []).map(Number))]
        .filter((id) => Number.isInteger(id) && id > 0)
        .sort((left, right) => left - right);
      if (addOnIds.length > 0) normalized.add_on_ids = addOnIds;
      return normalized;
    })
    .filter(
      (item) =>
        Number.isInteger(item.menu_item_id) &&
        item.menu_item_id > 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );

  const uniqueRows = [];
  const rowsById = new Map();
  rows.forEach((row) => {
    const existing = rowsById.get(row.menu_item_id);
    if (!existing) {
      rowsById.set(row.menu_item_id, row);
      uniqueRows.push(row);
      return;
    }

    if (JSON.stringify(existing.add_on_ids ?? []) !== JSON.stringify(row.add_on_ids ?? [])) {
      throw new Error(
        'Edit the existing product in your cart to change its extras before continuing.'
      );
    }
    existing.quantity += row.quantity;
  });

  return uniqueRows;
}

function normalizeOrderDeals(deals) {
  if (!Array.isArray(deals)) return [];

  return deals
    .map((deal) => ({ deal_id: Number(deal?.id), quantity: Number(deal?.quantity) }))
    .filter(
      (deal) =>
        Number.isInteger(deal.deal_id) &&
        deal.deal_id > 0 &&
        Number.isInteger(deal.quantity) &&
        deal.quantity > 0
    );
}

/** Shared quote/order wire shape so selected extras and deals cannot drift. */
export function buildCartRequestPayload({ items = [], deals = [] } = {}) {
  const normalizedItems = normalizeOrderItems(items);
  const normalizedDeals = normalizeOrderDeals(deals);
  const payload = {};
  if (normalizedItems.length > 0) payload.items = normalizedItems;
  if (normalizedDeals.length > 0) payload.deals = normalizedDeals;
  return payload;
}

/** Adds order metadata while reusing the exact cart lines sent to quote. */
export function buildOrderRequestPayload(payload = {}) {
  return {
    idempotency_key: payload.idempotencyKey,
    delivery_address: payload.deliveryAddress,
    delivery_notes: payload.deliveryNotes ?? '',
    ...buildCartRequestPayload(payload),
    confirm_low_stock: Boolean(payload.confirmLowStock),
  };
}
