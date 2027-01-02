"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { approach, createLoop, type Loop } from "./loop";
import { aim, FOCAL, pin, type Label } from "./view";

const DROPS = 8;
const SOURCES = 6;
const LIGHTS = 7;

/** Letak di permukaan air: x ke kanan, z menjauh dari pengamat. */
export type Spot = [x: number, z: number];

export interface Pool {
  /** Tinggi kamera, sudut menunduk (derajat), dan titik air di tengah layar. */
  height: number;
  pitch: number;
  center: Spot;
  /** 0 = malam, 1 = fajar. */
  dawn: number;
  /** Sumber gelombang tetap beserta kuatnya. */
  sources: [x: number, z: number, strength: number][];
  /** Titik suara; tidak terlihat bila dikirim tanpa nama. */
  voice: Spot;
  visible: boolean;
  /** Suara lain yang tampak sebagai cahaya kecil. */
  lights: [x: number, z: number, strength: number][];
  /** Titik cahaya diredupkan di belakang teks: di kiri atau di atas layar. */
  quiet?: "left" | "top";
  /** Batas bawah teks pada peredupan `top`; 0 = tengah layar, -0,5 = tepi bawah. */
  below?: number;
  /** Sidik jari dari titik cahaya: letak, setengah tinggi (satuan tinggi layar), dan apakah sudah luruh menjadi air biasa. */
  print?: { at: [x: number, y: number]; scale: number; melted: boolean };
  /** Perjalanan satu suara dari titik asal ke tujuannya, berulang. */
  courier?: [from: Spot, to: Spot];
}

/** Bentuk gelombang yang sama dipakai oleh air dan oleh titik cahaya di atasnya. */
const waves = /* glsl */ `
#define DROPS ${DROPS}
#define SOURCES ${SOURCES}
#define LIGHTS ${LIGHTS}
uniform float time;
uniform vec3 sources[SOURCES];
uniform vec4 drops[DROPS];
const float K = 3.7;
/** Arus pelan membelokkan lingkaran, sehingga riaknya tidak pernah bulat sempurna. */
vec2 current(vec2 p) {
  return 0.17 * vec2(
    sin(p.y * 0.62 + time * 0.21) + 0.6 * sin(p.x * 0.41 - time * 0.16 + 2.0),
    sin(p.x * 0.55 - time * 0.18 + 1.0) + 0.6 * sin(p.y * 0.47 + time * 0.13)
  );
}
/** Alun di seluruh permukaan. Seperti di air sungguhan, gelombang panjang berjalan lebih cepat daripada yang pendek. */
vec3 swell(vec2 p, vec2 way, float k, float high) {
  float phase = k * dot(way, p) - 0.78 * sqrt(k) * time;
  return vec3(way * k * cos(phase), sin(phase)) * high;
}
// xy = kemiringan, z = tinggi permukaan.
vec3 surface(vec2 p) {
  vec2 bend = current(p);
  vec3 total = swell(p + bend, vec2(0.80, 0.60), 0.83, 0.016) + swell(p - bend, vec2(-0.47, 0.88), 1.37, 0.012)
    + swell(p + bend * 2.0, vec2(0.96, -0.28), 2.90, 0.0055) + swell(p, vec2(0.17, 0.98), 4.60, 0.0032);
  for (int i = 0; i < SOURCES; i++) {
    if (sources[i].z < 0.002) continue;
    vec2 d = p - sources[i].xy;
    float r = length(d) + 0.001;
    d += bend * smoothstep(0.4, 4.5, r);
    r = length(d) + 0.001;
    // Tiap lingkaran membawa kuat suara saat ia dilepas, jadi tinggi dan jaraknya tidak seragam.
    float born = time - r * K / 1.5 + float(i) * 7.0;
    float strength = 0.98 + 0.28 * sin(born * 0.47) + 0.20 * sin(born * 0.83 + 1.7);
    strength *= 0.86 + 0.14 * sin(d.x / r * 2.6 + d.y / r * 1.9 + r * 0.45 + time * 0.10);
    float envelope = sources[i].z * strength * smoothstep(0.05, 1.2, r) * exp(-r * 0.088);
    float phase = K * r - time * 1.5 + 0.55 * sin(born * 0.31);
    // Puncak tipis dengan lembah landai, seperti riak di air tenang.
    float crest = exp(1.8 * (sin(phase) - 1.0));
    total += vec3(d / r * envelope * cos(phase) * crest * 1.8, envelope * crest);
    // Riak pendek menumpang di atasnya dan lebih cepat hilang.
    float small = 8.6 * r - time * 2.29;
    total += vec3(d / r * cos(small) * 0.55, sin(small) * 0.10) * envelope * exp(-r * 0.22);
  }
  for (int i = 0; i < DROPS; i++) {
    float age = time - drops[i].z;
    if (age < 0.0 || age > 10.0) continue;
    vec2 d = p - drops[i].xy;
    float r = length(d) + 0.001;
    float x = r - age * 1.7;
    float envelope = drops[i].w * exp(-x * x * 1.3) * exp(-age * 0.32) * smoothstep(0.0, 0.35, r);
    total += vec3(d / r * envelope * cos(4.6 * x + 1.57), envelope * max(0.0, sin(4.6 * x + 1.57)) * 0.8);
  }
  return total;
}`;

