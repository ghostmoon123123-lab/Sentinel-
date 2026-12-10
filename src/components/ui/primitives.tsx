import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { haptic } from '@/lib/haptics';
import { useIsDemo } from '@/store';
import { maxContentWidth, radius, space, useColors, useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

/* ───────────────────────── Screen ───────────────────────── */

type ScreenProps = ScrollViewProps & {
  children: ReactNode;
  /** Hide the demonstration banner (e.g. on modals that show their own). */
  hideDemoBanner?: boolean;
  padded?: boolean;
};

export function Screen({ children, hideDemoBanner, padded = true, contentContainerStyle, ...rest }: ScreenProps) {
  const colors = useColors();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.screenContent,
        padded && { paddingHorizontal: space.lg },
        contentContainerStyle,
      ]}
      {...rest}
    >
      <View style={styles.inner}>
        {!hideDemoBanner && <DemoBanner />}
        {children}
      </View>
    </ScrollView>
  );
}

export function DemoBanner() {
  const isDemo = useIsDemo();
  const colors = useColors();
  const router = useRouter();
  if (!isDemo) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Demonstration data. Open settings to leave the demo."
      onPress={() => router.push('/settings')}
      style={[styles.demo, { backgroundColor: colors.demoWash, borderColor: colors.demo }]}
    >
      <Icon name="sparkles" size={14} color={colors.demo} />
      <Text variant="footnote" tone="demo" weight="600" style={{ flex: 1 }}>
        Demonstration data — not your real security posture.
      </Text>
      <Text variant="footnote" tone="demo">
        Exit
      </Text>
    </Pressable>
  );
}

/* ───────────────────────── Card ───────────────────────── */

type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  accessibilityLabel?: string;
  tint?: string;
  href?: Href;
};

export function Card({ children, onPress: onPressProp, href, style, padded = true, accessibilityLabel, tint }: CardProps) {
  const colors = useColors();
  const { scheme } = useTheme();
  const router = useRouter();
  const onPress = onPressProp ?? (href ? () => router.push(href) : undefined);
  const base = [
    styles.card,
    {
      backgroundColor: tint ?? colors.surface,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOpacity: scheme === 'light' ? 1 : 0,
    },
    padded && { padding: space.lg },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={({ pressed }) => [base, pressed && { opacity: 0.86, transform: [{ scale: 0.992 }] }]}
    >
      {children}
    </Pressable>
  );
}

/* ───────────────────────── Section ───────────────────────── */

