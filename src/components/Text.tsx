// App-wide Text / TextInput that default to the brand font (Inter).
// Inter is registered in the root layout as one family with several weights, so
// `fontWeight` keeps working as usual.
import React from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';

export const FONT = 'Inter';

export function Text({ style, ...rest }: React.ComponentProps<typeof RNText>) {
  return <RNText {...rest} style={[{ fontFamily: FONT }, style]} />;
}

export function TextInput({ style, ...rest }: React.ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...rest} style={[{ fontFamily: FONT }, style]} />;
}