const fragment = /* glsl */ `
precision highp float;
${waves}
uniform vec2 size;
uniform float focal, voiceSize, dawn;
uniform vec3 eye, voice;
uniform vec2 tilt;
uniform vec3 lights[LIGHTS];

const vec3 AMBER = vec3(1.0, 0.660, 0.200);
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

vec3 sky(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  float ahead = 0.55 + 0.45 * exp(-d.x * d.x * 5.0);
  vec3 dark = mix(vec3(0.060, 0.215, 0.275) * ahead, vec3(0.016, 0.062, 0.112), smoothstep(0.0, 0.17, up));
  dark = mix(dark, vec3(0.010, 0.028, 0.062), smoothstep(0.12, 0.6, up));
  vec3 morning = mix(vec3(0.960, 0.580, 0.380) * (0.62 + 0.38 * ahead), vec3(0.470, 0.290, 0.390), smoothstep(0.0, 0.070, up));
  morning = mix(morning, vec3(0.175, 0.225, 0.370), smoothstep(0.06, 0.21, up));
  morning = mix(morning, vec3(0.055, 0.105, 0.215), smoothstep(0.18, 0.55, up));
  // Di antara malam dan fajar langitnya ungu, bukan cokelat.
  vec3 color = mix(dark, morning, dawn) + vec3(0.035, 0.0, 0.075) * dawn * (1.0 - dawn) * 4.0 * exp(-up * 5.0);
  // Tirai cahaya yang sangat tipis, agar langitnya tidak kosong.
  float veil = noise(vec2(d.x * 2.2 + time * 0.012, up * 5.0)) * noise(vec2(d.x * 5.0 - time * 0.02, up * 1.6 + 4.0));
  color += mix(vec3(0.040, 0.165, 0.160), vec3(0.24, 0.13, 0.10), dawn) * smoothstep(0.16, 0.62, veil) * smoothstep(0.02, 0.12, up) * smoothstep(0.55, 0.15, up);
  return color;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * size) / size.y;
  vec3 view = normalize(vec3(uv.x, uv.y, focal));
  // tilt = (sin, cos) sudut menunduk.
  vec3 ray = vec3(view.x, view.y * tilt.y - view.z * tilt.x, view.y * tilt.x + view.z * tilt.y);
  vec3 lamp = vec3(voice.x, voiceSize * 1.6, voice.y);
  vec3 color = sky(vec3(ray.x, max(ray.y, 0.0), ray.z));
  if (ray.y > 0.0) {
    vec2 sown = ray.xy / max(0.2, ray.z) * 30.0, cell = floor(sown);
    float star = length(fract(sown) - 0.2 - 0.6 * vec2(hash(cell), hash(cell + 7.0)));
    color += vec3(0.80, 0.92, 1.0) * smoothstep(0.036, 0.006, star) * step(0.45, hash(cell + 3.0)) * smoothstep(0.03, 0.16, ray.y) * (0.15 + 0.6 * hash(cell + 5.0)) * (1.0 - dawn * 0.85);
  }

  if (ray.y < -0.0005) {
    float far = -eye.y / ray.y;
    vec3 hit = eye + ray * far;
    float footprint = far / (size.y * focal) / max(0.05, -ray.y);
    vec2 g = surface(hit.xz).xy * exp(-pow(footprint * 2.2, 2.0));
    g += 0.026 * exp(-footprint * 7.0) * (vec2(noise(hit.xz * vec2(0.9, 1.9) + time * 0.22), noise(hit.xz * vec2(1.1, 2.3) - time * 0.19 + 9.0)) - 0.5);
    vec3 normal = normalize(vec3(-g.x, 1.0, -g.y));
    float facing = max(0.0, dot(-ray, normal));
    float fresnel = 0.10 + 0.90 * pow(1.0 - facing, 3.2);
    vec3 bounce = reflect(ray, normal);
    bounce.y = abs(bounce.y);
    vec3 deep = mix(vec3(0.012, 0.066, 0.100), vec3(0.055, 0.110, 0.200), dawn);
    vec3 water = mix(deep, sky(bounce), fresnel);
    // Sisi gelombang yang menghadap cakrawala menangkap cahayanya.
    water += max(0.0, dot(g, normalize(vec2(0.25, -1.0)))) * mix(vec3(0.20, 0.52, 0.58), vec3(0.85, 0.50, 0.36), dawn) * 0.85;
    vec3 toLamp = lamp - hit;
    float along = max(0.0, dot(toLamp, bounce));
    float miss = length(toLamp - bounce * along);
    water += AMBER * voice.z * (0.95 * exp(-miss * miss / (voiceSize * voiceSize) * 0.42) * exp(-length(toLamp) * 0.20) + 0.34 * exp(-dot(toLamp.xz, toLamp.xz) * 0.34));
    for (int i = 0; i < LIGHTS; i++) {
      if (lights[i].z < 0.01) continue;
      vec2 off = hit.xz - lights[i].xy;
      // Pantulan memanjang ke arah pengamat, dengan inti terang di pangkalnya.
      vec2 near = normalize(eye.xz - lights[i].xy);
      float along = dot(off, near), across = dot(off, vec2(near.y, -near.x)) + g.x * 0.55;
      float reach = far * 0.010;
      water += AMBER * lights[i].z * (0.42 * exp(-across * across / (reach * reach * 0.5) - along * along * (along > 0.0 ? 0.55 : 40.0)) + 0.13 * exp(-dot(off, off) * 1.1));
      water += vec3(1.0, 0.86, 0.60) * lights[i].z * exp(-dot(off, off) / (reach * reach)) * 0.9;
    }
    color = mix(water, sky(vec3(ray.x, 0.0, ray.z)), 1.0 - exp(-pow(far * 0.017, 2.0)));
  }

  // Titik suara: cahaya kecil yang menyentuh air.
  vec3 toLamp = lamp - eye;
  float along = dot(toLamp, ray);
  float miss = length(toLamp - ray * along) / voiceSize;
  color += AMBER * voice.z * (0.60 * exp(-miss * miss * 0.10) + 0.10 * exp(-miss * 0.16));
  color = mix(color, vec3(1.0, 0.95, 0.80), voice.z * smoothstep(1.15, 0.55, miss));
  // Butiran halus mencegah garis gradasi.
  color += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 110.0;
  gl_FragColor = vec4(color, 1.0);
}`;

