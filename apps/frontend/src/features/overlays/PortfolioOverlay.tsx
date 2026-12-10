'use client';

import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m, useReducedMotion, type MotionStyle } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, GitCommit, Github, Linkedin, Mail, Pause, Play, Target, Trophy, X } from 'lucide-react';
import { portfolioProjects, portfolioThemes, portfolioTrophies, type Experience, type Project, type RoomTheme, type Skill, type Trophy as TrophyItem } from '@portfolio/shared';
import { sendMessage } from '@/lib/api';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { useBlogData } from '@/lib/useBlogData';
import { useGoalsAndTrophies } from '@/lib/useGoalsAndTrophies';
import { TechChips, TechIcon, getTechIcon } from '@/lib/tech-icons';
import { READING_FIT, skillBooks, type SkillBook } from '@/lib/bookshelf';
import { TrophyBadge, trophyStyle } from '@/lib/trophy-style';
import { getFocusView } from '@/features/room/focus';
import { VolumeMixer } from '@/components/VolumeMixer';
import { originFromElement, usePortfolioStore, type OriginRect, type OverlayType, type RoomId } from '@/lib/store';
import { LangSwitch } from '@/components/LangSwitch';
import { useCharacterStore } from '@/lib/character-store';
import { musicTracks, normalizeTrackIndex } from '@/features/room/music-tracks';
import { i18n, useTranslation } from '@/i18n';
import { useLocalized } from '@/i18n/useLocalized';

const PokemonOverlay = lazy(() => import('@/features/pokemon/PokemonOverlay'));

type PortfolioOverlayProps = {
  projects: Project[];
  skills: Skill[];
  experiences: Experience[];
  loading: boolean;
  error: string | null;
  usingFallback: boolean;
};


