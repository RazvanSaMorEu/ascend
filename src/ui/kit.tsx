import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { Children, isValidElement } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { tr } from '@/lib/i18n';
import { useStore } from '@/store/store';
import { radius, space, type, useColors } from './theme';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

/** SF Symbol on iOS, Material Symbol on web/Android. */
export function Icon({ ios, web, size = 20, color, weight }: { ios: string; web: string; size?: number; color?: string; weight?: 'regular' | 'semibold' | 'bold' }) {
  const c = useColors();
  return (
    <SymbolView
      name={{ ios, android: web, web } as SymbolName}
      size={size}
      tintColor={color ?? c.text}
      weight={weight}
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

export function haptic(kind: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  if (Platform.OS === 'web' || !useStore.getState().settings.haptics) return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
}

type TextProps = ComponentProps<typeof Text> & { v?: keyof typeof type; color?: string; weight?: TextStyle['fontWeight']; center?: boolean; tabular?: boolean };
/** Plain string children are looked up in the language dictionary; anything else passes through. */
function translateChildren(ch: ReactNode): ReactNode {
  if (typeof ch === 'string') return tr(ch);
  if (Array.isArray(ch)) return ch.map((x) => (typeof x === 'string' ? tr(x) : x));
  return ch;
}

export function T({ v = 'body', color, weight, center, tabular, style, children, ...rest }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...rest}
      children={translateChildren(children)}
      style={[
        type[v],
        { color: color ?? c.text },
        weight ? { fontWeight: weight } : null,
        center ? { textAlign: 'center' } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}

export function Screen({ children, scroll = true, contentStyle, bottomInset = true }: { children: ReactNode; scroll?: boolean; contentStyle?: StyleProp<ViewStyle>; bottomInset?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const pad = { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: (bottomInset ? insets.bottom : 0) + 96 };
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: c.bg }, pad, contentStyle]}>{children}</View>;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[pad, { gap: space.xl, maxWidth: 720, width: '100%', alignSelf: 'center' }, contentStyle]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag">
      {children}
    </ScrollView>
  );
}

export function Section({ title, footer, action, children, style }: { title?: string; footer?: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {(title || action) && (
        <View style={styles.sectionHead}>
          {title ? <T v="caption" color={c.text3} weight="700" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{title}</T> : <View />}
          {action}
        </View>
      )}
      <View style={[styles.group, { backgroundColor: c.card, borderColor: c.border }]}>
        {items.map((child, i) => (
          <View key={isValidElement(child) && child.key != null ? child.key : i}>
            {child}
            {i < items.length - 1 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
          </View>
        ))}
      </View>
      {footer && <T v="footnote" color={c.text3} style={{ marginTop: space.sm, marginHorizontal: space.xs }}>{footer}</T>}
    </View>
  );
}

export function Card({ children, style, onPress, glow }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; glow?: string }) {
  const c = useColors();
  const inner = (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: glow ? withAlpha(glow, 0.35) : c.border, overflow: 'hidden' }, style]}>
      {glow && (
        <LinearGradient
          colors={[withAlpha(glow, 0.16), withAlpha(glow, 0)]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.7 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      {children}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })} accessibilityRole="button">
      {inner}
    </Pressable>
  );
}

export function Row({
  title, subtitle, value, left, right, onPress, chevron = !!onPress, destructive, accessibilityLabel,
}: {
  title: string; subtitle?: string; value?: string; left?: ReactNode; right?: ReactNode; onPress?: () => void; chevron?: boolean; destructive?: boolean; accessibilityLabel?: string;
}) {
  const c = useColors();
  const body = (
    <View style={styles.row}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <T color={destructive ? c.red : c.text} numberOfLines={1}>{title}</T>
        {subtitle ? <T v="footnote" color={c.text2} numberOfLines={2}>{subtitle}</T> : null}
      </View>
      {value ? <T color={c.text2} weight="700" tabular numberOfLines={1}>{value}</T> : null}
      {right}
      {chevron && <Icon ios="chevron.right" web="chevron_right" size={14} color={c.text3} weight="semibold" />}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => ({ backgroundColor: pressed ? c.card2 : 'transparent' })}>
      {body}
    </Pressable>
  );
}

export function Button({
  title, onPress, kind = 'primary', icon, disabled, small, style, accessibilityLabel,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'plain' | 'destructive'; icon?: { ios: string; web: string };
  disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const c = useColors();
  const bg = kind === 'primary' ? c.tint : kind === 'secondary' ? c.card2 : kind === 'destructive' ? c.redSoft : 'transparent';
  const fg = kind === 'primary' ? c.onTint : kind === 'destructive' ? c.red : kind === 'secondary' ? c.text : c.tint;
  const glow = kind === 'primary' && !disabled && !small ? { shadowColor: c.tint, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } } : null;
  const grad = kind === 'primary';
  return (
    <Pressable
      onPress={() => {
        haptic('light');
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: grad ? undefined : bg, opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        kind === 'secondary' && { borderWidth: 1, borderColor: c.border },
        glow,
        style,
      ]}>
      {grad && (
        <LinearGradient
          colors={[c.tintHi, c.tint, c.tintLo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: small ? 999 : radius.lg, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.45)' }]}
        />
      )}
      {icon && <Icon {...icon} size={small ? 15 : 18} color={fg} weight="semibold" />}
      <T v={small ? 'footnote' : 'headline'} color={fg} weight="700">{title}</T>
    </Pressable>
  );
}

/** Hex (#RRGGBB) or rgba() → rgba with the given alpha. */
export function withAlpha(color: string, a: number) {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  return color.replace(/rgba?\(([^)]+)\)/, (_m, inner: string) => {
    const [r, g, b] = inner.split(',').map((x) => x.trim());
    return `rgba(${r},${g},${b},${a})`;
  });
}

