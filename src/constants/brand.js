/**
 * Single source of truth for brand colours.
 *
 * Both the onboarding flow and the auth screens read from here so a palette
 * change lands everywhere at once. Keep hardcoded hex values out of screens.
 */
export const Brand = {
  /** Burnt orange accent for food actions and active states. */
  primary: '#AC420B',
  primaryDark: '#803108',

  /** Clean white canvas with cool neutral supporting surfaces. */
  background: '#FFFFFF',
  surface: '#FFFFFF',
  /** Soft burnt orange tint used behind selected states and accent icons. */
  peach: '#F7ECE6',

  /** Neutral field background. */
  inputBackground: '#F9FAFB',
  border: '#E5E7EB',
  borderSoft: '#EEF1EF',

  text: '#111111',
  textSecondary: '#5F6368',
  textMuted: '#858A90',
  dotInactive: '#D6D8DA',

  danger: '#B3261E',
};
