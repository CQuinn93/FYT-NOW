import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text, TextInput } from './Text';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Brand palette: black, greys, white and one green accent.
// Amber/red are kept only for status (over target, errors, destructive actions).
export const C = {
  bg: '#0A0A0A',
  card: '#141414',
  card2: '#1F1F1F',
  border: '#262626',
  borderStrong: '#3A3A3A',
  text: '#FAFAFA',
  dim: '#A3A3A3',
  faint: '#6B6B6B',
  accent: '#22C55E',
  accentSoft: '#22C55E1F',
  accentInk: '#04140A',
  protein: '#22C55E',
  carbs: '#E5E5E5',
  fat: '#A3A3A3',
  good: '#22C55E',
  warn: '#F5A524',
  bad: '#EF4444',
};

export const R = { sm: 10, md: 14, lg: 20 };

export const LOGO = require('../../assets/brand/logo.png');
export const WORDMARK = require('../../assets/brand/wordmark.png');

/** FYT wordmark. `tagline` shows the "Find your tribe" lockup. */
export function Logo({ width = 120, tagline }: { width?: number; tagline?: boolean }) {
  const ratio = tagline ? 1312 / 624 : 1312 / 438;
  return <Image source={tagline ? LOGO : WORDMARK} style={{ width, height: width / ratio }} resizeMode="contain" accessibilityLabel="FYT" />;
}

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: C.bg }, style]}>{children}</View>;
}

export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.text, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.text, fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 }, style]}>{children}</Text>;
}
export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.dim, fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' }, style]}>{children}</Text>;
}
export function P({ children, style, dim, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; dim?: boolean; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: dim ? C.dim : C.text, fontSize: 15, lineHeight: 22 }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const inner = <View style={[s.card, style]}>{children}</View>;
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  small,
  icon,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  icon?: IconName;
}) {
  const bg = variant === 'primary' ? C.accent : variant === 'secondary' ? C.card2 : variant === 'danger' ? '#2A1212' : 'transparent';
  const fg = variant === 'primary' ? C.accentInk : variant === 'danger' ? C.bad : variant === 'ghost' ? C.accent : C.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: small ? 10 : R.md,
          paddingVertical: small ? 9 : 16,
          paddingHorizontal: small ? 14 : 22,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.35 : pressed ? 0.82 : 1,
          flexDirection: 'row',
          gap: 8,
        },
        variant === 'secondary' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} size="small" /> : icon ? <Ionicons name={icon} size={small ? 15 : 18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 13 : 16, letterSpacing: -0.1 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color }: { label: string; selected?: boolean; onPress?: () => void; color?: string }) {
  const c = color ?? C.accent;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={{
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected ? c : C.border,
        backgroundColor: selected ? c + '1F' : C.card,
      }}
    >
      <Text style={{ color: selected ? c : C.text, fontWeight: '500', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

/** iOS-style segmented control. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center', backgroundColor: on ? C.card2 : 'transparent', borderWidth: 1, borderColor: on ? C.borderStrong : 'transparent' }}
          >
            <Text style={{ color: on ? C.text : C.dim, fontWeight: on ? '600' : '500', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Rounded square holding an icon. */
export function IconBadge({ name, size = 40, active = true }: { name: IconName; size?: number; active?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? C.accentSoft : C.card2 }}>
      <Ionicons name={name} size={size * 0.5} color={active ? C.accent : C.dim} />
    </View>
  );
}

/** Large tappable option with an icon, title, description and a radio indicator. */
export function SelectCard({ title, subtitle, icon, selected, onPress }: { title: string; subtitle?: string; icon?: IconName; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: selected ? C.accent : C.border, backgroundColor: selected ? '#0F1A13' : C.card, opacity: pressed ? 0.85 : 1 }]}
    >
      {icon && <IconBadge name={icon} active={selected} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        {subtitle ? <Text style={{ color: C.dim, fontSize: 14, lineHeight: 20 }}>{subtitle}</Text> : null}
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? C.accent : C.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
        {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />}
      </View>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string; suffix?: string; hint?: string; error?: string | false; invalid?: boolean }) {
  const { label, suffix, hint, error, invalid, style, onFocus, onBlur, ...rest } = props;
  const [focused, setFocused] = useState(false);
  const borderColor = error || invalid ? C.bad : focused ? C.accent : C.border;
  return (
    <View style={{ gap: 7, flex: 1 }}>
      {label ? <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>{label}</Text> : null}
      <View style={[s.input, { flexDirection: 'row', alignItems: 'center', borderColor }]}>
        <TextInput
          placeholderTextColor={C.faint}
          selectionColor={C.accent}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[{ color: C.text, fontSize: 17, fontWeight: '500', flex: 1, paddingVertical: 14, minHeight: 22 }, style]}
          {...rest}
        />
        {suffix ? <Text style={{ color: C.faint, fontSize: 15, fontWeight: '500', marginLeft: 6 }}>{suffix}</Text> : null}
      </View>
      {error ? <Text style={{ color: C.bad, fontSize: 12 }}>{error}</Text> : hint ? <Text style={{ color: C.faint, fontSize: 12 }}>{hint}</Text> : null}
    </View>
  );
}

export function Ring({ size = 150, stroke = 14, progress, color = C.accent, children }: { size?: number; stroke?: number; progress: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.card2} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={progress > 1.05 ? C.warn : color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - p)}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      {children}
    </View>
  );
}

export function Bar({ value, max, color, height = 8 }: { value: number; max: number; color: string; height?: number }) {
  const p = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={{ height, backgroundColor: C.card2, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${p * 100}%`, height, backgroundColor: value > max * 1.08 ? C.warn : color, borderRadius: height }} />
    </View>
  );
}

export function MacroRow({ label, value, target, color, unit = 'g' }: { label: string; value: number; target: number; color: string; unit?: string }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: C.dim, fontSize: 12, fontWeight: '600' }}>{label}</Text>
        <Text style={{ color: C.text, fontSize: 12, fontWeight: '600' }}>
          {Math.round(value)}
          <Text style={{ color: C.faint }}>
            /{target}
            {unit}
          </Text>
        </Text>
      </View>
      <Bar value={value} max={target} color={color} />
    </View>
  );
}

export function MacroPills({ m }: { m: { kcal: number; protein: number; carbs: number; fat: number } }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
      <Text style={{ color: C.text, fontWeight: '700' }}>{Math.round(m.kcal)} kcal</Text>
      <Text style={{ color: C.protein, fontWeight: '600' }}>P {Math.round(m.protein)}g</Text>
      <Text style={{ color: C.carbs, fontWeight: '600' }}>C {Math.round(m.carbs)}g</Text>
      <Text style={{ color: C.fat, fontWeight: '600' }}>F {Math.round(m.fat)}g</Text>
    </View>
  );
}

export function Row({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Badge({ text, color = C.accent, icon }: { text: string; color?: string; icon?: IconName }) {
  return (
    <View style={{ backgroundColor: color + '1F', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon && <Ionicons name={icon} size={11} color={color} />}
      <Text style={{ color, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, borderWidth: 1, borderColor: C.border, gap: 12 },
  input: { backgroundColor: C.bg, borderRadius: R.md, borderWidth: 1, borderColor: C.border, paddingHorizontal: 16 },
});
