/** Local display amount; the API quote remains authoritative at checkout. */
export function calculateConfiguredAmount(basePrice, addOns = [], quantity = 1) {
  const base = Number(basePrice) || 0;
  const extras = Array.isArray(addOns)
    ? addOns.reduce((total, option) => total + (Number(option?.extraPrice) || 0) * (Number(option?.quantity) || 1), 0)
    : 0;
  return (base + extras) * (Number(quantity) || 1);
}
