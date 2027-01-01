import type { City } from '@/domain/cities';
import { CONTACT_DURATION_MS } from '@/domain/time';
import { type SundayWave, contactOnSunday, waveLongitude, wavePositionAt, waveTimeAt, waveTimeAtLongitude } from '@/domain/wave';
import { ZONE_SLOTS } from './EarthRenderer';
import { WaveShip } from './WaveShip';

export type WaveMode = 'live' | 'replay';

/** Ce que l'écran affiche : ne change qu'à chaque nouveau contact, pas à chaque image. */
export interface WaveSnapshot {
  mode: WaveMode;
  playing: boolean;
  /** Rang du dernier contact commencé (-1 avant le premier). */
  index: number;
  finished: boolean;
}

/** Rapproche `value` de `target`, à la même vitesse quel que soit le nombre d'images par seconde. */
const ease = (value: number, target: number, dt: number, tau: number) => value + (target - value) * (1 - Math.exp(-dt / tau));
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const GRAB_REST_MS = 2500;
const ANTARCTICA = ZONE_SLOTS - 1;

/**
 * Le mouvement de La vague : temps affiché, lecture, caméra du globe, couleurs des pays et
 * lumière des villes. Sans React ni OpenGL : WaveCanvas l'avance à chaque image.
 */
export class WaveEngine {
  /** Couleurs par zone (RGBA) et niveaux par ville, lus par le rendu. */
  readonly zones = new Uint8Array(ZONE_SLOTS * 4);
  readonly cities: Float32Array;
  readonly ship = new WaveShip();
  longitude = 0;
  latitude = 12;
  warmth = 0;
  ripple = 1;
  lineOpacity = 0;
  seconds = 0;

  private mode: WaveMode = 'live';
  private playing = false;
  private position = 0;
  private wave: SundayWave | null = null;
  private zoneStarts: number[] = [];
  private cityStarts: number[] = [];
  private readonly done: Float32Array;
  private readonly live: Float32Array;
  private grabbed = false;
  private clock = 0;
  private freeFrom = 0;
  private scrubbing = false;
  private resumeAfterScrub = false;
  private calm = false;
  private snapshot: WaveSnapshot = { mode: 'live', playing: false, index: -1, finished: false };
  private listener: ((s: WaveSnapshot) => void) | null = null;

  constructor(
    private readonly cityList: readonly City[],
    private readonly zoneList: readonly (string | null)[],
    longitude: number,
  ) {
    this.cities = new Float32Array(cityList.length);
    this.done = new Float32Array(zoneList.length);
    this.live = new Float32Array(zoneList.length);
    this.longitude = longitude;
  }

  setWave(wave: SundayWave): void {
    const starts = new Map<string, number>();
    const startOf = (zone: string) => {
      let start = starts.get(zone);
      if (start === undefined) {
        try {
          start = contactOnSunday(wave.sunday, zone);
        } catch {
          start = Infinity; // zone inconnue d'un vieux téléphone : le pays reste bleu
        }
        starts.set(zone, start);
      }
      return start;
    };
    this.cityStarts = this.cityList.map((c) => startOf(c.timeZone));
    this.zoneStarts = this.zoneList.map((z) => (z ? startOf(z) : Infinity));
    this.wave = wave;
  }

  /** « Réduire les animations » : ni scintillement, ni ondes, ni rotation automatique. */
  setCalm(calm: boolean): void {
    this.calm = calm;
  }

  subscribe(listener: (s: WaveSnapshot) => void): () => void {
    this.listener = listener;
    listener(this.snapshot);
    return () => {
      this.listener = null;
    };
  }

  get isReplaying(): boolean {
    return this.mode === 'replay' && this.playing;
  }

  /** Part de la vague déjà parcourue, 0 à 1. */
  get progress(): number {
    return this.wave && this.mode === 'replay' ? this.position / this.wave.duration : 0;
  }

  replay(): void {
    this.mode = 'replay';
    this.position = 0;
    this.playing = true;
    this.announce();
  }

  backToLive(): void {
    this.mode = 'live';
    this.playing = false;
    this.announce();
  }

  togglePlay(): void {
    if (this.mode === 'live' || (this.wave && this.position >= this.wave.duration)) this.replay();
    else {
      this.playing = !this.playing;
      this.announce();
    }
  }

  pause(): boolean {
    const was = this.isReplaying;
    if (was) this.playing = false;
    return was;
  }

  resume(): void {
    if (this.mode === 'replay') this.playing = true;
  }

  /** Avance ou recule d'un contact (lecteurs d'écran). */
  step(direction: 1 | -1, now: number): void {
    if (!this.wave) return;
    const index = clamp(this.indexAt(this.timeAt(now)) + direction, 0, this.wave.contacts.length - 1);
    this.mode = 'replay';
    this.playing = false;
    this.position = wavePositionAt(this.wave, this.wave.contacts[index]!.start) + 0.3;
  }

  /** Doigt sur la petite carte : la vague se place à cette longitude. */
  scrub(lon: number): void {
    if (!this.wave) return;
    if (!this.scrubbing) {
      this.scrubbing = true;
      this.resumeAfterScrub = this.pause();
    }
    this.mode = 'replay';
    this.position = Math.min(this.wave.duration - 0.01, wavePositionAt(this.wave, waveTimeAtLongitude(this.wave, lon)));
  }

  endScrub(): void {
    if (this.scrubbing && this.resumeAfterScrub) this.playing = true;
    else if (this.scrubbing && this.wave) {
      // En pause, on se pose sur le contact nommé à l'écran : ses villes sont allumées.
      const contact = this.wave.contacts[this.indexAt(waveTimeAt(this.wave, this.position))];
      if (contact) this.position = wavePositionAt(this.wave, contact.start) + 0.3;
    }
    this.scrubbing = false;
  }

