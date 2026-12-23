import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { getDeliveryLocation, loadDeliveryLocation } from '@/features/orders/delivery-location';

export function DeliveryPin({ pin, onChange, onBusyChange, disabled }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(false);
  const inFlight = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const locate = async () => {
    if (inFlight.current || disabled) return;
    inFlight.current = true;
    setLoading(true);
    setError(null);
    onBusyChange(true);
    try {
      const location = loadDeliveryLocation(() => require('expo-location'));
      const point = await getDeliveryLocation(location);
      if (mounted.current) onChange(point);
    } catch (requestError) {
      if (mounted.current) setError({ message: requestError?.message || 'Could not get your location. Please try again.', code: requestError?.code });
    } finally {
      inFlight.current = false;
      if (mounted.current) {
        setLoading(false);
        onBusyChange(false);
      }
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Ionicons name={pin ? 'location' : 'location-outline'} size={20} color={Brand.primary} />
        <Text style={styles.title}>Delivery location (optional)</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.hint}>
        {loading ? 'Getting your current location…' : pin
          ? `Current location added${pin.accuracy != null ? ` (approximately ${Math.round(pin.accuracy)} m accuracy)` : ''}.`
          : 'Share your current location to help the driver find your address.'}
      </Text>
      {pin ? <Text style={styles.hint}>Use this only if you are at your delivery address.</Text> : null}
      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error.message}</Text> : null}
      <View style={styles.actions}>
        <TouchableOpacity accessibilityRole="button" disabled={disabled || loading} onPress={locate} style={styles.button}>
          {loading ? <ActivityIndicator size="small" color={Brand.primary} /> : null}
          <Text style={styles.action}>{loading ? 'Locating…' : pin ? 'Update location' : 'Use current location'}</Text>
        </TouchableOpacity>
        {pin ? (
          <TouchableOpacity accessibilityRole="button" disabled={disabled || loading} onPress={() => { onChange(null); setError(null); }} style={styles.button}>
            <Text style={styles.action}>Remove</Text>
          </TouchableOpacity>
        ) : null}
        {error?.code === 'PERMISSION_BLOCKED' && Platform.OS !== 'web' ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => Linking.openSettings().catch(() => {})} style={styles.button}>
            <Text style={styles.action}>Open settings</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 16, padding: 14, gap: 7, borderWidth: 1, borderColor: Brand.border, borderRadius: 12, backgroundColor: Brand.surface },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: AppFonts.semibold, fontSize: 15, color: Brand.text },
  hint: { fontFamily: AppFonts.regular, fontSize: 13, lineHeight: 19, color: Brand.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, minHeight: 44 },
  action: { fontFamily: AppFonts.semibold, color: Brand.primary, fontSize: 14 },
  error: { color: Brand.danger, fontFamily: AppFonts.regular, fontSize: 13, lineHeight: 19 },
});
