import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShareCard, type ShareFormat } from '@/components/ShareCard';
import { AppText, Button, FixedSize, SegmentedControl, StarrySky } from '@/components/ui';
import { appConfig } from '@/config';
import { JAPAN_TIME_ZONE, nextSundayContact } from '@/domain/time';
import { useHome } from '@/hooks/useHome';
import { useNow } from '@/hooks/useNow';
import { useFormat } from '@/i18n/useFormat';
import { stat } from '@/services/stats';
import { colors, layout, spacing } from '@/theme';

const EXPORT_WIDTH = 1080;

/** Partager mon heure : une image prête pour les stories ou les publications. */
export default function ShareScreen() {
  const f = useFormat();
  const home = useHome();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [format, setFormat] = useState<ShareFormat>('story');
  const [busy, setBusy] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);

  const now = useNow(60_000);
  const start = nextSundayContact(JAPAN_TIME_ZONE, now);
  const time = f.time(start, home.timeZone);
  const relative = f.relative(start, home.timeZone);
  const url = appConfig.webUrl.replace('https://', '');
  const japanDate = f.longDate(start, JAPAN_TIME_ZONE);
  const message = `${f.t('share.message', {
    date: japanDate.charAt(0).toLocaleUpperCase(f.locale) + japanDate.slice(1),
    time,
    place: home.name ? f.t('share.atCity', { city: home.name }) : f.t('share.atHome'),
  })} ${appConfig.webUrl}`;

  // Aperçu à l'écran, à la taille qui tient dans la feuille.
  const maxHeight = screenHeight * 0.55;
  const maxWidth = Math.min(screenWidth - layout.screenPadding * 2, 420);
  const previewWidth = format === 'story' ? Math.min(maxWidth, (maxHeight * 1080) / 1920) : Math.min(maxWidth, maxHeight);

  const shareImage = async () => {
    if (!card.current || busy) return;
    setBusy(true);
    try {
      const height = format === 'story' ? 1920 : 1080;
      const uri = await captureRef(card, { format: 'png', quality: 1, width: EXPORT_WIDTH, height, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: f.t('share.title') });
        stat('clic', `partage_${format}`);
      } else {
        await Share.share({ message });
      }
    } catch {
      // Partage annulé ou impossible : rien à faire.
    } finally {
      setBusy(false);
    }
  };

  return (
    <View testID="share-screen" style={[styles.root, { paddingBottom: insets.bottom + spacing.md }]}>
      <StarrySky count={60} seed={3} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" align="center" accessibilityRole="header">
          {f.t('share.title')}
        </AppText>
        <SegmentedControl
          options={[
            { value: 'story', label: f.t('share.story') },
            { value: 'square', label: f.t('share.square') },
          ]}
          value={format}
          onChange={setFormat}
        />
        <View style={styles.preview}>
          <FixedSize>
            <ShareCard
              ref={card}
              format={format}
              width={previewWidth}
              texts={{
                day: f.t('home.day'),
                hourSuffix: f.t('home.hourSuffix'),
                japan: f.t('home.japan'),
                subtitle: f.t('home.subtitle'),
                reference: f.t('home.reference'),
                atPlace: home.name ? f.t('home.atCity', { city: home.name }) : f.t('home.atYourPlace'),
                time,
                when: f.longDate(start, home.timeZone) + (relative ? ` · ${relative}` : ''),
                footer: `${f.t('home.footerLine1')} ${f.t('home.footerLine2')}`,
                url,
              }}
            />
          </FixedSize>
        </View>
        <Button label={f.t('share.share')} onPress={() => void shareImage()} />
        <Button variant="ghost" label={f.t('common.close')} onPress={() => router.back()} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    padding: layout.screenPadding,
    paddingTop: spacing.xl,
    gap: spacing.lg,
  },
  preview: { alignItems: 'center', borderRadius: spacing.md, overflow: 'hidden' },
});
