import type { Asset } from 'expo-asset';
import type { ExpoWebGLRenderingContext } from 'expo-gl';

import type { City } from '@/domain/cities';
import { BEAM_FS, BEAM_VS, CITY_FS, CITY_VS, EARTH_FS, QUAD_VS, RAY_FS, SHIP_FS, SHIP_VS } from './shaders';
import type { ShipFrame } from './WaveShip';

const RAD = Math.PI / 180;
/** Latitudes montrées sur la petite carte (degrés). */
export const MAP_LATITUDES = { south: -57, north: 84 } as const;
/** Largeur / hauteur de la petite carte. */
export const MAP_ASPECT = 1000 / 394;
/** Le halo déborde du globe : rayon dessiné / rayon du globe. */
const HALO = 1.42;
/** ship.png : inclinaisons de 0 à 52 degrés ; chaque image fait 1,27 fois la largeur du vaisseau. */
const SHIP_LAST_POSE = 31;
const SHIP_MAX_PITCH = 52;
const SHIP_IMAGE = 1.27;
/** Demi-côté du carré où le faisceau est dessiné, en rayons du globe. */
const RAY_SPAN = 1.6;
/** Nombre de cases de la table zone → couleur (une par valeur de zones.png). */
export const ZONE_SLOTS = 256;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EarthFrame {
  /** Taille de la vue et emplacements, en points. */
  width: number;
  height: number;
  globe: { x: number; y: number; radius: number };
  map: Rect;
  /** Pixels dessinés par point. */
  density: number;
  /** Centre du globe et trait doré, en degrés. */
  longitude: number;
  latitude: number;
  line: number;
  lineOpacity: number;
  /** 0 = halo bleu, 1 = halo doré. */
  warmth: number;
  /** Secondes, pour le scintillement et les ondes. */
  time: number;
  /** Couleur de chaque zone (RGBA) : fait, en contact, terre. */
  zones: Uint8Array;
  /** Niveau de contact de chaque ville, 0 à 1. */
  cities: Float32Array;
  /** Force des ondes : plus douce quand beaucoup de villes sont en contact ensemble. */
  ripple: number;
  ship: ShipFrame;
}

interface Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  attributes: Record<string, number>;
}

const PLACE_UNIFORMS = ['view', 'res', 'center', 'radius', 'isMap', 'mapRect', 'latRange', 'dpr'];
const fit = (value: number, reference: number) => Math.max(0.62, Math.min(1.6, value / reference));

/** Dessine le globe, la petite carte et les villes dans une seule vue OpenGL. */
export class EarthRenderer {
  private readonly earth: Program;
  private readonly city: Program;
  private readonly beam: Program;
  private readonly ship: Program;
  private readonly ray: Program;
  private readonly quad: WebGLBuffer;
  private readonly cityPositions: WebGLBuffer;
  private readonly cityLevels: WebGLBuffer;
  private readonly beamPositions: WebGLBuffer;
  private readonly beamLevelsBuffer: WebGLBuffer;
  private readonly beamLevels: Float32Array;
  private readonly count: number;

