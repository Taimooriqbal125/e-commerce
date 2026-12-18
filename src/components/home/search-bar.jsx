import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AppFonts } from '@/constants/fonts';

export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  onFilterPress,
  placeholder = 'Search burgers, pizza, pasta...',
}) {
  return (
    <View style={styles.container}>
      <Ionicons color={Brand.textMuted} name="search-outline" size={20} style={styles.leftIcon} />

      <TextInput
        accessibilityLabel="Search food"
        autoCapitalize="none"
        autoCorrect={false}
        maxFontSizeMultiplier={1.5}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={Brand.textMuted}
        returnKeyType="search"
        style={styles.input}
        value={value}
      />

      <TouchableOpacity
        accessibilityLabel="Open filters"
        accessibilityRole="button"
        hitSlop={8}
        onPress={onFilterPress}
        style={styles.filterButton}>
        <Text maxFontSizeMultiplier={1.3} style={styles.filterText}>
          Filters
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
    marginBottom: 20,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: AppFonts.regular,
    fontSize: 15,
    color: Brand.text,
    paddingVertical: 10,
  },
  filterButton: {
    paddingVertical: 8,
    marginLeft: 10,
  },
  filterText: {
    fontFamily: AppFonts.semibold,
    fontSize: 13,
    color: Brand.primary,
  },
});