function OverlayShell({
  title,
  children,
  wide = false,
  className = '',
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const closeOverlay = usePortfolioStore((state) => state.closeOverlay);
  const { t } = useTranslation();

  return (
    <m.section
      aria-label={title}
      aria-modal="true"
      className={`overlay-panel ${wide ? 'overlay-panel-wide' : ''} ${className}`.trim()}
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      role="dialog"
    >
      <header className="overlay-header">
        <h2>{title}</h2>
        <button
          aria-label={t('panel.close')}
          className="icon-button"
          onClick={closeOverlay}
          type="button"
        >
          <X size={24} />
        </button>
      </header>
      {children}
    </m.section>
  );
}

function DataNotice({
  loading,
  error,
  usingFallback,
}: Pick<PortfolioOverlayProps, 'loading' | 'error' | 'usingFallback'>) {
  const { t } = useTranslation();
  if (loading) {
    return <p className="data-notice">{t('data.loading')}</p>;
  }

  // the bundled content is complete, so a missing API is not the visitor's problem
  if (error && import.meta.env.DEV) console.warn(`[portfolio] API unavailable (${error}); showing bundled content`);
  void usingFallback;
  return null;
}

function ChipList({ items, label }: { items: string[]; label: string }) {
  return (
    <div aria-label={label} className="chip-list">
      {items.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}

function formatTimelineDate(value: string | null) {
  if (!value) return i18n.t('time.present');

  return new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function shortenText(value: string, maxLength: number) {
  if (value.length <= maxLength) return value;

  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
}

function SkillCard({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const level = Math.min(5, Math.max(1, skill.level));
  const previewReasoning = shortenText(skill.reasoning, 120);

  return (
    <article className={`detail-card skill-card ${expanded ? 'is-expanded' : ''}`}>
      <div className="card-heading">
        <h3>{skill.name}</h3>
        <span>{skill.category}</span>
      </div>
      <div aria-label={t('skill.outOf', { level })} className="meter">
        <span style={{ width: `${level * 20}%` }} />
      </div>
      <p>{expanded ? skill.reasoning : previewReasoning}</p>
      {!expanded ? (
        <p className="card-more-hint">{t('skill.clickMore')}</p>
      ) : null}
      {expanded ? <ChipList items={skill.appliedIn} label={t('skill.appliedIn', { name: skill.name })} /> : null}
      <button
        aria-expanded={expanded}
        className="card-toggle"
        onClick={() => setExpanded((current) => !current)}
        type="button"
      >
        {expanded ? t('skill.showLess') : t('skill.knowMore')}
      </button>
    </article>
  );
}

function TerminalPane({ projects, skills }: { projects: Project[]; skills: Skill[] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [lines, setLines] = useState<string[]>(() => ['portfolio@room:~$ help', t('terminal.commands')]);
  const [command, setCommand] = useState('');

  function runCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = command.trim().toLowerCase();
    const nextLines = [`portfolio@room:~$ ${command}`];

    if (!normalized) return;

    if (normalized === 'clear') {
      setLines([]);
      setCommand('');
      return;
    }

    if (normalized === 'help') {
      nextLines.push(t('terminal.commands'));
    } else if (normalized === 'about') {
      nextLines.push(localized.about.summary);
    } else if (normalized === 'projects') {
      nextLines.push(projects.map((project) => `- ${project.title}`).join('\n'));
    } else if (normalized === 'skills') {
      nextLines.push(skills.map((skill) => `- ${skill.name}: ${skill.reasoning}`).join('\n'));
    } else if (normalized === 'contact') {
      nextLines.push(aboutProfile.contact);
    } else if (normalized === 'resume') {
      nextLines.push(t('terminal.resume'));
    } else if (normalized === 'github') {
      nextLines.push('GitHub: https://github.com/eldmark');
    } else {
      nextLines.push(t('terminal.unknown', { command: normalized }));
    }

    setLines((current) => [...current, ...nextLines]);
    setCommand('');
  }

  return (
    <div className="terminal-window">
      <div className="terminal-lines">
        {lines.map((line, index) => (
          <pre key={`${line}-${index}`}>{line}</pre>
        ))}
      </div>
      <form className="terminal-form" onSubmit={runCommand}>
        <span>$</span>
        <input
          aria-label={t('terminal.input')}
          autoComplete="off"
          onChange={(event) => setCommand(event.target.value)}
          value={command}
        />
      </form>
    </div>
  );
}

function TimelinePane({ experiences }: { experiences: Experience[] }) {
  const { t } = useTranslation();
  return (
    <div className="timeline-list">
      {experiences.map((experience) => (
        <article className="timeline-item" key={experience.id}>
          <p className="timeline-date">
            {formatTimelineDate(experience.startDate)} - {formatTimelineDate(experience.endDate)}
          </p>
          <div className="detail-card">
            <h3>{experience.role}</h3>
            <p className="muted">{experience.company}</p>
            <p>{experience.description}</p>
            <ChipList items={experience.technologies} label={t('computer.technologies', { role: experience.role })} />
          </div>
        </article>
      ))}
    </div>
  );
}

function ContactPane() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const setOverlay = usePortfolioStore((state) => state.setOverlay);

  return (
    <div className="grid-list">
      <article className="detail-card">
        <h3>{t('computer.directContact')}</h3>
        <p>{localized.about.contact}</p>
        <div className="link-row">
          <button className="secondary-button" onClick={() => setOverlay('mailbox')} type="button">
            <Mail size={16} /> {t('computer.openMailbox')}
          </button>
          <a
            className="text-link"
            href="https://github.com/eldmark"
            rel="noreferrer"
            target="_blank"
          >
            <Github size={16} /> {t('computer.githubProfile')}
          </a>
        </div>
      </article>
      <article className="detail-card">
        <h3>{t('computer.availability')}</h3>
        <p>{t('computer.availabilityText')}</p>
      </article>
    </div>
  );
}

function ComputerOverlay(props: PortfolioOverlayProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<
    'experience' | 'timeline' | 'skills' | 'resume' | 'contact' | 'terminal'
  >('experience');

  return (
    <OverlayShell title={t('panel.computer')} wide>
      <DataNotice {...props} />
      <div className="tab-row" role="tablist">
        {(['experience', 'timeline', 'skills', 'resume', 'contact', 'terminal'] as const).map(
          (item) => (
            <button
              aria-selected={tab === item}
              className={tab === item ? 'active' : ''}
              key={item}
              onClick={() => setTab(item)}
              role="tab"
              type="button"
            >
              {t(`computer.tabs.${item}`)}
            </button>
          ),
        )}
      </div>
      {tab === 'experience' ? (
        <div className="stack-list">
          {props.experiences.map((experience) => (
            <article className="detail-card" key={experience.id}>
              <h3>{experience.role}</h3>
              <p className="muted">{experience.company}</p>
              <p>{experience.description}</p>
              <ChipList items={experience.technologies} label={t('computer.technologies', { role: experience.role })} />
            </article>
          ))}
        </div>
      ) : null}
      {tab === 'timeline' ? <TimelinePane experiences={props.experiences} /> : null}
      {tab === 'skills' ? <SkillsGrid skills={props.skills} /> : null}
      {tab === 'resume' ? (
        <div className="detail-card">
          <h3>{t('computer.resumeTitle')}</h3>
          <p>{t('computer.resumeText')}</p>
          <a className="text-link" href="/resume.pdf" target="_blank" rel="noreferrer">
            {t('computer.openResume')} <ArrowRight size={16} />
          </a>
        </div>
      ) : null}
      {tab === 'contact' ? <ContactPane /> : null}
      {tab === 'terminal' ? <TerminalPane projects={props.projects} skills={props.skills} /> : null}
    </OverlayShell>
  );
}

function SkillsGrid({ skills }: { skills: Skill[] }) {
  return (
    <div className="grid-list">
      {skills.map((skill) => (
        <SkillCard key={skill.id} skill={skill} />
      ))}
    </div>
  );
}

const projectExtras = new Map(portfolioProjects.map((project) => [project.slug, project]));
const themeAccent = new Map(portfolioThemes.map((theme) => [theme.id, theme.accent]));

type Slide = { kind: 'video' | 'image'; src: string; alt: string; poster?: string };

function posterFor(video: string) {
  const name = video.split('/').pop()?.replace(/\.(webm|mp4)$/i, '');
  return name ? `/assets/demos/posters/${name}.webp` : undefined;
}

function projectSlides(project: Project, gallery: { src: string; alt: string }[], demoAlt: string): Slide[] {
  const slides: Slide[] = [];
  const isVideo = project.gifDemo?.match(/\.(mp4|webm)$/i);
  if (project.gifDemo && isVideo) {
    slides.push({ kind: 'video', src: project.gifDemo, alt: demoAlt, poster: project.thumbnail ?? posterFor(project.gifDemo) });
  }
  if (project.thumbnail) slides.push({ kind: 'image', src: project.thumbnail, alt: project.title });
  for (const item of gallery) slides.push({ kind: 'image', ...item });
  return slides;
}

function projectCover(project: Project) {
  if (project.thumbnail) return project.thumbnail;
  if (project.gifDemo?.match(/\.(mp4|webm)$/i)) return posterFor(project.gifDemo);
  return undefined;
}

function ProjectCover({ project }: { project: Project }) {
  const { t } = useTranslation();
  const cover = projectCover(project);
  const extras = projectExtras.get(project.slug);
  const accent = themeAccent.get(extras?.themes[0] ?? 'fullstack') ?? '#FFB55E';
  const hasVideo = Boolean(project.gifDemo?.match(/\.(mp4|webm)$/i));

  if (cover) {
    return (
      <div className="project-cover">
        <img alt="" decoding="async" loading="lazy" src={cover} />
        {hasVideo || extras?.demoUrl ? (
          <span className="project-cover-badge">
            <Play size={12} /> {t('project.demo')}
          </span>
        ) : null}
      </div>
    );
  }
  // no screenshot: a cover made from the stack itself
  return (
    <div aria-hidden="true" className="project-cover project-cover-generated" style={{ '--cover-accent': accent } as CSSProperties}>
      {project.stack.slice(0, 3).map((tech, index) => (
        <span className={`project-cover-mark mark-${index}`} key={tech}>
          <TechIcon name={tech} size={index === 0 ? 46 : 30} />
        </span>
      ))}
    </div>
  );
}

function ProjectMediaViewer({ project }: { project: Project }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const extra = localized.extra(project.slug);
  const slides = useMemo(
    () => projectSlides(project, extra?.gallery ?? [], t('project.demoAlt', { title: project.title })),
    [project, extra, t],
  );
  const [index, setIndex] = useState(0);
  const demoUrl = extra?.demoUrl;
  const current = slides[index];
  if (!current && !demoUrl) return null;

  return (
    <section className="project-media" aria-label={t('project.mediaLabel', { title: project.title })}>
      {current ? (
        <div className="project-media-stage">
          {current.kind === 'video' ? (
            <video autoPlay controls loop muted playsInline poster={current.poster} preload="metadata" src={current.src} />
          ) : (
            <img alt={current.alt} decoding="async" src={current.src} />
          )}
        </div>
      ) : null}
      {slides.length > 1 ? (
        <div className="project-media-strip" role="group" aria-label={t('project.chooseMedia')}>
          {slides.map((slide, slideIndex) => (
            <button
              aria-label={slide.kind === 'video' ? t('project.playClip') : slide.alt}
              aria-pressed={slideIndex === index}
              key={slide.src}
              onClick={() => setIndex(slideIndex)}
              type="button"
            >
              <img alt="" loading="lazy" src={slide.kind === 'video' ? (slide.poster ?? '') : slide.src} />
              {slide.kind === 'video' ? <Play className="project-media-play" size={14} /> : null}
            </button>
          ))}
        </div>
      ) : null}
      {demoUrl ? (
        <a className="project-media-link" href={demoUrl} rel="noreferrer" target="_blank">
          <Play size={14} /> {t('project.watchDemo')} <ExternalLink size={13} />
        </a>
      ) : null}
    </section>
  );
}

/** Splits a paragraph into sentences so long explanations read as bullet points. */
function toPoints(text: string) {
  return text.split(/(?<=[.;])\s+(?=\p{Lu})/u).map((point) => point.replace(/[.;]$/, '')).filter(Boolean);
}

function ProjectBoardCard({ project, expanded = false, onOpen }: { project: Project; expanded?: boolean; onOpen?: (card: HTMLElement | null) => void }) {
  const { t } = useTranslation();
  const extras = useLocalized().extra(project.slug);
  const kicker = [extras?.year, extras?.highlight].filter(Boolean).join(' · ');

  return (
    <article className={`project-card board-project-card ${project.featured ? 'is-featured' : ''} ${expanded ? 'is-expanded' : ''}`}>
      {expanded ? <ProjectMediaViewer project={project} /> : <ProjectCover project={project} />}
      <div className="project-card-body">
        <header className="project-card-head">
          {kicker ? <p className="project-kicker">{kicker}</p> : null}
          <h3>{project.title}</h3>
        </header>
        <p className="project-card-summary">{project.description}</p>
        <TechChips items={project.stack} label={t('project.stackLabel', { title: project.title })} limit={expanded ? undefined : 5} />
        {expanded ? (
          <div className="project-detail">
            <section>
              <h4>{t('project.howItWorks')}</h4>
              <ul className="project-points">
                {toPoints(project.architecture).map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
            <section>
              <h4>{t('project.highlights')}</h4>
              <ul className="project-points">
                {project.challenges.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
            <section>
              <h4>{t('project.whyStack')}</h4>
              <ul className="project-points">
                {toPoints(project.stackReasoning).map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
        <div className="project-card-cta-row">
          {onOpen ? (
            <button className="card-toggle" onClick={(event) => onOpen(event.currentTarget.closest('article'))} type="button">
              {t('project.knowMore')} <ArrowRight aria-hidden="true" className="card-toggle-arrow" size={16} />
            </button>
          ) : null}
          {project.githubUrl ? (
            <a className="card-toggle card-toggle-link" href={project.githubUrl} rel="noreferrer" target="_blank">
              <Github size={16} /> {t('project.github')}
            </a>
          ) : null}
          {project.liveUrl ? (
            <a className="card-toggle card-toggle-link" href={project.liveUrl} rel="noreferrer" target="_blank">
              <ExternalLink size={16} /> {t('project.live')}
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** One line per project: year, title, its headline number and stack. The row opens the page. */
function ProjectRow({ project, onOpen }: { project: Pick<Project, 'slug' | 'title' | 'stack'>; onOpen: (row: HTMLElement) => void }) {
  const { t } = useTranslation();
  const extras = useLocalized().extra(project.slug);
  return (
    <button className="project-row" onClick={(event) => onOpen(event.currentTarget)} type="button">
      <span className="project-row-year">{extras?.year ?? ''}</span>
      <span className="project-row-main">
        <strong>{project.title}</strong>
        {extras?.highlight ? <span className="project-row-highlight">{extras.highlight}</span> : null}
      </span>
      <span aria-hidden="true" className="project-row-stack">
        {project.stack.slice(0, 3).map((tech) => (getTechIcon(tech) ? <TechIcon key={tech} name={tech} size={18} /> : null))}
      </span>
      <ArrowRight aria-hidden="true" className="card-toggle-arrow" size={18} />
      <span className="sr-only">{t('project.knowMore')}</span>
    </button>
  );
}

/** Projects as a list; a row opens the full project page, grown out of the row. */
function ProjectBoard({ projects }: { projects: Project[] }) {
  const openProject = usePortfolioStore((state) => state.openProject);
  const slugs = projects.map((project) => project.slug);
  return (
    <ul className="project-list">
      {projects.map((project) => (
        <li data-project={project.slug} key={project.id}>
          <ProjectRow onOpen={(row) => openProject(project.slug, slugs, originFromElement(row))} project={project} />
        </li>
      ))}
    </ul>
  );
}

/**
 * A project full screen, over whatever opened it (a board, a 3D close-up). It grows out of
 * the card or point it came from (a container transform), walks its list with arrows, keys or
 * a swipe, and shrinks back to where it came from on close.
 */
function ProjectPage({ projects }: { projects: Project[] }) {
  const { t } = useTranslation();
  const opened = usePortfolioStore((state) => state.openedProject);
  const setOpenedSlug = usePortfolioStore((state) => state.setOpenedSlug);
  const closeProject = usePortfolioStore((state) => state.closeProject);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();
  const list = useMemo(
    () => (opened ? opened.list.map((slug) => projects.find((project) => project.slug === slug)).filter((project): project is Project => Boolean(project)) : []),
    [opened, projects],
  );
  const index = opened ? list.findIndex((project) => project.slug === opened.slug) : -1;
  const current = index >= 0 ? list[index] : null;
  const count = list.length;

  const go = (step: number) => {
    if (count < 2 || index < 0) return;
    setDirection(step);
    setOpenedSlug(list[(index + step + count) % count]!.slug);
  };

  useEffect(() => {
    if (!current) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // container transform: the page's clip starts as the origin rectangle and opens to the viewport
  const clipFrom = (origin: OriginRect | null) => {
    if (!origin || typeof window === 'undefined') return 'inset(8% 8% 8% 8% round 24px)';
    const right = Math.max(0, window.innerWidth - origin.x - origin.width);
    const bottom = Math.max(0, window.innerHeight - origin.y - origin.height);
    return `inset(${Math.max(0, origin.y)}px ${right}px ${bottom}px ${Math.max(0, origin.x)}px round 16px)`;
  };
  const origin = opened?.origin ?? null;

  return (
    <AnimatePresence>
      {current ? (
        <m.section
          animate={reduceMotion ? { opacity: 1 } : { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }}
          aria-label={current.title}
          aria-modal="true"
          className="project-page"
          exit={reduceMotion ? { opacity: 0 } : { clipPath: clipFrom(origin), opacity: 0 }}
          initial={reduceMotion ? { opacity: 0 } : { clipPath: clipFrom(origin), opacity: 0.6 }}
          key="project-page"
          role="dialog"
          transition={{ duration: 0.42, ease: [0.2, 0, 0, 1] }}
        >
          <div className="project-carousel-bar">
            {count > 1 ? (
              <>
                <button aria-label={t('project.previous')} className="carousel-arrow" onClick={() => go(-1)} type="button">
                  <ChevronLeft size={20} />
                </button>
                <span aria-live="polite" className="carousel-count">
                  {index + 1} / {count}
                </span>
                <button aria-label={t('project.next')} className="carousel-arrow" onClick={() => go(1)} type="button">
                  <ChevronRight size={20} />
                </button>
              </>
            ) : null}
            <button aria-label={t('project.backToAll')} className="icon-button carousel-close" onClick={closeProject} type="button">
              <X size={24} />
            </button>
          </div>
          <AnimatePresence custom={direction} initial={false} mode="wait">
            <m.div
              animate={{ opacity: 1, x: 0 }}
              className="project-page-body"
              drag={count > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              exit={{ opacity: 0, x: reduceMotion ? 0 : -32 * direction }}
              initial={{ opacity: 0, x: reduceMotion ? 0 : 32 * direction }}
              key={current.slug}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 80) go(info.offset.x < 0 ? 1 : -1);
              }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1], delay: 0.06 }}
            >
              <ProjectBoardCard expanded project={current} />
            </m.div>
          </AnimatePresence>
        </m.section>
      ) : null}
    </AnimatePresence>
  );
}

/** Every project, filterable by CV (the nav's Projects button). */
function ProjectsOverlay(props: PortfolioOverlayProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [filter, setFilter] = useState<RoomTheme | 'all'>('all');
  const projects = filter === 'all' ? props.projects : projectsForTheme(props.projects, filter);
  const options: { id: RoomTheme | 'all'; label: string }[] = [
    { id: 'all', label: t('project.filterAll') },
    ...portfolioThemes.map((theme) => ({ id: theme.id, label: localized.shortTitle(localized.theme(theme).title) })),
  ];
  return (
    <OverlayShell className="project-board-panel" title={t('panel.allProjects')} wide>
      <div aria-label={t('project.filterLabel')} className="project-filter" role="group">
        {options.map((option) => (
          <button aria-pressed={filter === option.id} key={option.id} onClick={() => setFilter(option.id)} type="button">
            {option.label}
          </button>
        ))}
      </div>
      <DataNotice {...props} />
      <ProjectBoard projects={projects} />
    </OverlayShell>
  );
}

const projectThemes = new Map(portfolioProjects.map((project) => [project.slug, project.themes]));

function projectsForTheme(projects: Project[], theme: RoomTheme) {
  return projects.filter((project) => projectThemes.get(project.slug)?.includes(theme));
}

function RoomsOverlay({ projects }: { projects: Project[] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const setRoom = usePortfolioStore((state) => state.setRoom);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const doors: { id: RoomId; name: string; meta: string; accent: string }[] = [
    { id: 'main', name: t('hallway.myRoom'), meta: t('hallway.myRoomMeta'), accent: '#FFB55E' },
    ...portfolioThemes.map((theme) => ({
      id: theme.id,
      name: localized.shortTitle(localized.theme(theme).title),
      meta: t('hallway.projectsCount', { count: projectsForTheme(projects, theme.id).length }),
      accent: theme.accent,
    })),
    { id: 'archive', name: t('hallway.archive'), meta: t('hallway.archiveMeta'), accent: '#B0FFFE' },
  ];

  return (
    <OverlayShell className="hallway-panel" title={t('panel.hallway')} wide>
      <ol className="hallway">
        {doors.map((door) => {
          const here = door.id === currentRoomId;
          return (
            <li key={door.id}>
              <button
                aria-current={here ? 'location' : undefined}
                aria-label={here ? t('hallway.hereLabel', { name: door.name }) : t('hallway.doorLabel', { name: door.name, meta: door.meta })}
                className={`hall-door ${here ? 'is-here' : ''}`.trim()}
                disabled={here}
                onClick={() => setRoom(door.id)}
                style={{ '--room-accent': door.accent } as CSSProperties}
                type="button"
              >
                <span className="hall-door-sign">{door.name}</span>
                <span aria-hidden="true" className="hall-door-frame">
                  <span className="hall-door-light" />
                  <span className="hall-door-leaf">
                    <span className="hall-door-knob" />
                  </span>
                </span>
                <span className="hall-door-meta">{here ? t('hallway.here') : door.meta}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </OverlayShell>
  );
}

function ThemeOverlay(props: PortfolioOverlayProps) {
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const { t } = useTranslation();
  const localized = useLocalized();
  const base = portfolioThemes.find((item) => item.id === currentRoomId);
  if (!base) return <ProjectsOverlay {...props} />;
  const theme = localized.theme(base);
  const projects = projectsForTheme(props.projects, theme.id);

  return (
    <OverlayShell className="project-board-panel theme-panel" title={theme.title} wide>
      <header className="theme-panel-head" style={{ '--room-accent': theme.accent } as CSSProperties}>
        <details className="theme-skills-toggle" open={typeof window === 'undefined' || window.matchMedia('(min-width: 761px)').matches}>
          <summary>{t('theme.skillsFromCv')}</summary>
          <dl className="theme-skills">
            {theme.skills.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>
                  <TechChips items={line.items} label={line.label} />
                </dd>
              </div>
            ))}
          </dl>
        </details>
      </header>
      <DataNotice {...props} />
      <ProjectBoard projects={projects} />
    </OverlayShell>
  );
}

function MailboxOverlay() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [fallbackEmail, setFallbackEmail] = useState(aboutProfile.email);

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    event.preventDefault();
    setStatus('loading');
    setMessage(null);

    const formData = new FormData(form);

    try {
      const result = await sendMessage({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        message: String(formData.get('message') ?? ''),
      });
      setFallbackEmail(result.contactEmail || aboutProfile.email);

      if (result.emailDelivery === 'fallback') {
        setStatus('error');
        setMessage(t('mailbox.resendDown', { email: result.contactEmail }));
      } else {
        setStatus('success');
        setMessage(t('mailbox.success'));
      }
      form.reset();
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof Error
          ? t('mailbox.errorWithDirect', { error: error.message, email: fallbackEmail })
          : t('mailbox.failed', { email: fallbackEmail }),
      );
    }
  }

  return (
    <OverlayShell title={t('panel.mailbox')}>
      <form className="contact-form" onSubmit={submitMessage}>
        <label>
          {t('mailbox.name')}
          <input name="name" required minLength={2} />
        </label>
        <label>
          {t('mailbox.email')}
          <input name="email" required type="email" />
        </label>
        <label>
          {t('mailbox.message')}
          <textarea name="message" required minLength={10} rows={5} />
        </label>
        <button className="primary-button" disabled={status === 'loading'} type="submit">
          <Mail size={16} />
          {status === 'loading' ? t('mailbox.sending') : t('mailbox.send')}
        </button>
        {message ? <p className={`form-status form-status-${status}`}>{message}</p> : null}
        {status === 'error' ? (
          <a className="text-link" href={`mailto:${fallbackEmail}`}>
            {t('mailbox.writeDirect', { email: fallbackEmail })}
          </a>
        ) : null}
      </form>
    </OverlayShell>
  );
}

function AboutOverlay() {
  const { t } = useTranslation();
  const { about } = useLocalized();
  return (
    <OverlayShell className="about-panel" title={about.name}>
      <img alt="" className="about-photo" src="/assets/Me/yo-400.webp" />
      <div className="about-copy">
        <p>{about.summary}</p>
        <p>{about.direction}</p>
        <div className="project-card-cta-row">
          <a className="card-toggle card-toggle-link" href={aboutProfile.github} rel="noreferrer" target="_blank">
            <Github size={16} /> GitHub
          </a>
          <a className="card-toggle card-toggle-link" href={aboutProfile.linkedin} rel="noreferrer" target="_blank">
            <Linkedin size={16} /> LinkedIn
          </a>
          <a className="card-toggle card-toggle-link" href={`mailto:${aboutProfile.email}`}>
            <Mail size={16} /> {t('about.email')}
          </a>
        </div>
      </div>
    </OverlayShell>
  );
}

function CloseUpBar({ title, hint, children, beside = false }: { title: string; hint: string; children?: ReactNode; beside?: boolean }) {
  const closeOverlay = usePortfolioStore((state) => state.closeOverlay);
  const { t } = useTranslation();
  return (
    <m.nav
      animate={{ opacity: 1, y: 0 }}
      aria-label={title}
      className={`closeup-bar ${beside ? 'is-beside' : ''}`.trim()}
      exit={{ opacity: 0, y: 16 }}
      initial={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.25 }}
    >
      <div className="closeup-bar-head">
        <p>
          <strong>{title}</strong> <span>{hint}</span>
        </p>
        <button className="closeup-back" onClick={closeOverlay} type="button">
          <X size={16} /> {t('closeup.back')}
        </button>
      </div>
      {children}
    </m.nav>
  );
}

/** The open book's pages as HTML, laid exactly over the 3D book once it has opened. */
function OpenBookPages({ book }: { book: SkillBook }) {
  const { t } = useTranslation();
  return (
    <div
      aria-label={book.title}
      className="book-pages"
      key={book.id}
      role="region"
      style={{ '--book-color': book.color, '--book-aspect': READING_FIT.aspect, '--book-h': READING_FIT.height, '--book-w': READING_FIT.width } as CSSProperties}
    >
      <div className="book-page book-page-left">
        <h3>{book.title}</h3>
        <span aria-label={t('skill.outOf', { level: book.level })} className="book-level">
          {Array.from({ length: 5 }, (_, i) => (
            <i className={i < book.level ? 'is-on' : ''} key={i} />
          ))}
        </span>
        <p>{book.reasoning}</p>
      </div>
      <ul className="book-page book-page-right" style={{ '--rows': Math.max(book.techs.length, 8) } as CSSProperties}>
        {book.techs.map((tech) => (
          <li key={tech}>
            {getTechIcon(tech) ? <TechIcon name={tech} size={18} /> : <span aria-hidden="true" className="book-bullet" />}
            {tech}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BookshelfOverlay() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const books = useMemo(() => skillBooks.map((book) => localized.skillBook(book)), [localized]);
  const focusedItem = usePortfolioStore((state) => state.focusedItem);
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const open = books.find((book) => book.id === focusedItem);

  return (
    <>
      <CloseUpBar hint={t('closeup.bookshelfHint')} title={t('closeup.bookshelf')}>
        <div className="closeup-chips" role="group" aria-label={t('closeup.skillBooks')}>
          {books.map((book) => (
            <button
              aria-pressed={book.id === focusedItem}
              key={book.id}
              onClick={() => setFocusedItem(book.id === focusedItem ? null : book.id)}
              style={{ '--chip-color': book.color } as CSSProperties}
              type="button"
            >
              {book.title}
            </button>
          ))}
        </div>
      </CloseUpBar>
      {open ? <OpenBookPages book={open} /> : null}
    </>
  );
}

/** The room's cork board and highlights wall: only the featured projects. */
/** A themed room's centerpiece seen up close: its projects are clickable in the scene. */
function CenterpieceOverlay() {
  const { t } = useTranslation();
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const openProject = usePortfolioStore((state) => state.openProject);
  const localized = useLocalized();
  const projects = portfolioProjects.filter((project) => project.themes.includes(currentRoomId as RoomTheme));
  const slugs = projects.map((project) => project.slug);
  return (
    <CloseUpBar hint={t('closeup.centerpieceHint')} title={t(`world.centerpiece.${currentRoomId}`)}>
      <div aria-label={t('closeup.centerpieceHint')} className="closeup-chips" role="group">
        {projects.map((project) => (
          <button key={project.slug} onClick={(event) => openProject(project.slug, slugs, originFromElement(event.currentTarget))} type="button">
            {localized.project(project).title.split(/[—–]/)[0]!.trim()}
          </button>
        ))}
      </div>
    </CloseUpBar>
  );
}

function PostersOverlay({ projects }: { projects: Project[] }) {
  const { t } = useTranslation();
  const featured = useMemo(() => projects.filter((project) => project.featured), [projects]);
  return (
    <OverlayShell className="project-board-panel" title={t('panel.posters')} wide>
      <ProjectBoard projects={featured} />
    </OverlayShell>
  );
}

function FutureOverlay() {
  const { t } = useTranslation();
  const { futureIdeas: ideas } = useLocalized();
  return (
    <OverlayShell title={t('panel.dreams')}>
      <div className="stack-list">
        {ideas.map((idea) => (
          <article className="detail-card" key={idea}>
            <p>{idea}</p>
          </article>
        ))}
      </div>
    </OverlayShell>
  );
}

function RecruiterOverlay(props: PortfolioOverlayProps) {
  const { t } = useTranslation();
  const { about } = useLocalized();
  return (
    <OverlayShell title={t('panel.recruiter')} wide>
      <DataNotice {...props} />
      <div className="recruiter-summary">
        <section>
          <h3>{t('recruiterPanel.about')}</h3>
          <p>{about.summary}</p>
        </section>
        <section>
          <h3>{t('recruiterPanel.proof')}</h3>
          <div className="project-grid compact">
            {props.projects.map((project) => (
              <article className="detail-card" key={project.id}>
                <h4>{project.title}</h4>
                <p>{project.description}</p>
                <ChipList items={project.stack} label={t('project.stackLabel', { title: project.title })} />
              </article>
            ))}
          </div>
        </section>
        <section>
          <h3>{t('recruiterPanel.direction')}</h3>
          <p>{t('recruiterPanel.directionText')}</p>
        </section>
      </div>
    </OverlayShell>
  );
}

/** The one place for preferences: your name tag, the language and the music. */
function SettingsOverlay() {
  const { t } = useTranslation();
  const muted = usePortfolioStore((state) => state.muted);
  const setMuted = usePortfolioStore((state) => state.setMuted);
  const currentTrackIndex = usePortfolioStore((state) => state.currentTrackIndex);
  const setCurrentTrackIndex = usePortfolioStore((state) => state.setCurrentTrackIndex);
  const name = useCharacterStore((state) => state.name);
  const setName = useCharacterStore((state) => state.setName);
  const [draft, setDraft] = useState(name);
  const trackIndex = normalizeTrackIndex(currentTrackIndex);

  return (
    <OverlayShell className="settings-panel" title={t('panel.settings')}>
      <form
        className="settings-section"
        onSubmit={(event) => {
          event.preventDefault();
          setName(draft.trim() || t('nameTag.visitor'));
        }}
      >
        <label htmlFor="settings-name">{t('settings.name')}</label>
        <div className="settings-name-row">
          <input id="settings-name" maxLength={20} onChange={(event) => setDraft(event.target.value)} value={draft} />
          <button className="card-toggle" disabled={draft.trim() === name} type="submit">
            {t('settings.save')}
          </button>
        </div>
      </form>
      <div className="settings-section">
        <span className="settings-label">{t('settings.language')}</span>
        <LangSwitch />
      </div>
      <div className="settings-section">
        <span className="settings-label">{t('settings.music')}</span>
        <ul className="settings-tracks">
          {musicTracks.map((track, index) => {
            const playing = index === trackIndex && !muted;
            return (
              <li key={track.title}>
                <button
                  aria-pressed={playing}
                  className={index === trackIndex ? 'is-current' : ''}
                  onClick={() => {
                    if (index === trackIndex) setMuted(!muted);
                    else {
                      setCurrentTrackIndex(index);
                      setMuted(false);
                    }
                  }}
                  type="button"
                >
                  {playing ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
                  <span>
                    <strong>{track.title}</strong> {track.artist}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <VolumeMixer />
      </div>
    </OverlayShell>
  );
}

const GOAL_STATUS_COLUMNS = ['planned', 'in_progress', 'done'] as const;

function GoalsOverlay() {
  const { goals: rawGoals, loading, error, usingFallback } = useGoalsAndTrophies();
  const { t } = useTranslation();
  const localized = useLocalized();
  const goals = useMemo(() => rawGoals.map((goal) => localized.goal(goal)), [rawGoals, localized]);
  const setOverlay = usePortfolioStore((state) => state.setOverlay);

  return (
    <OverlayShell title={t('panel.visionBoard')} wide>
      <DataNotice error={error} loading={loading} usingFallback={usingFallback} />
      <div className="project-grid">
        {GOAL_STATUS_COLUMNS.map((status) => {
          const columnGoals = goals
            .filter((goal) => goal.status === status)
            .sort((a, b) => a.orderIndex - b.orderIndex);

          return (
            <section key={status}>
              <h3>
                <Target size={18} /> {t(`goals.${status}`)}
              </h3>
              {columnGoals.length === 0 ? (
                <p className="muted">{t('goals.empty')}</p>
              ) : (
                columnGoals.map((goal) => (
                  <article className="detail-card" key={goal.id}>
                    <div className="card-heading">
                      <h4>{goal.title}</h4>
                      <span>{goal.category}</span>
                    </div>
                    <p>{goal.description}</p>
                    <p className="muted">{t('goals.target', { date: formatTimelineDate(goal.targetDate ?? null) })}</p>
                    {goal.status === 'done' && goal.trophyId ? (
                      <button
                        className="card-toggle"
                        onClick={() => setOverlay('trophies')}
                        type="button"
                      >
                        <Trophy size={16} /> {t('goals.viewTrophy')}
                      </button>
                    ) : null}
                  </article>
                ))
              )}
            </section>
          );
        })}
      </div>
    </OverlayShell>
  );
}

const trophyProjects = new Map(portfolioTrophies.map((trophy) => [trophy.title, trophy.projects ?? []]));
const projectsBySlug = new Map(portfolioProjects.map((project) => [project.slug, project]));

function TrophyStory({ trophy: rawTrophy }: { trophy: TrophyItem }) {
  const openProject = usePortfolioStore((state) => state.openProject);
  const { t } = useTranslation();
  const localized = useLocalized();
  const trophy = localized.trophy(rawTrophy);
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const style = trophyStyle(trophy.category, trophy.icon);
  const projects = (trophyProjects.get(rawTrophy.title) ?? [])
    .map((slug) => projectsBySlug.get(slug))
    .filter((project) => project !== undefined)
    .map((project) => ({ ...localized.project(project), highlight: localized.extra(project.slug)?.highlight ?? project.highlight }));

  return (
    <m.article
      animate={{ opacity: 1, x: 0, y: 0 }}
      aria-label={trophy.title}
      className="trophy-story"
      exit={{ opacity: 0, x: 24 }}
      initial={{ opacity: 0, x: 24 }}
      key={trophy.id}
      style={{ '--trophy-color': style.deep } as unknown as MotionStyle}
      transition={{ duration: 0.28 }}
    >
      <button aria-label={t('trophy.close')} className="trophy-story-close" onClick={() => setFocusedItem(null)} type="button">
        <X size={18} />
      </button>
      <header>
        <TrophyBadge category={trophy.category} shape={trophy.icon} size={60} />
        <div>
          <p className="trophy-row-meta">
            {t(`trophy.categories.${trophy.category.trim().toLowerCase()}`, { defaultValue: style.label })} · {formatTimelineDate(trophy.dateEarned)}
          </p>
          <h3>{trophy.title}</h3>
        </div>
      </header>
      <p>{trophy.description}</p>
      {projects.length ? (
        <section className="trophy-project">
          <p className="trophy-project-kicker">{t('trophy.behind')}</p>
          <ul className="project-list">
            {projects.map((project) => (
              <li key={project.slug}>
                <ProjectRow
                  onOpen={(row) => openProject(project.slug, projects.map((item) => item.slug), originFromElement(row))}
                  project={project}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {trophy.proofUrl && !projects.some((project) => project.githubUrl === trophy.proofUrl || project.liveUrl === trophy.proofUrl) ? (
        <a className="trophy-proof trophy-story-proof" href={trophy.proofUrl} rel="noreferrer" target="_blank">
          {t('trophy.proof')} <ExternalLink size={13} />
        </a>
      ) : null}
      {projects.length === 0 && !trophy.proofUrl ? <p className="muted">{t('trophy.noLink')}</p> : null}
    </m.article>
  );
}

function TrophiesOverlay() {
  const { trophies } = useGoalsAndTrophies();
  const { t } = useTranslation();
  const localized = useLocalized();
  const focusedItem = usePortfolioStore((state) => state.focusedItem);
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const picked = trophies.find((trophy) => trophy.id === focusedItem);

  return (
    <>
      <CloseUpBar beside={Boolean(picked)} hint={t('closeup.trophyHint')} title={t('closeup.trophyShelf')}>
        {/* the same trophies as readable chips: small plaques are hard to read on a phone */}
        <div aria-label={t('closeup.trophyShelf')} className="closeup-chips" role="group">
          {trophies.map((trophy) => (
            <button aria-pressed={trophy.id === focusedItem} key={trophy.id} onClick={() => setFocusedItem(trophy.id === focusedItem ? null : trophy.id)} type="button">
              {localized.trophy(trophy).title}
            </button>
          ))}
        </div>
      </CloseUpBar>
      <AnimatePresence mode="wait">{picked ? <TrophyStory trophy={picked} /> : null}</AnimatePresence>
    </>
  );
}

function PostsOverlay() {
  const { posts: rawPosts, loading, error, usingFallback } = useBlogData();
  const { t } = useTranslation();
  const localized = useLocalized();
  const posts = useMemo(() => rawPosts.map((post) => localized.post(post)), [rawPosts, localized]);

  return (
    <OverlayShell title={t('panel.bulletin')} wide>
      <DataNotice error={error} loading={loading} usingFallback={usingFallback} />
      <div className="grid-list">
        {posts.map((post) => (
          <article className="detail-card" key={post.id}>
            <div className="card-heading">
              <h3>{post.title}</h3>
              <span>{formatTimelineDate(post.publishedAt)}</span>
            </div>
            <p>{post.body}</p>
          </article>
        ))}
      </div>
    </OverlayShell>
  );
}

function DevlogOverlay() {
  const { devlog, loading, error, usingFallback } = useBlogData();
  const { t } = useTranslation();

  return (
    <OverlayShell title={t('panel.activity')} wide>
      <DataNotice error={error} loading={loading} usingFallback={usingFallback} />
      <div className="grid-list">
        {devlog.map((entry) => (
          <article className="detail-card" key={entry.id}>
            <div className="card-heading">
              <h3>
                <GitCommit size={18} /> {entry.repo}
              </h3>
              <span>{formatTimelineDate(entry.createdAt)}</span>
            </div>
            <p>{entry.message}</p>
            <p className="muted">
              {entry.branch} · {t('devlog.commits', { count: entry.commitCount })}
            </p>
            <a className="card-toggle" href={entry.commitUrl} rel="noreferrer" target="_blank">
              {entry.commitSha.slice(0, 7)} <ExternalLink size={16} />
            </a>
          </article>
        ))}
      </div>
    </OverlayShell>
  );
}

export function PortfolioOverlay(rawProps: PortfolioOverlayProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  // Spanish text is merged once here; every panel below reads the localized lists
  const props = useMemo(
    () => ({
      ...rawProps,
      projects: rawProps.projects.map((project) => localized.project(project)),
      skills: rawProps.skills.map((skill) => localized.skill(skill)),
      experiences: rawProps.experiences.map((experience) => localized.experience(experience)),
    }),
    [rawProps, localized],
  );
  const activeOverlay = usePortfolioStore((state) => state.activeOverlay);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);

  const overlayMap: Record<Exclude<OverlayType, null>, ReactNode> = {
    computer: <ComputerOverlay {...props} />,
    projects: <ProjectsOverlay {...props} />,
    mailbox: <MailboxOverlay />,
    about: <AboutOverlay />,
    bookshelf: <BookshelfOverlay />,
    posters: <PostersOverlay projects={props.projects} />,
    future: <FutureOverlay />,
    settings: <SettingsOverlay />,
    recruiter: <RecruiterOverlay {...props} />,
    goals: <GoalsOverlay />,
    trophies: <TrophiesOverlay />,
    posts: <PostsOverlay />,
    devlog: <DevlogOverlay />,
    rooms: <RoomsOverlay projects={props.projects} />,
    theme: <ThemeOverlay {...props} />,
    centerpiece: <CenterpieceOverlay />,
    switch: (
      <Suspense fallback={<OverlayShell title={t('panel.battle')} wide><p>{t('panel.battleLoading')}</p></OverlayShell>}>
        <PokemonOverlay />
      </Suspense>
    ),
  };

  const closeUp = Boolean(getFocusView(activeOverlay, currentRoomId));

  return (
    <>
      <AnimatePresence>
        {activeOverlay ? (
          // keyed per panel, so a panel that is leaving finishes its own exit animation
          <div className={`overlay-backdrop ${closeUp ? 'is-closeup' : ''}`.trim()} key={activeOverlay}>
            {overlayMap[activeOverlay]}
          </div>
        ) : null}
      </AnimatePresence>
      <ProjectPage projects={props.projects} />
    </>
  );
}