/** Titik cahaya tersebar rata di layar, lalu diangkat oleh gelombang di bawahnya. */
const pointVertex = /* glsl */ `
precision highp float;
${waves}
uniform vec2 size;
uniform float focal, dawn;
uniform vec3 eye, voice;
uniform vec2 tilt;
uniform vec3 quiet;
uniform vec4 print;
uniform float melt;
varying float shine;
varying vec3 tint;
vec4 project(vec3 world) {
  vec3 rel = world - eye;
  float depth = rel.z * tilt.y - rel.y * tilt.x;
  return vec4(rel.x * focal * 2.0 * size.y / size.x, (rel.y * tilt.y + rel.z * tilt.x) * focal * 2.0, 0.0, depth);
}
float grain(vec2 p) { return sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 2.7 + sin(p.x * 1.9) + 1.0); }
/** Garis sidik jari: lengkung bertumpuk di atas, menurun di bawah. */
float finger(vec2 q) {
  float edge = length(q / vec2(0.76, 1.0));
  vec2 d = q - vec2(0.05, -0.08) + 0.07 * vec2(grain(q * 1.3), grain(q.yx * 1.6 + 4.0));
  d.x += 0.16 * d.y * d.y * (d.y < 0.0 ? 1.0 : 0.0);
  float r = length(vec2(d.x, d.y > 0.0 ? d.y * 0.80 : d.y * 0.10));
  float ridge = smoothstep(0.05, 0.75, sin(r * 62.0));
  float gap = smoothstep(-0.80, -0.55, sin(q.x * 13.0 + q.y * 9.0 + grain(q * 4.0) * 3.0));
  return ridge * gap * smoothstep(1.0, 0.86, edge);
}
void main() {
  vec2 uv = position.xy * vec2(size.x / size.y, 1.0);
  // Titiknya kembali ke air satu per satu selagi sidik jari memudar, supaya riak bab berikutnya tidak terpotong.
  if (print.w > 0.02 + 0.9 * fract(position.z * 23.1)) {
    vec2 q = (uv - print.xy) / print.z;
    float turn = smoothstep(0.0, 1.0, clamp(melt * 1.5 - (q.y + 1.0) * 0.25, 0.0, 1.0));
    if (abs(q.x) < 1.15 && abs(q.y) < 1.15 && turn < 0.995) {
      float glow = finger(q) * (1.0 - turn);
      vec2 stray = vec2(fract(position.z * 91.7), fract(position.z * 57.3)) - 0.5;
      vec2 spot = position.xy * 2.0 + (stray * 0.5 - vec2(0.0, 0.18)) * turn;
      gl_Position = vec4(spot + 0.0025 * sin(time * 0.8 + position.z * 60.0 + q.yx * 4.0), 0.0, 1.0);
      tint = mix(vec3(0.50, 0.90, 0.95), vec3(1.0, 0.76, 0.40), turn);
      shine = glow * print.w * (0.80 + 0.20 * sin(time * 1.1 + position.z * 40.0));
      gl_PointSize = size.y / 900.0 * 3.4;
      return;
    }
  }
  vec3 view = vec3(uv, focal);
  vec3 ray = vec3(view.x, view.y * tilt.y - view.z * tilt.x, view.y * tilt.x + view.z * tilt.y);
  shine = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  if (ray.y > -0.012) return;
  vec3 hit = eye + ray * (-eye.y / ray.y);
  vec3 wave = surface(hit.xz);
  float far = length(hit - eye);
  gl_Position = project(vec3(hit.x, wave.z * 1.55, hit.z));
  float crest = smoothstep(0.012, 0.17, wave.z);
  float warm = 0.0;
  for (int i = 0; i < SOURCES; i++) warm += min(1.0, sources[i].z * 6.0) * exp(-length(hit.xz - sources[i].xy) * 0.42);
  tint = mix(mix(vec3(0.36, 0.80, 0.86), vec3(0.98, 0.80, 0.72), dawn), vec3(1.0, 0.76, 0.40), clamp(warm, 0.0, 1.0));
  tint = mix(tint, vec3(1.0, 0.97, 0.90), crest * 0.45);
  float twinkle = 0.75 + 0.25 * sin(time * 1.3 + position.z * 40.0);
  shine = (0.085 + 0.92 * crest) * twinkle * exp(-far * 0.026) * smoothstep(-0.012, -0.075, ray.y);
  shine *= 1.0 - 0.9 * quiet.x * smoothstep(0.10, -0.10, position.x);
  shine *= 1.0 - 0.9 * quiet.y * smoothstep(quiet.z, quiet.z + 0.15, position.y);
  gl_PointSize = size.y / 900.0 * (1.5 + 2.1 * crest);
}`;
const pointFragment = /* glsl */ `
precision highp float;
varying float shine;
varying vec3 tint;
void main() {
  float round = smoothstep(0.5, 0.18, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(tint * shine * round, 1.0);
}`;

