import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ScrollView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChangePasswordForm } from '@/components/profile/change-password-form';
import { EditProfileForm } from '@/components/profile/edit-profile-form';
import { ProfileActionRow } from '@/components/profile/profile-action-row';
import { ProfileDetailCard } from '@/components/profile/profile-detail-card';
import { ProfileSkeleton } from '@/components/profile/profile-skeleton';
import { ProfileSummaryCard } from '@/components/profile/profile-summary-card';
import { useToast } from '@/components/ui/toast';
import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';
import { signOutUser } from '@/features/auth/auth-slice';
import { openNotificationSettings } from '@/features/notifications/notification-settings';
import { resetOrderState } from '@/features/orders/order-slice';
import {
  clearProfileError,
  loadProfile,
  PROFILE_STALE_MS,
  resetProfileState,
  saveProfile,
  selectIsInitialLoading,
  selectIsRefreshing,
  selectProfile,
  selectProfileError,
  selectProfileHasData,
  selectProfileLastUpdated,
  selectProfilePendingAction,
  updatePassword,
} from '@/features/profile/profile-slice';
import { useResponsiveMetrics } from '@/hooks/use-responsive-metrics';
import { StorageKeys } from '@/services/storage/keys';
import { preferences } from '@/services/storage/preferences';

const EMPTY_PROFILE = {
  name: '',
  email: '',
  phone: '',
  delivery_address: '',
};

const EMPTY_PASSWORD_FORM = {
  current_password: '',
  password: '',
  password_confirmation: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s()-]{7,20}$/;
const MIN_PASSWORD_LENGTH = 8;

function validateProfile(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim().toLowerCase();
  const phone = values.phone.trim();
  const deliveryAddress = values.delivery_address.trim();

  if (!name) errors.name = 'Name is required.';
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (!phone) errors.phone = 'Phone number is required.';
  else if (!PHONE_PATTERN.test(phone)) errors.phone = 'Enter a valid phone number.';
  if (!deliveryAddress) errors.delivery_address = 'Delivery address is required.';

  return errors;
}

function validatePassword(values) {
  const errors = {};
  const currentPassword = values.current_password || '';
  const password = values.password || '';
  const confirmation = values.password_confirmation || '';

  if (!currentPassword) errors.current_password = 'Enter your current password.';

  if (!password) errors.password = 'Password is required.';
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!confirmation) errors.password_confirmation = 'Please confirm your password.';
  else if (password !== confirmation) {
    errors.password_confirmation = 'Passwords do not match.';
  }

  return errors;
}

