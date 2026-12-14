export const EDGE_VERT = `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

export const EDGE_FRAG = `
uniform vec3 uColor;
uniform float uTime;
uniform float uFire;
uniform float uWarn;
uniform float uLen;
uniform float uDark;
varying vec2 vUv;
void main(){
  float s = vUv.x * uLen;
  float flow = 0.5 + 0.5 * smoothstep(0.0, 1.0, fract(s * 0.5 - uTime * 0.7));
  float dash = step(0.5, fract(s * 1.3 - uTime * 1.1));
  vec3 c = mix(uColor, vec3(1.0, 0.32, 0.2), uWarn * 0.6);
  float a = uFire > 0.5 ? (0.12 + 0.8 * dash) : (0.5 + 0.35 * flow);
  float k = uDark > 0.5 ? (0.8 + 0.5 * flow) : (0.65 + 0.2 * flow);
  gl_FragColor = vec4(c * k, a);
}`
