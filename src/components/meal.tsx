import React from 'react';
import { Alert, Platform, View } from 'react-native';
import { Text } from '@/components/Text';
import { C, Row } from './ui';
import type { Meal } from '@/lib/types';

export function notify(title: string, msg?: string) {
  if (Platform.OS === 'web') window.alert(msg ? `${title}\n\n${msg}` : title);
  else Alert.alert(title, msg);
}

export function ItemList({ meal }: { meal: Meal }) {
  return (
    <View style={{ backgroundColor: C.card2, borderRadius: 14, padding: 12, gap: 8 }}>
      {meal.items.map((i, idx) => (
        <View key={idx} style={{ gap: 2 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontWeight: '600', flex: 1 }}>{i.name}</Text>
            <Text style={{ color: C.text, fontWeight: '700' }}>{Math.round(i.kcal)} kcal</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.dim, fontSize: 13 }}>{i.quantity}</Text>
            <Text style={{ color: C.dim, fontSize: 12 }}>
              <Text style={{ color: C.protein }}>P {i.protein}</Text> · <Text style={{ color: C.carbs }}>C {i.carbs}</Text> · <Text style={{ color: C.fat }}>F {i.fat}</Text>
            </Text>
          </Row>
        </View>
      ))}
      {meal.note ? <Text style={{ color: C.dim, fontSize: 12, fontStyle: 'italic' }}>{meal.note}</Text> : null}
    </View>
  );
}
