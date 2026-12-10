'use client';

import { Link, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Download, Github, Linkedin, Mail } from 'lucide-react';
import { portfolioProjects, portfolioSkills, portfolioThemes, type Experience, type Project, type RoomTheme } from '@portfolio/shared';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { TechChips, TechIcon, getTechIcon } from '@/lib/tech-icons';
import { TrophyBadge } from '@/lib/trophy-style';
import { useGoalsAndTrophies } from '@/lib/useGoalsAndTrophies';
import { usePortfolioData } from '@/lib/usePortfolioData';
import { LangSwitch } from '@/components/LangSwitch';
import { LegalFooter } from '@/features/legal/Legal';
import { i18n, useTranslation } from '@/i18n';
import { useLocalized } from '@/i18n/useLocalized';
import './recruiter.css';

const sections = ['work', 'experience', 'achievements', 'skills', 'contact'] as const;

/** Headline results, each from a project in the content (see content.ts). */
const impact = ['agrofarm', 'violethat', 'galaxy', 'bodega'] as const;

// `highlight` and `year` are presentation details kept in the shared content,
// so projects edited in the admin keep them as long as the slug matches.
const projectExtras = new Map(portfolioProjects.map((p) => [p.slug, p]));
// the API sorts skills alphabetically by category; keep the curated order from content.ts
const skillRank = new Map(portfolioSkills.map((skill, index) => [skill.name, index]));

function formatMonth(value: string | null) {
  if (!value) return i18n.t('time.now');
  return new Intl.DateTimeFormat(i18n.language, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(value),
  );
}

function projectMedia(project: Project) {
  return project.thumbnail ?? project.gifDemo ?? project.media[0]?.url ?? null;
}

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <m.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="rp-section" id={id} aria-labelledby={`${id}-title`}>
      <h2 className="rp-section-title" id={`${id}-title`}>
        {title}
      </h2>
      <Reveal className="rp-section-body">{children}</Reveal>
    </section>
  );
}