  constructor(
    private readonly gl: ExpoWebGLRenderingContext,
    textures: { zones: Asset; surface: Asset; ship: Asset },
    cities: readonly City[],
  ) {
    const located = cities.map((c, i) => [(c.lon ?? 0) * RAD, (c.lat ?? 0) * RAD, (i * 0.618) % 1] as const);
    this.count = cities.length;
    this.earth = this.createProgram(
      QUAD_VS,
      EARTH_FS,
      ['rect', 'res', 'zones', 'surface', 'lut', 'view', 'isMap', 'zoom', 'line', 'lineOn', 'time', 'warm', 'px', 'latRange', 'hit', 'ray'],
      ['a'],
    );
    this.city = this.createProgram(CITY_VS, CITY_FS, [...PLACE_UNIFORMS, 'time', 'scale', 'crowd'], ['city', 'state']);
    this.beam = this.createProgram(BEAM_VS, BEAM_FS, [...PLACE_UNIFORMS, 'crowd'], ['beam', 'state']);
    this.ship = this.createProgram(SHIP_VS, SHIP_FS, ['res', 'at', 'spin', 'size', 'atlas', 'pose'], ['a']);
    this.ray = this.createProgram(SHIP_VS, RAY_FS, ['res', 'at', 'spin', 'size', 'from', 'to', 'span', 'ray', 'time'], ['a']);

    this.quad = this.createBuffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.cityPositions = this.createBuffer(new Float32Array(located.flat()));
    this.cityLevels = this.createBuffer(new Float32Array(this.count), gl.DYNAMIC_DRAW);
    const corners = [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [-1, 1],
      [1, 0],
      [1, 1],
    ] as const;
    this.beamPositions = this.createBuffer(
      new Float32Array(located.flatMap(([lon, lat]) => corners.flatMap(([side, height]) => [lon, lat, side, height]))),
    );
    this.beamLevels = new Float32Array(this.count * corners.length);
    this.beamLevelsBuffer = this.createBuffer(this.beamLevels, gl.DYNAMIC_DRAW);

    this.createTexture(0, gl.NEAREST, gl.REPEAT);
    this.uploadImage(textures.zones);
    this.createTexture(1, gl.LINEAR, gl.REPEAT);
    this.uploadImage(textures.surface);
    this.createTexture(2, gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.createTexture(3, gl.LINEAR, gl.CLAMP_TO_EDGE);
    this.uploadImage(textures.ship);
    // Versions réduites : un petit vaisseau reste net, sans scintiller.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private createProgram(vertex: string, fragment: string, uniforms: string[], attributes: string[]): Program {
    const { gl } = this;
    const program = gl.createProgram();
    if (!program) throw new Error('OpenGL : programme refusé');
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('OpenGL : shader refusé');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`OpenGL : ${gl.getShaderInfoLog(shader)}`);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`OpenGL : ${gl.getProgramInfoLog(program)}`);
    return {
      program,
      uniforms: Object.fromEntries(uniforms.map((name) => [name, gl.getUniformLocation(program, name)])),
      attributes: Object.fromEntries(attributes.map((name) => [name, gl.getAttribLocation(program, name)])),
    };
  }

  private createBuffer(data: Float32Array, usage: number = this.gl.STATIC_DRAW): WebGLBuffer {
    const { gl } = this;
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('OpenGL : mémoire refusée');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, usage);
    return buffer;
  }

  private createTexture(unit: number, filter: number, wrap: number): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** expo-gl lit directement le fichier local d'un Asset, toujours en RGBA. */
  private uploadImage(asset: Asset): void {
    const { gl } = this;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, asset as unknown as TexImageSource);
  }

  private bind(program: Program, name: string, buffer: WebGLBuffer, size: number): void {
    const { gl } = this;
    const location = program.attributes[name] ?? -1;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  }

  private release(program: Program): void {
    for (const location of Object.values(program.attributes)) this.gl.disableVertexAttribArray(location);
  }

  /** Un carré centré en (x, y), en pixels, tourné de `roll` : le vaisseau ou son faisceau. */
  private drawSquare(target: Program, f: EarthFrame, x: number, y: number, half: number, roll: number): void {
    const { gl } = this;
    const u = target.uniforms;
    this.bind(target, 'a', this.quad, 2);
    gl.uniform2f(u.res!, f.width * f.density, f.height * f.density);
    gl.uniform2f(u.at!, x, y);
    gl.uniform2f(u.spin!, Math.cos(roll), Math.sin(roll));
    gl.uniform1f(u.size!, half);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.release(target);
  }

  private drawShip(f: EarthFrame, cx: number, cy: number, radius: number): void {
    const { gl } = this;
    const s = f.ship;
    gl.useProgram(this.ship.program);
    gl.uniform1i(this.ship.uniforms.atlas!, 3);
    gl.uniform1f(this.ship.uniforms.pose!, Math.max(0, Math.min(SHIP_LAST_POSE, (s.pitch / SHIP_MAX_PITCH) * SHIP_LAST_POSE)));
    this.drawSquare(this.ship, f, cx + s.x * radius, cy + s.y * radius, (s.size * SHIP_IMAGE * radius) / 2, s.roll);
  }

  /** La lumière part du ventre du vaisseau et descend jusqu'au point éclairé. */
  private drawRay(f: EarthFrame, cx: number, cy: number, radius: number): void {
    const { gl } = this;
    const s = f.ship;
    const u = this.ray.uniforms;
    const belly = s.size * 0.1 * Math.cos(s.pitch * RAD);
    gl.useProgram(this.ray.program);
    gl.uniform2f(u.from!, s.x + Math.sin(s.roll) * belly, s.y - Math.cos(s.roll) * belly);
    gl.uniform2f(u.to!, s.targetX, s.targetY);
    gl.uniform1f(u.span!, RAY_SPAN);
    gl.uniform1f(u.ray!, s.light);
    gl.uniform1f(u.time!, f.time);
    this.drawSquare(this.ray, f, cx, cy, RAY_SPAN * radius, 0);
  }

  draw(f: EarthFrame): void {
    const { gl } = this;
    const k = f.density;
    const width = f.width * k;
    const height = f.height * k;
    gl.viewport(0, 0, Math.round(width), Math.round(height));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const lon = f.longitude * RAD;
    const lat = f.latitude * RAD;
    const [sinLon, cosLon, sinLat, cosLat] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)];
    const view = [-sinLon, cosLon, 0, -sinLat * cosLon, -sinLat * sinLon, cosLat, cosLat * cosLon, cosLat * sinLon, sinLat];
    const map = [f.map.x * k, height - (f.map.y + f.map.height) * k, f.map.width * k, f.map.height * k] as const;
    const cx = f.globe.x * k;
    const cy = height - f.globe.y * k;
    const radius = f.globe.radius * k;
    const south = MAP_LATITUDES.south * RAD;
    const north = MAP_LATITUDES.north * RAD;

    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ZONE_SLOTS, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.zones as Uint8Array<ArrayBuffer>);

    if (f.ship.behind) this.drawShip(f, cx, cy, radius);

    // La Terre, puis la petite carte (même programme).
    const e = this.earth.uniforms;
    gl.useProgram(this.earth.program);
    this.bind(this.earth, 'a', this.quad, 2);
    gl.uniform2f(e.res!, width, height);
    gl.uniform1i(e.zones!, 0);
    gl.uniform1i(e.surface!, 1);
    gl.uniform1i(e.lut!, 2);
    gl.uniformMatrix3fv(e.view!, false, view);
    gl.uniform2f(e.latRange!, south, north);
    gl.uniform1f(e.line!, f.line * RAD);
    gl.uniform1f(e.lineOn!, f.lineOpacity);
    gl.uniform1f(e.time!, f.time);
    gl.uniform1f(e.warm!, f.warmth);
    gl.uniform1f(e.zoom!, HALO);
    const { longitude: hitLon, latitude: hitLat } = f.ship;
    gl.uniform3f(e.hit!, Math.cos(hitLat) * Math.cos(hitLon), Math.cos(hitLat) * Math.sin(hitLon), Math.sin(hitLat));
    gl.uniform1f(e.ray!, f.ship.light);
    gl.uniform1f(e.isMap!, 0);
    gl.uniform1f(e.px!, 1 / radius);
    gl.uniform4f(e.rect!, cx - radius * HALO, cy - radius * HALO, 2 * radius * HALO, 2 * radius * HALO);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.uniform1f(e.isMap!, 1);
    gl.uniform1f(e.px!, (2 * Math.PI) / map[2]);
    gl.uniform4f(e.rect!, ...map);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.release(this.earth);

    const place = ({ program, uniforms: u }: Program) => {
      gl.useProgram(program);
      gl.uniform2f(u.res!, width, height);
      gl.uniformMatrix3fv(u.view!, false, view);
      gl.uniform2f(u.center!, cx, cy);
      gl.uniform1f(u.radius!, radius);
      gl.uniform4f(u.mapRect!, ...map);
      gl.uniform2f(u.latRange!, south, north);
      gl.uniform1f(u.dpr!, k);
      gl.uniform1f(u.crowd!, f.ripple);
      gl.uniform1f(u.isMap!, 0);
    };

    // Rayons de lumière des villes en contact (globe seulement).
    const perBeam = this.beamLevels.length / Math.max(1, this.count);
    for (let i = 0; i < this.count; i++) this.beamLevels.fill(f.cities[i] ?? 0, i * perBeam, (i + 1) * perBeam);
    place(this.beam);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.beamLevelsBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.beamLevels as Float32Array<ArrayBuffer>);
    this.bind(this.beam, 'beam', this.beamPositions, 4);
    this.bind(this.beam, 'state', this.beamLevelsBuffer, 1);
    gl.drawArrays(gl.TRIANGLES, 0, this.beamLevels.length);
    this.release(this.beam);

    // Points et ondes des villes, à la taille du globe puis de la carte.
    const c = this.city.uniforms;
    place(this.city);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cityLevels);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.cities as Float32Array<ArrayBuffer>);
    this.bind(this.city, 'city', this.cityPositions, 3);
    this.bind(this.city, 'state', this.cityLevels, 1);
    gl.uniform1f(c.time!, f.time);
    gl.uniform1f(c.scale!, fit(f.globe.radius, 165));
    gl.drawArrays(gl.POINTS, 0, this.count);
    gl.uniform1f(c.scale!, fit(f.map.width, 360));
    gl.uniform1f(c.isMap!, 1);
    gl.drawArrays(gl.POINTS, 0, this.count);
    this.release(this.city);

    if (f.ship.light > 0.01) this.drawRay(f, cx, cy, radius);
    if (!f.ship.behind) this.drawShip(f, cx, cy, radius);

    gl.flush();
    gl.endFrameEXP();
  }

  /** Attend que tout soit réellement dessiné : sinon, sur un appareil lent, les images s'accumulent en file d'attente. */
  waitUntilDrawn(): void {
    this.gl.finish();
    this.gl.getError();
  }
}
