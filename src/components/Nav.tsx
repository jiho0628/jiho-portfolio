'use client';

import { useEffect, useState } from 'react';
import { Link, usePathname } from '@/i18n/routing';

type Props = {
    locale: string;
    links: { href: string; label: string }[];
    labels: { menu: string; close: string };
};

export default function Nav({ locale, links, labels }: Props) {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <header className="nav" data-scrolled={scrolled} data-open={open}>
            <a href="#top" className="nav-name">Jiho Ryuu</a>

            <nav className="nav-links" id="nav-links">
                {links.map((l) => (
                    <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                        {l.label}
                    </a>
                ))}
            </nav>

            <div className="nav-end">
                <div className="nav-locale">
                    <Link href={pathname} locale="ja" aria-current={locale === 'ja' ? 'true' : undefined} lang="ja">
                        日本語
                    </Link>
                    <Link href={pathname} locale="en" aria-current={locale === 'en' ? 'true' : undefined} lang="en">
                        English
                    </Link>
                </div>
                <button
                    type="button"
                    className="nav-toggle"
                    aria-expanded={open}
                    aria-controls="nav-links"
                    onClick={() => setOpen((v) => !v)}
                >
                    {open ? labels.close : labels.menu}
                </button>
            </div>
        </header>
    );
}
