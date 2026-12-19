'use client';

import { useEffect, useRef } from 'react';

// 乱数は固定の種から作る（描き直しても同じ星空になる）
function rng(seed: number) {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}

/** ページ全体の後ろに敷く、動かない星空 */
export default function Starfield() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const draw = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = window.innerWidth;
            const h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const rand = rng(20261219);
            const count = Math.round((w * h) / 3200);
            for (let i = 0; i < count; i++) {
                const x = rand() * w;
                const y = rand() * h;
                const m = rand();
                const r = m > 0.985 ? 1.3 : m > 0.9 ? 0.9 : 0.55;
                const a = 0.18 + rand() * (m > 0.9 ? 0.7 : 0.4);
                const warm = rand() > 0.8;
                ctx.fillStyle = warm ? `rgba(255, 236, 214, ${a})` : `rgba(214, 228, 255, ${a})`;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        draw();
        let t: ReturnType<typeof setTimeout>;
        const onResize = () => { clearTimeout(t); t = setTimeout(draw, 120); };
        window.addEventListener('resize', onResize);
        return () => { clearTimeout(t); window.removeEventListener('resize', onResize); };
    }, []);

    return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
