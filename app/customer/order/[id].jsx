import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { Invoice } from '@/components/orders/invoice';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { selectOrderById } from '@/features/orders/order-slice';
import { useOrders } from '@/hooks/use-orders';

export default function OrderDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const selected = useSelector(selectOrderById(id));
  const order = selected;
  const { isInitialLoading, isRefreshing, requestOrders } = useOrders({ autoRefresh: !order });
  const goBack = () => router.canGoBack() ? router.back() : router.replace('/customer/orders');

  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable accessibilityLabel="Go back" accessibilityRole="button" onPress={goBack} style={styles.back}><Ionicons color={Brand.text} name="chevron-back" size={24} /></Pressable>
    {order ? <Invoice order={order} /> : isInitialLoading || isRefreshing ? <ActivityIndicator color={Brand.primary} style={styles.loading} /> : <View style={styles.empty}>
      <Text accessibilityRole="header" style={styles.title}>Order not found</Text>
      <Text style={styles.description}>This order is not in the loaded history. Return to orders and load more, or try refreshing.</Text>
      <Pressable accessibilityRole="button" onPress={() => requestOrders()} style={styles.action}><Text style={styles.actionText}>Refresh orders</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={goBack} style={styles.action}><Text style={styles.actionText}>Back to orders</Text></Pressable>
    </View>}
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.background },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 36 },
  back: { width: 44, height: 44, justifyContent: 'center', marginBottom: 12 },
  loading: { marginTop: 40 },
  empty: { alignItems: 'center', gap: 14, paddingVertical: 40 },
  title: { fontFamily: AppFonts.bold, fontSize: 20, color: Brand.text },
  description: { fontFamily: AppFonts.regular, color: Brand.textSecondary, textAlign: 'center', lineHeight: 22 },
  action: { padding: 10 },
  actionText: { color: Brand.primary, fontFamily: AppFonts.semibold },
});
