import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
  clearAuthError,
  registerUser,
  selectAuthError,
  selectAuthFieldErrors,
  selectAuthStatus,
} from '@/features/auth/auth-slice';
import { hasErrors, validateRegistration } from '@/features/auth/auth-service';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';

const INITIAL_VALUES = {
  name: '',
  phone: '',
  email: '',
  password: '',
  password_confirmation: '',
  delivery_address: '',
  agreeTerms: false,
};

export default function RegisterScreen() {
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const authStatus = useSelector(selectAuthStatus);
  const authError = useSelector(selectAuthError);
  const serverFieldErrors = useSelector(selectAuthFieldErrors);
  const isSubmitting = authStatus === 'loading';

  const phoneRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const passwordConfirmationRef = useRef(null);
  const deliveryAddressRef = useRef(null);

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});

  const clearFieldError = (field) => {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    dispatch(clearAuthError());
  };

  const updateField = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
  };

  const handleCreateAccount = async () => {
    if (isSubmitting) return;

    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) return;

    try {
      await dispatch(
        registerUser({
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          password_confirmation: values.password_confirmation,
          delivery_address: values.delivery_address.trim(),
        })
      ).unwrap();

      showToast({ message: 'Account created. Please sign in.', type: 'success' });
      router.replace('/login');
    } catch (error) {
      const nextFieldErrors = error?.fieldErrors ?? {};
      if (hasErrors(nextFieldErrors)) {
        setErrors((previous) => ({ ...previous, ...nextFieldErrors }));
      }

      showToast({
        message: error?.message ?? 'Could not create your account. Please try again.',
        type: 'error',
      });
    }
  };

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

              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.topBarTitle}>
                Register
              </Text>
            </View>

            <View style={styles.headerBlock}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowRule} />
                <Text maxFontSizeMultiplier={1.3} style={styles.eyebrowText}>
                  NEW MEMBER
                </Text>
              </View>

              <Text maxFontSizeMultiplier={1.3} style={styles.title}>
                Create Account
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
                Create your account to track orders, save favorites, and get deliveries to your door.
              </Text>
            </View>

            <View style={styles.section}>
              <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
                Personal Information
              </Text>

              <CustomInput
                autoCapitalize="words"
                autoComplete="name"
                editable={!isSubmitting}
                error={errors.name}
                icon="person-outline"
                label="Full Name"
                onChangeText={(value) => updateField('name', value)}
                onSubmitEditing={() => phoneRef.current?.focus()}
                placeholder="e.g. John Doe"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="name"
                value={values.name}
              />

              <CustomInput
                ref={phoneRef}
                autoComplete="tel"
                editable={!isSubmitting}
                error={errors.phone}
                icon="call-outline"
                keyboardType="phone-pad"
                label="Phone Number"
                onChangeText={(value) => updateField('phone', value)}
                onSubmitEditing={() => emailRef.current?.focus()}
                placeholder="+92 3XX XXXXXXX"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="telephoneNumber"
                value={values.phone}
              />

              <CustomInput
                ref={emailRef}
                autoComplete="email"
                editable={!isSubmitting}
                error={errors.email}
                icon="mail-outline"
                keyboardType="email-address"
                label="Email Address"
                onChangeText={(value) => updateField('email', value)}
                onSubmitEditing={() => passwordRef.current?.focus()}
                placeholder="john@example.com"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="emailAddress"
                value={values.email}
              />

              <CustomInput
                ref={passwordRef}
                autoComplete="new-password"
                editable={!isSubmitting}
                error={errors.password}
                icon="lock-closed-outline"
                isPassword
                label="Password"
                onChangeText={(value) => updateField('password', value)}
                onSubmitEditing={() => passwordConfirmationRef.current?.focus()}
                placeholder="Create a secure password"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="newPassword"
                value={values.password}
              />

              <CustomInput
                ref={passwordConfirmationRef}
                autoComplete="new-password"
                editable={!isSubmitting}
                error={errors.password_confirmation}
                icon="lock-closed-outline"
                isPassword
                label="Confirm Password"
                onChangeText={(value) => updateField('password_confirmation', value)}
                onSubmitEditing={() => deliveryAddressRef.current?.focus()}
                placeholder="Confirm your password"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="newPassword"
                value={values.password_confirmation}
              />

              <Text maxFontSizeMultiplier={1.5} style={styles.helperText}>
                At least 8 characters.
              </Text>
            </View>

            <View style={styles.section}>
              <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
                Delivery Address
              </Text>

              <CustomInput
                ref={deliveryAddressRef}
                autoCapitalize="words"
                autoComplete="street-address"
                editable={!isSubmitting}
                error={errors.delivery_address}
                icon="location-outline"
                label="Delivery Address"
                onChangeText={(value) => updateField('delivery_address', value)}
                onSubmitEditing={handleCreateAccount}
                placeholder="House 12, Street 5, Lahore"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                textContentType="fullStreetAddress"
                value={values.delivery_address}
              />
            </View>

            <View style={styles.termsContainer}>
              <TouchableOpacity
                accessibilityLabel="Agree to Terms of Service and Privacy Policy"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: values.agreeTerms }}
                hitSlop={8}
                onPress={() => updateField('agreeTerms', !values.agreeTerms)}
                style={styles.checkboxTouch}>
                <Ionicons
                  color={values.agreeTerms ? Brand.primary : Brand.textMuted}
                  name={values.agreeTerms ? 'checkbox-outline' : 'square-outline'}
                  size={20}
                />
              </TouchableOpacity>

              <Text maxFontSizeMultiplier={1.5} style={styles.termsText}>
                I agree to the{' '}
                <Text accessibilityRole="link" style={styles.termsLink}>
                  Terms of Service
                </Text>{' '}
                and{' '}
                <Text accessibilityRole="link" style={styles.termsLink}>
                  Privacy Policy
                </Text>
              </Text>
            </View>

            {errors.agreeTerms ? (
              <Text
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={1.5}
                style={styles.errorText}>
                {errors.agreeTerms}
              </Text>
            ) : null}

            {authError && !hasErrors(serverFieldErrors) ? (
              <Text
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={1.5}
                style={styles.formErrorText}>
                {authError}
              </Text>
            ) : null}

            <TouchableOpacity
              accessibilityLabel="Create account"
              accessibilityRole="button"
              accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
              activeOpacity={0.8}
              disabled={isSubmitting}
              onPress={handleCreateAccount}
              style={[styles.createButton, isSubmitting && styles.createButtonDisabled]}>
              {isSubmitting ? (
                <ActivityIndicator color={Brand.surface} />
              ) : (
                <>
                  <Text maxFontSizeMultiplier={1.3} style={styles.createButtonText}>
                    Create Account
                  </Text>
                  <Ionicons
                    color={Brand.surface}
                    name="arrow-forward"
                    size={20}
                    style={styles.buttonIcon}
                  />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.footerContainer}>
              <Text maxFontSizeMultiplier={1.5} style={styles.footerText}>
                Already have an account?{' '}
                <Text
                  accessibilityRole="link"
                  onPress={() => router.push('/login')}
                  style={styles.footerLink}>
                  Sign In
                </Text>
              </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.textMuted,
  },

  headerBlock: {
    marginBottom: 4,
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

  section: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
  },
  sectionTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    color: Brand.text,
    marginBottom: 12,
  },
  helperText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: -6,
    marginLeft: 4,
  },

  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    marginBottom: 8,
  },
  checkboxTouch: {
    paddingTop: 1,
  },
  termsText: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: Brand.textSecondary,
    marginLeft: 10,
    flex: 1,
  },
  termsLink: {
    fontFamily: AppFonts.semibold,
    color: Brand.primary,
  },
  errorText: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: Brand.danger,
    marginBottom: 12,
    marginLeft: 4,
  },
  formErrorText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.danger,
    marginBottom: 12,
    textAlign: 'left',
  },

  createButton: {
    minHeight: 52,
    backgroundColor: Brand.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 16,
    color: Brand.surface,
  },
  buttonIcon: {
    marginLeft: 8,
  },

  footerContainer: {
    alignItems: 'flex-start',
    paddingBottom: 4,
  },
  footerText: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    color: Brand.textSecondary,
    textAlign: 'left',
  },
  footerLink: {
    fontFamily: AppFonts.semibold,
    color: Brand.primary,
  },
});
