import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { CustomInput } from '@/components/auth/custom-input';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function EditProfileForm({ values, errors, onChange, onSave, onCancel, isSaving }) {
  return (
    <View style={styles.container}>
      <CustomInput
        autoCapitalize="words"
        autoComplete="name"
        error={errors.name}
        icon="person-outline"
        label="Full Name"
        onChangeText={(value) => onChange('name', value)}
        placeholder="Enter your full name"
        textContentType="name"
        value={values.name}
      />
      <CustomInput
        autoComplete="email"
        error={errors.email}
        icon="mail-outline"
        keyboardType="email-address"
        label="Email"
        onChangeText={(value) => onChange('email', value)}
        placeholder="Enter your email"
        textContentType="emailAddress"
        value={values.email}
      />
      <CustomInput
        autoComplete="tel"
        error={errors.phone}
        icon="call-outline"
        keyboardType="phone-pad"
        label="Phone"
        onChangeText={(value) => onChange('phone', value)}
        placeholder="Enter your phone number"
        textContentType="telephoneNumber"
        value={values.phone}
      />
      <CustomInput
        autoCapitalize="words"
        autoComplete="street-address"
        error={errors.delivery_address}
        icon="location-outline"
        label="Delivery Address"
        onChangeText={(value) => onChange('delivery_address', value)}
        placeholder="Enter your delivery address"
        textContentType="fullStreetAddress"
        value={values.delivery_address}
      />

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Cancel editing profile"
          accessibilityRole="button"
          disabled={isSaving}
          onPress={onCancel}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
          <Text maxFontSizeMultiplier={1.3} style={styles.cancelText}>
            Cancel
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Save profile changes"
          accessibilityRole="button"
          disabled={isSaving}
          onPress={onSave}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
          {isSaving ? (
            <ActivityIndicator color={Brand.surface} />
          ) : (
            <Text maxFontSizeMultiplier={1.3} style={styles.saveText}>
              Save Changes
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    minHeight: 44,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    backgroundColor: Brand.primary,
    borderRadius: 10,
    minHeight: 44,
    minWidth: 140,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  cancelText: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    color: Brand.textSecondary,
  },
  saveText: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.surface,
  },
  pressed: {
    opacity: 0.7,
  },
});
