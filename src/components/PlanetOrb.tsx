'use client';

import { useEffect, useRef } from 'react';
import { planets } from '@/lib/planets';
import { createPlanetRenderer } from '@/lib/planetShader';

// 球はキャンバスの中央に置き、まわりに光がにじむ余白を残す
const RADIUS_RATIO = 0.36;

/** 作品ごとの球体。ファーストビューの惑星と同じ描き方で、ゆっくり自転する */
export default function PlanetOrb({ id }: { id: string }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const render = createPlanetRenderer(canvas);
        if (!render) {
            canvas.dataset.fallback = 'true';
            return;
        }

        const planet = planets[id] ?? planets.home;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        let angle = planet.seed;
        let last = performance.now();
        let visible = false;
        let raf = 0;

        const draw = () => {
            render({
                centerX: canvas.width / 2,
                centerY: canvas.height / 2,
                radius: canvas.width * RADIUS_RATIO,
                angle,
                light: [-0.55, 0.5, 0.67],
                planet,
            });
        };

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const size = Math.max(1, Math.round(canvas.getBoundingClientRect().width * dpr));
            if (canvas.width !== size) {
                canvas.width = size;
                canvas.height = size;
            }
            draw();
        };

        const loop = (now: number) => {
            raf = 0;
            if (!visible || document.hidden || reduce.matches) return;
            angle += Math.min(now - last, 100) * 0.00009;
            last = now;
            draw();
            raf = requestAnimationFrame(loop);
        };
        const kick = () => {
            if (raf === 0) {
                last = performance.now();
                raf = requestAnimationFrame(loop);
            }
        };

        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible) kick();
        }, { rootMargin: '80px' });
        io.observe(canvas);
        document.addEventListener('visibilitychange', kick);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', kick);
        };
    }, [id]);

    return <canvas ref={ref} className="work-orb" aria-hidden="true" />;
}
