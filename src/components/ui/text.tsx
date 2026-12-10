import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { type Palette, type TypeVariant, type as typeScale, useColors } from '@/theme';

export type TextTone = keyof Pick<
  Palette,
  | 'text'
  | 'textSecondary'
  | 'textTertiary'
  | 'textInverse'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'critical'
  | 'info'
  | 'demo'
  | 'brand'
>;

type Props = TextProps & {
  variant?: TypeVariant;
  tone?: TextTone;
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
  tabular?: boolean;
  uppercase?: boolean;
};

export function Text({
  variant = 'body',
  tone = 'text',
  weight,
  align,
  tabular,
  uppercase,
  style,
  ...rest
}: Props) {
  const colors = useColors();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        typeScale[variant],
        { color: colors[tone] },
        weight ? { fontWeight: weight } : null,
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        uppercase ? { textTransform: 'uppercase' } : null,
        style,
      ]}
    />
  );
}
