import { formatMoney, formatOrderDate, formatPaymentMethod } from './order-format.js';
import { getOrderStatusMeta } from './order-status.js';

// The server's line totals and order totals are authoritative. Deal fields vary
// across API versions, so never invent a price when one is absent.
export function invoiceData(order) {
  const lines = (order.items ?? []).map((item) => ({
    name: item.name || `Item #${item.menuItemId}`,
    quantity: item.quantity || null,
    unitPrice: item.unitPrice == null ? null : formatMoney(item.unitPrice),
    total: item.total == null ? null : formatMoney(item.total),
    extras: (item.addOns ?? []).map((extra) => extra.name).filter(Boolean).join(', '),
  }));
  for (const deal of order.deals ?? []) {
    if (!deal || typeof deal !== 'object') continue;
    const price = deal.unit_price ?? deal.unitPrice ?? deal.price;
    const total = deal.total ?? deal.total_price;
    lines.push({
      name: deal.name || deal.title || (deal.deal_id ? `Deal #${deal.deal_id}` : 'Deal'),
      quantity: deal.quantity ?? null,
      unitPrice: price == null ? null : formatMoney(price),
      total: total == null ? null : formatMoney(total),
      extras: '',
    });
  }
  return {
    id: order.id == null ? '—' : String(order.id),
    date: formatOrderDate(order.createdAt),
    status: getOrderStatusMeta(order.status).label,
    payment: formatPaymentMethod(order.paymentMethod),
    address: order.deliveryAddress || '—',
    notes: order.deliveryNotes || '',
    lines,
    subtotal: formatMoney(order.subtotal),
    delivery: formatMoney(order.deliveryCharge),
    total: formatMoney(order.total),
  };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function invoiceHtml(invoice) {
  const e = escapeHtml;
  const rows = invoice.lines.map((line) => `<tr><td><strong>${e(line.name)}</strong>${line.extras ? `<div class="muted">${e(line.extras)}</div>` : ''}${line.unitPrice ? `<div class="muted">${e(line.unitPrice)} each</div>` : ''}</td><td>${e(line.quantity ?? '—')}</td><td class="right">${e(line.total ?? '—')}</td></tr>`).join('');
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    @page { margin: 28px; } body { font: 14px Arial, sans-serif; color: #171717; } .brand { color: #ac420b; font-weight: bold; letter-spacing: 2px; } h1 { margin: 8px 0; } .muted { color: #666; font-size: 12px; margin-top: 4px; } .meta { margin: 22px 0; line-height: 1.8; } table { width: 100%; border-collapse: collapse; } th, td { padding: 12px 4px; text-align: left; border-bottom: 1px solid #ddd; vertical-align: top; } tr { page-break-inside: avoid; } .right { text-align: right; } .totals { margin: 20px 0 20px auto; width: 55%; } .total { font-size: 17px; font-weight: bold; } .delivery { white-space: pre-wrap; line-height: 1.5; } </style></head><body>
    <div class="brand">JAZZY BITES</div><h1>Order invoice</h1><div class="meta">Order #${e(invoice.id)}<br>${e(invoice.date)}<br>Status: ${e(invoice.status)}<br>Payment: ${e(invoice.payment)}</div>
    <table><thead><tr><th>Item</th><th>Qty</th><th class="right">Amount</th></tr></thead><tbody>${rows || '<tr><td colspan="3">Item details unavailable</td></tr>'}</tbody></table>
    <table class="totals"><tr><td>Subtotal</td><td class="right">${e(invoice.subtotal)}</td></tr><tr><td>Delivery</td><td class="right">${e(invoice.delivery)}</td></tr><tr class="total"><td>Total</td><td class="right">${e(invoice.total)}</td></tr></table>
    <h3>Delivery address</h3><div class="delivery">${e(invoice.address)}</div>${invoice.notes ? `<h3>Delivery notes</h3><div class="delivery">${e(invoice.notes)}</div>` : ''}</body></html>`;
}

