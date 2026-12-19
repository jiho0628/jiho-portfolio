'use client';

import { useEffect, useRef } from 'react';
import { planets, type Planet } from '@/lib/planets';
import { createPlanetRenderer } from '@/lib/planetShader';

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
        const render = createPlanetRenderer(canvas);
        if (!render) {
            canvas.dataset.fallback = 'true';
            return;
        }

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
            render({
                centerX: w / 2,
                centerY: h - (top + radius) * dpr,
                radius: radius * dpr,
                angle,
                light: [-0.28, 0.86, 0.42],
                planet: p,
            });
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
