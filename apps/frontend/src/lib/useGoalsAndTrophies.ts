'use client';

import { useEffect, useState } from 'react';
import type { Goal, Trophy } from '@portfolio/shared';
import { getGoals, getTrophies } from './api';
import { fallbackGoals, fallbackTrophies } from './portfolio-fallback';

export type GoalsAndTrophiesState = {
  goals: Goal[];
  trophies: Trophy[];
  loading: boolean;
  error: string | null;
  usingFallback: boolean;
};

// one request per page load, shared by the trophy list and the shelf in the 3D room
let pending: Promise<[Goal[], Trophy[]]> | null = null;
function loadGoalsAndTrophies() {
  pending ??= Promise.all([getGoals(), getTrophies()]).catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

export function useGoalsAndTrophies(): GoalsAndTrophiesState {
  const [state, setState] = useState<GoalsAndTrophiesState>({
    goals: fallbackGoals,
    trophies: fallbackTrophies,
    loading: true,
    error: null,
    usingFallback: true,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [goals, trophies] = await loadGoalsAndTrophies();

        if (!active) return;

        setState({
          goals,
          trophies,
          loading: false,
          error: null,
          usingFallback: false,
        });
      } catch (error) {
        if (!active) return;

        setState((current) => ({
          ...current,
          loading: false,
          error: error instanceof Error ? error.message : 'Could not load API data',
          usingFallback: true,
        }));
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  return state;
}