export default function CustomerProfileScreen() {
  const { contentPadding, maxContentWidth } = useResponsiveMetrics();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const lastAttemptRef = useRef(0);
  const handleNotificationSettings = useCallback(async () => {
    try {
      await openNotificationSettings({ platform: Platform.OS, packageName: Constants.expoConfig?.android?.package, linking: Linking });
    } catch {
      showToast({ message: 'Could not open notification settings. Please open them from your device settings.', type: 'error' });
    }
  }, [showToast]);

  const remoteProfile = useSelector(selectProfile);
  const profileError = useSelector(selectProfileError);
  const pendingAction = useSelector(selectProfilePendingAction);
  const hasData = useSelector(selectProfileHasData);
  const lastUpdated = useSelector(selectProfileLastUpdated);
  const isInitialLoading = useSelector(selectIsInitialLoading);
  const isRefreshing = useSelector(selectIsRefreshing);
  const profile = remoteProfile ?? EMPTY_PROFILE;

  const isSavingProfile = pendingAction === 'save';
  const isSavingPassword = pendingAction === 'password';

  const [editValues, setEditValues] = useState(EMPTY_PROFILE);
  const [editErrors, setEditErrors] = useState({});
  const [passwordValues, setPasswordValues] = useState(EMPTY_PASSWORD_FORM);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [activeSection, setActiveSection] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const requestProfile = useCallback(
    async ({ silent = false } = {}) => {
      try {
        await dispatch(loadProfile()).unwrap();
      } catch (error) {
        // A failed background refresh keeps the stale data visible without
        // interrupting the user; the inline notice below handles that case.
        if (silent) return;
        showToast({
          message: error?.message ?? 'Could not load your profile. Please try again.',
          type: 'error',
        });
      }
    },
    [dispatch, showToast]
  );

  useFocusEffect(
    useCallback(() => {
      if (pendingAction) return;

      const now = Date.now();
      if (now - lastAttemptRef.current < PROFILE_STALE_MS) return;
      if (hasData && lastUpdated && now - lastUpdated < PROFILE_STALE_MS) return;

      lastAttemptRef.current = now;
      requestProfile({ silent: hasData });
    }, [hasData, lastUpdated, pendingAction, requestProfile])
  );

  const toggleSection = useCallback(
    (section) => {
      setActiveSection((current) => {
        const next = current === section ? null : section;
        if (next === 'edit') {
          setEditErrors({});
          setEditValues(profile);
        }
        if (next !== 'password') {
          setPasswordErrors({});
          setPasswordValues(EMPTY_PASSWORD_FORM);
        }
        return next;
      });
    },
    [profile]
  );

  const handleEditChange = useCallback(
    (field, value) => {
      setEditValues((prev) => ({ ...prev, [field]: value }));
      setEditErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
      dispatch(clearProfileError());
    },
    [dispatch]
  );

  const handlePasswordChange = useCallback(
    (field, value) => {
      setPasswordValues((prev) => ({ ...prev, [field]: value }));
      setPasswordErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
      dispatch(clearProfileError());
    },
    [dispatch]
  );

  const handleSaveProfile = useCallback(async () => {
    if (isSavingProfile) return;

    const errors = validateProfile(editValues);
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      await dispatch(
        saveProfile({
          name: editValues.name.trim(),
          email: editValues.email.trim().toLowerCase(),
          phone: editValues.phone.trim(),
          delivery_address: editValues.delivery_address.trim(),
        })
      ).unwrap();

      setEditErrors({});
      setActiveSection(null);
      showToast({ message: 'Profile updated successfully', type: 'success' });
    } catch (error) {
      const fieldErrors = error?.fieldErrors ?? {};
      if (Object.keys(fieldErrors).length > 0) {
        setEditErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      showToast({
        message: error?.message ?? 'Could not update your profile. Please try again.',
        type: 'error',
      });
    }
  }, [dispatch, editValues, isSavingProfile, showToast]);

  const handleCancelEdit = useCallback(() => {
    setEditValues(profile);
    setEditErrors({});
    dispatch(clearProfileError());
    setActiveSection(null);
  }, [dispatch, profile]);

  const handleSavePassword = useCallback(async () => {
    if (isSavingPassword) return;

    const errors = validatePassword(passwordValues);
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    let result;
    try {
      result = await dispatch(
        updatePassword({
          current_password: passwordValues.current_password,
          password: passwordValues.password,
          password_confirmation: passwordValues.password_confirmation,
        })
      ).unwrap();
    } catch (error) {
      const fieldErrors = error?.fieldErrors ?? {};
      if (Object.keys(fieldErrors).length > 0) {
        setPasswordErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      showToast({
        message: error?.message ?? 'Could not update your password. Please try again.',
        type: 'error',
      });
      return;
    }

    setPasswordValues(EMPTY_PASSWORD_FORM);
    setPasswordErrors({});
    setActiveSection(null);
    showToast({
      message: result?.message ?? 'Password updated successfully. Please log in again.',
      type: 'success',
    });

    try {
      await dispatch(signOutUser()).unwrap();
    } catch {
      // Local sign-out still succeeds even if the server call fails.
    }
    dispatch(resetProfileState());
    dispatch(resetOrderState());
    router.replace('/login');
  }, [dispatch, isSavingPassword, passwordValues, showToast]);

  const handleCancelPassword = useCallback(() => {
    setPasswordValues(EMPTY_PASSWORD_FORM);
    setPasswordErrors({});
    dispatch(clearProfileError());
    setActiveSection(null);
  }, [dispatch]);

  const handleOrderHistory = useCallback(() => {
    router.push('/customer/orders');
  }, []);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    let remoteFailed = false;
    try {
      const result = await dispatch(signOutUser()).unwrap();
      remoteFailed = Boolean(result?.remoteFailed);
    } catch {
      // Local logout still succeeds even if the thunk fails unexpectedly.
      remoteFailed = true;
    }

    try {
      await preferences.remove(StorageKeys.rememberedEmail);
    } catch {
      // Remembered email is only a prefill; ignore cleanup failures.
    }

    dispatch(resetProfileState());
    dispatch(resetOrderState());
    setIsLoggingOut(false);
    showToast({
      message: remoteFailed ? 'Logged out; server sign-out failed.' : 'Logged out',
      type: remoteFailed ? 'error' : 'success',
    });
    router.replace('/login');
  }, [dispatch, isLoggingOut, showToast]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: contentPadding }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={[styles.shell, { maxWidth: maxContentWidth }]}>
          <View style={styles.header}>
            <Text maxFontSizeMultiplier={1.3} style={styles.eyebrow}>
              ACCOUNT
            </Text>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
              Profile
            </Text>
          </View>

          {isRefreshing ? (
            <Text maxFontSizeMultiplier={1.5} style={styles.refreshText}>
              Updating details...
            </Text>
          ) : null}

          {profileError && !hasData ? (
            <View style={styles.retryRow}>
              <Text maxFontSizeMultiplier={1.5} style={styles.retryText}>
                Couldn&apos;t load your profile.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={pendingAction === 'load'}
                onPress={() => requestProfile()}
                style={styles.retryButton}>
                <Text maxFontSizeMultiplier={1.5} style={styles.retryButtonText}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {profileError && hasData ? (
            <View style={styles.retryRow}>
              <Text maxFontSizeMultiplier={1.5} style={styles.retryText}>
                Couldn&apos;t refresh. Showing saved details.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={pendingAction === 'load'}
                onPress={() => requestProfile()}
                style={styles.retryButton}>
                <Text maxFontSizeMultiplier={1.5} style={styles.retryButtonText}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {isInitialLoading ? (
            <ProfileSkeleton />
          ) : hasData ? (
            <>
              <ProfileSummaryCard email={profile.email} name={profile.name} />
              <ProfileDetailCard
                deliveryAddress={profile.delivery_address}
                email={profile.email}
                name={profile.name}
                phone={profile.phone}
              />
            </>
          ) : null}

          <View style={styles.actionsCard}>
            <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
              Account
            </Text>

            <ProfileActionRow
              description="See your past and active orders"
              icon="receipt-outline"
              label="Order History"
              onPress={handleOrderHistory}
            />

            <View style={styles.divider} />

            <ProfileActionRow
              description="Update your name, email, phone, and address"
              disabled={!hasData}
              expanded={activeSection === 'edit'}
              icon="create-outline"
              label="Edit Profile"
              onPress={() => toggleSection('edit')}
            />
            {activeSection === 'edit' ? (
              <View style={styles.formWrap}>
                <EditProfileForm
                  errors={editErrors}
                  isSaving={isSavingProfile}
                  onCancel={handleCancelEdit}
                  onChange={handleEditChange}
                  onSave={handleSaveProfile}
                  values={editValues}
                />
              </View>
            ) : null}

            <View style={styles.divider} />

            <ProfileActionRow
              description="Set a new password for your account"
              expanded={activeSection === 'password'}
              icon="lock-closed-outline"
              label="Change Password"
              onPress={() => toggleSection('password')}
            />
            {activeSection === 'password' ? (
              <View style={styles.formWrap}>
                <ChangePasswordForm
                  errors={passwordErrors}
                  isSaving={isSavingPassword}
                  onCancel={handleCancelPassword}
                  onChange={handlePasswordChange}
                  onSave={handleSavePassword}
                  values={passwordValues}
                />
              </View>
            ) : null}

            <View style={styles.divider} />

            {Platform.OS !== 'web' ? (
              <>
                <ProfileActionRow
                  description="Manage order notifications in your device settings"
                  icon="notifications-outline"
                  label="Notifications"
                  onPress={handleNotificationSettings}
                />
                <View style={styles.divider} />
              </>
            ) : null}

            <ProfileActionRow
              danger
              disabled={isLoggingOut}
              description="Sign out of this account"
              icon="log-out-outline"
              label="Logout"
              onPress={handleLogout}
              showChevron={false}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flexGrow: 1,
    paddingTop: 12,
    paddingBottom: 32,
  },
  shell: {
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    marginBottom: 8,
    gap: 4,
  },
  eyebrow: {
    fontFamily: AppFonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    color: Brand.textMuted,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    lineHeight: 26,
    color: Brand.text,
  },
  refreshText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    color: Brand.textMuted,
    marginTop: 4,
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingVertical: 8,
  },
  retryText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    color: Brand.danger,
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retryButtonText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
  actionsCard: {
    borderTopWidth: 1,
    borderTopColor: Brand.borderSoft,
    paddingTop: 16,
    marginTop: 16,
  },
  sectionTitle: {
    fontFamily: AppFonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Brand.text,
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Brand.borderSoft,
  },
  formWrap: {
    paddingBottom: 8,
  },
});
