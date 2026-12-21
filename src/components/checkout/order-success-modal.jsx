import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Invoice } from '@/components/orders/invoice';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function OrderSuccessModal({ visible = false, order, onClose }) {
  return <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}><Ionicons color={Brand.primary} name="checkmark-circle" size={38} /><Text accessibilityRole="header" style={styles.title}>Order placed</Text><Text style={styles.subtitle}>Your order has been received.</Text></View>
        {order ? <Invoice order={order} /> : null}
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.home}><Text style={styles.homeText}>Back to Home</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.background },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 36 },
  heading: { alignItems: 'center', gap: 6, marginBottom: 22 },
  title: { fontFamily: AppFonts.bold, fontSize: 22, color: Brand.text },
  subtitle: { fontFamily: AppFonts.regular, color: Brand.textSecondary },
  home: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  homeText: { fontFamily: AppFonts.semibold, color: Brand.primary, fontSize: 15 },
});
