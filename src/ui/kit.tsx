import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { Children, isValidElement } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
export function T({ v = 'body', color, weight, center, tabular, style, ...rest }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...rest}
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
  const pad = { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: (bottomInset ? insets.bottom : 0) + 96 };
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: c.bg }, pad, contentStyle]}>{children}</View>;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[pad, { gap: space.lg, maxWidth: 720, width: '100%', alignSelf: 'center' }, contentStyle]}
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
          {title ? <T v="footnote" color={c.text2} style={{ textTransform: 'uppercase' }}>{title}</T> : <View />}
          {action}
        </View>
      )}
      <View style={[styles.group, { backgroundColor: c.card }]}>
        {items.map((child, i) => (
          <View key={isValidElement(child) && child.key != null ? child.key : i}>
            {child}
            {i < items.length - 1 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
          </View>
        ))}
      </View>
      {footer && <T v="footnote" color={c.text2} style={{ marginTop: 6, marginHorizontal: space.lg }}>{footer}</T>}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const c = useColors();
  const inner = <View style={[styles.card, { backgroundColor: c.card }, style]}>{children}</View>;
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })} accessibilityRole="button">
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
      {value ? <T color={c.text2} tabular numberOfLines={1}>{value}</T> : null}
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
      style={({ pressed }) => ({ backgroundColor: pressed ? c.fill : 'transparent' })}>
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
  const bg = kind === 'primary' ? c.tint : kind === 'secondary' ? c.tintSoft : kind === 'destructive' ? c.redSoft : 'transparent';
  const fg = kind === 'primary' ? c.onTint : kind === 'destructive' ? c.red : c.tint;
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
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}>
      {icon && <Icon {...icon} size={small ? 15 : 18} color={fg} weight="semibold" />}
      <T v={small ? 'subhead' : 'headline'} color={fg} weight="600">{title}</T>
    </Pressable>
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

export function Chip({ label, selected, onPress, color }: { label: string; selected?: boolean; onPress?: () => void; color?: string }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? (color ?? c.tint) : c.card, borderColor: selected ? (color ?? c.tint) : c.separator, opacity: pressed ? 0.7 : 1 },
      ]}>
      <T v="subhead" color={selected ? c.onTint : c.text} weight={selected ? '600' : '400'}>{label}</T>
    </Pressable>
  );
}

export function Segmented<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V; onChange: (v: V) => void }) {
  const c = useColors();
  return (
    <View style={[styles.seg, { backgroundColor: c.fill }]} accessibilityRole="tablist">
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
            style={[styles.segItem, on && { backgroundColor: c.card, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }]}>
            <T v="footnote" weight={on ? '600' : '500'} numberOfLines={1}>{o.label}</T>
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
      {label && <T v="footnote" color={c.text2}>{label}</T>}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.text3}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        multiline={multiline}
        accessibilityLabel={label ?? placeholder}
        style={[styles.field, { backgroundColor: c.card, color: c.text, borderColor: c.separator }, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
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
      <Icon ios={ios} web={web} size={40} color={c.text3} />
      <T v="title3" center>{title}</T>
      <T v="subhead" color={c.text2} center>{body}</T>
      {action && <View style={{ marginTop: space.sm }}>{action}</View>}
    </View>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="caption" color={c.text2} style={{ textTransform: 'uppercase' }}>{label}</T>
      <T v="title3" tabular numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      {sub && <T v="caption" color={c.text2}>{sub}</T>}
    </View>
  );
}

export const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginHorizontal: space.lg, marginBottom: 6 },
  group: { borderRadius: radius.md, overflow: 'hidden' },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: space.lg },
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 12, minHeight: 48 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: space.xl, minHeight: 50, borderRadius: radius.md },
  buttonSmall: { minHeight: 36, paddingHorizontal: space.md, borderRadius: 999 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, minHeight: 36, justifyContent: 'center' },
  seg: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, borderRadius: 7, minHeight: 32 },
  field: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.md, paddingVertical: 12, fontSize: 17 },
});