  grab(): void {
    this.grabbed = true;
  }

  /** Doigt sur le globe : il tourne de tant de degrés. */
  rotate(lon: number, lat: number): void {
    this.longitude += lon;
    this.latitude = clamp(this.latitude + lat, -60, 70);
  }

  drop(): void {
    if (this.grabbed) this.freeFrom = this.clock + GRAB_REST_MS;
    this.grabbed = false;
  }

  /** Instant montré : maintenant, ou l'instant rejoué. */
  timeAt(now: number): number {
    return this.mode === 'replay' && this.wave ? waveTimeAt(this.wave, this.position) : now;
  }

  lineAt(now: number): number {
    return this.wave ? waveLongitude(this.wave, this.timeAt(now)) : 0;
  }

  private indexAt(time: number): number {
    const contacts = this.wave?.contacts ?? [];
    let index = -1;
    while (index + 1 < contacts.length && contacts[index + 1]!.start <= time) index++;
    return index;
  }

  /** Une image : `now` = heure réelle (ms), `clock` = horloge d'animation (ms), `dt` en secondes. */
  advance(now: number, clock: number, dt: number): void {
    const wave = this.wave;
    if (!wave) return;
    this.clock = clock;
    if (!this.calm) this.seconds += dt;
    if (this.isReplaying) {
      this.position = Math.min(wave.duration, this.position + dt);
      if (this.position >= wave.duration) this.playing = false;
    }
    const time = this.timeAt(now);
    const finished = this.mode === 'replay' && this.position >= wave.duration;
    const started = time >= wave.from && time < wave.to + 60_000;
    // En accéléré, la lumière reste un peu plus longtemps pour qu'on ait le temps de la voir.
    const lit = this.mode === 'replay' ? CONTACT_DURATION_MS * 1.6 : CONTACT_DURATION_MS;
    const isLit = (start: number) => started && time >= start && time < start + lit;

    for (let i = 0; i < this.zoneStarts.length; i++) {
      const start = this.zoneStarts[i]!;
      const done = started && time >= start;
      const live = isLit(start);
      this.done[i] = ease(this.done[i]!, done ? 1 : 0, dt, done ? 0.35 : 0.18);
      this.live[i] = ease(this.live[i]!, live ? 1 : 0, dt, live ? 0.22 : 0.6);
      this.zones[i * 4] = this.done[i]! * 255;
      this.zones[i * 4 + 1] = this.live[i]! * 255;
      this.zones[i * 4 + 2] = i ? 255 : 0;
      this.zones[i * 4 + 3] = 255;
    }
    this.zones[ANTARCTICA * 4 + 2] = 255;
    this.zones[ANTARCTICA * 4 + 3] = 255;

    let count = 0;
    for (let i = 0; i < this.cityStarts.length; i++) {
      const live = isLit(this.cityStarts[i]!);
      if (live) count++;
      this.cities[i] = ease(this.cities[i]!, live ? 1 : 0, dt, live ? 0.3 : 0.6);
    }
    this.ripple = ease(this.ripple, Math.min(1, 2.6 / Math.sqrt(Math.max(1, count))), dt, 0.3);
    this.warmth = ease(this.warmth, started ? clamp((time - wave.from) / (wave.to - wave.from), 0, 1) : 0, dt, 0.6);
    this.lineOpacity = ease(this.lineOpacity, started && !finished ? 1 : 0, dt, 0.4);

    const index = started || this.mode === 'replay' ? this.indexAt(time) : -1;
    this.moveCamera(wave, time, clock, dt, started, index);
    this.ship.advance({
      dt,
      seconds: this.seconds,
      onWave: started && !finished,
      calm: this.calm,
      line: waveLongitude(wave, time),
      cityLatitude: wave.contacts[Math.max(0, index)]?.cities[0]?.lat ?? 0,
      cameraLongitude: this.longitude,
      cameraLatitude: this.latitude,
    });
    this.publish({ mode: this.mode, playing: this.playing, index, finished });
  }

  private moveCamera(wave: SundayWave, time: number, clock: number, dt: number, started: boolean, index: number): void {
    if (this.grabbed || clock < this.freeFrom) return;
    if (!started) {
      // Hors du dimanche : la Terre tourne doucement.
      if (!this.calm) this.longitude -= dt * 5;
      this.latitude = ease(this.latitude, 14, dt, 1.1);
      return;
    }
    const gap = ((((waveLongitude(wave, time) - this.longitude) % 360) + 540) % 360) - 180;
    this.longitude += gap * (1 - Math.exp(-dt / (this.scrubbing ? 0.12 : 0.55)));
    const latitude = wave.contacts[Math.max(0, index)]?.cities[0]?.lat ?? 0;
    this.latitude = ease(this.latitude, clamp(latitude * 0.5, -20, 26), dt, 1.1);
  }

  /** Un bouton répond tout de suite, sans attendre la prochaine image. */
  private announce(): void {
    const replaying = this.mode === 'replay' && this.wave !== null;
    const index = replaying ? this.indexAt(waveTimeAt(this.wave!, this.position)) : -1;
    this.publish({ mode: this.mode, playing: this.playing, index, finished: false });
  }

  private publish(next: WaveSnapshot): void {
    const s = this.snapshot;
    if (s.mode === next.mode && s.playing === next.playing && s.index === next.index && s.finished === next.finished) return;
    this.snapshot = next;
    this.listener?.(next);
  }
}
