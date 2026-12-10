import { useMemo } from 'react';
import {
  experiencesEs,
  portfolioExperiences,
  portfolioProjects,
  portfolioSkills,
  portfolioTrophies,
  portfolioThemes,
  projectsEs,
  skillsEs,
  themesEs,
  trophiesEs,
  type ThemeContent,
} from '@portfolio/shared';
import type { Experience, Goal, Post, Project, RoomTheme, Skill, Trophy } from '@portfolio/shared';
import { aboutProfile, aboutProfileEs, futureIdeas, futureIdeasEs, goalCategoriesEs, goalsEs, postsEs } from '@/lib/portfolio-fallback';
import { useLang, useTranslation, type Lang } from './index';

const projectContent = new Map(portfolioProjects.map((project) => [project.slug, project]));
// The API serves the same content with its own ids, so the overlay also matches on the English text
// (the content sync does the same for trophies).
const skillIdByName = new Map(portfolioSkills.map((skill) => [skill.name, skill.id]));
const trophyIdByTitle = new Map(portfolioTrophies.map((trophy) => [trophy.title, trophy.id]));
const experienceIdByRole = new Map(portfolioExperiences.map((item) => [`${item.company}|${item.role}`, item.id]));

/** Spanish value when there is one, otherwise the English original. */
function overlay<T extends object>(item: T, es: object | undefined, fields: readonly string[]): T {
  if (!es) return item;
  const source = es as Record<string, unknown>;
  const next = { ...item } as Record<string, unknown>;
  for (const field of fields) {
    const value = source[field];
    if (value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0)) next[field] = value;
  }
  return next as T;
}

/** Pure localizers, so tests and non-React code can use them too. */
export function localizer(lang: Lang) {
  const spanish = lang === 'es';
  return {
    lang,
    project<T extends Pick<Project, 'slug'>>(project: T): T {
      return spanish
        ? overlay(project, projectsEs[project.slug], ['title', 'description', 'architecture', 'challenges', 'stackReasoning', 'highlight'])
        : project;
    },
    /** Presentation extras kept in content.ts (year, highlight, rooms, gallery), localized. */
    extra(slug: string) {
      const base = projectContent.get(slug);
      if (!base || !spanish) return base;
      const es = projectsEs[slug];
      return {
        ...base,
        highlight: es?.highlight ?? base.highlight,
        gallery: base.gallery?.map((item, index) => ({ ...item, alt: es?.gallery?.[index] ?? item.alt })),
      };
    },
    theme(theme: ThemeContent): ThemeContent {
      if (!spanish) return theme;
      const es = themesEs[theme.id];
      const next = overlay(theme, es, ['room', 'title', 'tagline']);
      const labels = es?.skills;
      return labels ? { ...next, skills: theme.skills.map((line, index) => ({ ...line, label: labels[index]?.label ?? line.label })) } : next;
    },
    skill<T extends Pick<Skill, 'id' | 'name'>>(skill: T): T {
      const id = skillsEs[skill.id] ? skill.id : (skillIdByName.get(skill.name) ?? skill.id);
      return spanish ? overlay(skill, skillsEs[id], ['name', 'reasoning']) : skill;
    },
    trophy<T extends Pick<Trophy, 'id' | 'title'>>(trophy: T): T {
      const id = trophiesEs[trophy.id] ? trophy.id : (trophyIdByTitle.get(trophy.title) ?? trophy.id);
      return spanish ? overlay(trophy, trophiesEs[id], ['title', 'description']) : trophy;
    },
    experience<T extends Pick<Experience, 'id' | 'company' | 'role'>>(experience: T): T {
      const id = experiencesEs[experience.id]
        ? experience.id
        : (experienceIdByRole.get(`${experience.company}|${experience.role}`) ?? experience.id);
      return spanish ? overlay(experience, experiencesEs[id], ['role', 'description']) : experience;
    },
    /** A skill book is a skill line with `title` instead of `name`. */
    skillBook<T extends { id: string; title: string; reasoning: string }>(book: T): T {
      const id = skillsEs[book.id] ? book.id : (skillIdByName.get(book.title) ?? book.id);
      const es = spanish ? skillsEs[id] : undefined;
      return es ? { ...book, title: es.name ?? book.title, reasoning: es.reasoning ?? book.reasoning } : book;
    },
    goal(goal: Goal): Goal {
      if (!spanish) return goal;
      const es = goalsEs[goal.id];
      return { ...goal, ...es, category: goalCategoriesEs[goal.category] ?? goal.category };
    },
    post(post: Post): Post {
      return spanish && postsEs[post.id] ? { ...post, ...postsEs[post.id] } : post;
    },
    about: spanish ? { ...aboutProfile, ...aboutProfileEs } : aboutProfile,
    futureIdeas: spanish ? futureIdeasEs : futureIdeas,
    /** 'Backend Software Engineer' -> 'Backend', for door signs and filters. */
    shortTitle(title: string) {
      return spanish
        ? title.replace(/^(Ingeniero|Analista) de (Software )?/, '')
        : title.replace(/\s+(Software Engineer|Engineer|Analyst)$/, '').replace(/ (Software )?(Engineer|Analyst)$/, '');
    },
  };
}

/** Localized content helpers; re-renders when the language changes. */
export function useLocalized() {
  const lang = useLang();
  const { t } = useTranslation();
  return useMemo(() => {
    const base = localizer(lang);
    type Located = { id: string; label: string; hint: string };
    const themeById = (id: string) => {
      const found = portfolioThemes.find((theme) => theme.id === id);
      return found ? base.theme(found) : undefined;
    };
    const keyFor: Record<string, string> = {
      'door-to-hallway': 'hallwayMain',
      'door-to-main': 'hallway',
      'vision-board': 'visionBoard',
      'bulletin-board': 'bulletinBoard',
      'trophy-shelf': 'trophyShelf',
      'dev-terminal': 'devTerminal',
    };
    const themeOf = (id: string) => (id.split('-')[0] ?? '') as RoomTheme;
    function world(object: Located) {
      const id = object.id;
      if (id.endsWith('-wall') || id.endsWith('-centerpiece') || id.endsWith('-door-to-main')) {
        const theme = themeById(themeOf(id));
        if (!theme) return { label: object.label, hint: object.hint };
        if (id.endsWith('-wall')) {
          return {
            label: t('world.themeWall.label', { room: theme.room }),
            hint: t('world.themeWall.hint', { title: theme.title.toLowerCase() }),
          };
        }
        if (id.endsWith('-centerpiece')) {
          return {
            label: t(`world.centerpiece.${theme.id}`, { defaultValue: object.label }),
            hint: t('world.themeCenter.hint', { room: theme.room }),
          };
        }
        return { label: t('world.hallway.label'), hint: t('world.hallway.hint') };
      }
      const key = keyFor[id] ?? id;
      return {
        label: t(`world.${key}.label`, { defaultValue: object.label }),
        hint: t(`world.${key}.hint`, { defaultValue: object.hint }),
      };
    }
    return {
      ...base,
      worldLabel: (object: Located) => world(object).label,
      worldHint: (object: Located) => world(object).hint,
    };
  }, [lang, t]);
}
