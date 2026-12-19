import type { Planet } from './planets';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uAngle;
uniform vec3 uSea, uLand, uHigh, uAtmo;
uniform float uCloud, uBand, uSeed;
uniform vec3 uLight;

float hash(vec3 p){
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                 mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                 mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){
  float a = 0.5; float s = 0.0;
  for(int i = 0; i < 6; i++){ s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return s;
}

void main(){
  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;
  float d = length(p);
  vec3 L = normalize(uLight);
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if(d < 1.0){
    vec3 n = vec3(p, sqrt(1.0 - d * d));
    // 自転（少し傾けた軸まわり）
    float ca = cos(uAngle), sa = sin(uAngle);
    vec3 q = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);
    q = vec3(q.x * 0.94 - q.y * 0.34, q.x * 0.34 + q.y * 0.94, q.z);

    float h = fbm(q * 3.3 + uSeed);
    float hb = fbm(vec3(q.x * 0.6, q.y * 7.0 + fbm(q * 2.6 + uSeed) * 1.3, uSeed));
    h = mix(h, hb, uBand);

    float land = smoothstep(0.5, 0.56, h);
    land = mix(land, smoothstep(0.36, 0.66, h), uBand);
    vec3 base = mix(uSea, uLand, land);
    base = mix(base, uHigh, smoothstep(0.6, 0.78, h) * land);

    float c = smoothstep(0.5, 0.72, fbm(q * 5.2 + vec3(uAngle * 0.35, 3.1, uSeed)));
    base = mix(base, vec3(1.0), c * uCloud);

    float diff = clamp(dot(n, L), 0.0, 1.0);
    col = base * (0.03 + 1.08 * pow(diff, 1.15));

    // 大気：縁に向かって光を足す
    float fres = pow(1.0 - n.z, 2.6);
    col += uAtmo * fres * (0.18 + 1.5 * diff);
    alpha = smoothstep(1.0, 1.0 - 2.0 / uRadius, d);
  }

  // 外側のにじみ
  float out_ = max(d - 1.0, 0.0);
  float lit = clamp(dot(normalize(vec3(p, 0.25)), L) * 0.9 + 0.35, 0.0, 1.0);
  float glow = (exp(-out_ * 30.0) * 0.7 + exp(-out_ * 8.0) * 0.22) * lit;
  float ga = glow * (1.0 - alpha);
  col = col * alpha + uAtmo * ga;
  alpha = alpha + ga;

  gl_FragColor = vec4(col, alpha);
}`;


export type PlanetFrame = {
    /** 球の中心（キャンバスの左下が原点、実ピクセル） */
    centerX: number;
    centerY: number;
    radius: number;
    angle: number;
    light: [number, number, number];
    planet: Planet;
};

/** キャンバスに惑星を描く関数を返す。WebGL が使えなければ null */
export function createPlanetRenderer(canvas: HTMLCanvasElement): ((f: PlanetFrame) => void) | null {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) return null;

    const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
        center: u('uCenter'), radius: u('uRadius'), angle: u('uAngle'), light: u('uLight'),
        sea: u('uSea'), land: u('uLand'), high: u('uHigh'), atmo: u('uAtmo'),
        cloud: u('uCloud'), band: u('uBand'), seed: u('uSeed'),
    };

    return (f) => {
        const p = f.planet;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.center, f.centerX, f.centerY);
        gl.uniform1f(U.radius, f.radius);
        gl.uniform1f(U.angle, f.angle);
        gl.uniform3fv(U.light, f.light);
        gl.uniform3fv(U.sea, p.sea);
        gl.uniform3fv(U.land, p.land);
        gl.uniform3fv(U.high, p.high);
        gl.uniform3fv(U.atmo, p.atmo);
        gl.uniform1f(U.cloud, p.cloud);
        gl.uniform1f(U.band, p.band);
        gl.uniform1f(U.seed, p.seed);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
}
