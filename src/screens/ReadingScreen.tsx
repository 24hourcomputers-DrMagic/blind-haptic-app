import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { encodeWord } from '../haptics/mapping';
import { playHapticPattern } from '../haptics/engine';
import { READING_PASSAGES } from '../lessons/reading';
import { speak } from '../speech/speak';
import { colors, spacing, touchMin } from '../theme';

type Props = {
  speechEnabled: boolean;
};

export function ReadingScreen({ speechEnabled }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const passage = READING_PASSAGES[0];

  const onEnter = async (word: { id: string; text: string }) => {
    setActiveId(word.id);
    await playHapticPattern(encodeWord(word.text));
    if (speechEnabled) {
      await speak(word.text.replace(/[.,!?]/g, ''));
    }
  };

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">
        {passage.title}
      </Text>
      <Text style={styles.hint}>
        Drag your finger over each word. The device vibrates a word signature. Speech can also name the word.
      </Text>
      <View style={styles.words} accessibilityLabel="Large text passage">
        {passage.words.map((word) => {
          const active = word.id === activeId;
          return (
            <View
              key={word.id}
              style={[styles.word, active && styles.wordActive]}
              accessible
              accessibilityRole="text"
              accessibilityLabel={word.text}
              onStartShouldSetResponder={() => true}
              onResponderGrant={() => {
                onEnter(word);
              }}
              onMoveShouldSetResponder={() => true}
            >
              <Text style={styles.wordText}>{word.text}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: 18, lineHeight: 26 },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  word: {
    minHeight: touchMin,
    minWidth: touchMin,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  wordActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
  },
  wordText: { color: colors.text, fontSize: 36, fontWeight: '700' },
});
