'use client';

import { useEffect } from 'react';

/**
 * .reveal が画面に入ったら一度だけ表示する。
 * JS が動かない場合は CSS 側で最初から見えている。
 */
export default function Reveal() {
    useEffect(() => {
        const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
        document.documentElement.dataset.reveal = 'on';
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (!e.isIntersecting) continue;
                    (e.target as HTMLElement).dataset.shown = 'true';
                    io.unobserve(e.target);
                }
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
        );
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

    return null;
}
