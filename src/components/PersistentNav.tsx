import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, touchMin } from '../theme';

export type NavAction = 'help' | 'repeat' | 'back' | 'home';

type Props = {
  onAction: (action: NavAction) => void;
};

const ACTIONS: { id: NavAction; label: string; hint: string }[] = [
  { id: 'help', label: 'Help', hint: 'Hear what you can do on this screen' },
  { id: 'repeat', label: 'Repeat', hint: 'Hear the last announcement again' },
  { id: 'back', label: 'Back', hint: 'Go to the previous screen' },
  { id: 'home', label: 'Home', hint: 'Go to the letter keyboard' },
];

export function PersistentNav({ onAction }: Props) {
  return (
    <View style={styles.row} accessibilityRole="toolbar" accessibilityLabel="Help, Repeat, Back, and Home">
      {ACTIONS.map((action) => (
        <Pressable
          key={action.id}
          onPress={() => onAction(action.id)}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityHint={action.hint}
        >
          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 2,
  },
  button: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRightColor: colors.border,
    borderRightWidth: 1,
  },
  label: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
});
