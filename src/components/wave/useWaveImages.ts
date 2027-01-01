import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Fichier local lisible par OpenGL. Sur Android, en version publiée, une image est rangée dans les
 * ressources de l'app : expo-asset la dit « prête » avec son nom de ressource, que le code natif
 * d'expo-gl ne sait pas ouvrir (texture vide, sans erreur). On la copie donc en vrai fichier.
 */
async function loadLocalImage(module: number): Promise<Asset> {
  let asset = Asset.fromModule(module);
  if (Platform.OS === 'android' && !asset.uri.includes(':')) {
    const { name, type, hash, uri, width, height } = asset;
    asset = new Asset({ name, type, hash, uri, width, height });
  }
  await asset.downloadAsync();
  if (Platform.OS !== 'web' && !asset.localUri?.startsWith('file://')) throw new Error(`Image illisible : ${asset.uri}`);
  return asset;
}

export interface WaveImages {
  zones: Asset;
  surface: Asset;
  ship: Asset;
}

/** Les images du globe et du vaisseau, prêtes pour OpenGL. */
export function useWaveImages(onError: () => void): WaveImages | null {
  const [images, setImages] = useState<WaveImages | null>(null);
  useEffect(() => {
    let mounted = true;
    Promise.all([
      loadLocalImage(require('@assets/wave/zones.png')),
      loadLocalImage(require('@assets/wave/surface.jpg')),
      loadLocalImage(require('@assets/wave/ship.png')),
    ])
      .then(([zones, surface, ship]) => mounted && setImages({ zones, surface, ship }))
      .catch(() => mounted && onError());
    return () => {
      mounted = false;
    };
  }, [onError]);
  return images;
}
