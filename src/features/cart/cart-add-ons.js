/** Quantities are per product unit. Older carts stored only selected IDs. */
export function getCartAddOns(item) {
  const options = Array.isArray(item?.addOns) && item.addOns.length
    ? item.addOns
    : Array.isArray(item?.add_ons) && item.add_ons.length
      ? item.add_ons
      : (item?.addOnIds ?? item?.add_on_ids ?? []).map((id) => ({ id }));
  const byId = new Map();
  for (const option of options) {
    const id = String(option?.id ?? '');
    if (!id) continue;
    const quantity = Number(option.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1) continue;
    byId.set(id, { ...option, id, quantity });
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}
