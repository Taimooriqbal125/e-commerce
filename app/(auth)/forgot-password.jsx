import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomInput } from '@/components/auth/custom-input';
import { useToast } from '@/components/ui/toast';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import {
  clearPasswordResetError,
  selectPasswordResetError,
  selectPasswordResetFieldErrors,
  selectPasswordResetStatus,
  sendResetCode,
} from '@/features/auth/password-reset-slice';
import { hasErrors, validateForgotPassword } from '@/features/auth/auth-service';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

export default function ForgotPasswordScreen() {
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const status = useSelector(selectPasswordResetStatus);
  const sliceError = useSelector(selectPasswordResetError);
  const serverFieldErrors = useSelector(selectPasswordResetFieldErrors);
  const isSubmitting = status === 'loading';

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});

  const clearErrors = () => {
    setErrors((previous) => (hasErrors(previous) ? {} : previous));
    dispatch(clearPasswordResetError());
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const nextErrors = validateForgotPassword({ email });
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) return;

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const result = await dispatch(sendResetCode({ email: normalizedEmail })).unwrap();

      showToast({
        message: result?.message ?? "If an account exists for that email, we've sent a reset code.",
        type: 'success',
      });
      router.push({ pathname: '/reset-password', params: { email: normalizedEmail } });
    } catch (error) {
      const nextFieldErrors = error?.fieldErrors ?? {};
      if (hasErrors(nextFieldErrors)) {
        setErrors((previous) => ({ ...previous, ...nextFieldErrors }));
      }

      showToast({
        message: error?.message ?? 'Could not send the reset code. Please try again.',
        type: 'error',
      });
    }
  };

  const displayedFormError = !hasErrors(serverFieldErrors) ? sliceError : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView behavior="padding" style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: contentPadding }]}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
            <View style={styles.topBar}>
              <TouchableOpacity
                accessibilityLabel="Go back"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => router.back()}
                style={styles.backButton}>
                <Ionicons color={Brand.text} name="chevron-back" size={22} />
              </TouchableOpacity>
            </View>

            <View style={styles.headerBlock}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowRule} />
                <Text maxFontSizeMultiplier={1.3} style={styles.eyebrowText}>
                  ACCOUNT RECOVERY
                </Text>
              </View>

              <Text maxFontSizeMultiplier={1.3} style={styles.title}>
                Forgot Password?
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
                Enter your email and we&apos;ll send you a code to set a new password.
              </Text>
            </View>

            <View style={styles.formBlock}>
              <CustomInput
                autoComplete="email"
                editable={!isSubmitting}
                error={errors.email}
                icon="mail-outline"
                keyboardType="email-address"
                label="Email Address"
                onChangeText={(value) => {
                  setEmail(value);
                  clearErrors();
                }}
                onSubmitEditing={handleSubmit}
                placeholder="name@example.com"
                returnKeyType="go"
                submitBehavior="blurAndSubmit"
                textContentType="emailAddress"
                value={email}
              />

              {displayedFormError ? (
                <Text
                  accessibilityLiveRegion="polite"
                  maxFontSizeMultiplier={1.5}
                  style={styles.formErrorText}>
                  {displayedFormError}
                </Text>
              ) : null}

              <TouchableOpacity
                accessibilityLabel="Send reset code"
                accessibilityRole="button"
                accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
                activeOpacity={0.8}
                disabled={isSubmitting}
                onPress={handleSubmit}
                style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}>
                {isSubmitting ? (
                  <ActivityIndicator color={Brand.surface} />
                ) : (
                  <>
                    <Text maxFontSizeMultiplier={1.3} style={styles.primaryButtonText}>
                      Send Reset Code
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color={Brand.surface}
                      style={styles.buttonIcon}
                    />
                  </>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.push('/login')}
              style={styles.backToLogin}>
              <Ionicons name="arrow-back" size={16} color={Brand.textSecondary} />
              <Text maxFontSizeMultiplier={1.5} style={styles.backToLoginText}>
                Back to Login
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 12,
    paddingBottom: 24,
  },
  shell: {
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    marginBottom: 24,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  eyebrowRule: {
    width: 20,
    height: 2,
    backgroundColor: Brand.primary,
    marginRight: 8,
  },
  eyebrowText: {
    fontFamily: AppFonts.semibold,
    fontSize: 11,
    color: Brand.primary,
    letterSpacing: 1,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 27,
    lineHeight: 34,
    color: Brand.text,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Brand.textSecondary,
  },
  formBlock: {
    width: '100%',
  },
  formErrorText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.danger,
    marginBottom: 12,
    textAlign: 'left',
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: Brand.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 16,
    color: Brand.surface,
  },
  buttonIcon: {
    marginLeft: 8,
  },
  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 20,
    paddingVertical: 8,
  },
  backToLoginText: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    color: Brand.textSecondary,
    marginLeft: 6,
  },
});
