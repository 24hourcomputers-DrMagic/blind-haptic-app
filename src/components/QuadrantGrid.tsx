import { useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import type { CueId } from '../sounds/cueMap';
import { playCue } from '../sounds/playCue';
import { playHapticPattern } from '../haptics/engine';
import { QUADRANT_PATTERNS } from '../haptics/mapping';
import type { QuadrantIndex } from '../types';
import { colors } from '../theme';
import { speak } from '../speech/speak';
import { toGrade1Braille } from '../braille/grade1';

export type QuadrantCell = {
  index: QuadrantIndex;
  title: string;
  spoken: string;
  textureLabel: string;
  positionLabel: string;
  cue: CueId;
  onActivate: () => void;
};

type Props = {
  cells: QuadrantCell[];
  announceOnExplore?: boolean;
};

const COLS = 4;
const ROWS = 2;

export function QuadrantGrid({ cells, announceOnExplore = true }: Props) {
  const [gridSize, setGridSize] = useState({ width: 0, height: 0 });
  const lastIndex = useRef<QuadrantIndex | null>(null);
  const lastTap = useRef<{ index: QuadrantIndex; at: number } | null>(null);

  const byIndex = useMemo(() => {
    const map = new Map<QuadrantIndex, QuadrantCell>();
    for (const cell of cells) {
      map.set(cell.index, cell);
    }
    return map;
  }, [cells]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setGridSize({ width, height });
  };

  const hitIndex = (event: GestureResponderEvent): QuadrantIndex | null => {
    if (gridSize.width <= 0 || gridSize.height <= 0) return null;
    const { locationX, locationY } = event.nativeEvent;
    const col = Math.min(COLS - 1, Math.max(0, Math.floor((locationX / gridSize.width) * COLS)));
    const row = Math.min(ROWS - 1, Math.max(0, Math.floor((locationY / gridSize.height) * ROWS)));
    return ((row * COLS) + col + 1) as QuadrantIndex;
  };

  const explore = async (index: QuadrantIndex) => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    const cell = byIndex.get(index);
    if (!cell) return;
    playCue(cell.cue);
    playHapticPattern(QUADRANT_PATTERNS[index]);
    if (announceOnExplore) {
      await speak(cell.spoken);
    }
  };

  const activate = (index: QuadrantIndex) => {
    const cell = byIndex.get(index);
    cell?.onActivate();
  };

  const handleTouch = (event: GestureResponderEvent, ended = false) => {
    const index = hitIndex(event);
    if (!index) return;
    if (!ended) {
      explore(index);
      return;
    }
    const now = Date.now();
    const prev = lastTap.current;
    if (prev && prev.index === index && now - prev.at < 400) {
      lastTap.current = null;
      activate(index);
      return;
    }
    lastTap.current = { index, at: now };
  };

  return (
    <View
      style={styles.grid}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => handleTouch(event)}
      onResponderMove={(event) => handleTouch(event)}
      onResponderRelease={(event) => handleTouch(event, true)}
      accessibilityRole="none"
      accessibilityLabel="Eight quadrant keyboard, two rows of four"
    >
      {Array.from({ length: 8 }, (_, i) => {
        const index = (i + 1) as QuadrantIndex;
        const cell = byIndex.get(index);
        const label = cell
          ? `${cell.positionLabel}, ${cell.textureLabel}, ${cell.title}`
          : `Quadrant ${index}, empty`;
        const braille = toGrade1Braille(cell?.title ?? `Quadrant ${index}`).braille;
        return (
          <View
            key={index}
            style={[styles.cell, i % 4 === 3 ? styles.cellLastCol : null]}
            accessible
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={`Double tap to activate. Braille: ${braille}`}
            onAccessibilityTap={() => activate(index)}
            onMagicTap={() => activate(index)}
          >
            <Text style={styles.index} accessibilityElementsHidden>
              {index}
            </Text>
            <Text style={styles.title} accessibilityElementsHidden>
              {cell?.title ?? ''}
            </Text>
            <Text style={styles.meta} accessibilityElementsHidden>
              {cell ? `${cell.textureLabel}` : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Keep a reference so production builds that tree-shake unused imports
// still see AccessibilityInfo used for future screen-reader checks.
void AccessibilityInfo;

const styles = StyleSheet.create({
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 2,
  },
  cell: {
    width: '25%',
    height: '50%',
    borderColor: colors.border,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    backgroundColor: colors.surface,
    padding: 8,
    justifyContent: 'center',
  },
  cellLastCol: {
    borderRightWidth: 0,
  },
  index: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '700',
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    marginTop: 4,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 4,
  },
});
