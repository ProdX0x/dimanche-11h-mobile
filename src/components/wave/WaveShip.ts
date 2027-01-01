/** Vaisseau tel que le rendu le dessine. Positions en rayons du globe, depuis son centre, y vers le haut. */
export interface ShipFrame {
  x: number;
  y: number;
  /** Largeur du vaisseau, en rayons du globe. */
  size: number;
  /** Roulis, en radians. */
  roll: number;
  /** Inclinaison en degrés : 0 = profil, 90 = vu de haut. */
  pitch: number;
  /** Force de la lumière diffusée, 0 à 1. */
  light: number;
  /** Vrai quand il passe derrière la Terre. */
  behind: boolean;
  /** Point éclairé : sur la Terre (radians), puis tel qu'on le voit (rayons du globe). */
  longitude: number;
  latitude: number;
  targetX: number;
  targetY: number;
}

export interface ShipContext {
  dt: number;
  seconds: number;
  /** Vrai pendant la vague ; sinon il tourne autour de la Terre. */
  onWave: boolean;
  /** « Réduire les animations » : il reste posé, sans traverser l'écran. */
  calm: boolean;
  /** Méridien de la vague, latitude de la ville en contact et caméra, en degrés. */
  line: number;
  cityLatitude: number;
  cameraLongitude: number;
  cameraLatitude: number;
}

const RAD = Math.PI / 180;
const ease = (value: number, target: number, dt: number, tau: number) => value + (target - value) * (1 - Math.exp(-dt / tau));
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
/** Durée d'un mouvement quand les animations sont réduites : immédiat. */
const INSTANT = 0.001;
/** Place au repos, animations réduites : devant la Terre, à droite. */
const CALM_TURN = 0.9;

/** Le vol du vaisseau : il éclaire la ville en contact et suit la vague, puis tourne autour de la Terre. */
export class WaveShip implements ShipFrame {
  x = 1.5;
  y = 0.95;
  size = 0.16;
  roll = 0;
  pitch = 8;
  light = 0;
  behind = false;
  longitude = 0;
  latitude = 0;
  targetX = 0;
  targetY = 0;
  private turn = -0.5;
  private speed = 0;

  advance(c: ShipContext): void {
    const { dt, calm } = c;
    const seconds = calm ? 0 : c.seconds;
    const quick = (tau: number) => (calm ? INSTANT : tau);
    const previousX = this.x;
    let goal: { x: number; y: number; size: number; pitch: number };
    let visible = false;

    if (c.onWave) {
      const city = clamp(c.cityLatitude, -34, 44) * RAD;
      // Lumière éteinte : le point éclairé peut sauter sans que personne ne le voie.
      this.latitude = this.light < 0.02 ? city : ease(this.latitude, city, dt, quick(0.8));
      this.longitude = c.line * RAD;
      if (this.behind && Math.hypot(this.x, this.y) < 1.15) {
        // Caché derrière la Terre : il revient par le bord droit.
        this.x = 1.3;
        this.y = 0.5;
        this.size = 0.2;
      }
      this.behind = false;
    }
    visible = this.aim(c);

    if (c.onWave) {
      // Il passe d'un côté à l'autre du méridien : vues de haut, de 3/4 et presque de profil.
      const side = calm ? -0.8 : -Math.cos(seconds * 0.42);
      const sway = calm ? 0.5 : 0.5 + 0.5 * Math.sin(seconds * 0.31);
      goal = {
        x: this.targetX + side * 0.36,
        y: Math.min(0.8, this.targetY + 0.36 + 0.1 * sway) + Math.sin(seconds * 1.1) * 0.012,
        size: 0.42,
        pitch: 16 + 32 * sway,
      };
    } else {
      if (calm) this.turn = CALM_TURN;
      else this.turn += dt * 0.22;
      const depth = Math.sin(this.turn);
      const across = Math.cos(this.turn);
      goal = { x: 1.16 * across, y: 0.34 - 0.3 * depth + 0.16 * across, size: 0.27 * (1 + 0.22 * depth), pitch: 16 + 12 * depth };
      this.behind = depth < 0;
    }

    const tau = quick(0.75);
    this.x = ease(this.x, goal.x, dt, tau);
    this.y = ease(this.y, goal.y, dt, tau);
    this.size = ease(this.size, goal.size, dt, tau);
    this.pitch = ease(this.pitch, goal.pitch, dt, tau);
    // Il s'incline dans le sens de sa marche.
    this.speed = ease(this.speed, dt > 0 ? (this.x - previousX) / dt : 0, dt, 0.25);
    const roll = calm ? -0.1 : clamp(-this.speed * 0.9, -0.34, 0.34) + Math.sin(seconds * 0.7) * 0.03;
    this.roll = ease(this.roll, roll, dt, quick(0.3));
    const arrived = Math.hypot(this.x - goal.x, this.y - goal.y) < 0.55;
    this.light = ease(this.light, c.onWave && arrived && visible ? 1 : 0, dt, c.onWave ? 0.5 : 0.3);
  }

  /** Place du point éclairé à l'écran ; faux s'il est de l'autre côté de la Terre. */
  private aim(c: ShipContext): boolean {
    const turn = this.longitude - c.cameraLongitude * RAD;
    const tilt = c.cameraLatitude * RAD;
    const [cosLat, sinLat] = [Math.cos(this.latitude), Math.sin(this.latitude)];
    this.targetX = cosLat * Math.sin(turn);
    this.targetY = sinLat * Math.cos(tilt) - cosLat * Math.sin(tilt) * Math.cos(turn);
    return sinLat * Math.sin(tilt) + cosLat * Math.cos(tilt) * Math.cos(turn) > 0.1;
  }
}