interface WaterProps {
  pool: Pool;
  /** Bab yang sedang tampil; setiap bab baru dibuka dengan satu lingkaran dari titik suaranya. */
  step?: number;
  /** Setiap perubahan `count` menjatuhkan satu tetes pada titik `at`. */
  drop: { count: number; at: Spot; strength: number };
  labels: Label[];
  /** Adegan mulai tergambar (`true`) atau gagal digambar (`false`). */
  onUsable(usable: boolean): void;
}

export default function Water(props: WaterProps) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const api = useRef<{ redraw(): void; drop(at: Spot, strength: number): void }>(null);

  useEffect(() => {
    const root = container.current!;
    const uniforms = {
      size: { value: new THREE.Vector2(1, 1) },
      time: { value: 0 },
      focal: { value: FOCAL },
      voiceSize: { value: 0.1 },
      dawn: { value: 0 },
      quiet: { value: new THREE.Vector3(0, 0, 0.02) },
      print: { value: new THREE.Vector4(0, 0, 0.3, 0) },
      melt: { value: 0 },
      eye: { value: new THREE.Vector3(0, 5, 0) },
      tilt: { value: new THREE.Vector2(0, 1) },
      sources: { value: Array.from({ length: SOURCES }, () => new THREE.Vector3()) },
      lights: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3()) },
      drops: { value: Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, -99, 0)) },
      voice: { value: new THREE.Vector3() },
    };
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms,
        fragmentShader: fragment,
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
        depthTest: false,
        depthWrite: false,
      }),
    );
    const points = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: pointVertex,
        fragmentShader: pointFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    quad.frustumCulled = points.frustumCulled = false;
    points.renderOrder = 1;
    scene.add(quad, points);
    /** Kisi berselang-seling dalam satuan layar; jaraknya tetap di semua ukuran. */
    const sow = (width: number, height: number) => {
      const gap = 5.5;
      const columns = Math.ceil(width / gap);
      const rows = Math.ceil((height * 1.1) / gap);
      const place = new Float32Array(columns * rows * 3);
      for (let index = 0; index < columns * rows; index++) {
        const row = Math.floor(index / columns);
        place.set([((index % columns) + (row % 2) * 0.5) / columns - 0.5, (row / rows) * 1.1 - 0.6, Math.abs(Math.sin(index * 91.7) * 43758.5) % 1], index * 3);
      }
      points.geometry.setAttribute("position", new THREE.BufferAttribute(place, 3));
    };

    const now = { height: 0, pitch: 0, x: 0, z: 0, voice: 0, dawn: 0, lap: -1, placed: false };
    let next = 0;
    const fall = (at: Spot, strength: number) => uniforms.drops.value[next++ % DROPS].set(at[0], at[1], uniforms.time.value, strength);
    let loop: Loop;
    try {
      loop = createLoop(
        root,
        (time, delta) => {
          const { pool, labels } = latest.current;
          const clock = loop.still ? 40 : time;
          const step = now.placed ? delta : 60;
          now.placed = true;
          now.height = approach(now.height, pool.height, 1.3, step);
          now.pitch = approach(now.pitch, pool.pitch, 1.3, step);
          now.x = approach(now.x, pool.center[0], 1.3, step);
          now.z = approach(now.z, pool.center[1], 1.3, step);
          now.voice = approach(now.voice, pool.visible ? 1 : 0, 2.2, step);
          now.dawn = approach(now.dawn, pool.dawn, 0.9, step);
          const { clientWidth, clientHeight } = root;
          const view = aim(now.height, now.pitch, now.x, now.z, clientWidth / clientHeight);
          uniforms.time.value = clock;
          uniforms.dawn.value = now.dawn;
          const { quiet } = uniforms;
          quiet.value.set(
            approach(quiet.value.x, pool.quiet === "left" ? 1 : 0, 1.6, step),
            approach(quiet.value.y, pool.quiet === "top" ? 1 : 0, 1.6, step),
            approach(quiet.value.z, pool.below ?? 0.02, 1.6, step),
          );
          const { print, melt } = uniforms;
          if (pool.print) print.value.set(...pool.print.at, pool.print.scale, print.value.w);
          print.value.w = approach(print.value.w, pool.print ? 1 : 0, 2.4, step);
          melt.value = approach(melt.value, pool.print?.melted ? 1 : 0, 1.6, step);
          uniforms.eye.value.set(...view.eye);
          uniforms.tilt.value.set(...view.tilt);
          uniforms.voice.value.set(...pool.voice, now.voice);
          for (const [slots, goals] of [
            [uniforms.sources.value, pool.sources],
            [uniforms.lights.value, pool.lights],
          ] as const)
            slots.forEach((slot, index) => {
              // Slot cahaya terakhir milik suara yang sedang berjalan.
              if (slots === uniforms.lights.value && index === LIGHTS - 1) return;
              const goal = goals[index];
              if (goal && slot.z < 0.004) slot.set(goal[0], goal[1], slot.z);
              const same = goal && Math.hypot(slot.x - goal[0], slot.y - goal[1]) < 0.01;
              slot.z = approach(slot.z, same ? goal[2] : 0, 1.6, step);
              if (goal && loop.still) slot.set(goal[0], goal[1], goal[2]);
            });
          const courier = uniforms.lights.value[LIGHTS - 1];
          if (pool.courier) {
            const [from, to] = pool.courier;
            const lap = loop.still ? 0.27 : clock / 5.2;
            const way = Math.min(1, (lap % 1) / 0.5);
            const eased = way * way * (3 - 2 * way);
            courier.set(from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased, 1.1 * Math.min(1, way * 8) * (way < 1 ? 1 : 0));
            if (way === 1 && now.lap !== Math.floor(lap)) {
              now.lap = Math.floor(lap);
              fall(to, 0.3);
            }
          } else courier.z = approach(courier.z, 0, 3, step);
          loop.renderer.render(scene, camera);
          pin(labels, view, clientWidth, clientHeight);
        },
        (width, height) => {
          sow(width, height);
          loop.renderer.getDrawingBufferSize(uniforms.size.value);
        },
        { pixelRatio: 1.5, antialias: false, onUsable: (usable) => latest.current.onUsable(usable) },
      );
    } catch {
      latest.current.onUsable(false);
      return; // Konteks WebGL gagal dibuat; gambar diam tetap tampak.
    }
    api.current = {
      redraw: loop.redraw,
      drop: (at, strength) => {
        if (!loop.still) fall(at, strength);
      },
    };
    return () => {
      loop.dispose();
      for (const { geometry, material } of [quad, points]) {
        geometry.dispose();
        material.dispose();
      }
    };
  }, []);

  const { drop, pool, step } = props;
  useEffect(() => {
    latest.current = props;
  });
  useEffect(() => api.current?.redraw(), [pool]);
  useEffect(() => {
    if (step) api.current?.drop(latest.current.pool.voice, 0.3);
  }, [step]);
  useEffect(() => {
    if (drop.count) api.current?.drop(drop.at, drop.strength);
  }, [drop]);

  return <div ref={container} className="absolute inset-0" />;
}
