/**
 * Display helpers for quote/order values.
 *
 * Kept apart from `order-service.js` so screens can render API numbers without
 * reaching into the HTTP boundary or re-implementing formatting.
 */

export function formatMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';

  return `Rs. ${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function formatPaymentMethod(method) {
  const key = String(method ?? '')
    .trim()
    .toLowerCase();

  if (key === 'cod') return 'Cash on delivery';
  if (!key) return '—';

  return key
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * `2026-11-26T16:15:17+05:00` → `26 Nov 2026 · 4:15 PM`.
 *
 * Built field by field instead of `toLocaleString` so the format is identical
 * on every device/locale. The instant from the API offset is preserved; only
 * the display uses the device clock.
 */
export function formatOrderDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value ? String(value) : '—';

  const day = date.getDate();
  const month = MONTHS[date.getMonth()] ?? '';
  const year = date.getFullYear();

  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hours = hours24 % 12 || 12;

  return `${day} ${month} ${year} · ${hours}:${minutes} ${meridiem}`;
}
