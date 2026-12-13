import {StyleSheet, TextStyle} from 'react-native';

/** Stitch design system: Outfit (headings), Plus Jakarta Sans (body), JetBrains Mono (prices, timers). */
export const Fonts = {
  headingMedium: 'Outfit_500Medium',
  headingSemiBold: 'Outfit_600SemiBold',
  headingBold: 'Outfit_700Bold',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

const NUMERIC_KEY = /(price|timer|amount|balance|coins|rate|duration|earning|payout|count|otp|code|tds|stat.?value)/i;

function weightIndex(weight: TextStyle['fontWeight']): 0 | 1 | 2 | 3 {
  const w = weight === 'bold' ? 700 : Number(weight ?? 400);
  if (w >= 700) {
    return 3;
  }
  if (w >= 600) {
    return 2;
  }
  return w >= 500 ? 1 : 0;
}

function pickFamily(key: string, style: TextStyle): string {
  const idx = weightIndex(style.fontWeight);
  if (NUMERIC_KEY.test(key)) {
    return [Fonts.mono, Fonts.monoMedium, Fonts.monoBold, Fonts.monoBold][idx];
  }
  const isHeading = (style.fontSize ?? 0) >= 18 || (idx === 3 && (style.fontSize ?? 0) >= 16);
  if (isHeading) {
    return [Fonts.headingMedium, Fonts.headingMedium, Fonts.headingSemiBold, Fonts.headingBold][idx];
  }
  return [Fonts.body, Fonts.bodyMedium, Fonts.bodySemiBold, Fonts.bodyBold][idx];
}

/**
 * Assigns the Stitch font family to every text style (those with fontSize/fontWeight/color
 * and no explicit family) and drops fontWeight, which Android would otherwise synthesise on
 * top of the already-bold static font file.
 */
export function withFonts<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<unknown>>(styles: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(styles)) {
    const style = value as TextStyle & {color?: string};
    const isText = style.fontSize !== undefined || style.fontWeight !== undefined || style.letterSpacing !== undefined;
    if (isText && !style.fontFamily) {
      const {fontWeight, ...rest} = style;
      out[key] = {...rest, fontFamily: pickFamily(key, {...rest, fontWeight})};
    } else {
      out[key] = style;
    }
  }
  return out as T;
}
