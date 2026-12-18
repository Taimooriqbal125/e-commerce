/**
 * Order status labels and badge colours.
 *
 * The API returns free-form status strings, so lookup is normalized (case,
 * underscores, dashes) and unknown values fall back to a neutral badge rather
 * than rendering blank. Tints are deliberately muted — they sit on the cream
 * background next to the terracotta brand without competing with it.
 */

const STATUS_META = {
  pending: { label: 'Pending', text: '#92400E', background: '#FEF3C7' },
  confirmed: { label: 'Confirmed', text: '#1D4ED8', background: '#DBEAFE' },
  preparing: { label: 'Preparing', text: '#9E4B32', background: '#FCE7E2' },
  on_the_way: { label: 'On the way', text: '#0F6E8C', background: '#E0F2FE' },
  delivered: { label: 'Delivered', text: '#15803D', background: '#DCFCE7' },
  cancelled: { label: 'Cancelled', text: '#B3261E', background: '#FEE2E2' },
  completed: { label: 'Completed', text: '#15803D', background: '#DCFCE7' },
};

const NEUTRAL_META = { label: null, text: '#6B7280', background: '#F1ECE4' };

function statusKey(status) {
  return String(status ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function titleCase(value) {
  return String(value ?? '')
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getOrderStatusMeta(status) {
  const key = statusKey(status);
  const meta = STATUS_META[key] ?? NEUTRAL_META;

  return {
    key,
    label: meta.label ?? (key ? titleCase(key) : 'Unknown'),
    text: meta.text,
    background: meta.background,
  };
}
