import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle, type StyleProp, type TextStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export const C = {
  bg: '#0D1015',
  card: '#161B22',
  card2: '#1E242D',
  border: '#272E38',
  text: '#F2F5F8',
  dim: '#8D98A6',
  faint: '#5A6472',
  accent: '#C6F432', // "volt"
  accentInk: '#10140A',
  protein: '#FF7A90',
  carbs: '#5DB8FF',
  fat: '#FFC24B',
  good: '#7CE0A3',
  warn: '#FFB547',
  bad: '#FF6B6B',
};

export const R = { sm: 10, md: 16, lg: 22 };

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: C.bg }, style]}>{children}</View>;
}

export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.text, fontSize: 19, fontWeight: '700' }, style]}>{children}</Text>;
}
export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: C.dim, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' }, style]}>{children}</Text>;
}
export function P({ children, style, dim, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; dim?: boolean; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[{ color: dim ? C.dim : C.text, fontSize: 15, lineHeight: 21 }, style]}>{children}</Text>;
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
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const bg = variant === 'primary' ? C.accent : variant === 'secondary' ? C.card2 : variant === 'danger' ? '#3A1D22' : 'transparent';
  const fg = variant === 'primary' ? C.accentInk : variant === 'danger' ? C.bad : variant === 'ghost' ? C.accent : C.text;
  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderRadius: 999, paddingVertical: small ? 8 : 15, paddingHorizontal: small ? 14 : 22, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.8 : 1, flexDirection: 'row', gap: 8 },
        variant === 'secondary' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}
    >
      {loading && <ActivityIndicator color={fg} size="small" />}
      <Text style={{ color: fg, fontWeight: '800', fontSize: small ? 13 : 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color }: { label: string; selected?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected ? (color ?? C.accent) : C.border,
        backgroundColor: selected ? (color ?? C.accent) + '22' : C.card,
      }}
    >
      <Text style={{ color: selected ? (color ?? C.accent) : C.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string; suffix?: string }) {
  const { label, suffix, style, ...rest } = props;
  return (
    <View style={{ gap: 6, flex: 1 }}>
      {label ? <Label>{label}</Label> : null}
      <View style={[s.input, { flexDirection: 'row', alignItems: 'center' }]}>
        <TextInput placeholderTextColor={C.faint} style={[{ color: C.text, fontSize: 17, flex: 1, paddingVertical: 12, minHeight: 22 }, style]} {...rest} />
        {suffix ? <Text style={{ color: C.dim, fontSize: 15, marginLeft: 6 }}>{suffix}</Text> : null}
      </View>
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
        <Text style={{ color: C.dim, fontSize: 12, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>
          {Math.round(value)}
          <Text style={{ color: C.faint }}>/{target}{unit}</Text>
        </Text>
      </View>
      <Bar value={value} max={target} color={color} />
    </View>
  );
}

export function MacroPills({ m }: { m: { kcal: number; protein: number; carbs: number; fat: number } }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
      <Text style={{ color: C.text, fontWeight: '800' }}>{Math.round(m.kcal)} kcal</Text>
      <Text style={{ color: C.protein, fontWeight: '700' }}>P {Math.round(m.protein)}g</Text>
      <Text style={{ color: C.carbs, fontWeight: '700' }}>C {Math.round(m.carbs)}g</Text>
      <Text style={{ color: C.fat, fontWeight: '700' }}>F {Math.round(m.fat)}g</Text>
    </View>
  );
}

export function Row({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Badge({ text, color = C.accent }: { text: string; color?: string }) {
  return (
    <View style={{ backgroundColor: color + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, borderWidth: 1, borderColor: C.border, gap: 12 },
  input: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14 },
});
