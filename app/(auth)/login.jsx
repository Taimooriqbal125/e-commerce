import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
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
import { SocialButtons } from '@/components/auth/social-buttons';
import { useToast } from '@/components/ui/toast';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import {
  clearAuthError,
  selectAuthError,
  selectAuthFieldErrors,
  selectAuthStatus,
  signInUser,
} from '@/features/auth/auth-slice';
import { resolvePostAuthRoute } from '@/features/auth/auth-routing';
import { hasErrors, validateCredentials } from '@/features/auth/auth-service';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';
import { StorageKeys } from '@/services/storage/keys';
import { preferences } from '@/services/storage/preferences';

export default function LoginScreen() {
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const authStatus = useSelector(selectAuthStatus);
  const authError = useSelector(selectAuthError);
  const serverFieldErrors = useSelector(selectAuthFieldErrors);
  const isSubmitting = authStatus === 'loading';

  const passwordRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

  // Prefill a remembered email (never the password).
  useEffect(() => {
    let active = true;

    preferences.get(StorageKeys.rememberedEmail).then((savedEmail) => {
      if (!active || !savedEmail) return;

      setEmail(savedEmail);
      setRememberMe(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const clearErrors = () => {
    setErrors((previous) => (hasErrors(previous) ? {} : previous));
    setFormError((previous) => (previous ? null : previous));
    dispatch(clearAuthError());
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    clearErrors();
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    clearErrors();
  };

  const handleSignIn = async () => {
    if (isSubmitting) return;

    const nextErrors = validateCredentials({ email, password });
    setErrors(nextErrors);
    setFormError(null);

    if (hasErrors(nextErrors)) return;

    try {
      const result = await dispatch(
        signInUser({ email: email.trim().toLowerCase(), password })
      ).unwrap();

      try {
        if (rememberMe && email.trim()) {
          await preferences.set(StorageKeys.rememberedEmail, email.trim());
        } else {
          await preferences.remove(StorageKeys.rememberedEmail);
        }
      } catch {
        // Remember-me is optional; never block sign-in on preference failure.
      }

      showToast({ message: 'Signed in successfully', type: 'success' });
      router.replace(resolvePostAuthRoute(result?.user));
    } catch (error) {
      const nextFieldErrors = error?.fieldErrors ?? {};
      if (hasErrors(nextFieldErrors)) {
        setErrors((previous) => ({ ...previous, ...nextFieldErrors }));
      }

      showToast({
        message: error?.message ?? 'Could not sign in. Please try again.',
        type: 'error',
      });
    }
  };

  const handleGuestPress = () => {
    router.replace('/customer');
  };

  const handleSocialUnavailable = (provider) => {
    setFormError(`${provider} sign-in isn't available yet.`);
  };

  const displayedFormError = formError ?? (!hasErrors(serverFieldErrors) ? authError : null);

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
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.topBarTitle}>
                Login
              </Text>
            </View>

            <View style={styles.headerBlock}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowRule} />
                <Text maxFontSizeMultiplier={1.3} style={styles.eyebrowText}>
                  MEMBER SIGN IN
                </Text>
              </View>

              <Text maxFontSizeMultiplier={1.3} style={styles.title}>
                Welcome Back
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.subtitle}>
                Sign in to track your orders, save favorites, and manage deliveries.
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
                onChangeText={handleEmailChange}
                onSubmitEditing={() => passwordRef.current?.focus()}
                placeholder="name@example.com"
                returnKeyType="next"
                submitBehavior="submit"
                textContentType="emailAddress"
                value={email}
              />

              <CustomInput
                ref={passwordRef}
                autoComplete="current-password"
                editable={!isSubmitting}
                error={errors.password}
                icon="lock-closed-outline"
                isPassword
                label="Password"
                onChangeText={handlePasswordChange}
                onSubmitEditing={handleSignIn}
                placeholder="Enter your password"
                returnKeyType="go"
                submitBehavior="blurAndSubmit"
                textContentType="password"
                value={password}
              />

              <View style={styles.optionsRow}>
                <TouchableOpacity
                  accessibilityLabel="Remember me"
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                  hitSlop={8}
                  onPress={() => setRememberMe((checked) => !checked)}
                  style={styles.checkboxContainer}>
                  <Ionicons
                    name={rememberMe ? 'checkbox-outline' : 'square-outline'}
                    size={20}
                    color={rememberMe ? Brand.primary : Brand.textMuted}
                  />
                  <Text maxFontSizeMultiplier={1.5} style={styles.checkboxText}>
                    Remember me
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() => router.push('/forgot-password')}>
                  <Text maxFontSizeMultiplier={1.5} style={styles.forgotPasswordText}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              </View>

              {displayedFormError ? (
                <Text
                  accessibilityLiveRegion="polite"
                  maxFontSizeMultiplier={1.5}
                  style={styles.formErrorText}>
                  {displayedFormError}
                </Text>
              ) : null}

              <TouchableOpacity
                accessibilityLabel="Sign in"
                accessibilityRole="button"
                accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
                activeOpacity={0.8}
                disabled={isSubmitting}
                onPress={handleSignIn}
                style={[styles.signInButton, isSubmitting && styles.signInButtonDisabled]}>
                {isSubmitting ? (
                  <ActivityIndicator color={Brand.surface} />
                ) : (
                  <>
                    <Text maxFontSizeMultiplier={1.3} style={styles.signInButtonText}>
                      Sign In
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

            <SocialButtons
              onApplePress={() => handleSocialUnavailable('Apple')}
              onGooglePress={() => handleSocialUnavailable('Google')}
            />

            <View style={styles.footerContainer}>
              <Text maxFontSizeMultiplier={1.5} style={styles.footerText}>
                Don&apos;t have an account?{' '}
                <Text
                  accessibilityRole="link"
                  onPress={() => router.push('/register')}
                  style={styles.footerLink}>
                  Create an Account
                </Text>
              </Text>

              <TouchableOpacity
                accessibilityLabel="Continue as guest"
                accessibilityRole="button"
                hitSlop={8}
                onPress={handleGuestPress}
                style={styles.guestButton}>
                <Text maxFontSizeMultiplier={1.5} style={styles.guestButtonText}>
                  Continue as Guest
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Brand.textSecondary} />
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
  topBarTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: Brand.textMuted,
  },

  headerBlock: {
    marginBottom: 20,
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
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -2,
    marginBottom: 18,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxText: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    color: Brand.textSecondary,
    marginLeft: 8,
  },
  forgotPasswordText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
  formErrorText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.danger,
    marginBottom: 12,
    textAlign: 'left',
  },
  signInButton: {
    minHeight: 52,
    backgroundColor: Brand.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  signInButtonDisabled: {
    opacity: 0.7,
  },
  signInButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 16,
    color: Brand.surface,
  },
  buttonIcon: {
    marginLeft: 8,
  },

  footerContainer: {
    alignItems: 'flex-start',
    marginTop: 16,
    paddingBottom: 4,
  },
  footerText: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    color: Brand.textSecondary,
    textAlign: 'left',
    marginBottom: 10,
  },
  footerLink: {
    fontFamily: AppFonts.semibold,
    color: Brand.primary,
  },
  guestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  guestButtonText: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
    color: Brand.textSecondary,
    marginRight: 4,
  },
});
