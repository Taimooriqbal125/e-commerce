import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ScreenPlaceholder } from '@/components/screen-placeholder';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <ThemedView style={styles.root}>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <ScreenPlaceholder
        title="404"
        path="Page not found"
        description="The screen you are looking for does not exist."
      />
      <Link href="/" style={styles.link}>
        <ThemedText type="linkPrimary">Go to home</ThemedText>
      </Link>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  link: {
    alignSelf: 'center',
    padding: Spacing.four,
  },
});
