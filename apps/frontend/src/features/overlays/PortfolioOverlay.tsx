'use client';

import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { Suspense, createContext, lazy, useContext, useMemo, useState } from 'react';
import { AnimatePresence, m, type MotionStyle } from 'framer-motion';
import { ArrowRight, ExternalLink, GitCommit, Github, Mail, Play, Target, Trophy, X } from 'lucide-react';
import { portfolioProjects, portfolioThemes, portfolioTrophies, type Experience, type Project, type RoomTheme, type Skill, type Trophy as TrophyItem } from '@portfolio/shared';
import { sendMessage } from '@/lib/api';
import { aboutProfile, futureIdeas, knowledgeNotes } from '@/lib/portfolio-fallback';
import { useBlogData } from '@/lib/useBlogData';
import { useGoalsAndTrophies } from '@/lib/useGoalsAndTrophies';
import { TechChips, TechIcon, getTechIcon } from '@/lib/tech-icons';
import { projectsUsing, skillBooks } from '@/lib/bookshelf';
import { TrophyBadge, trophyStyle } from '@/lib/trophy-style';
import { getFocusView } from '@/features/room/focus';
import { VolumeMixer } from '@/components/VolumeMixer';
import { usePortfolioStore, type OverlayType, type RoomId } from '@/lib/store';

const PokemonOverlay = lazy(() => import('@/features/pokemon/PokemonOverlay'));

type PortfolioOverlayProps = {
  projects: Project[];
  skills: Skill[];
  experiences: Experience[];
  loading: boolean;
  error: string | null;
  usingFallback: boolean;
};

/** True while the camera is in a furniture close-up: panels become a light HUD over the scene. */
const CloseUpContext = createContext(false);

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
        <div>
          <p className="eyebrow">Portfolio Room</p>
          <h2>{title}</h2>
        </div>
        <button
          aria-label="Close overlay"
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
  if (loading) {
    return <p className="data-notice">Loading live API data…</p>;
  }

  if (error) {
    return (
      <p className="data-notice data-notice-error">
        API unavailable: {error}. Showing seeded fallback content.
      </p>
    );
  }

  if (usingFallback) {
    return <p className="data-notice">Showing local portfolio seed data.</p>;
  }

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
  if (!value) return 'Present';

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function shortenText(value: string, maxLength: number) {
  if (value.length <= maxLength) return value;

  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
}

function ProjectPreview({ project, label }: { project: Project; label?: string }) {
  const mediaUrl = project.gifDemo ?? project.thumbnail ?? project.media[0]?.url;
  const mediaLabel =
    label ??
    (project.gifDemo ? 'GIF demo' : project.featured ? 'Featured project' : 'Project media');

  const isVideo = mediaUrl?.match(/\.(mp4|webm|ogg)$/i);

  return (
    <div className={`project-thumb ${mediaUrl ? 'project-thumb-media' : ''}`}>
      {mediaUrl ? (
        isVideo ? (
          <video autoPlay loop muted playsInline className="project-thumb-video" src={mediaUrl} />
        ) : (
          <div
            className="project-thumb-bg"
            style={{
              backgroundImage: `linear-gradient(rgba(17, 19, 24, 0.08), rgba(17, 19, 24, 0.78)), url("${mediaUrl}")`,
            }}
          />
        )
      ) : null}
      <span className="project-thumb-label">{mediaLabel}</span>
    </div>
  );
}

function SkillCard({ skill }: { skill: Skill }) {
  const [expanded, setExpanded] = useState(false);
  const level = Math.min(5, Math.max(1, skill.level));
  const previewReasoning = shortenText(skill.reasoning, 120);

  return (
    <article className={`detail-card skill-card ${expanded ? 'is-expanded' : ''}`}>
      <div className="card-heading">
        <h3>{skill.name}</h3>
        <span>{skill.category}</span>
      </div>
      <div aria-label={`${level} out of 5`} className="meter">
        <span style={{ width: `${level * 20}%` }} />
      </div>
      <p>{expanded ? skill.reasoning : previewReasoning}</p>
      {!expanded ? (
        <p className="card-more-hint">Click to know more about where this shows up.</p>
      ) : null}
      {expanded ? <ChipList items={skill.appliedIn} label={`${skill.name} applied in`} /> : null}
      <button
        aria-expanded={expanded}
        className="card-toggle"
        onClick={() => setExpanded((current) => !current)}
        type="button"
      >
        {expanded ? 'Show less' : 'Know more'}
      </button>
    </article>
  );
}

