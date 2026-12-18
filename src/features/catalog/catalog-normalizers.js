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

export function normalizeAddOnGroups(data, itemId) {
  const groups = Array.isArray(data?.add_on_groups) ? data.add_on_groups : [];

  return groups
    .map((group, groupIndex) => ({
      id: `${itemId}-group-${groupIndex}`,
      name: normalizeText(group?.name) || 'Extras',
      options: (Array.isArray(group?.options) ? group.options : [])
        .map((option) => {
          const id = String(option?.id ?? '');
          const name = normalizeText(option?.name);
          if (!id || !name) return null;

          const extraPrice = normalizePrice(option.extra_price);
          return { id, name, extraPrice, extraPriceLabel: formatPrice(extraPrice) };
        })
        .filter(Boolean),
    }))
    .filter((group) => group.options.length > 0);
}

function normalizeDeal(deal) {
  if (!deal || typeof deal !== 'object' || Array.isArray(deal)) return null;
  if (
    deal.is_active === false ||
    deal.is_active === 0 ||
    deal.is_available === false ||
    deal.available === false ||
    deal.is_eligible === false ||
    deal.eligible === false ||
    ['inactive', 'unavailable', 'expired'].includes(normalizeText(deal.status).toLowerCase())
  ) {
    return null;
  }

  const id = String(deal.id ?? deal.deal_id ?? '');
  const name = normalizeText(deal.name);
  if (!id || !name) return null;

  const price = normalizePrice(deal.deal_price ?? deal.price ?? deal.sale_price);
  const rawItems = deal.items ?? deal.included_items ?? deal.menu_items;
  const items = Array.isArray(rawItems)
    ? rawItems
        .map((entry) => {
          const item = entry?.menu_item ?? entry?.item ?? entry;
          const itemName = normalizeText(item?.name ?? entry?.name ?? entry?.menu_item_name);
          if (!itemName) return null;

          return {
            name: itemName,
            quantity: Math.max(1, Math.floor(Number(entry?.quantity ?? entry?.pivot?.quantity) || 1)),
          };
        })
        .filter(Boolean)
    : [];

  return {
    id,
    name,
    description: normalizeText(deal.description),
    price,
    priceLabel: formatPrice(price),
    imageUrl: normalizeText(deal.image_url ?? deal.imageUrl ?? deal.image) || null,
    items,
  };
}

export function normalizeCatalogDeals(rawDeals) {
  return (Array.isArray(rawDeals) ? rawDeals : []).map(normalizeDeal).filter(Boolean);
}
