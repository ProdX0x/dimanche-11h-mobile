import { type City, cityName, countryName, isJapan } from '@/domain/cities';
import { useFormat } from '@/i18n/useFormat';
import { useSettings } from '@/state/SettingsProvider';
import { Chip } from './ui';

/** Ville touchable : la toucher l'ajoute (ou la retire) des pays suivis. */
export function CityChip({ city }: { city: City }) {
  const { lang } = useFormat();
  const { settings, toggleFollowedCity } = useSettings();
  return (
    <Chip
      label={cityName(city, lang)}
      sublabel={countryName(city, lang)}
      selected={settings.followedCityIds.includes(city.id)}
      highlighted={isJapan(city)}
      onPress={() => toggleFollowedCity(city.id)}
    />
  );
}
