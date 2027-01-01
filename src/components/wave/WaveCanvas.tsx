import { useAssets } from 'expo-asset';
import * as Device from 'expo-device';
import { type ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { PixelRatio, Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { VISIBLE_CITIES } from '@/domain/cities';
import { appNow } from '@/domain/clock';
import { EarthRenderer, type Rect } from './EarthRenderer';
import type { WaveEngine } from './WaveEngine';

const GIGABYTE = 1024 ** 3;
/** Finesses de dessin (pixels par point), de la plus belle à la plus légère. */
const DENSITIES = [2.5, 2, 1.5, 1] as const;

/** Finesse de départ : pleine sur iPhone, mesurée sur Android selon la mémoire de l'appareil. */
function firstDensity(): number {
  if (Platform.OS !== 'android') return 0;
  return (Device.totalMemory ?? 0) > 5 * GIGABYTE ? 1 : 2;
}

/** Nombre d'images mesurées avant de juger la fluidité, et durée moyenne à ne pas dépasser (ms). */
const SAMPLE = 45;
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
  const [assets, assetError] = useAssets([require('@assets/wave/zones.png'), require('@assets/wave/surface.jpg')]);
  const [quality, setQuality] = useState(firstDensity);
  const [renderer, setRenderer] = useState<{ key: string; earth: EarthRenderer } | null>(null);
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

  useEffect(() => {
    if (assetError) onError();
  }, [assetError, onError]);

  useEffect(() => {
    if (renderer?.key !== key || !active) return;
    let id = 0;
    let previous = 0;
    let total = 0;
    let count = 0;
    const loop = (clock: number) => {
      id = requestAnimationFrame(loop);
      const elapsed = previous ? clock - previous : 16;
      // 30 images par seconde suffisent à la rotation lente et sur Android ; 60 pendant la vague sur iPhone.
      if (previous && elapsed < 30 && (Platform.OS === 'android' || !engine.isReplaying)) return;
      previous = clock;
      engine.advance(appNow(), clock, Math.min(elapsed, 100) / 1000);
      try {
        renderer.earth.draw({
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
        });
      } catch {
        // Vue détruite par le système : une nouvelle est créée au retour (onContextCreate).
        cancelAnimationFrame(id);
        return;
      }
      if (elapsed < 400) {
        total += elapsed;
        if (++count === SAMPLE) {
          if (total / count > SLOW_MS) setQuality((q) => Math.min(DENSITIES.length - 1, q + 1));
          total = count = 0;
        }
      }
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [renderer, key, active, engine]);

  const [zones, surface] = assets ?? [];
  const create = (gl: ExpoWebGLRenderingContext) => {
    if (!zones || !surface) return;
    try {
      setRenderer({ key, earth: new EarthRenderer(gl, { zones, surface }, VISIBLE_CITIES) });
    } catch {
      onError();
    }
  };

  return (
    <View pointerEvents="none" style={[styles.root, { width, height }, style]}>
      {zones && surface && width > 0 ? (
        <View style={[styles.canvas, { width: width * scale, height: height * scale, transform: [{ scale: 1 / scale }] }]}>
          <GLView key={key} style={StyleSheet.absoluteFill} onContextCreate={create} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute' },
  canvas: { transformOrigin: 'top left' },
});
