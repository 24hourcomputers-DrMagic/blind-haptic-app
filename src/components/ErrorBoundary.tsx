import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { log } from '../log';
import { colors, spacing, typography } from '../theme';

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Crash-safe visual and accessible fallback. Speech of the error is left
 * to the parent so this class component stays simple and reliable.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    log.error('app-error-boundary', { message: error.message, componentStack: info.componentStack ?? '' });
  }

  render(): ReactNode {
    if (!this.state.error) {
      return this.props.children;
    }
    return (
      <View style={styles.wrap} accessibilityRole="alert" accessibilityLabel="Something went wrong. You can close and reopen the app. Your lesson progress is saved on this device.">
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>
          You can close and reopen the app. Lesson progress is saved on this device.
        </Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: 'center' },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.md },
  body: { ...typography.body, color: colors.text },
});
