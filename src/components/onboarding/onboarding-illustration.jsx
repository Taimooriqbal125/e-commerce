import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

const CORAL = '#EF5A3C';
const DARK = '#252525';
const CREAM = '#FFF0EC';
const GOLD = '#F5C451';

export function OnboardingIllustration({ variant = 0 }) {
  return (
    <Svg height="100%" viewBox="0 0 360 290" width="100%">
      <Defs>
        <LinearGradient id="coralGlow" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor="#FFB49F" />
          <Stop offset="1" stopColor={CORAL} />
        </LinearGradient>
      </Defs>

      <Circle cx="180" cy="143" fill={CREAM} r="112" />
      <Circle cx="81" cy="75" fill="#FFE0D7" r="12" />
      <Circle cx="278" cy="91" fill="#FFD8CD" r="8" />
      <Circle cx="276" cy="221" fill="#FFE0D7" r="14" />
      <Ellipse cx="180" cy="253" fill="#E8E8E8" rx="100" ry="12" />

      {variant === 0 ? (
        <G>
          <Circle cx="180" cy="151" fill="#FFFFFF" r="91" />
          <Circle cx="180" cy="151" fill="#F5F1EB" r="75" />
          <Ellipse cx="180" cy="157" fill="#F4C95D" rx="59" ry="48" />
          <Path d="M139 147c13-25 27 25 41 0s28 25 42 0" fill="none" stroke="#E79D35" strokeLinecap="round" strokeWidth="8" />
          <Circle cx="155" cy="173" fill="#EF6849" r="8" />
          <Circle cx="202" cy="177" fill="#EF6849" r="9" />
          <Circle cx="184" cy="132" fill="#EF6849" r="7" />
          <Path d="M165 128c-13-17-3-27 8-30 4 13 0 23-8 30Zm25 58c10-16 22-13 28-4-8 10-18 13-28 4Z" fill="#69A879" />
          <Path d="M165 128c-13-17-3-27 8-30 4 13 0 23-8 30Z" fill="#83B987" />
          <Circle cx="119" cy="107" fill={GOLD} r="7" />
          <Path d="M240 114l7 7m0-7-7 7" stroke={CORAL} strokeLinecap="round" strokeWidth="3" />
        </G>
      ) : null}

      {variant === 1 ? (
        <G>
          <Circle cx="180" cy="151" fill="#FFFFFF" r="91" />
          <Path d="M130 99h92a10 10 0 0 1 10 10v72h-112v-72a10 10 0 0 1 10-10Z" fill="url(#coralGlow)" />
          <Path d="M151 99c0-18 11-30 25-30s25 12 25 30" fill="none" stroke={DARK} strokeLinecap="round" strokeWidth="8" />
          <Path d="M151 136h60m-60 20h40" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="7" />
          <Circle cx="135" cy="204" fill={DARK} r="20" />
          <Circle cx="135" cy="204" fill="#FFFFFF" r="8" />
          <Circle cx="225" cy="204" fill={DARK} r="20" />
          <Circle cx="225" cy="204" fill="#FFFFFF" r="8" />
          <Path d="M135 204h32l20-30h28l10 30m-56-30-10-17h-22" fill="none" stroke={DARK} strokeLinecap="round" strokeLinejoin="round" strokeWidth="7" />
          <Circle cx="185" cy="174" fill={GOLD} r="5" />
          <Path d="M243 83c12 8 17 19 14 32" fill="none" stroke={CORAL} strokeLinecap="round" strokeWidth="4" />
          <Path d="m249 113 8 3 4-8" fill="none" stroke={CORAL} strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
        </G>
      ) : null}

      {variant === 2 ? (
        <G>
          <Rect fill="#FFFFFF" height="139" rx="22" stroke="#F0DAD4" strokeWidth="2" width="218" x="71" y="80" />
          <Path d="M180 81v138" stroke="#E9DCD8" strokeDasharray="5 7" strokeWidth="2" />
          <Circle cx="125" cy="149" fill={CREAM} r="42" />
          <Circle cx="125" cy="149" fill="url(#coralGlow)" r="31" />
          <Path d="m125 119 8 21 22 1-17 14 6 21-19-12-19 12 6-21-17-14 22-1 8-21Z" fill="#FFFFFF" opacity="0.95" />
          <Circle cx="236" cy="111" fill={GOLD} r="7" />
          <Circle cx="260" cy="135" fill={CORAL} r="5" />
          <Circle cx="235" cy="190" fill="#F5C451" r="5" />
          <Path d="M219 163h35m-17-17v35" stroke={CORAL} strokeLinecap="round" strokeWidth="6" />
          <Path d="m86 65 4 9 10 1-8 6 3 10-9-5-8 5 3-10-8-6 10-1 3-9Z" fill={GOLD} />
          <Path d="m281 204 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1 3-7Z" fill="#F4A18C" />
        </G>
      ) : null}
    </Svg>
  );
}
