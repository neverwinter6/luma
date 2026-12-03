import React from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '../theme';

type Variant =
  | 'display'
  | 'displayItalic'
  | 'title'
  | 'heading'
  | 'section'
  | 'body'
  | 'bodyMedium'
  | 'label'
  | 'labelStrong'
  | 'caption'
  | 'eyebrow'
  | 'mono'
  | 'metric';

const variants: Record<Variant, TextStyle> = {
  display: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 40,
    letterSpacing: -1.6,
    color: colors.ink,
  },
  displayItalic: {
    fontFamily: fonts.displayMedium,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1,
    color: colors.ink,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.9,
    color: colors.ink,
  },
  heading: {
    fontFamily: fonts.semi,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  section: {
    fontFamily: fonts.semi,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.sans,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.inkSoft,
  },
  bodyMedium: {
    fontFamily: fonts.medium,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.inkSoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  labelStrong: {
    fontFamily: fonts.semi,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.ink,
  },
  caption: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.muted,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 1.05,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkSoft,
  },
  metric: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 30,
    letterSpacing: -1,
    color: colors.ink,
  },
};

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  align?: TextStyle['textAlign'];
};

export function Txt({ variant = 'body', color, align, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[styles.text, variants[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}
    />
  );
}

const styles = StyleSheet.create({
  text: {
    includeFontPadding: false,
  },
});
