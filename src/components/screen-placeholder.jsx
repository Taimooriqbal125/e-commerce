import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

/**
 * Temporary placeholder used by scaffolded screens.
 * Replace the screen body with real UI as features are built out.
 */
export function ScreenPlaceholder({ title, path, description = 'Coming soon' }) {
  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <ThemedText type="subtitle" style={styles.center}>
          {title}
        </ThemedText>
        {path ? (
          <ThemedText type="code" themeColor="textSecondary">
            {path}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {description}
        </ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  center: {
    textAlign: 'center',
  },
});
