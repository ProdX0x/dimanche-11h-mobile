import { useMemo } from 'react';

import type { PickerOption } from '@/components/ui';
import { ALL_CITIES, cityName, countryName, sortCities } from '@/domain/cities';
import { useFormat } from '@/i18n/useFormat';

/** Toutes les villes (y compris invisibles sur la carte), triées dans la langue choisie. */
export function useCityOptions(excludeIds: readonly string[] = []): PickerOption<string>[] {
  const { lang, locale, t } = useFormat();
  const exclude = excludeIds.join(',');
  return useMemo(() => {
    const skip = new Set(exclude.split(','));
    return sortCities(ALL_CITIES, lang, locale)
      .filter((c) => !skip.has(c.id))
      .map((c) => {
        const country = countryName(c, lang) + (c.id === 'okinawa' ? ` · ${t('common.rael')}` : '');
        return { value: c.id, label: cityName(c, lang), sublabel: country, searchText: `${Object.values(c.names).join(' ')} ${country}` };
      });
  }, [lang, locale, t, exclude]);
}
