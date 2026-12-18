import { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

const ToastContext = createContext(null);

const TOAST_TYPES = {
  success: {
    icon: 'checkmark-circle',
    accent: Brand.primary,
    background: Brand.surface,
  },
  error: {
    icon: 'alert-circle',
    accent: Brand.danger,
    background: Brand.surface,
  },
  info: {
    icon: 'information-circle',
    accent: Brand.primaryDark,
    background: Brand.surface,
  },
};

const DEFAULT_DURATION = 2200;

function ToastViewport({ toast, visible, onHidden }) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-24);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 220 });
      opacity.value = withTiming(1, { duration: 220 });
      return;
    }

    translateY.value = withTiming(-24, { duration: 180 });
    opacity.value = withTiming(0, { duration: 180 }, (finished) => {
      if (finished && onHidden) {
        runOnJS(onHidden)();
      }
    });
  }, [onHidden, opacity, translateY, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!toast) return null;

  const typeConfig = TOAST_TYPES[toast.type] || TOAST_TYPES.success;

  return (
    <View
      pointerEvents="none"
      style={[styles.viewport, { top: insets.top + 8 }]}>
      <Animated.View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.toast,
          { backgroundColor: typeConfig.background, borderColor: Brand.borderSoft },
          animatedStyle,
        ]}>
        <View style={[styles.iconWrap, { backgroundColor: `${typeConfig.accent}1A` }]}>
          <Ionicons color={typeConfig.accent} name={typeConfig.icon} size={20} />
        </View>
        <Text maxFontSizeMultiplier={1.5} numberOfLines={2} style={styles.message}>
          {toast.message}
        </Text>
      </Animated.View>
    </View>
  );
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [visible, setVisible] = useState(false);
  const hideTimeoutRef = useRef(null);
  const pendingToastRef = useRef(null);

  const clearHideTimeout = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearHideTimeout();
    setVisible(false);
  }, [clearHideTimeout]);

  const handleHidden = useCallback(() => {
    const next = pendingToastRef.current;
    if (next) {
      pendingToastRef.current = null;
      setToast(next);
      setVisible(true);
      clearHideTimeout();
      hideTimeoutRef.current = setTimeout(() => {
        setVisible(false);
      }, next.duration);
      return;
    }

    setToast(null);
  }, [clearHideTimeout]);

  const showToast = useCallback(
    ({ message, type = 'success', duration = DEFAULT_DURATION } = {}) => {
      if (!message) return;

      const nextToast = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        message,
        type: TOAST_TYPES[type] ? type : 'success',
        duration,
      };

      clearHideTimeout();

      if (toast && visible) {
        pendingToastRef.current = nextToast;
        setVisible(false);
        return;
      }

      setToast(nextToast);
      setVisible(true);
      hideTimeoutRef.current = setTimeout(() => {
        setVisible(false);
      }, nextToast.duration);
    },
    [clearHideTimeout, toast, visible]
  );

  useEffect(() => clearHideTimeout, [clearHideTimeout]);

  const value = useMemo(() => ({ showToast, hideToast }), [hideToast, showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport onHidden={handleHidden} toast={toast} visible={visible} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
    alignItems: 'center',
  },
  toast: {
    maxWidth: 560,
    width: '100%',
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.text,
  },
});
