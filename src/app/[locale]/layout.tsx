import '../globals.css';
import type { Metadata } from 'next';
import { Instrument_Serif, Noto_Sans_JP, Shippori_Mincho } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';

const display = Instrument_Serif({ weight: '400', subsets: ['latin'], variable: '--font-display', display: 'swap' });
const mincho = Shippori_Mincho({ weight: ['500'], subsets: ['latin'], variable: '--font-mincho', display: 'swap', preload: false });
const sans = Noto_Sans_JP({ weight: ['400', '500'], subsets: ['latin'], variable: '--font-sans', display: 'swap', preload: false });

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Meta' });
    return {
        title: t('title'),
        description: t('description'),
        icons: { icon: '/favicon.ico' },
        alternates: { languages: { ja: '/ja', en: '/en' } },
    };
}

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
    children,
    params,
}: Readonly<{ children: React.ReactNode; params: Params }>) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }
    setRequestLocale(locale);

    return (
        <html lang={locale} className={`${display.variable} ${mincho.variable} ${sans.variable}`}>
            <body>
                <NextIntlClientProvider locale={locale} messages={null}>
                    {children}
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