/** Small rounded label: "+2.5 kg", "UP NEXT", "Day 1/4". */
export function Pill({ label, color, icon, outline }: { label: string; color?: string; icon?: { ios: string; web: string }; outline?: boolean }) {
  const c = useColors();
  const col = color ?? c.tint;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: outline ? 'transparent' : withAlpha(col, 0.14), borderWidth: 1, borderColor: withAlpha(col, outline ? 0.5 : 0.28) }}>
      {icon && <Icon {...icon} size={11} color={col} weight="bold" />}
      <T v="caption" color={col} weight="700" style={{ letterSpacing: 0.6 }}>{label}</T>
    </View>
  );
}

/** Soft radial glow to sit behind a hero element. */
export function Glow({ color, size = 240, opacity = 0.35, style }: { color: string; size?: number; opacity?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="g" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill="url(#g)" />
      </Svg>
    </View>
  );
}

export function IconButton({ ios, web, onPress, label, color, size = 20, style }: { ios: string; web: string; onPress: () => void; label: string; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [{ padding: 6, borderRadius: 999, opacity: pressed ? 0.5 : 1 }, style]}>
      <Icon ios={ios} web={web} size={size} color={color ?? c.tint} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color, left }: { label: string; selected?: boolean; onPress?: () => void; color?: string; left?: ReactNode }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? (color ?? c.tint) : c.card2, borderColor: selected ? (color ?? c.tint) : c.border, opacity: pressed ? 0.7 : 1 },
      ]}>
      {left}
      {!!label && <T v="footnote" color={selected ? c.onTint : c.text} weight="700">{label}</T>}
    </Pressable>
  );
}

export function Segmented<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V; onChange: (v: V) => void }) {
  const c = useColors();
  return (
    <View style={[styles.seg, { backgroundColor: c.card, borderColor: c.border }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              haptic('light');
              onChange(o.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.segItem, on && { backgroundColor: c.fill }]}>
            <T v="footnote" weight="700" color={on ? c.text : c.text3} numberOfLines={1}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  value, onChangeText, placeholder, keyboardType, secureTextEntry, autoCapitalize = 'none', label, style, autoFocus, onSubmitEditing, multiline,
}: {
  value: string; onChangeText: (s: string) => void; placeholder?: string; keyboardType?: ComponentProps<typeof TextInput>['keyboardType'];
  secureTextEntry?: boolean; autoCapitalize?: 'none' | 'words' | 'sentences'; label?: string; style?: StyleProp<ViewStyle>; autoFocus?: boolean;
  onSubmitEditing?: () => void; multiline?: boolean;
}) {
  const c = useColors();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && <T v="footnote" color={c.text3} weight="700">{label}</T>}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ? tr(placeholder) : placeholder}
        placeholderTextColor={c.text3}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        multiline={multiline}
        accessibilityLabel={label ?? placeholder}
        style={[styles.field, { backgroundColor: c.card2, color: c.text, borderColor: c.border }, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export function ProgressBar({ value, color, height = 6, track }: { value: number; color?: string; height?: number; track?: string }) {
  const c = useColors();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? c.fill, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, borderRadius: height, backgroundColor: color ?? c.tint }} />
    </View>
  );
}

export function Empty({ ios, web, title, body, action }: { ios: string; web: string; title: string; body: string; action?: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, gap: space.sm, paddingHorizontal: space.lg }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm }}>
        <Icon ios={ios} web={web} size={32} color={c.tint} />
      </View>
      <T v="title3" center>{title}</T>
      <T v="subhead" color={c.text2} center style={{ maxWidth: 300 }}>{body}</T>
      {action && <View style={{ marginTop: space.sm }}>{action}</View>}
    </View>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: space.xs }}>
      <T v="title3" tabular numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T v="caption" color={c.text3} weight="700" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{label}</T>
      {sub && <T v="caption" color={c.text2}>{sub}</T>}
    </View>
  );
}

export const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginHorizontal: space.xs, marginBottom: space.sm },
  group: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: space.lg, backgroundColor: '#222227' },
  card: { borderRadius: radius.xl, padding: 20, gap: space.md, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 56 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.xl, minHeight: 56, borderRadius: radius.lg },
  buttonSmall: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: 999 },
  chip: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: 999, borderWidth: 1, minHeight: 40, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6 },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: space.xs, borderWidth: 1 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm, borderRadius: 10, minHeight: 36 },
  field: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: 14, fontSize: 16 },
});
