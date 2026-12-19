'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import PlanetCanvas from './PlanetCanvas';
import { atmoColor } from '@/lib/planets';

export type Slide = {
    id: string;
    eyebrow: string;
    title: string;
    line: string;
    cta: string;
};

type Props = {
    slides: Slide[];
    labels: { region: string; prev: string; next: string };
};

const OUT_MS = 180;

export default function Stage({ slides, labels }: Props) {
    const [index, setIndex] = useState(0); // 惑星が向かう先
    const [shown, setShown] = useState(0); // いま文字として出ているもの
    const [leaving, setLeaving] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const startX = useRef<number | null>(null);

    const go = useCallback(
        (next: number) => {
            const n = (next + slides.length) % slides.length;
            if (n === index) return;
            setIndex(n);
            setLeaving(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => {
                setShown(n);
                setLeaving(false);
            }, OUT_MS);
        },
        [index, slides.length],
    );

    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    const slide = slides[shown];
    const prev = slides[(index - 1 + slides.length) % slides.length];
    const next = slides[(index + 1) % slides.length];
    const isHome = slide.id === 'home';

    return (
        <section
            id="top"
            className="stage"
            aria-roledescription="carousel"
            aria-label={labels.region}
            style={{ '--atmo': atmoColor(slides[index].id) } as React.CSSProperties}
            onPointerDown={(e) => { startX.current = e.pointerType === 'mouse' ? null : e.clientX; }}
            onPointerUp={(e) => {
                if (startX.current === null) return;
                const dx = e.clientX - startX.current;
                startX.current = null;
                if (Math.abs(dx) > 56) go(index + (dx < 0 ? 1 : -1));
            }}
            onKeyDown={(e) => {
                if (e.key === 'ArrowRight') go(index + 1);
                if (e.key === 'ArrowLeft') go(index - 1);
            }}
        >
            <PlanetCanvas id={slides[index].id} />

            <div className="stage-copy" data-leaving={leaving} key={shown} aria-live="polite">
                <p className="stage-eyebrow">{slide.eyebrow}</p>
                {isHome ? (
                    <h1 className="stage-title">{slide.title}</h1>
                ) : (
                    <p className="stage-title">{slide.title}</p>
                )}
                <p className="stage-line">{slide.line}</p>
                {isHome ? (
                    <button type="button" className="pill" onClick={() => go(index + 1)}>
                        {slide.cta}
                    </button>
                ) : (
                    <a className="pill" href={`#${slide.id}`}>
                        {slide.cta}
                    </a>
                )}
            </div>

            <button type="button" className="stage-side stage-prev" onClick={() => go(index - 1)}>
                <span className="sr-only">{labels.prev}: </span>
                {prev.title}
            </button>
            <button type="button" className="stage-side stage-next" onClick={() => go(index + 1)}>
                <span className="sr-only">{labels.next}: </span>
                {next.title}
            </button>

            <div className="stage-dots" role="tablist" aria-label={labels.region}>
                {slides.map((s, i) => (
                    <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={s.title}
                        className="stage-dot"
                        onClick={() => go(i)}
                    />
                ))}
            </div>
        </section>
    );
}
