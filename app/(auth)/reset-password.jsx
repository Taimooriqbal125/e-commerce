import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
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
  confirmPasswordReset,
  selectPasswordResetError,
  selectPasswordResetFieldErrors,
  selectPasswordResetStatus,
} from '@/features/auth/password-reset-slice';
import { hasErrors, validateResetPassword } from '@/features/auth/auth-service';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

function readEmailParam(value) {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : '';
  return typeof value === 'string' ? value : '';
}

export default function ResetPasswordScreen() {
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const params = useLocalSearchParams();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const status = useSelector(selectPasswordResetStatus);
  const sliceError = useSelector(selectPasswordResetError);
  const serverFieldErrors = useSelector(selectPasswordResetFieldErrors);
  const isSubmitting = status === 'loading';

  const codeRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmationRef = useRef(null);

  const [email, setEmail] = useState(() => readEmailParam(params.email));
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState({});

  const clearErrors = () => {
    setErrors((previous) => (hasErrors(previous) ? {} : previous));
    dispatch(clearPasswordResetError());
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const nextErrors = validateResetPassword({
      email,
      code,
      password,
      password_confirmation: passwordConfirmation,
    });
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) return;

    try {
      const result = await dispatch(
        confirmPasswordReset({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          password,
          password_confirmation: passwordConfirmation,
        })
      ).unwrap();

      showToast({
        message: result?.message ?? 'Password reset successfully. Please sign in.',
        type: 'success',
      });
      router.replace('/login');
    } catch (error) {
      const nextFieldErrors = error?.fieldErrors ?? {};
      if (hasErrors(nextFieldErrors)) {
        setErrors((previous) => ({ ...previous, ...nextFieldErrors }));
      }

      showToast({
        message: error?.message ?? 'Could not reset your password. Please try again.',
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
                Set a New Password
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
                Enter the code we sent you and choose a new password.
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
                onSubmitEditing={() => codeRef.current?.focus()}
                placeholder="name@example.com"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="emailAddress"
                value={email}
              />

              <CustomInput
                ref={codeRef}
                autoComplete="one-time-code"
                editable={!isSubmitting}
                error={errors.code}
                icon="key-outline"
                keyboardType="numeric"
                label="Reset Code"
                maxLength={8}
                onChangeText={(value) => {
                  setCode(value);
                  clearErrors();
                }}
                onSubmitEditing={() => passwordRef.current?.focus()}
                placeholder="Enter your code"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="oneTimeCode"
                value={code}
              />

              <CustomInput
                ref={passwordRef}
                autoComplete="new-password"
                editable={!isSubmitting}
                error={errors.password}
                icon="lock-closed-outline"
                isPassword
                label="New Password"
                onChangeText={(value) => {
                  setPassword(value);
                  clearErrors();
                }}
                onSubmitEditing={() => confirmationRef.current?.focus()}
                placeholder="Enter a new password"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="newPassword"
                value={password}
              />

              <CustomInput
                ref={confirmationRef}
                autoComplete="new-password"
                editable={!isSubmitting}
                error={errors.password_confirmation}
                icon="lock-closed-outline"
                isPassword
                label="Confirm New Password"
                onChangeText={(value) => {
                  setPasswordConfirmation(value);
                  clearErrors();
                }}
                onSubmitEditing={handleSubmit}
                placeholder="Re-enter your new password"
                returnKeyType="go"
                submitBehavior="blurAndSubmit"
                textContentType="newPassword"
                value={passwordConfirmation}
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
                accessibilityLabel="Reset password"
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
                      Reset Password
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

            <View style={styles.footerRow}>
              <TouchableOpacity
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => router.push('/login')}
                style={styles.footerLinkButton}>
                <Text maxFontSizeMultiplier={1.5} style={styles.footerLinkText}>
                  Back to Login
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => router.push('/forgot-password')}
                style={styles.footerLinkButton}>
                <Text maxFontSizeMultiplier={1.5} style={styles.footerLinkText}>
                  Need a new code?
                </Text>
              </TouchableOpacity>
            </View>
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
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
  },
  footerLinkButton: {
    paddingVertical: 8,
  },
  footerLinkText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.textSecondary,
  },
});
