import assert from 'node:assert/strict';
import test from 'node:test';
import { invoiceData, invoiceHtml } from '../src/features/orders/invoice.js';

test('invoice preserves server totals, optional details and safe HTML', () => {
  const invoice = invoiceData({
    id: 16350, status: 'pending', paymentMethod: 'cod', createdAt: '2026-11-26T16:15:17+05:00',
    deliveryAddress: '<House & street>', deliveryNotes: 'Call on arrival', subtotal: 1100.5,
    deliveryCharge: 0, total: 1100.5,
    items: [{ menuItemId: 127, name: 'Burger <special>', quantity: 2, unitPrice: 550.25, total: 1100.5, addOns: [{ name: 'Cheese' }] }],
    deals: [{ deal_id: 3, quantity: 1 }],
  });
  assert.equal(invoice.status, 'Pending');
  assert.equal(invoice.payment, 'Cash on delivery');
  assert.equal(invoice.total, 'Rs. 1,100.5');
  assert.equal(invoice.lines[0].extras, 'Cheese');
  assert.equal(invoice.lines[1].total, null);
  const html = invoiceHtml(invoice);
  assert.match(html, /Burger &lt;special&gt;/);
  assert.match(html, /&lt;House &amp; street&gt;/);
  assert.doesNotMatch(html, /<House/);
  assert.match(html, /1,100\.5/);
});

test('invoice tolerates orders with no lines or optional address and notes', () => {
  const invoice = invoiceData({ id: 1, items: [], deals: [], total: 0, subtotal: 0, deliveryCharge: 0 });
  assert.equal(invoice.address, '—');
  assert.match(invoiceHtml(invoice), /Item details unavailable/);
  assert.doesNotMatch(invoiceHtml(invoice), /Delivery notes/);
});
