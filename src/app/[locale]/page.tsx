import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ContactForm from '@/components/ContactForm';
import Nav from '@/components/Nav';
import Reveal from '@/components/Reveal';
import Stage, { type Slide } from '@/components/Stage';
import Starfield from '@/components/Starfield';
import { atmoColor, sphereBackground } from '@/lib/planets';

type Work = {
    id: string;
    title: string;
    kind: string;
    period: string;
    summary: string;
    points: string[];
    role: string;
    stack: string;
};
type Job = { period: string; name: string; url: string; role: string; body: string };
type SkillGroup = { title: string; items: { name: string; note: string }[] };
type School = { period: string; name: string; body: string };
type Earlier = { year: string; title: string; note: string };

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations();

    const slides = t.raw('Stage.slides') as Slide[];
    const works = t.raw('Works.items') as Work[];
    const jobs = t.raw('Experience.items') as Job[];
    const groups = t.raw('Skills.groups') as SkillGroup[];
    const schools = t.raw('Education.items') as School[];
    const earlier = t.raw('Earlier.items') as Earlier[];
    const about = t.raw('About.body') as string[];

    const links = [
        { href: '#works', label: t('Nav.works') },
        { href: '#about', label: t('Nav.about') },
        { href: '#experience', label: t('Nav.experience') },
        { href: '#skills', label: t('Nav.skills') },
        { href: '#contact', label: t('Nav.contact') },
    ];

    return (
        <>
            <Starfield />
            <Reveal />
            <Nav locale={locale} links={links} labels={{ menu: t('Nav.menu'), close: t('Nav.close') }} />

            <main>
                <Stage
                    slides={slides}
                    labels={{ region: t('Stage.label'), prev: t('Stage.prev'), next: t('Stage.next') }}
                />

                <section id="works" className="section">
                    <header className="section-head reveal">
                        <h2>{t('Works.title')}</h2>
                        <p>{t('Works.lead')}</p>
                    </header>

                    <div className="works">
                        {works.map((w) => (
                            <article
                                key={w.id}
                                id={w.id}
                                className="work reveal"
                                style={{ '--atmo': atmoColor(w.id) } as React.CSSProperties}
                            >
                                <div className="work-orb" style={{ backgroundImage: sphereBackground(w.id) }} aria-hidden="true" />
                                <div className="work-body">
                                    <p className="meta">
                                        {w.kind}
                                        <span>{w.period}</span>
                                    </p>
                                    <h3>{w.title}</h3>
                                    <p className="work-summary">{w.summary}</p>
                                    <ul className="work-points">
                                        {w.points.map((p) => (
                                            <li key={p}>{p}</li>
                                        ))}
                                    </ul>
                                    <dl className="work-facts">
                                        <div>
                                            <dt>{t('Works.roleLabel')}</dt>
                                            <dd>{w.role}</dd>
                                        </div>
                                        {w.stack && (
                                            <div>
                                                <dt>{t('Works.stackLabel')}</dt>
                                                <dd>{w.stack}</dd>
                                            </div>
                                        )}
                                    </dl>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <section id="about" className="section about">
                    <div className="about-photo reveal">
                        <Image src="/etc/profile.jpg" alt={t('About.name')} width={440} height={440} sizes="(max-width: 720px) 60vw, 300px" />
                    </div>
                    <div className="about-body reveal">
                        <h2>{t('About.title')}</h2>
                        <p className="about-name">
                            {t('About.name')}
                            <span>{t('About.reading')}</span>
                        </p>
                        {about.map((p) => (
                            <p key={p}>{p}</p>
                        ))}
                    </div>
                </section>

                <section id="experience" className="section">
                    <header className="section-head reveal">
                        <h2>{t('Experience.title')}</h2>
                    </header>
                    <ol className="rows">
                        {jobs.map((j) => (
                            <li key={j.name} className="row reveal">
                                <p className="row-when">{j.period}</p>
                                <div>
                                    <h3>
                                        <a href={j.url} target="_blank" rel="noopener noreferrer">
                                            {j.name}
                                        </a>
                                    </h3>
                                    <p className="row-role">{j.role}</p>
                                    <p>{j.body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <section id="skills" className="section">
                    <header className="section-head reveal">
                        <h2>{t('Skills.title')}</h2>
                        <p>{t('Skills.lead')}</p>
                    </header>
                    <div className="skills">
                        {groups.map((g) => (
                            <div key={g.title} className="skill-group reveal">
                                <h3>{g.title}</h3>
                                <dl>
                                    {g.items.map((s) => (
                                        <div key={s.name}>
                                            <dt>{s.name}</dt>
                                            <dd>{s.note}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="education" className="section">
                    <header className="section-head reveal">
                        <h2>{t('Education.title')}</h2>
                    </header>
                    <ol className="rows">
                        {schools.map((s) => (
                            <li key={s.name} className="row reveal">
                                <p className="row-when">{s.period}</p>
                                <div>
                                    <h3>{s.name}</h3>
                                    <p>{s.body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <section id="earlier" className="section">
                    <header className="section-head reveal">
                        <h2>{t('Earlier.title')}</h2>
                    </header>
                    <ul className="earlier reveal">
                        {earlier.map((e) => (
                            <li key={e.title}>
                                <span className="earlier-year">{e.year}</span>
                                <span className="earlier-title">{e.title}</span>
                                <span className="earlier-note">{e.note}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section id="contact" className="section contact">
                    <header className="section-head reveal">
                        <h2>{t('Contact.title')}</h2>
                        <p>{t('Contact.lead')}</p>
                    </header>
                    <div className="reveal">
                        <ContactForm
                            labels={{
                                name: t('Contact.name'),
                                email: t('Contact.email'),
                                message: t('Contact.message'),
                                send: t('Contact.send'),
                                sending: t('Contact.sending'),
                                success: t('Contact.success'),
                                error: t('Contact.error'),
                                invalid: t('Contact.invalid'),
                            }}
                        />
                    </div>
                </section>
            </main>

            <footer className="footer">
                <p>© 2026 Jiho Ryuu</p>
                <nav>
                    <a href="https://github.com/jiho0628" target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a href="https://www.linkedin.com/in/智浩-柳-1146272a7" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                    <a href="#top">{t('Footer.top')}</a>
                </nav>
            </footer>
        </>
    );
}
