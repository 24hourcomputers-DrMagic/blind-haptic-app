import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, spacing } from '../theme';

type Props = {
  onSubmit: (text: string) => void;
  placeholder?: string;
};

export function TypedCommandBar({ onSubmit, placeholder }: Props) {
  const [value, setValue] = useState('');

  const submit = () => {
    const text = value.trim();
    if (!text) return;
    onSubmit(text);
    setValue('');
  };

  return (
    <View style={styles.row}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        placeholder={placeholder ?? 'Type a command, such as yes, next, or top left'}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Type a command"
        accessibilityHint="Typed fallback when speech recognition is not available"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={submit}
      />
      <Pressable
        onPress={submit}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Submit typed command"
      >
        <Text style={styles.buttonLabel}>Go</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 52,
    color: colors.text,
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    fontSize: 18,
  },
  button: {
    minWidth: 72,
    minHeight: 52,
    backgroundColor: colors.accent,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonLabel: {
    color: colors.background,
    fontSize: 18,
    fontWeight: '700',
  },
});