function TerminalPane({ projects, skills }: { projects: Project[]; skills: Skill[] }) {
  const [lines, setLines] = useState<string[]>([
    'portfolio@room:~$ help',
    'Commands: help, about, projects, skills, contact, resume, github, clear',
  ]);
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
      nextLines.push('Commands: help, about, projects, skills, contact, resume, github, clear');
    } else if (normalized === 'about') {
      nextLines.push(aboutProfile.summary);
    } else if (normalized === 'projects') {
      nextLines.push(projects.map((project) => `- ${project.title}`).join('\n'));
    } else if (normalized === 'skills') {
      nextLines.push(skills.map((skill) => `- ${skill.name}: ${skill.reasoning}`).join('\n'));
    } else if (normalized === 'contact') {
      nextLines.push(aboutProfile.contact);
    } else if (normalized === 'resume') {
      nextLines.push('Resume path: /resume.pdf');
    } else if (normalized === 'github') {
      nextLines.push('GitHub: https://github.com/eldmark');
    } else {
      nextLines.push(`Unknown command: ${normalized}`);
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
          aria-label="Terminal command"
          autoComplete="off"
          onChange={(event) => setCommand(event.target.value)}
          value={command}
        />
      </form>
    </div>
  );
}

function TimelinePane({ experiences }: { experiences: Experience[] }) {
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
            <ChipList items={experience.technologies} label={`${experience.role} technologies`} />
          </div>
        </article>
      ))}
    </div>
  );
}

function ContactPane() {
  const setOverlay = usePortfolioStore((state) => state.setOverlay);

  return (
    <div className="grid-list">
      <article className="detail-card">
        <h3>Direct Contact</h3>
        <p>{aboutProfile.contact}</p>
        <div className="link-row">
          <button className="secondary-button" onClick={() => setOverlay('mailbox')} type="button">
            <Mail size={16} /> Open mailbox
          </button>
          <a
            className="text-link"
            href="https://github.com/eldmark"
            rel="noreferrer"
            target="_blank"
          >
            <Github size={16} /> GitHub profile
          </a>
        </div>
      </article>
      <article className="detail-card">
        <h3>Availability</h3>
        <p>
          I am currently open to new opportunities and collaborations. Feel free to reach out via
          the mailbox or GitHub.
        </p>
      </article>
    </div>
  );
}

