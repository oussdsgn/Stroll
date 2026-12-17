import { Pressable as RNPressable, type PressableProps } from 'react-native';

const PRESSED = { opacity: 0.7 } as const;

/**
 * React Native's Pressable with the app's pressed feedback: it dims while held, unless the caller
 * styles the pressed state itself (a function `style`). Import this one, not react-native's.
 */
export function Pressable({ style, ...props }: PressableProps) {
  return <RNPressable {...props} style={typeof style === 'function' ? style : ({ pressed }) => [style, pressed && !props.disabled && PRESSED]} />;
}
