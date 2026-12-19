import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, StarrySky } from '@/components/ui';
import expected from '@/domain/selfcheck/expected.json';
import { runTimeCheck, type TimeCheckResult } from '@/domain/selfcheck/timeCheck';
import { useFormat } from '@/i18n/useFormat';
import { colors, layout, spacing } from '@/theme';

/**
 * Écran caché (aucun lien dans l'app) : recalcule toutes les heures sur le téléphone
 * et les compare à la référence vérifiée. Ouvert par les tests automatiques : lovecontact://verification
 */
export default function VerificationScreen() {
  const f = useFormat();
  const [result, setResult] = useState<TimeCheckResult | null>(null);

  useEffect(() => {
    // Laisse l'écran s'afficher avant le calcul (quelques secondes).
    const id = setTimeout(() => setResult(runTimeCheck(expected as Record<string, string>)), 300);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={styles.root}>
      <StarrySky count={40} seed={7} />
      <View style={styles.content}>
        <AppText variant="title" align="center" accessibilityRole="header">
          {f.t('selfcheck.title')}
        </AppText>
        <AppText variant="body" align="center" color={result && result.mismatches.length ? 'gold' : 'live'} testID="timecheck-result">
          {!result
            ? f.t('selfcheck.running')
            : result.mismatches.length
              ? f.t('selfcheck.ko', { list: result.mismatches.join(', ') })
              : f.t('selfcheck.ok', { cities: result.cities, contacts: result.contacts })}
        </AppText>
        <Button variant="ghost" label={f.t('common.close')} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', padding: layout.screenPadding, gap: spacing.xl },
});
