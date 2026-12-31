// What the idle screens show: waves, static, rings, a heartbeat. Drawn by the graphics card, so they can all move
// at once without sending a new picture every frame. Nothing here is meant to be read.
import * as THREE from 'three'

export const WAVES = 0
export const STATIC = 1
export const RINGS = 2
export const HEART = 3
export const THREAD = 4 // one thin wave on the dark certificate screen

const time = { value: 3 } // shared by every screen
export const setSignalTime = (t) => { time.value = t % 900 }

// w and h: how many pixels the picture would have had, lines are measured in them
export function signal(kind, w = 640, h = 496, tint = '#fff', seed = 0) {
  const color = new THREE.Color(tint)
  const mat = new THREE.ShaderMaterial({
    uniforms: { time, kind: { value: kind }, size: { value: new THREE.Vector2(w, h) }, tint: { value: color }, seed: { value: seed } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      precision highp float;
      uniform float time, seed; uniform int kind; uniform vec2 size; uniform vec3 tint; varying vec2 vUv;
      const vec3 LIGHT = vec3(.718, .608, .961), DIM = vec3(.353, .231, .69);
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      // how much of this pixel a line covers; d is the distance to its middle
      float ink(float d, float wide){ float s = max(fwidth(d), .001); return 1. - smoothstep(wide * .5 - s, wide * .5 + s, abs(d)); }
      float curve(float x, float f, float a, float d, float speed){
        float swell = .82 + .18 * sin(time * .7 + d * 2. + seed);
        return size.y * a * swell * sin(x * f + d - time * speed) * sin(x * 3.14159);
      }
      float wave(vec2 p, float f, float a, float d, float speed){
        float x = p.x / size.x, e = .004;
        float y = curve(x, f, a, d, speed), slope = (curve(x + e, f, a, d, speed) - y) / (e * size.x);
        return (p.y - y) / sqrt(1. + slope * slope);
      }
      float part(vec2 p, vec2 a, vec2 b){ vec2 u = p - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0., 1.)); }
      float beat(vec2 p){
        vec2 k[8] = vec2[8](vec2(.3, .55), vec2(.34, .47), vec2(.38, .62), vec2(.44, .2), vec2(.51, .84), vec2(.56, .5), vec2(.6, .55), vec2(.76, .55));
        float d = min(part(p, vec2(-.1, .55) * size, k[0] * size), part(p, k[7] * size, vec2(.8, .46) * size));
        for (int i = 0; i < 7; i++) d = min(d, part(p, k[i] * size, k[i + 1] * size));
        d = min(d, part(p, vec2(.8, .46) * size, vec2(.84, .55) * size));
        return min(d, part(p, vec2(.84, .55) * size, vec2(1.1, .55) * size));
      }
      void main(){
        vec2 p = vUv * size, mid = p - size * .5;
        vec3 c = mix(vec3(.239, .125, .533), vec3(.09, .039, .208), clamp((length(mid) - 40.) / (size.x * .62 - 40.), 0., 1.));
        if (kind == ${WAVES}) {
          c = mix(c, LIGHT, ink(wave(mid + vec2(size.x * .5, 0.), 11., .3, seed, 1.5), 6.));
          c = mix(c, DIM, ink(wave(mid + vec2(size.x * .5, 0.), 18., .15, 2. + seed, -1.1), 6.));
        } else if (kind == ${STATIC}) {
          float v = pow(hash(floor(p / 7.) + floor(time * 14.) * vec2(17., 59.) + seed * 31.), 2.2);
          float band = fract(vUv.y + time * .23 + seed * .3); // a brighter stripe rolls down
          v *= .85 + .7 * smoothstep(.12, 0., abs(band - .5));
          c = vec3(.04, .02, .086) + v * vec3(.51, .41, .745);
        } else if (kind == ${RINGS}) {
          float r = length(mid / (size * .05)), n = r - time * .75;
          float d = (fract(n + .5) - .5) * size.x * .05;
          float s = fwidth(r) * size.x * .05; // not of d: that one jumps between two rings
          float on = (1. - smoothstep(2.5 - s, 2.5 + s, abs(d))) * smoothstep(9.6, 8.2, r) * smoothstep(.1, .7, r);
          c = mix(c, mix(LIGHT, DIM, smoothstep(1.4, 4.2, r)), on);
        } else if (kind == ${HEART}) {
          float behind = fract(time * .42 + seed - vUv.x * .8);
          c = mix(c, LIGHT, ink(beat(vec2(p.x, size.y - p.y)), 7.) * (.3 + .9 * exp(-behind * 2.6)));
          c += LIGHT * .5 * exp(-behind * 60.) * ink(p.y - size.y * .45, 16.);
        } else {
          float x = p.x, e = 1.;
          #define THREADED(x) (sin((x) / 28. - time * 1.7) * sin((x) / 120. - time * .35 + .6) * size.y * .4)
          float y = THREADED(x), slope = THREADED(x + e) - y;
          c = mix(vec3(.059, .027, .125), vec3(.478, .271, .878), ink((mid.y - y) / sqrt(1. + slope * slope), 4.));
        }
        gl_FragColor = vec4(pow(c, vec3(2.2)) * tint, 1.);
      }`,
  })
  mat.color = color // so it can be dimmed like any other screen
  return mat
}
