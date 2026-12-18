import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

/**
 * Labelled text field with an optional leading icon, password visibility
 * toggle and inline validation message.
 *
 * The inner TextInput is forwarded as the ref, so screens can drive focus
 * between fields (`passwordRef.current?.focus()`).
 */
export const CustomInput = forwardRef(function CustomInput(
  {
    label,
    placeholder,
    icon,
    value,
    onChangeText,
    onBlur,
    isPassword = false,
    keyboardType = 'default',
    error,
    editable = true,
    returnKeyType,
    onSubmitEditing,
    submitBehavior,
    textContentType,
    autoComplete,
    maxLength,
    autoFocus = false,
    autoCapitalize = 'none',
    autoCorrect = false,
    multiline = false,
    numberOfLines,
  },
  ref
) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const resolvedAutoComplete = autoComplete ?? (isPassword ? 'current-password' : 'off');
  const resolvedTextContentType = textContentType ?? (isPassword ? 'password' : 'none');

  return (
    <View style={styles.container}>
      {label ? (
        <Text maxFontSizeMultiplier={1.5} style={styles.label}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputWrapper,
          error ? styles.inputWrapperError : null,
          editable ? null : styles.inputWrapperDisabled,
          multiline ? styles.inputWrapperMultiline : null,
        ]}>
        {icon ? (
          <Ionicons
            name={icon}
            size={20}
            color={Brand.textSecondary}
            style={multiline ? [styles.leftIcon, styles.leftIconMultiline] : styles.leftIcon}
          />
        ) : null}

        <TextInput
          ref={ref}
          accessibilityHint={error || undefined}
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={resolvedAutoComplete}
          autoCorrect={autoCorrect}
          autoFocus={autoFocus}
          editable={editable}
          keyboardType={keyboardType}
          maxFontSizeMultiplier={1.5}
          maxLength={maxLength}
          multiline={multiline}
          numberOfLines={numberOfLines}
          onBlur={onBlur}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={Brand.textMuted}
          returnKeyType={returnKeyType}
          secureTextEntry={isPassword ? !isPasswordVisible : false}
          style={[styles.input, multiline && styles.inputMultiline]}
          submitBehavior={submitBehavior}
          textAlignVertical={multiline ? 'top' : undefined}
          textContentType={resolvedTextContentType}
          value={value}
        />

        {isPassword ? (
          <TouchableOpacity
            accessibilityLabel={isPasswordVisible ? 'Show password' : 'Hide password'}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            style={styles.rightIcon}>
            <Ionicons
              name={isPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={Brand.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? (
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.5} style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    fontFamily: AppFonts.semibold,
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.inputBackground,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    minHeight: 52,
  },
  inputWrapperError: {
    borderColor: Brand.danger,
  },
  inputWrapperDisabled: {
    opacity: 0.6,
  },
  inputWrapperMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  leftIcon: {
    marginRight: 12,
  },
  leftIconMultiline: {
    marginTop: 10,
    marginBottom: 0,
  },
  input: {
    flex: 1,
    fontFamily: AppFonts.regular,
    fontSize: 15,
    color: '#1F2937',
    paddingVertical: 12,
  },
  inputMultiline: {
    minHeight: 76,
    paddingVertical: 4,
  },
  rightIcon: {
    padding: 4,
  },
  errorText: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: Brand.danger,
    marginTop: 6,
    marginLeft: 4,
  },
});
