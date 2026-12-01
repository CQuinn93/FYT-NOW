// Lightweight month calendar (no native picker, so it works on iOS, Android and web).
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DAY_SHORT, fromISO, toISO } from '@/lib/dates';
import { Text } from './Text';
import { C } from './ui';

export function Calendar({ value, onChange, min, max }: { value: string; onChange: (iso: string) => void; min?: string; max?: string }) {
  // Open on the selected month, or the first selectable month if the selection is earlier.
  const sel = fromISO(min && value < min ? min : value);
  const [month, setMonth] = useState(() => new Date(sel.getFullYear(), sel.getMonth(), 1));
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7; // Monday-first grid
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => toISO(new Date(y, m, i + 1)))];
  while (cells.length % 7) cells.push(null);

  const monthKey = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  const canPrev = !min || monthKey(month) > monthKey(fromISO(min));
  const canNext = !max || monthKey(month) < monthKey(fromISO(max));
  const shift = (n: number) => setMonth(new Date(y, m + n, 1));

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NavBtn icon="chevron-back" disabled={!canPrev} onPress={() => shift(-1)} label="Previous month" />
          <NavBtn icon="chevron-forward" disabled={!canNext} onPress={() => shift(1)} label="Next month" />
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {DAY_SHORT.map((d) => (
          <Text key={d} style={{ flex: 1, textAlign: 'center', color: C.faint, fontSize: 12, fontWeight: '600' }}>
            {d.slice(0, 2)}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((iso, i) => {
          if (!iso) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
          const disabled = (min && iso < min) || (max && iso > max);
          const on = iso === value;
          return (
            <View key={iso} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
              <Pressable
                disabled={!!disabled}
                onPress={() => onChange(iso)}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: !!disabled }}
                accessibilityLabel={fromISO(iso).toDateString()}
                style={({ pressed }) => ({ flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accent : pressed ? C.card2 : 'transparent', borderWidth: iso === min && !on ? 1 : 0, borderColor: C.borderStrong })}
              >
                <Text style={{ color: on ? C.accentInk : disabled ? C.border : C.text, fontSize: 15, fontWeight: on ? '700' : '500' }}>{fromISO(iso).getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function NavBtn({ icon, disabled, onPress, label }: { icon: 'chevron-back' | 'chevron-forward'; disabled: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={disabled ? undefined : onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card2, opacity: disabled ? 0.3 : 1 }}>
      <Ionicons name={icon} size={18} color={C.text} />
    </Pressable>
  );
}