function ExperienceList({ experiences }: { experiences: Experience[] }) {
  const localized = useLocalized();
  const sorted = [...experiences]
    .sort((a, b) => Date.parse(b.startDate) - Date.parse(a.startDate))
    .map((experience) => localized.experience(experience));
  return (
    <ol className="rp-rows">
      {sorted.map((experience) => (
        <li className="rp-row rp-exp" key={experience.id}>
          <p className="rp-mono rp-exp-dates">
            {formatMonth(experience.startDate)} — {formatMonth(experience.endDate)}
          </p>
          <div>
            <h3>{experience.role}</h3>
            <p className="rp-muted">{experience.company}</p>
            <p className="rp-exp-text">{experience.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function MediaFrame({ project }: { project: Project }) {
  const media = projectMedia(project);
  if (!media) {
    return (
      <div className="rp-media rp-media-empty" aria-hidden="true">
        <span>{project.title.split(/[—–-]/)[0]?.trim()}</span>
      </div>
    );
  }
  if (/\.(mp4|webm|ogg)$/i.test(media)) {
    return (
      <div className="rp-media">
        <video
          aria-hidden="true"
          autoPlay
          loop
          muted
          playsInline
          poster={media.replace(/\/demos\/([^/]+)\.\w+$/, '/demos/posters/$1.webp')}
          preload="metadata"
          src={media}
        />
      </div>
    );
  }
  return (
    <div className="rp-media">
      <img src={media} alt="" loading="lazy" decoding="async" />
    </div>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  const { t } = useTranslation();
  if (!project.githubUrl && !project.liveUrl) return null;
  return (
    <p className="rp-links">
      {project.liveUrl ? (
        <a href={project.liveUrl} rel="noreferrer" target="_blank">
          {t('recruiterPage.liveSite')} <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ) : null}
      {project.githubUrl ? (
        <a href={project.githubUrl} rel="noreferrer" target="_blank">
          {t('recruiterPage.code')} <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ) : null}
    </p>
  );
}

function FeaturedProject({ project: raw }: { project: Project }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const project = localized.project(raw);
  const extra = localized.extra(project.slug);
  return (
    <article className="rp-work">
      <MediaFrame project={project} />
      <div className="rp-work-body">
        <p className="rp-mono rp-muted">
          {extra?.year ?? ''} {extra?.year ? '·' : ''} {project.stack.slice(0, 4).join(' · ')}
        </p>
        <h3>{project.title}</h3>
        {extra?.highlight ? <p className="rp-highlight">{extra.highlight}</p> : null}
        <p>{project.description}</p>
        <details className="rp-details">
          <summary>{t('recruiterPage.howItWorks')}</summary>
          <p>{project.architecture}</p>
          <ul>
            {project.challenges.map((challenge) => (
              <li key={challenge}>{challenge}</li>
            ))}
          </ul>
        </details>
        <ProjectLinks project={project} />
      </div>
    </article>
  );
}

function ArchiveList({ projects }: { projects: Project[] }) {
  const localized = useLocalized();
  return (
    <ul className="rp-rows rp-archive">
      {projects.map((raw) => {
        const project = localized.project(raw);
        const extra = localized.extra(project.slug);
        const href = project.liveUrl ?? project.githubUrl;
        const title = href ? (
          <a href={href} rel="noreferrer" target="_blank">
            {project.title} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : (
          project.title
        );
        return (
          <li className="rp-row rp-archive-row" key={project.id}>
            <span className="rp-mono rp-muted">{extra?.year ?? ''}</span>
            <h3>{title}</h3>
            <p className="rp-muted">{extra?.highlight ?? project.description}</p>
            <span className="rp-mono rp-muted rp-archive-stack">
              {project.stack.slice(0, 2).join(' · ')}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The five CV tracks: what each covers, its core stack and how many projects back it. */
function Tracks({ projects, onPick }: { projects: Project[]; onPick: (theme: RoomTheme) => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <ul className="rp-tracks-grid">
      {portfolioThemes.map((raw) => {
        const theme = localized.theme(raw);
        const count = projects.filter((p) => projectExtras.get(p.slug)?.themes.includes(theme.id)).length;
        const stack = theme.skills.flatMap((line) => line.items).filter((item) => getTechIcon(item)).slice(0, 6);
        return (
          <li key={theme.id} style={{ '--track': theme.accent } as CSSProperties}>
            <button onClick={() => onPick(theme.id)} type="button">
              <span className="rp-track-title">{theme.title}</span>
              <span className="rp-track-tagline">{theme.tagline}</span>
              <span aria-hidden="true" className="rp-track-stack">
                {stack.map((item) => (
                  <TechIcon key={item} name={item} size={20} />
                ))}
              </span>
              <span className="rp-track-count">
                {t('recruiterPage.projectsCount', { count })} <ArrowRight aria-hidden="true" size={15} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Achievements() {
  const { trophies } = useGoalsAndTrophies();
  const localized = useLocalized();
  const sorted = [...trophies].sort((a, b) => Date.parse(b.dateEarned) - Date.parse(a.dateEarned));
  return (
    <ul className="rp-achievements">
      {sorted.map((raw) => {
        const trophy = localized.trophy(raw);
        return (
          <li key={trophy.id}>
            <TrophyBadge category={trophy.category} shape={trophy.icon} size={44} />
            <div>
              <h3>{trophy.title}</h3>
              <p>{trophy.description}</p>
            </div>
            <span className="rp-mono rp-muted">{formatMonth(trophy.dateEarned)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function RecruiterPage() {
  const { sectionId } = useParams<{ sectionId?: string }>();
  const { t } = useTranslation();
  const localized = useLocalized();
  const { projects, skills, experiences } = usePortfolioData();
  const reduceMotion = useReducedMotion();
  const [activeSection, setActiveSection] = useState('');

  // same tracks as the CV versions and the themed rooms
  const [track, setTrack] = useState<RoomTheme | 'all'>('all');
  const { featured, archive } = useMemo(() => {
    const byYear = (a: Project, b: Project) =>
      (projectExtras.get(b.slug)?.year ?? 0) - (projectExtras.get(a.slug)?.year ?? 0);
    const inTrack = (p: Project) => track === 'all' || (projectExtras.get(p.slug)?.themes.includes(track) ?? false);
    return {
      featured: projects.filter((p) => p.featured && inTrack(p)).slice(0, 6),
      archive: projects.filter((p) => !p.featured && inTrack(p)).sort(byYear),
    };
  }, [projects, track]);

  const orderedSkills = useMemo(
    () =>
      [...skills]
        .sort((a, b) => (skillRank.get(a.name) ?? Infinity) - (skillRank.get(b.name) ?? Infinity))
        .map((skill) => localized.skill(skill)),
    [skills, localized],
  );

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        setActiveSection(visible.target.id);
        // on phones the links scroll sideways: keep the current one in view
        const link = document.querySelector<HTMLElement>(`.rp-bar nav a[href$="/${visible.target.id}"]`);
        const nav = link?.parentElement;
        if (link && nav) nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.offsetWidth / 2 });
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    document.querySelectorAll<HTMLElement>('.rp-section[id], .rp-contact-band').forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const behavior = reduceMotion ? 'auto' : 'smooth';
    if (!sectionId) {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    // older links pointed at #/recruiter/projects
    const target = document.getElementById(sectionId === 'projects' ? 'work' : sectionId);
    target?.scrollIntoView({ behavior, block: 'start' });
  }, [reduceMotion, sectionId]);

  return (
    <div className="rp">
      <a className="rp-skip" href="#work">
        {t('recruiterPage.skip')}
      </a>
      <header className="rp-bar">
        <Link className="rp-bar-name" to="/">
          Marco Díaz
        </Link>
        <nav aria-label={t('recruiterPage.sections')}>
          {sections.map((section) => (
            <Link
              aria-current={activeSection === section ? 'true' : undefined}
              key={section}
              to={`/recruiter/${section}`}
            >
              {t(`recruiterPage.${section}`)}
            </Link>
          ))}
          <Link className="rp-bar-room" to="/">
            {t('recruiterPage.room')}
          </Link>
        </nav>
        <LangSwitch className="rp-lang" />
      </header>

      <main className="rp-main">
        <section className="rp-hero" aria-labelledby="rp-name">
          <div className="rp-hero-copy">
            <h1 id="rp-name">{aboutProfile.name}</h1>
            <p className="rp-lede">{localized.about.summary}</p>
            <dl className="rp-facts">
              <div>
                <dt>{t('recruiterPage.now')}</dt>
                <dd>{localized.about.role}</dd>
              </div>
              <div>
                <dt>{t('recruiterPage.basedIn')}</dt>
                <dd>{localized.about.location}</dd>
              </div>
              <div>
                <dt>{t('recruiterPage.studying')}</dt>
                <dd>{t('recruiterPage.studyingValue')}</dd>
              </div>
            </dl>
            <p className="rp-actions">
              <a className="rp-button" href="/resume.pdf" target="_blank" rel="noreferrer">
                <Download size={17} aria-hidden="true" /> {t('recruiterPage.download')}
              </a>
              <a aria-label="Email" className="rp-icon-link" href={`mailto:${aboutProfile.email}`}>
                <Mail size={18} aria-hidden="true" />
              </a>
              <a aria-label="LinkedIn" className="rp-icon-link" href={aboutProfile.linkedin} rel="noreferrer" target="_blank">
                <Linkedin size={18} aria-hidden="true" />
              </a>
              <a aria-label="GitHub" className="rp-icon-link" href={aboutProfile.github} rel="noreferrer" target="_blank">
                <Github size={18} aria-hidden="true" />
              </a>
            </p>
          </div>
          <img alt="" className="rp-portrait" src="/assets/Me/yo-400.webp" srcSet="/assets/Me/yo-400.webp 400w, /assets/Me/yo-760.webp 760w" sizes="(max-width: 760px) 40vw, 320px" />
        </section>

        <ul aria-label={t('recruiterPage.impact')} className="rp-impact">
          {impact.map((key) => (
            <li key={key}>
              <strong>{t(`recruiterPage.impactItems.${key}.value`)}</strong>
              <span>{t(`recruiterPage.impactItems.${key}.label`)}</span>
            </li>
          ))}
        </ul>

        <Section id="tracks" title={t('recruiterPage.tracks')}>
          <Tracks
            onPick={(theme) => {
              setTrack(theme);
              document.getElementById('work')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
            }}
            projects={projects}
          />
        </Section>

        <Section id="work" title={t('recruiterPage.selectedWork')}>
          <div aria-label={t('recruiterPage.filter')} className="rp-tracks" role="group">
            {[{ id: 'all' as const, label: t('recruiterPage.all') }, ...portfolioThemes.map((theme) => ({ id: theme.id, label: localized.shortTitle(localized.theme(theme).title) }))].map((item) => (
              <button aria-pressed={track === item.id} key={item.id} onClick={() => setTrack(item.id)} type="button">
                {item.label}
              </button>
            ))}
          </div>
          <div className="rp-work-list">
            {featured.map((project) => (
              <FeaturedProject key={project.id} project={project} />
            ))}
          </div>
          {archive.length ? (
            <>
              <h3 className="rp-subhead">{t('recruiterPage.more')}</h3>
              <ArchiveList projects={archive} />
            </>
          ) : null}
        </Section>

        <Section id="experience" title={t('recruiterPage.experience')}>
          <ExperienceList experiences={experiences} />
        </Section>

        <Section id="achievements" title={t('recruiterPage.achievements')}>
          <Achievements />
        </Section>

        <Section id="skills" title={t('recruiterPage.skills')}>
          <dl className="rp-rows rp-skills">
            {orderedSkills.map((skill) => (
              <div className="rp-row rp-skill" key={skill.id}>
                <dt>{skill.name}</dt>
                <dd>
                  <TechChips items={skill.appliedIn} label={skill.name} />
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <section aria-labelledby="contact-title" className="rp-contact-band" id="contact">
          <h2 id="contact-title">{t('recruiterPage.contactTitle')}</h2>
          <p>{t('recruiterPage.contactLede')}</p>
          <p className="rp-actions">
            <a className="rp-button" href={`mailto:${aboutProfile.email}`}>
              <Mail size={17} aria-hidden="true" /> {t('about.email')}
            </a>
            <a className="rp-button rp-button-ghost" href={aboutProfile.linkedin} rel="noreferrer" target="_blank">
              <Linkedin size={17} aria-hidden="true" /> LinkedIn
            </a>
            <a className="rp-button rp-button-ghost" href={aboutProfile.github} rel="noreferrer" target="_blank">
              <Github size={17} aria-hidden="true" /> GitHub
            </a>
          </p>
          <p className="rp-contact-address">{aboutProfile.email}</p>
        </section>
      </main>

      <footer className="rp-footer">
        <div className="rp-footer-top">
          <div className="rp-footer-id">
            <p className="rp-footer-name">Marco Díaz</p>
            <p>{localized.about.role}</p>
            <p className="rp-actions">
              <a aria-label="Email" className="rp-icon-link" href={`mailto:${aboutProfile.email}`}>
                <Mail size={18} aria-hidden="true" />
              </a>
              <a aria-label="LinkedIn" className="rp-icon-link" href={aboutProfile.linkedin} rel="noreferrer" target="_blank">
                <Linkedin size={18} aria-hidden="true" />
              </a>
              <a aria-label="GitHub" className="rp-icon-link" href={aboutProfile.github} rel="noreferrer" target="_blank">
                <Github size={18} aria-hidden="true" />
              </a>
            </p>
          </div>
          <nav aria-label={t('recruiterPage.sections')} className="rp-footer-nav">
            {sections.map((section) => (
              <Link key={section} to={`/recruiter/${section}`}>
                {t(`recruiterPage.${section}`)}
              </Link>
            ))}
            <a href="/resume.pdf" rel="noreferrer" target="_blank">
              {t('recruiterPage.download')}
            </a>
            <Link className="rp-footer-room" to="/">
              {t('recruiterPage.walk')}
            </Link>
          </nav>
        </div>
        <LegalFooter />
        <p className="rp-footer-copy rp-mono">© {new Date().getFullYear()} Marco Alejandro Díaz Castañeda</p>
      </footer>
    </div>
  );
}