export function Section({
  title,
  caption,
  action,
  children,
  style,
}: {
  title?: string;
  caption?: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      {(title || action) && (
        <View style={styles.sectionHeader}>
          {title ? (
            <Text variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {action && (
            <Pressable hitSlop={10} onPress={action.onPress} accessibilityRole="button">
              <Text variant="subhead" tone="accent" weight="500">
                {action.label}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {caption && (
        <Text variant="footnote" tone="textSecondary" style={{ marginBottom: space.md, marginTop: -space.xs }}>
          {caption}
        </Text>
      )}
      {children}
    </View>
  );
}

/* ───────────────────────── Grouped list ───────────────────────── */

export function ListGroup({ children, style, header, footer }: { children: ReactNode; style?: StyleProp<ViewStyle>; header?: string; footer?: string }) {
  const colors = useColors();
  return (
    <View style={style}>
      {header && (
        <Text variant="footnote" tone="textSecondary" uppercase style={styles.groupHeader}>
          {header}
        </Text>
      )}
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
      {footer && (
        <Text variant="footnote" tone="textSecondary" style={styles.groupFooter}>
          {footer}
        </Text>
      )}
    </View>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: IconName;
  iconColor?: string;
  iconBackground?: string;
  onPress?: () => void;
  href?: Href;
  chevron?: boolean;
  accessory?: ReactNode;
  destructive?: boolean;
  last?: boolean;
  numberOfLines?: number;
  accessibilityHint?: string;
};

export function ListRow({
  title,
  subtitle,
  value,
  icon,
  iconColor,
  iconBackground,
  onPress,
  href,
  chevron,
  accessory,
  destructive,
  last,
  numberOfLines = 2,
  accessibilityHint,
}: RowProps) {
  const colors = useColors();
  const router = useRouter();
  const press = onPress ?? (href ? () => router.push(href) : undefined);
  const content = (
    <View style={styles.row}>
      {icon && (
        <View style={[styles.rowIcon, { backgroundColor: iconBackground ?? colors.fill }]}>
          <Icon name={icon} size={17} color={iconColor ?? colors.textSecondary} weight="medium" />
        </View>
      )}
      <View style={[styles.rowBody, !last && { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={{ flex: 1, paddingVertical: space.md }}>
          <Text variant="body" tone={destructive ? 'danger' : 'text'} numberOfLines={numberOfLines}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="footnote" tone="textSecondary" numberOfLines={3} style={{ marginTop: 2 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text variant="subhead" tone="textSecondary" style={{ marginLeft: space.sm, maxWidth: '45%' }} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {accessory}
        {(chevron ?? Boolean(press)) && !accessory && (
          <Icon name="chevron.right" size={13} color={colors.textTertiary} weight="semibold" style={{ marginLeft: space.sm }} />
        )}
      </View>
    </View>
  );
  if (!press) return <View accessible accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        haptic.selection();
        press();
      }}
      style={({ pressed }) => pressed && { backgroundColor: colors.fill }}
    >
      {content}
    </Pressable>
  );
}

export function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  icon,
  last,
  disabled,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: IconName;
  last?: boolean;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      icon={icon}
      last={last}
      accessory={
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={(v) => {
            haptic.selection();
            onChange(v);
          }}
          trackColor={{ true: colors.accent, false: colors.fillStrong }}
          accessibilityLabel={title}
          style={{ marginLeft: space.sm }}
        />
      }
    />
  );
}

/* ───────────────────────── Button ───────────────────────── */

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary' | 'tinted' | 'plain' | 'destructive';
  size?: 'large' | 'medium' | 'small';
  icon?: IconName;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  size = 'large',
  icon,
  loading,
  disabled,
  style,
  onPress,
  fullWidth,
  ...rest
}: ButtonProps) {
  const colors = useColors();
  const palette = {
    primary: { bg: colors.accent, fg: colors.textInverse === '#FFFFFF' ? '#FFFFFF' : '#0D1017' },
    secondary: { bg: colors.fill, fg: colors.text },
    tinted: { bg: colors.accentWash, fg: colors.accent },
    plain: { bg: 'transparent', fg: colors.accent },
    destructive: { bg: colors.dangerWash, fg: colors.danger },
  }[variant];
  const heights = { large: 52, medium: 44, small: 34 };
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      disabled={inactive}
      onPress={(e) => {
        haptic.light();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.bg,
          height: heights[size],
          paddingHorizontal: size === 'small' ? space.md : space.xl,
          borderRadius: size === 'small' ? radius.pill : radius.md,
          opacity: inactive ? 0.45 : pressed ? 0.8 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={size === 'small' ? 14 : 17} color={palette.fg} weight="semibold" />}
          <Text variant={size === 'small' ? 'footnote' : 'headline'} weight="600" style={{ color: palette.fg }}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/* ───────────────────────── Misc ───────────────────────── */

export function Divider({ inset = 0 }: { inset?: number }) {
  const colors = useColors();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: inset }} />;
}

export function Spacer({ size = space.lg }: { size?: number }) {
  return <View style={{ height: size }} />;
}

export function Row({ children, gap = space.sm, style, align = 'center' }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; align?: ViewStyle['alignItems'] }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap }, style]}>{children}</View>;
}

export function IconBadge({ name, color, background, size = 36 }: { name: IconName; color: string; background: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={color} weight="medium" />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: IconName;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
}) {
  const colors = useColors();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xxxl }}>
      <IconBadge name={icon} color={colors.accent} background={colors.accentWash} size={52} />
      <Text variant="headline" align="center" style={{ marginTop: space.lg }}>
        {title}
      </Text>
      <Text variant="subhead" tone="textSecondary" align="center" style={{ marginTop: space.xs, maxWidth: 320 }}>
        {message}
      </Text>
      {action && <Button label={action.label} size="medium" variant="tinted" onPress={action.onPress} style={{ marginTop: space.lg }} />}
    </Card>
  );
}

const isTextual = (c: ReactNode): boolean =>
  typeof c === 'string' || typeof c === 'number' || (Array.isArray(c) && c.every((x) => typeof x === 'string' || typeof x === 'number'));

export function Callout({
  tone = 'info',
  icon,
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger' | 'accent' | 'demo';
  icon?: IconName;
  title?: string;
  children: ReactNode;
}) {
  const colors = useColors();
  const map = {
    info: [colors.info, colors.infoWash],
    warning: [colors.warning, colors.warningWash],
    success: [colors.success, colors.successWash],
    danger: [colors.danger, colors.dangerWash],
    accent: [colors.accent, colors.accentWash],
    demo: [colors.demo, colors.demoWash],
  } as const;
  const [fg, bg] = map[tone];
  return (
    <View style={[styles.callout, { backgroundColor: bg }]}>
      <Icon name={icon ?? 'info'} size={18} color={fg} weight="medium" style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title && (
          <Text variant="subhead" weight="600">
            {title}
          </Text>
        )}
        {isTextual(children) ? (
          <Text variant="footnote" tone="textSecondary">
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingBottom: 120, paddingTop: space.sm, alignItems: 'center' },
  inner: { width: '100%', maxWidth: maxContentWidth },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: space.md,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', marginBottom: space.md },
  group: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  groupHeader: { marginLeft: space.lg, marginBottom: space.sm, letterSpacing: 0.2 },
  groupFooter: { marginHorizontal: space.lg, marginTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, minHeight: 48 },
  rowIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: space.md },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: space.lg, minHeight: 48 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  callout: { flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.md },
});
