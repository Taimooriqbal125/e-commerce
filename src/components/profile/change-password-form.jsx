import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { CustomInput } from '@/components/auth/custom-input';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function ChangePasswordForm({ values, errors, onChange, onSave, onCancel, isSaving }) {
  return (
    <View style={styles.container}>
      <CustomInput
        autoComplete="current-password"
        error={errors.current_password}
        icon="lock-closed-outline"
        isPassword
        label="Current Password"
        onChangeText={(value) => onChange('current_password', value)}
        placeholder="Enter your current password"
        textContentType="password"
        value={values.current_password}
      />
      <CustomInput
        autoComplete="new-password"
        error={errors.password}
        icon="lock-closed-outline"
        isPassword
        label="New Password"
        onChangeText={(value) => onChange('password', value)}
        placeholder="Enter new password"
        textContentType="newPassword"
        value={values.password}
      />
      <CustomInput
        autoComplete="new-password"
        error={errors.password_confirmation}
        icon="lock-closed-outline"
        isPassword
        label="Confirm New Password"
        onChangeText={(value) => onChange('password_confirmation', value)}
        placeholder="Confirm new password"
        textContentType="newPassword"
        value={values.password_confirmation}
      />

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Cancel password change"
          accessibilityRole="button"
          disabled={isSaving}
          onPress={onCancel}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
          <Text maxFontSizeMultiplier={1.3} style={styles.cancelText}>
            Cancel
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Update password"
          accessibilityRole="button"
          disabled={isSaving}
          onPress={onSave}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
          {isSaving ? (
            <ActivityIndicator color={Brand.surface} />
          ) : (
            <Text maxFontSizeMultiplier={1.3} style={styles.saveText}>
              Update Password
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
    minWidth: 150,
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
