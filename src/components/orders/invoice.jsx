import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { invoiceData, invoiceHtml } from '@/features/orders/invoice';

function Row({ label, value, emphasis = false }) {
  return <View style={styles.row}><Text style={[styles.label, emphasis && styles.strong]}>{label}</Text><Text style={[styles.value, emphasis && styles.strong]}>{value}</Text></View>;
}

export function Invoice({ order }) {
  const invoice = useMemo(() => invoiceData(order), [order]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const saveInvoice = async () => {
    if (busy) return;
    setError('');
    // Web's Expo print implementation prints the current page, so open the
    // invoice document directly while still inside the user gesture.
    if (Platform.OS === 'web') {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        setError('Allow pop-ups to print or save your invoice.');
        return;
      }
      printWindow.document.write(invoiceHtml(invoice));
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      return;
    }
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
      const { uri } = await Print.printToFileAsync({ html: invoiceHtml(invoice) });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Save or share invoice' });
    } catch (failure) {
      setError(failure?.message || 'Could not create the invoice. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <View style={styles.invoice}>
    <Text style={styles.brand}>JAZZY BITES</Text>
    <Text accessibilityRole="header" style={styles.title}>Order invoice</Text>
    <Text style={styles.date}>Order #{invoice.id}  ·  {invoice.date}</Text>
    <View style={styles.section}><Row label="Status" value={invoice.status} /><Row label="Payment" value={invoice.payment} /></View>
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Items</Text>
      {invoice.lines.length === 0 ? <Text style={styles.muted}>Item details unavailable</Text> : invoice.lines.map((line, index) => <View key={index} style={styles.line}>
        <View style={styles.lineInfo}><Text style={styles.itemName}>{line.name}{line.quantity != null ? ` ×${line.quantity}` : ''}</Text>{line.unitPrice ? <Text style={styles.muted}>{line.unitPrice} each</Text> : null}{line.extras ? <Text style={styles.muted}>{line.extras}</Text> : null}</View>
        <Text style={styles.value}>{line.total ?? '—'}</Text>
      </View>)}
    </View>
    <View style={styles.section}><Row label="Subtotal" value={invoice.subtotal} /><Row label="Delivery" value={invoice.delivery} /><Row label="Total" value={invoice.total} emphasis /></View>
    <View style={styles.section}><Text style={styles.sectionTitle}>Delivery address</Text><Text style={styles.body}>{invoice.address}</Text>{invoice.notes ? <><Text style={[styles.sectionTitle, styles.notes]}>Delivery notes</Text><Text style={styles.body}>{invoice.notes}</Text></> : null}</View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" disabled={busy} onPress={saveInvoice} style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}>
      {busy ? <ActivityIndicator color={Brand.surface} /> : <><Ionicons color={Brand.surface} name="download-outline" size={20} /><Text style={styles.buttonText}>{Platform.OS === 'web' ? 'Print or save PDF' : 'Save or share PDF'}</Text></>}
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  invoice: { backgroundColor: Brand.surface, borderColor: Brand.border, borderWidth: 1, borderRadius: 16, padding: 20, gap: 7 },
  brand: { color: Brand.primary, fontFamily: AppFonts.bold, fontSize: 12, letterSpacing: 2 },
  title: { color: Brand.text, fontFamily: AppFonts.bold, fontSize: 24 },
  date: { color: Brand.textSecondary, fontFamily: AppFonts.regular, fontSize: 13 },
  section: { borderTopWidth: 1, borderTopColor: Brand.border, paddingTop: 16, marginTop: 10, gap: 10 },
  sectionTitle: { fontFamily: AppFonts.semibold, color: Brand.text, fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { fontFamily: AppFonts.regular, color: Brand.textSecondary, fontSize: 14, flex: 1 },
  value: { fontFamily: AppFonts.semibold, color: Brand.text, fontSize: 14, textAlign: 'right', flexShrink: 1 },
  strong: { fontFamily: AppFonts.bold, color: Brand.text, fontSize: 17 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
  lineInfo: { flex: 1, gap: 3 },
  itemName: { fontFamily: AppFonts.semibold, color: Brand.text, fontSize: 14 },
  muted: { fontFamily: AppFonts.regular, color: Brand.textSecondary, fontSize: 12 },
  body: { fontFamily: AppFonts.regular, color: Brand.textSecondary, fontSize: 14, lineHeight: 21 },
  notes: { marginTop: 8 },
  button: { backgroundColor: Brand.primary, borderRadius: 12, minHeight: 50, marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  pressed: { opacity: 0.7 },
  buttonText: { fontFamily: AppFonts.semibold, color: Brand.surface, fontSize: 14 },
  error: { color: Brand.danger, fontFamily: AppFonts.regular, marginTop: 12 },
});