function ComputerOverlay(props: PortfolioOverlayProps) {
  const [tab, setTab] = useState<
    'experience' | 'timeline' | 'skills' | 'resume' | 'contact' | 'terminal'
  >('experience');

  return (
    <OverlayShell title="Main Computer" wide>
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
              {item}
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
              <ChipList items={experience.technologies} label={`${experience.role} technologies`} />
            </article>
          ))}
        </div>
      ) : null}
      {tab === 'timeline' ? <TimelinePane experiences={props.experiences} /> : null}
      {tab === 'skills' ? <SkillsGrid skills={props.skills} /> : null}
      {tab === 'resume' ? (
        <div className="detail-card">
          <h3>Resume</h3>
          <p>
            Download my latest resume to see a detailed breakdown of my experience, education, and
            technical skills.
          </p>
          <a className="text-link" href="/resume.pdf" target="_blank" rel="noreferrer">
            Open resume file <ArrowRight size={16} />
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

function ProjectCard({ project }: { project: Project }) {
  const [expanded, setExpanded] = useState(false);
  const visibleStack = expanded ? project.stack : project.stack.slice(0, 4);
  const hiddenStackCount = project.stack.length - visibleStack.length;
  const contentId = `project-card-${project.id}`;

  return (
    <article
      className={`project-card poster-card ${project.featured ? 'is-featured' : ''} ${expanded ? 'is-expanded' : ''}`}
    >
      <ProjectPreview label="Featured highlight" project={project} />
      <div className="project-card-body" id={contentId}>
        <div className="card-heading">
          <div>
            <p className="card-kicker">Featured Case</p>
            <h3>{project.title}</h3>
          </div>
          <span>{project.stack[0] ?? 'Full stack'}</span>
        </div>
        <p className="project-card-summary">{shortenText(project.description, 140)}</p>
        {!expanded ? (
          <p className="card-more-hint">Click to know more about the architecture and stack.</p>
        ) : null}
        {expanded ? (
          <>
            <section className="project-card-section">
              <h4>Architecture</h4>
              <p>{project.architecture}</p>
            </section>
            <section className="project-card-section">
              <h4>Technical Challenges</h4>
              <ChipList items={project.challenges} label={`${project.title} challenges`} />
            </section>
            <section className="project-card-section">
              <h4>Stack Reasoning</h4>
              <p>{project.stackReasoning}</p>
            </section>
          </>
        ) : null}
        <TechChips items={visibleStack} label={`${project.title} stack`} />
        {!expanded && hiddenStackCount > 0 ? (
          <p className="card-more-hint">+{hiddenStackCount} more technologies available.</p>
        ) : null}
        <div className="project-card-cta-row">
          <button
            aria-controls={contentId}
            aria-expanded={expanded}
            className="card-toggle"
            onClick={() => setExpanded((current) => !current)}
            type="button"
          >
            {expanded ? 'Show less' : 'Know more'}
          </button>
          {project.githubUrl ? (
            <a
              className="card-toggle card-toggle-link"
              href={project.githubUrl}
              rel="noreferrer"
              target="_blank"
            >
              <Github size={16} /> GitHub
            </a>
          ) : null}
        </div>
        {expanded && project.liveUrl ? (
          <div className="link-row project-card-actions">
            <a href={project.liveUrl} rel="noreferrer" target="_blank">
              <ExternalLink size={16} /> Live
            </a>
          </div>
        ) : null}
      </div>
    </article>
  );
}

const projectExtras = new Map(portfolioProjects.map((project) => [project.slug, project]));
const themeAccent = new Map(portfolioThemes.map((theme) => [theme.id, theme.accent]));

type Slide = { kind: 'video' | 'image'; src: string; alt: string; poster?: string };

function posterFor(video: string) {
  const name = video.split('/').pop()?.replace(/\.(webm|mp4)$/i, '');
  return name ? `/assets/demos/posters/${name}.webp` : undefined;
}

function projectSlides(project: Project): Slide[] {
  const slides: Slide[] = [];
  const isVideo = project.gifDemo?.match(/\.(mp4|webm)$/i);
  if (project.gifDemo && isVideo) {
    slides.push({ kind: 'video', src: project.gifDemo, alt: `${project.title} demo`, poster: project.thumbnail ?? posterFor(project.gifDemo) });
  }
  if (project.thumbnail) slides.push({ kind: 'image', src: project.thumbnail, alt: project.title });
  for (const item of projectExtras.get(project.slug)?.gallery ?? []) slides.push({ kind: 'image', ...item });
  return slides;
}

function projectCover(project: Project) {
  if (project.thumbnail) return project.thumbnail;
  if (project.gifDemo?.match(/\.(mp4|webm)$/i)) return posterFor(project.gifDemo);
  return undefined;
}

function ProjectCover({ project }: { project: Project }) {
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
            <Play size={12} /> Demo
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
  const slides = useMemo(() => projectSlides(project), [project]);
  const [index, setIndex] = useState(0);
  const demoUrl = projectExtras.get(project.slug)?.demoUrl;
  const current = slides[index];
  if (!current && !demoUrl) return null;

  return (
    <section className="project-media" aria-label={`${project.title} media`}>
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
        <div className="project-media-strip" role="group" aria-label="Choose media">
          {slides.map((slide, slideIndex) => (
            <button
              aria-label={slide.kind === 'video' ? 'Play the demo clip' : slide.alt}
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
          <Play size={14} /> Watch the full demo on YouTube <ExternalLink size={13} />
        </a>
      ) : null}
    </section>
  );
}

function ProjectBoardCard({ project }: { project: Project }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = `project-board-card-${project.id}`;
  const extras = projectExtras.get(project.slug);

  return (
    <article
      className={`project-card board-project-card ${project.featured ? 'is-featured' : ''} ${expanded ? 'is-expanded' : ''}`}
    >
      {expanded ? <ProjectMediaViewer project={project} /> : <ProjectCover project={project} />}
      <div className="project-card-body" id={contentId}>
        <div className="card-heading">
          <div>
            <p className="card-kicker">
              {extras?.year ?? ''}
              {extras?.highlight ? ` · ${extras.highlight}` : ''}
            </p>
            <h3>{project.title}</h3>
          </div>
        </div>
        <p className="project-card-summary">{project.description}</p>
        <TechChips items={project.stack} label={`${project.title} stack`} limit={expanded ? undefined : 5} />
        {expanded ? (
          <>
            <section className="project-card-section">
              <h4>Architecture</h4>
              <p>{project.architecture}</p>
            </section>
            <section className="project-card-section">
              <h4>Features</h4>
              <ChipList items={project.challenges} label={`${project.title} features`} />
            </section>
            <section className="project-card-section">
              <h4>Stack Reasoning</h4>
              <p>{project.stackReasoning}</p>
            </section>
          </>
        ) : null}
        <div className="project-card-cta-row">
          <button
            aria-controls={contentId}
            aria-expanded={expanded}
            className="card-toggle"
            onClick={() => setExpanded((current) => !current)}
            type="button"
          >
            {expanded ? 'Show less' : 'Know more'}
          </button>
          {project.githubUrl ? (
            <a className="card-toggle card-toggle-link" href={project.githubUrl} rel="noreferrer" target="_blank">
              <Github size={16} /> GitHub
            </a>
          ) : null}
          {project.liveUrl ? (
            <a className="card-toggle card-toggle-link" href={project.liveUrl} rel="noreferrer" target="_blank">
              <ExternalLink size={16} /> Live
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function ProjectsOverlay(props: PortfolioOverlayProps) {
  return (
    <OverlayShell className="project-board-panel" title="Project Board" wide>
      <DataNotice {...props} />
      <div className="project-grid project-board-grid">
        {props.projects.map((project) => (
          <ProjectBoardCard key={project.id} project={project} />
        ))}
      </div>
    </OverlayShell>
  );
}

const projectThemes = new Map(portfolioProjects.map((project) => [project.slug, project.themes]));

function projectsForTheme(projects: Project[], theme: RoomTheme) {
  return projects.filter((project) => projectThemes.get(project.slug)?.includes(theme));
}

function RoomsOverlay({ projects }: { projects: Project[] }) {
  const setRoom = usePortfolioStore((state) => state.setRoom);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const destinations: { id: RoomId; kicker: string; title: string; body: string; meta: string; accent: string }[] = [
    {
      id: 'main',
      kicker: 'Developer Room',
      title: 'Back to my room',
      body: 'Desk, resume, mailbox and the posters of my best work',
      meta: 'Go back',
      accent: '#FFB55E',
    },
    ...portfolioThemes.map((theme) => ({
      id: theme.id,
      kicker: theme.room,
      title: theme.title,
      body: theme.tagline,
      meta: `${projectsForTheme(projects, theme.id).length} projects`,
      accent: theme.accent,
    })),
    {
      id: 'archive',
      kicker: 'Archive Room',
      title: 'Goals, trophies and notes',
      body: 'Vision board, trophy shelf, blog and the dev activity feed',
      meta: 'Enter',
      accent: '#B0FFFE',
    },
  ];

  return (
    <OverlayShell className="rooms-panel" title="Hallway" wide>
      <p className="rooms-intro">
        Each room follows one version of my CV. Pick the one closest to the role you are hiring for.
      </p>
      <div className="rooms-grid">
        {destinations.map((room) => {
          const here = room.id === currentRoomId;
          return (
            <button
              aria-current={here ? 'location' : undefined}
              className={`room-card ${room.id === 'archive' ? 'room-card-archive' : ''} ${here ? 'is-here' : ''}`.trim()}
              disabled={here}
              key={room.id}
              onClick={() => setRoom(room.id)}
              style={{ '--room-accent': room.accent } as CSSProperties}
              type="button"
            >
              <span className="room-card-kicker">{room.kicker}</span>
              <strong>{room.title}</strong>
              <span>{room.body}</span>
              <span className="room-card-meta">
                {here ? (
                  'You are here'
                ) : (
                  <>
                    {room.meta} <ArrowRight size={14} />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </OverlayShell>
  );
}

function ThemeOverlay(props: PortfolioOverlayProps) {
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const theme = portfolioThemes.find((item) => item.id === currentRoomId);
  if (!theme) return <ProjectsOverlay {...props} />;
  const projects = projectsForTheme(props.projects, theme.id);

  return (
    <OverlayShell className="project-board-panel theme-panel" title={theme.room} wide>
      <header className="theme-panel-head" style={{ '--room-accent': theme.accent } as CSSProperties}>
        <p className="card-kicker">{theme.title}</p>
        <p>{theme.tagline}</p>
        <details className="theme-skills-toggle" open={typeof window === 'undefined' || window.matchMedia('(min-width: 761px)').matches}>
          <summary>Skills from this CV</summary>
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
      <div className="project-grid project-board-grid">
        {projects.map((project) => (
          <ProjectBoardCard key={project.id} project={project} />
        ))}
      </div>
    </OverlayShell>
  );
}

function MailboxOverlay() {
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
        setMessage(
          `Resend is not available right now. You can email me directly at ${result.contactEmail}.`,
        );
      } else {
        setStatus('success');
        setMessage('Message sent successfully. I will get back to you soon!');
      }
      form.reset();
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof Error
          ? `${error.message} You can email me directly at ${fallbackEmail}.`
          : `Message failed. You can email me directly at ${fallbackEmail}.`,
      );
    }
  }

  return (
    <OverlayShell title="Mailbox">
      <form className="contact-form" onSubmit={submitMessage}>
        <label>
          Name
          <input name="name" required minLength={2} />
        </label>
        <label>
          Email
          <input name="email" required type="email" />
        </label>
        <label>
          Message
          <textarea name="message" required minLength={10} rows={5} />
        </label>
        <button className="primary-button" disabled={status === 'loading'} type="submit">
          <Mail size={16} />
          {status === 'loading' ? 'Sending…' : 'Send message'}
        </button>
        {message ? <p className={`form-status form-status-${status}`}>{message}</p> : null}
        {status === 'error' ? (
          <a className="text-link" href={`mailto:${fallbackEmail}`}>
            Write me directly at {fallbackEmail}
          </a>
        ) : null}
      </form>
    </OverlayShell>
  );
}

function AboutOverlay() {
  return (
    <OverlayShell title="Wall Portrait">
      <div className="dialogue-box">
        <p className="speaker">{aboutProfile.name}</p>
        <p>{aboutProfile.summary}</p>
        <p>{aboutProfile.direction}</p>
        <p className="muted">{aboutProfile.contact}</p>
      </div>
    </OverlayShell>
  );
}

function CloseUpBar({ title, hint, children, beside = false }: { title: string; hint: string; children?: ReactNode; beside?: boolean }) {
  const closeOverlay = usePortfolioStore((state) => state.closeOverlay);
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
          <X size={16} /> Back to the room
        </button>
      </div>
      {children}
    </m.nav>
  );
}

function BookshelfCloseUp() {
  const focusedItem = usePortfolioStore((state) => state.focusedItem);
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const open = skillBooks.find((book) => book.id === focusedItem);

  return (
    <CloseUpBar hint="Rest the cursor on a book to open it. Click outside to close it." title="Bookshelf">
      <div className="closeup-chips" role="group" aria-label="Skill books">
        {skillBooks.map((book) => (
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
      {/* the pages are painted in 3D; screen readers get the same content here */}
      <div aria-live="polite" className="sr-only">
        {open ? `${open.title}: ${open.reasoning} Technologies: ${open.techs.join(', ')}.` : ''}
      </div>
    </CloseUpBar>
  );
}

function BookshelfOverlay({ skills }: { skills: Skill[] }) {
  const closeUp = useContext(CloseUpContext);
  const [selected, setSelected] = useState<string | null>(null);
  if (closeUp) return <BookshelfCloseUp />;
  const selectedProjects = selected ? projectsUsing(selected) : [];

  return (
    <OverlayShell className="bookshelf-panel" title="Bookshelf">
      {selected ? (
        <section className="shelf-selected" aria-live="polite">
          <TechIcon name={selected} size={28} />
          <div>
            <h3>{selected}</h3>
            <p>
              {selectedProjects.length > 0
                ? `Used in ${selectedProjects.join(', ')}.`
                : 'Part of my toolkit; no public project lists it in its stack yet.'}
            </p>
          </div>
        </section>
      ) : null}
      <div className="shelf-groups">
        {skills.map((skill) => (
          <section className="shelf-group" key={skill.id}>
            <header>
              <h3>{skill.name}</h3>
              <span aria-label={`${skill.level} out of 5`} className="shelf-level">
                {'●'.repeat(skill.level)}
                <span>{'●'.repeat(5 - skill.level)}</span>
              </span>
            </header>
            <p>{skill.reasoning}</p>
            <ul className="shelf-techs">
              {skill.appliedIn.map((tech) => (
                <li key={tech}>
                  <button aria-pressed={selected === tech} onClick={() => setSelected(selected === tech ? null : tech)} type="button">
                    {getTechIcon(tech) ? <TechIcon name={tech} size={14} /> : null}
                    {tech}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <details className="shelf-notes">
        <summary>Notes from the margins</summary>
        {knowledgeNotes.map((note) => (
          <article key={note.title}>
            <h4>{note.title}</h4>
            <p>{note.body}</p>
          </article>
        ))}
      </details>
    </OverlayShell>
  );
}

function PostersOverlay({ projects }: { projects: Project[] }) {
  const featured = useMemo(() => projects.filter((project) => project.featured), [projects]);

  return (
    <OverlayShell title="Posters" wide>
      <div className="project-grid">
        {featured.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </OverlayShell>
  );
}

function FutureOverlay() {
  return (
    <OverlayShell title="Dream Projects">
      <div className="stack-list">
        {futureIdeas.map((idea) => (
          <article className="detail-card" key={idea}>
            <p>{idea}</p>
          </article>
        ))}
      </div>
    </OverlayShell>
  );
}

function RecruiterOverlay(props: PortfolioOverlayProps) {
  return (
    <OverlayShell title="Recruiter Mode" wide>
      <DataNotice {...props} />
      <div className="recruiter-summary">
        <section>
          <h3>About</h3>
          <p>{aboutProfile.summary}</p>
        </section>
        <section>
          <h3>Proof Of Work</h3>
          <div className="project-grid compact">
            {props.projects.map((project) => (
              <article className="detail-card" key={project.id}>
                <h4>{project.title}</h4>
                <p>{project.description}</p>
                <ChipList items={project.stack} label={`${project.title} stack`} />
              </article>
            ))}
          </div>
        </section>
        <section>
          <h3>Technical Direction</h3>
          <p>
            The portfolio is built as a real full-stack product: typed contracts, REST API, database
            persistence, Dockerized services, and a UI that demonstrates async behavior.
          </p>
        </section>
      </div>
    </OverlayShell>
  );
}

function SettingsOverlay() {
  const muted = usePortfolioStore((state) => state.muted);
  const setMuted = usePortfolioStore((state) => state.setMuted);

  return (
    <OverlayShell title="Settings">
      <label className="setting-row">
        <span>Audio muted</span>
        <input
          checked={muted}
          onChange={(event) => setMuted(event.target.checked)}
          type="checkbox"
        />
      </label>
      <p className="muted">
        Playlist loaded from local audio assets: Glownes, The Flow, and The Waves.
      </p>
      <VolumeMixer />
    </OverlayShell>
  );
}

const GOAL_STATUS_COLUMNS: { status: 'planned' | 'in_progress' | 'done'; label: string }[] = [
  { status: 'planned', label: 'Planned' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'done', label: 'Done' },
];

function GoalsOverlay() {
  const { goals, loading, error, usingFallback } = useGoalsAndTrophies();
  const setOverlay = usePortfolioStore((state) => state.setOverlay);

  return (
    <OverlayShell title="Vision Board" wide>
      <DataNotice error={error} loading={loading} usingFallback={usingFallback} />
      <div className="project-grid">
        {GOAL_STATUS_COLUMNS.map((column) => {
          const columnGoals = goals
            .filter((goal) => goal.status === column.status)
            .sort((a, b) => a.orderIndex - b.orderIndex);

          return (
            <section key={column.status}>
              <h3>
                <Target size={18} /> {column.label}
              </h3>
              {columnGoals.length === 0 ? (
                <p className="muted">Nothing here yet.</p>
              ) : (
                columnGoals.map((goal) => (
                  <article className="detail-card" key={goal.id}>
                    <div className="card-heading">
                      <h4>{goal.title}</h4>
                      <span>{goal.category}</span>
                    </div>
                    <p>{goal.description}</p>
                    <p className="muted">Target: {formatTimelineDate(goal.targetDate ?? null)}</p>
                    {goal.status === 'done' && goal.trophyId ? (
                      <button
                        className="card-toggle"
                        onClick={() => setOverlay('trophies')}
                        type="button"
                      >
                        <Trophy size={16} /> View trophy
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

function TrophyStory({ trophy }: { trophy: TrophyItem }) {
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const style = trophyStyle(trophy.category);
  const projects = (trophyProjects.get(trophy.title) ?? []).map((slug) => projectsBySlug.get(slug)).filter((project) => project !== undefined);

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
      <button aria-label="Close this trophy" className="trophy-story-close" onClick={() => setFocusedItem(null)} type="button">
        <X size={18} />
      </button>
      <header>
        <TrophyBadge category={trophy.category} size={60} />
        <div>
          <p className="trophy-row-meta">
            {style.label} · {formatTimelineDate(trophy.dateEarned)}
          </p>
          <h3>{trophy.title}</h3>
        </div>
      </header>
      <p>{trophy.description}</p>
      {projects.map((project) => {
        const cover = project.thumbnail ?? (project.gifDemo?.match(/\.(mp4|webm)$/i) ? posterFor(project.gifDemo) : undefined);
        return (
          <section className="trophy-project" key={project.slug}>
            <p className="trophy-project-kicker">The project behind it</p>
            {cover ? <img alt="" loading="lazy" src={cover} /> : null}
            <h4>{project.title}</h4>
            <p>{project.highlight}</p>
            <TechChips items={project.stack} label={`${project.title} stack`} limit={5} />
            <div className="trophy-links">
              {project.githubUrl ? (
                <a href={project.githubUrl} rel="noreferrer" target="_blank">
                  <Github size={14} /> Code
                </a>
              ) : null}
              {project.liveUrl ? (
                <a href={project.liveUrl} rel="noreferrer" target="_blank">
                  <ExternalLink size={14} /> Live
                </a>
              ) : null}
              {project.demoUrl ? (
                <a href={project.demoUrl} rel="noreferrer" target="_blank">
                  <Play size={14} /> Demo video
                </a>
              ) : null}
            </div>
          </section>
        );
      })}
      {trophy.proofUrl && !projects.some((project) => project.githubUrl === trophy.proofUrl || project.liveUrl === trophy.proofUrl) ? (
        <a className="trophy-proof trophy-story-proof" href={trophy.proofUrl} rel="noreferrer" target="_blank">
          See the proof <ExternalLink size={13} />
        </a>
      ) : null}
      {projects.length === 0 && !trophy.proofUrl ? <p className="muted">No public link for this one: it lives in my CV and references.</p> : null}
    </m.article>
  );
}

function TrophiesCloseUp() {
  const { trophies } = useGoalsAndTrophies();
  const focusedItem = usePortfolioStore((state) => state.focusedItem);
  const setFocusedItem = usePortfolioStore((state) => state.setFocusedItem);
  const picked = trophies.find((trophy) => trophy.id === focusedItem);

  return (
    <>
      <CloseUpBar beside={Boolean(picked)} hint="Click a trophy to see the story and the proof behind it." title="Trophy Shelf">
        {/* keyboard and screen-reader route to the same trophies */}
        <ul className="sr-only-focusable">
          {trophies.map((trophy) => (
            <li key={trophy.id}>
              <button onClick={() => setFocusedItem(trophy.id)} type="button">
                {trophy.title}
              </button>
            </li>
          ))}
        </ul>
      </CloseUpBar>
      <AnimatePresence mode="wait">{picked ? <TrophyStory trophy={picked} /> : null}</AnimatePresence>
    </>
  );
}

function TrophiesOverlay() {
  const closeUp = useContext(CloseUpContext);
  const { trophies, loading, error, usingFallback } = useGoalsAndTrophies();
  const [picked, setPicked] = useState<string | null>(null);
  if (closeUp) return <TrophiesCloseUp />;

  return (
    <OverlayShell className="trophies-panel" title="Trophy Shelf">
      <DataNotice error={error} loading={loading} usingFallback={usingFallback} />
      <ol className="trophy-list">
        {trophies.map((trophy) => {
          const style = trophyStyle(trophy.category);
          return (
            <li className={trophy.id === picked ? 'is-focused' : ''} key={trophy.id} style={{ '--trophy-color': style.deep } as CSSProperties}>
              <button className="trophy-row" onClick={() => setPicked(trophy.id === picked ? null : trophy.id)} type="button">
                <TrophyBadge category={trophy.category} size={52} />
                <span className="trophy-row-text">
                  <span className="trophy-row-meta">
                    {style.label} · {formatTimelineDate(trophy.dateEarned)}
                  </span>
                  <strong>{trophy.title}</strong>
                  <span>{trophy.description}</span>
                </span>
              </button>
              {trophy.proofUrl ? (
                <a aria-label={`Proof for ${trophy.title}`} className="trophy-proof" href={trophy.proofUrl} rel="noreferrer" target="_blank">
                  Proof <ExternalLink size={13} />
                </a>
              ) : null}
            </li>
          );
        })}
      </ol>
    </OverlayShell>
  );
}

function PostsOverlay() {
  const { posts, loading, error, usingFallback } = useBlogData();

  return (
    <OverlayShell title="Bulletin Board" wide>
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

  return (
    <OverlayShell title="Activity Feed" wide>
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
              {entry.branch} · {entry.commitCount} commit{entry.commitCount === 1 ? '' : 's'}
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

export function PortfolioOverlay(props: PortfolioOverlayProps) {
  const activeOverlay = usePortfolioStore((state) => state.activeOverlay);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);

  const overlayMap: Record<Exclude<OverlayType, null>, ReactNode> = {
    computer: <ComputerOverlay {...props} />,
    projects: <ProjectsOverlay {...props} />,
    mailbox: <MailboxOverlay />,
    about: <AboutOverlay />,
    bookshelf: <BookshelfOverlay skills={props.skills} />,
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
    switch: (
      <Suspense fallback={<OverlayShell title="Interview Battle" wide><p>Loading battle…</p></OverlayShell>}>
        <PokemonOverlay />
      </Suspense>
    ),
  };

  const closeUp = Boolean(getFocusView(activeOverlay, currentRoomId));

  return (
    <AnimatePresence>
      {activeOverlay ? (
        // the provider lives inside the animated child: a panel that is leaving keeps the mode it
        // opened in, instead of re-rendering as the other layout and never finishing its exit
        <div className={`overlay-backdrop ${closeUp ? 'is-closeup' : ''}`.trim()} key={activeOverlay}>
          <CloseUpContext.Provider value={closeUp}>{overlayMap[activeOverlay]}</CloseUpContext.Provider>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
