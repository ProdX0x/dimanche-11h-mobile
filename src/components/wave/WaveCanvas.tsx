import * as Device from 'expo-device';
import { type ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PixelRatio, Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { VISIBLE_CITIES } from '@/domain/cities';
import { appNow } from '@/domain/clock';
import { colors } from '@/theme';
import { EarthRenderer, type Rect } from './EarthRenderer';
import { useWaveImages } from './useWaveImages';
import type { WaveEngine } from './WaveEngine';

const GIGABYTE = 1024 ** 3;
/** Finesses de dessin (pixels par point), de la plus belle à la plus légère. */
const DENSITIES = [2.5, 2, 1.5, 1] as const;

/** Finesse de départ : pleine sur iPhone, mesurée sur Android selon la mémoire de l'appareil. */
function firstDensity(): number {
  if (Platform.OS !== 'android') return 0;
  return (Device.totalMemory ?? 0) > 5 * GIGABYTE ? 1 : 2;
}

/** Images mesurées avant de juger la fluidité (ou moins, si elles prennent déjà trop de temps), en ms. */
const SAMPLE = 45;
const SAMPLE_MS = 2500;
/** Les premières images préparent le dessin : elles ne comptent pas. Au-delà de la pause, l'app dormait. */
const WARM_UP = 4;
const PAUSE_MS = 3000;
/** On vérifie les premières images une par une, puis une sur douze, le temps réel de dessin. */
const CHECK_EVERY = 12;
/** Image très lente : finesse minimale tout de suite. Lente : on laisse le téléphone souffler entre deux images. */
const VERY_SLOW_MS = 150;
const BUSY_MS = 50;
const SLOW_MS = 42;

export interface WaveCanvasProps {
  engine: WaveEngine;
  width: number;
  height: number;
  globe: { x: number; y: number; radius: number };
  map: Rect;
  /** Faux dès que l'onglet n'est plus visible : plus aucun calcul ni batterie. */
  active: boolean;
  onError: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Vue OpenGL du globe et de la petite carte. Si l'appareil peine, la finesse baisse, pas la fluidité. */
export function WaveCanvas({ engine, width, height, globe, map, active, onError, style }: WaveCanvasProps) {
  const images = useWaveImages(onError);
  const [quality, setQuality] = useState(firstDensity);
  const [renderer, setRenderer] = useState<{ key: string; earth: EarthRenderer } | null>(null);
  const [drawnKey, setDrawnKey] = useState('');
  // Rien n'est préparé avant la première visite de l'onglet : l'ouverture de l'app reste légère.
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  const ratio = PixelRatio.get();
  const density = Math.min(ratio, DENSITIES[quality] ?? 1);
  // La vue native dessine toujours à la finesse de l'écran : on la réduit puis on l'agrandit d'autant.
  const scale = density / ratio;
  // Nouvelle taille ou nouvelle finesse = nouvelle vue OpenGL ; l'ancien dessin n'est plus utilisé.
  const key = `${Math.round(width)}x${Math.round(height)}@${density}`;

  const frame = useRef({ width, height, globe, map, density });
  useEffect(() => {
    frame.current = { width, height, globe, map, density };
  }, [width, height, globe, map, density]);

  const paint = useCallback(
    (earth: EarthRenderer) =>
      earth.draw({
        ...frame.current,
        longitude: engine.longitude,
        latitude: engine.latitude,
        line: engine.lineAt(appNow()),
        lineOpacity: engine.lineOpacity,
        warmth: engine.warmth,
        time: engine.seconds,
        zones: engine.zones,
        cities: engine.cities,
        ripple: engine.ripple,
        ship: engine.ship,
      }),
    [engine],
  );

  useEffect(() => {
    if (renderer?.key !== key || !active) return;
    let id = 0;
    let previous = 0;
    let total = 0;
    let count = 0;
    let frames = 0;
    let rest = 0;
    let slow = 0;
    let restUntil = 0;
    const loop = (clock: number) => {
      id = requestAnimationFrame(loop);
      if (performance.now() < restUntil) return;
      const elapsed = previous ? clock - previous : 16;
      // 30 images par seconde suffisent à la rotation lente et sur Android ; 60 pendant la vague sur iPhone.
      if (previous && elapsed < 30 && (Platform.OS === 'android' || !engine.isReplaying)) return;
      previous = clock;
      engine.advance(appNow(), clock, Math.min(elapsed, 500) / 1000);
      try {
        const start = performance.now();
        paint(renderer.earth);
        frames++;
        if (frames <= WARM_UP || frames % CHECK_EVERY === 0) {
          renderer.earth.waitUntilDrawn();
          const cost = performance.now() - start;
          // L'écran reste toujours réactif : au moins autant de temps libre que de temps de dessin.
          rest = cost > BUSY_MS ? cost * 1.5 : 0;
          if (frames === 1) setDrawnKey(key);
          // Deux fois de suite : une lenteur isolée (notification, démarrage) ne change pas la finesse.
          else if (cost <= VERY_SLOW_MS) slow = 0;
          else if (++slow === 2) setQuality(DENSITIES.length - 1);
        }
        restUntil = rest ? performance.now() + rest : 0;
      } catch {
        // Vue détruite par le système : une nouvelle est créée au retour (onContextCreate).
        cancelAnimationFrame(id);
        return;
      }
      if (frames > WARM_UP && elapsed < PAUSE_MS) {
        total += elapsed;
        if (++count === SAMPLE || total > SAMPLE_MS) {
          if (total / count > SLOW_MS) setQuality((q) => Math.min(DENSITIES.length - 1, q + 1));
          total = count = 0;
        }
      }
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [renderer, key, active, engine, paint]);

  const create = (gl: ExpoWebGLRenderingContext) => {
    if (!images) return;
    try {
      setRenderer({ key, earth: new EarthRenderer(gl, images, VISIBLE_CITIES) });
    } catch {
      onError();
    }
  };

  return (
    <View pointerEvents="none" style={[styles.root, { width, height }, style]}>
      {drawnKey !== key ? (
        // Le temps de préparer le dessin, la place du globe n'est jamais vide.
        <View
          style={[
            styles.waiting,
            { left: globe.x - globe.radius, top: globe.y - globe.radius, width: 2 * globe.radius, height: 2 * globe.radius },
            { borderRadius: globe.radius },
          ]}
        />
      ) : (
        <View style={styles.drawn} testID="wave-ready" collapsable={false} />
      )}
      {visited && images && width > 0 ? (
        <View style={[styles.canvas, { width: width * scale, height: height * scale, transform: [{ scale: 1 / scale }] }]}>
          <GLView key={key} style={StyleSheet.absoluteFill} onContextCreate={create} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute' },
  waiting: { position: 'absolute', borderWidth: 2, borderColor: colors.waveNext, backgroundColor: colors.background },
  drawn: { position: 'absolute', top: '50%', left: '50%', width: 2, height: 2 },
  canvas: { transformOrigin: 'top left' },
});
