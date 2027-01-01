import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { useScreenSize } from './ScreenSizeProvider';

/** Liste de cartes : une colonne sur téléphone, deux sur grand écran (lues ligne par ligne). */
export function Columns({ children }: { children: ReactNode }) {
  const { columns } = useScreenSize();
  if (columns === 1) return <View style={styles.list}>{children}</View>;
  const items = Children.toArray(children);
  const rows = Array.from({ length: Math.ceil(items.length / columns) }, (_, i) => items.slice(i * columns, (i + 1) * columns));
  return (
    <View style={styles.list}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((item, j) => (
            <View key={j} style={styles.cell}>
              {item}
            </View>
          ))}
          {row.length < columns ? <View style={styles.cell} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md - spacing.xxs },
  row: { flexDirection: 'row', gap: spacing.md },
  cell: { flex: 1 },
});
