import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import type { Band } from '@/engine/types';
import { shortDate } from '@/lib/dates';
import { radius, space, useColors, type Palette } from '@/theme';

import { Text } from './text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function bandColor(colors: Palette, band: Band['id']): string {
  switch (band) {
    case 'strong':
      return colors.success;
    case 'good':
      return colors.accent;
    case 'fair':
      return colors.warning;
    case 'attention':
      return colors.danger;
    default:
      return colors.textTertiary;
  }
}

export function scoreColor(colors: Palette, score: number | null) {
  if (score === null) return colors.textTertiary;
  if (score >= 85) return colors.success;
  if (score >= 70) return colors.accent;
  if (score >= 45) return colors.warning;
  return colors.danger;
}

/** Circular gauge: the number and band label carry the meaning; colour reinforces it. */
export function ScoreRing({
  score,
  band,
  size = 168,
  stroke = 12,
  caption,
}: {
  score: number | null;
  band: Band;
  size?: number;
  stroke?: number;
  caption?: string;
}) {
  const colors = useColors();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming((score ?? 0) / 100, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [score, progress]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - progress.value) }));
  const color = bandColor(colors, band.id);
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={score === null ? 'Security score not assessed yet' : `Security score ${score} out of 100, ${band.label}`}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.fill} strokeWidth={stroke} fill="none" />
        {score !== null && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            animatedProps={animatedProps}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <Text style={{ fontSize: size * 0.3, lineHeight: size * 0.34, fontWeight: '700', letterSpacing: -1 }} tabular>
        {score === null ? '—' : score}
      </Text>
      <Text variant="footnote" weight="600" style={{ color, marginTop: 2 }}>
        {band.label}
      </Text>
      {caption && (
        <Text variant="caption" tone="textTertiary" style={{ marginTop: 2 }}>
          {caption}
        </Text>
      )}
    </View>
  );
}

/** Horizontal meter for a 0–100 value. */
/** Horizontal bar. `value` is a percentage (0–100); null renders empty. */
export function Meter({ value, color, height = 6 }: { value: number | null; color?: string; height?: number }) {
  const colors = useColors();
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.fill, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color ?? scoreColor(colors, value) }} />
    </View>
  );
}

export type HistoryPoint = { at: string; value: number };

/**
 * Score-over-time line chart. Single series (no legend), recessive grid,
 * 2px line, ≥8px markers; tap anywhere to inspect the nearest point.
 */
export function HistoryChart({
  points,
  height = 150,
  onSelect,
}: {
  points: HistoryPoint[];
  height?: number;
  onSelect?: (index: number) => void;
}) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const padX = 10;
  const padTop = 12;
  const padBottom = 22;
  const plotH = height - padTop - padBottom;

  const geometry = useMemo(() => {
    if (!width || points.length === 0) return null;
    const times = points.map((p) => Date.parse(p.at));
    const t0 = Math.min(...times);
    const t1 = Math.max(...times);
    const span = Math.max(1, t1 - t0);
    const x = (t: number) => (points.length === 1 ? width / 2 : padX + ((t - t0) / span) * (width - padX * 2));
    const y = (v: number) => padTop + (1 - v / 100) * plotH;
    const coords = points.map((p, i) => ({ x: x(times[i]), y: y(p.value) }));
    const d = coords.map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return { coords, d, y };
  }, [points, width, plotH]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const active = selected ?? (points.length ? points.length - 1 : null);

  const choose = (locationX: number) => {
    if (!geometry) return;
    let best = 0;
    geometry.coords.forEach((c, i) => {
      if (Math.abs(c.x - locationX) < Math.abs(geometry.coords[best].x - locationX)) best = i;
    });
    setSelected(best);
    onSelect?.(best);
  };

  return (
    <View>
      {active !== null && points[active] && (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginBottom: space.sm }}>
          <Text variant="title2" tabular>
            {points[active].value}
          </Text>
          <Text variant="footnote" tone="textSecondary">
            {shortDate(points[active].at)}
            {selected === null ? ' · latest' : ''}
          </Text>
        </View>
      )}
      <Pressable
        onLayout={onLayout}
        onPress={(e) => choose(e.nativeEvent.locationX)}
        accessibilityRole="adjustable"
        accessibilityLabel={`Score history with ${points.length} entries. Latest ${points[points.length - 1]?.value ?? 'none'}.`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const cur = active ?? 0;
          const next = e.nativeEvent.actionName === 'increment' ? Math.min(points.length - 1, cur + 1) : Math.max(0, cur - 1);
          setSelected(next);
          onSelect?.(next);
        }}
        style={{ height }}
      >
        {geometry && (
          <Svg width={width} height={height}>
            {[0, 50, 100].map((v) => (
              <Line
                key={v}
                x1={0}
                x2={width}
                y1={geometry.y(v)}
                y2={geometry.y(v)}
                stroke={colors.separator}
                strokeWidth={StyleSheet.hairlineWidth}
                strokeDasharray={v === 50 ? '3 4' : undefined}
              />
            ))}
            {points.length > 1 && <Path d={geometry.d} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
            {active !== null && geometry.coords[active] && (
              <Line x1={geometry.coords[active].x} x2={geometry.coords[active].x} y1={padTop} y2={padTop + plotH} stroke={colors.textTertiary} strokeWidth={1} />
            )}
            {geometry.coords.map((c, i) => (
              <Circle
                key={i}
                cx={c.x}
                cy={c.y}
                r={i === active ? 5.5 : 4}
                fill={i === active ? colors.accent : colors.surface}
                stroke={i === active ? colors.surface : colors.accent}
                strokeWidth={2}
              />
            ))}
          </Svg>
        )}
        <View style={[styles.axis, { top: height - 16 }]} pointerEvents="none">
          <Text variant="caption" tone="textTertiary">
            {points[0] ? shortDate(points[0].at) : ''}
          </Text>
          <Text variant="caption" tone="textTertiary">
            {points.length > 1 ? shortDate(points[points.length - 1].at) : ''}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

/** Compact stat tile: a value and what it counts. */
export function StatTile({ value, label, tone }: { value: string | number; label: string; tone?: string }) {
  const colors = useColors();
  return (
    <View style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]} accessible accessibilityLabel={`${value} ${label}`}>
      <Text variant="title2" tabular style={tone ? { color: tone } : undefined}>
        {value}
      </Text>
      <Text variant="footnote" tone="textSecondary" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' },
  tile: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
});
