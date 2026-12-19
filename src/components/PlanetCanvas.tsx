'use client';

import { useEffect, useRef } from 'react';
import { planets, type Planet } from '@/lib/planets';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uAngle;
uniform vec3 uSea, uLand, uHigh, uAtmo;
uniform float uCloud, uBand, uSeed;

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
  vec3 L = normalize(vec3(-0.28, 0.86, 0.42));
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

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Props = { id: string };

/**
 * 画面下からせり上がる惑星。id が変わると一度沈み、色を替えて上がり直す。
 */
export default function PlanetCanvas({ id }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const targetRef = useRef(id);
    targetRef.current = id;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
        if (!gl) {
            canvas.dataset.fallback = 'true';
            return;
        }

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
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            canvas.dataset.fallback = 'true';
            return;
        }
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
            center: u('uCenter'), radius: u('uRadius'), angle: u('uAngle'),
            sea: u('uSea'), land: u('uLand'), high: u('uHigh'), atmo: u('uAtmo'),
            cloud: u('uCloud'), band: u('uBand'), seed: u('uSeed'),
        };

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        let shown: Planet = planets[targetRef.current] ?? planets.home;
        let shownId = targetRef.current;
        let from: Planet = shown;
        let swapAt = 0; // 切り替えの開始時刻（0 なら切り替えていない）
        let angle = 0.6;
        let last = performance.now();
        let visible = true;
        let raf = 0;
        let w = 0, h = 0, dpr = 1;

        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const r = canvas.getBoundingClientRect();
            w = Math.max(1, Math.round(r.width * dpr));
            h = Math.max(1, Math.round(r.height * dpr));
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
        };

        const DURATION = 1100;

        const draw = (now: number) => {
            const dt = Math.min(now - last, 100);
            last = now;

            const target = targetRef.current;
            if (target !== shownId && swapAt === 0) {
                if (reduce.matches) {
                    shown = planets[target] ?? planets.home;
                    shownId = target;
                } else {
                    from = shown;
                    swapAt = now;
                }
            }

            let dip = 0;
            let p = shown;
            if (swapAt !== 0) {
                const t = Math.min((now - swapAt) / DURATION, 1);
                const e = easeInOut(t);
                dip = Math.sin(Math.PI * e);
                const next = planets[targetRef.current] ?? planets.home;
                p = e < 0.5 ? from : next;
                angle += dt * 0.0012 * Math.sin(Math.PI * t);
                if (t >= 1) {
                    shown = next;
                    shownId = targetRef.current;
                    swapAt = 0;
                    p = shown;
                }
            }
            if (!reduce.matches) angle += dt * 0.000035;

            // 球は幅より大きく、上の弧だけを見せる
            const cssW = w / dpr, cssH = h / dpr;
            const radius = Math.max(cssW * 0.78, cssH * 0.84);
            const top = cssH * 0.6 + dip * cssH * 0.5; // キャンバス上端から惑星の頂点まで
            gl.uniform2f(U.center, w / 2, h - (top + radius) * dpr);
            gl.uniform1f(U.radius, radius * dpr);
            gl.uniform1f(U.angle, angle);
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

        const loop = (now: number) => {
            raf = 0;
            if (!visible || document.hidden) return;
            draw(now);
            // 動きを減らす設定では、切り替え待ちのときだけ描き直す
            if (!reduce.matches || targetRef.current !== shownId || swapAt !== 0) {
                raf = requestAnimationFrame(loop);
            }
        };
        const kick = () => {
            if (raf === 0) {
                last = performance.now();
                raf = requestAnimationFrame(loop);
            }
        };

        resize();
        kick();

        const ro = new ResizeObserver(() => { resize(); draw(performance.now()); kick(); });
        ro.observe(canvas);
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
        io.observe(canvas);
        const onVis = () => kick();
        document.addEventListener('visibilitychange', onVis);
        canvas.addEventListener('planet:kick', kick);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', onVis);
            canvas.removeEventListener('planet:kick', kick);
        };
    }, []);

    // 動きを減らす設定で止まっているときも、切り替えで 1 枚描き直す
    useEffect(() => {
        canvasRef.current?.dispatchEvent(new Event('planet:kick'));
    }, [id]);

    return <canvas ref={canvasRef} className="planet" aria-hidden="true" />;
}
