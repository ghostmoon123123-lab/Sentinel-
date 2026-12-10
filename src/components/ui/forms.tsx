import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { haptic } from '@/lib/haptics';
import { radius, space, type as typeScale, useColors } from '@/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

export function TextField({
  label,
  hint,
  error,
  right,
  style,
  ...props
}: TextInputProps & { label?: string; hint?: string; error?: string; right?: ReactNode }) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      {label && (
        <Text variant="footnote" tone="textSecondary" weight="500" style={{ marginLeft: space.xs }}>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.accent : colors.separator,
          },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.accent}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          accessibilityLabel={props.accessibilityLabel ?? label}
          style={[typeScale.body, { flex: 1, color: colors.text, paddingVertical: 12 }, style]}
        />
        {right}
      </View>
      {(error || hint) && (
        <Text variant="caption" tone={error ? 'danger' : 'textTertiary'} style={{ marginLeft: space.xs }}>
          {error ?? hint}
        </Text>
      )}
    </View>
  );
}

export type Option<T extends string> = { value: T; label: string; detail?: string; icon?: IconName };

/** iOS-style segmented control. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.fill }]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            onPress={() => {
              if (!active) haptic.selection();
              onChange(o.value);
            }}
            style={[styles.segment, active && { backgroundColor: colors.surfaceRaised, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }]}
          >
            <Text variant="footnote" weight={active ? '600' : '500'} tone={active ? 'text' : 'textSecondary'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Vertical list of selectable options with optional explanations. */
export function OptionList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.optionGroup, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={[o.label, o.detail].filter(Boolean).join('. ')}
            onPress={() => {
              haptic.selection();
              onChange(o.value);
            }}
            style={({ pressed }) => [
              styles.option,
              i < options.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
              pressed && { backgroundColor: colors.fill },
            ]}
          >
            {o.icon && <Icon name={o.icon} size={18} color={active ? colors.accent : colors.textSecondary} />}
            <View style={{ flex: 1 }}>
              <Text variant="body" weight={active ? '600' : '400'}>
                {o.label}
              </Text>
              {o.detail && (
                <Text variant="footnote" tone="textSecondary" style={{ marginTop: 1 }}>
                  {o.detail}
                </Text>
              )}
            </View>
            <Icon name={active ? 'check.circle' : 'circle'} size={22} color={active ? colors.accent : colors.textTertiary} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Three-way answer used throughout checklists. */
export function AnswerButtons<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T | undefined;
  onChange: (v: T | null) => void;
  options: { value: T; label: string; tone: 'success' | 'danger' | 'neutral' }[];
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {options.map((o) => {
        const active = value === o.value;
        const fg = o.tone === 'success' ? colors.success : o.tone === 'danger' ? colors.danger : colors.textSecondary;
        const bg = o.tone === 'success' ? colors.successWash : o.tone === 'danger' ? colors.dangerWash : colors.fill;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.selection();
              onChange(active ? null : o.value);
            }}
            style={[
              styles.answer,
              { borderColor: active ? fg : colors.separator, backgroundColor: active ? bg : 'transparent' },
            ]}
          >
            <Text variant="footnote" weight="600" style={{ color: active ? fg : colors.textSecondary }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={[styles.chip, { backgroundColor: active ? colors.accent : colors.surface, borderColor: active ? colors.accent : colors.separator }]}
    >
      {icon && <Icon name={icon} size={13} color={active ? '#fff' : colors.textSecondary} />}
      <Text variant="footnote" weight="500" style={{ color: active ? '#FFFFFF' : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    minHeight: 48,
  },
  segmented: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, borderRadius: 7 },
  optionGroup: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 52 },
  answer: { flex: 1, borderWidth: 1, borderRadius: radius.sm, paddingVertical: 8, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: space.md, paddingVertical: 7, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
});
