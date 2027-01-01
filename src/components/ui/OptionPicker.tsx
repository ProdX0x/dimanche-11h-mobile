import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { normalize } from '@/domain/cities';
import { colors, layout, radius, spacing, touch, typography } from '@/theme';
import { AppText } from './AppText';

const IOS = Platform.OS === 'ios';

export interface PickerOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
  /** Texte de recherche (par défaut : label + sublabel). */
  searchText?: string;
}

export interface OptionPickerProps<T extends string> {
  /** Titre de la feuille et nom pour les lecteurs d'écran. */
  title: string;
  options: readonly PickerOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Texte du champ quand rien n'est choisi. */
  placeholder?: string;
  searchPlaceholder?: string;
  closeLabel: string;
  compact?: boolean;
}

/** Champ de choix qui ouvre une feuille avec la liste (et une recherche si demandée). */
export function OptionPicker<T extends string>({
  title,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  closeLabel,
  compact,
}: OptionPickerProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return options;
    return options.filter((o) => normalize(o.searchText ?? `${o.label} ${o.sublabel ?? ''}`).includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title} : ${current?.label ?? placeholder ?? ''}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, compact && styles.compact, pressed && styles.pressed]}
      >
        <AppText variant="body" numberOfLines={1} style={styles.fieldText}>
          {current ? current.label : placeholder}
        </AppText>
        <Svg width={14} height={14} viewBox="0 0 24 24" accessible={false}>
          <Path d="M6 9l6 6 6-6" stroke={colors.goldLight} strokeWidth={2} fill="none" />
        </Svg>
      </Pressable>

      {/* iOS : feuille native (glisser vers le bas pour fermer, toujours au-dessus du clavier).
          Android : feuille du bas qui remonte avec le clavier. */}
      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={close}
        {...(IOS
          ? { presentationStyle: 'pageSheet' as const }
          : { transparent: true, statusBarTranslucent: true, navigationBarTranslucent: true })}
      >
        {IOS ? null : <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={closeLabel} />}
        <KeyboardAvoidingView
          behavior={IOS ? undefined : 'padding'}
          style={[IOS ? styles.pageSheet : styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}
        >
          <View style={styles.sheetHead}>
            <AppText variant="heading" color="goldLight" style={styles.sheetTitle}>
              {title}
            </AppText>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={12}>
              <AppText variant="bodyStrong" color="goldLight">
                {closeLabel}
              </AppText>
            </Pressable>
          </View>
          {searchPlaceholder ? (
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.muted}
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={styles.search}
              accessibilityLabel={searchPlaceholder}
            />
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={20}
            renderItem={({ item }) => {
              const selected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.sublabel ? `${item.label}, ${item.sublabel}` : item.label}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    onChange(item.value);
                    close();
                  }}
                  style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
                >
                  <AppText variant="body" color={selected ? 'goldLight' : 'ink'}>
                    {item.label}
                  </AppText>
                  {item.sublabel ? (
                    <AppText variant="caption" color="muted">
                      {item.sublabel}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            }}
          />
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.md + spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.field,
  },
  compact: { alignSelf: 'flex-start' },
  fieldText: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '80%',
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    backgroundColor: colors.backgroundRaised,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingTop: spacing.lg,
  },
  pageSheet: { flex: 1, backgroundColor: colors.backgroundRaised, paddingTop: spacing.xl },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  sheetTitle: { flex: 1 },
  search: {
    ...typography.body,
    color: colors.ink,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.md + spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.field,
  },
  option: { paddingVertical: spacing.md, paddingHorizontal: spacing.xl, minHeight: touch.min, justifyContent: 'center' },
  optionSelected: { backgroundColor: colors.goldSoft },
});
