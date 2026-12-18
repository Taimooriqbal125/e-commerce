import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

function DetailRow({ icon, label, value, isLast }) {
  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <Ionicons color={Brand.primary} name={icon} size={17} style={styles.icon} />
      <View style={styles.textWrap}>
        <Text maxFontSizeMultiplier={1.3} style={styles.label}>
          {label}
        </Text>
        <Text maxFontSizeMultiplier={1.5} style={styles.value}>
          {value || '—'}
        </Text>
      </View>
    </View>
  );
}

export function ProfileDetailCard({ name, email, phone, deliveryAddress }) {
  const rows = [
    { icon: 'person-outline', label: 'Name', value: name },
    { icon: 'mail-outline', label: 'Email', value: email },
    { icon: 'call-outline', label: 'Phone', value: phone },
    { icon: 'location-outline', label: 'Delivery Address', value: deliveryAddress },
  ];

  return (
    <View style={styles.container}>
      <Text maxFontSizeMultiplier={1.3} style={styles.title}>
        Account Details
      </Text>
      {rows.map((row, index) => (
        <DetailRow
          key={row.label}
          icon={row.icon}
          isLast={index === rows.length - 1}
          label={row.label}
          value={row.value}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  title: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 11,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.borderSoft,
  },
  icon: {
    marginTop: 2,
  },
  textWrap: {
    flex: 1,
  },
  label: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.textMuted,
    marginBottom: 2,
  },
  value: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.text,
  },
});
