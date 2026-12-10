'use client';

import { Link, useNavigate } from 'react-router-dom';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  BookOpen,
  Briefcase,
  FileText,
  FolderKanban,
  Info,
  Laptop,
  Mail,
  Map,
  Music,
  Settings,
  SkipBack,
  SkipForward,
  UserRound,
  Pause,
  Play,
} from 'lucide-react';
import { useCharacterStore } from '@/lib/character-store';
import { useTranslation } from '@/i18n';
import { useLocalized } from '@/i18n/useLocalized';
import { logDialogue, trackVisit, endVisit } from '@/lib/api';
import { getAnalyticsSessionId, getConsent, setConsent } from '@/lib/consent';
import { LegalFooter, LegalText } from '@/features/legal/Legal';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { usePortfolioData } from '@/lib/usePortfolioData';
import { usePortfolioStore } from '@/lib/store';
import { getNearestObject, type RoomObject } from './room-objects';
import { rooms, type DoorObject } from './rooms';
import { VirtualJoystick } from './VirtualJoystick';
import { getFocusView } from './focus';
import { shouldPlayIntro } from '@/features/intro/intro-gate';
import { getMusicTrack, musicTracks, normalizeTrackIndex } from './music-tracks';

const RoomStage = lazy(() => import('./RoomStage'));
const MapIntro = lazy(() => import('@/features/intro/MapIntro'));
const PortfolioOverlay = lazy(() =>
  import('@/features/overlays/PortfolioOverlay').then((module) => ({
    default: module.PortfolioOverlay,
  })),
);

function createSessionId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `session-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** The landing's music player; in the room the music lives in Settings and a toast names each song. */
function VinylMusicPlayer() {
  const muted = usePortfolioStore((state) => state.muted);
  const setMuted = usePortfolioStore((state) => state.setMuted);
  const currentTrackIndex = usePortfolioStore((state) => state.currentTrackIndex);
  const setCurrentTrackIndex = usePortfolioStore((state) => state.setCurrentTrackIndex);
  const { t } = useTranslation();
  const trackIndex = normalizeTrackIndex(currentTrackIndex);
  const track = getMusicTrack(trackIndex);

  function changeTrack(direction: 1 | -1) {
    setCurrentTrackIndex((trackIndex + direction + musicTracks.length) % musicTracks.length);
    if (muted) {
      setMuted(false);
    }
  }

  return (
    <aside className={`vinyl-player vinyl-player-entry ${muted ? 'is-paused' : ''}`.trim()} aria-label={t('player.label')}>
      <button
        aria-label={muted ? t('player.play') : t('player.pause')}
        className="vinyl-record"
        onClick={() => setMuted(!muted)}
        type="button"
      >
        <span />
      </button>
      <div className="vinyl-track">
        <h2>{track.title}</h2>
        <p>{track.artist}</p>
      </div>
      <div className="vinyl-controls" aria-label={t('player.controls')}>
        <button aria-label={t('player.previous')} onClick={() => changeTrack(-1)} type="button">
          <SkipBack size={17} />
        </button>
        <button aria-label={muted ? t('player.play') : t('player.pause')} onClick={() => setMuted(!muted)} type="button">
          {muted ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <button aria-label={t('player.next')} onClick={() => changeTrack(1)} type="button">
          <SkipForward size={17} />
        </button>
      </div>
    </aside>
  );
}

/** Names the song for a few seconds whenever one starts playing. */
function NowPlayingToast() {
  const { t } = useTranslation();
  const muted = usePortfolioStore((state) => state.muted);
  const trackIndex = normalizeTrackIndex(usePortfolioStore((state) => state.currentTrackIndex));
  const [visible, setVisible] = useState(false);
  const track = getMusicTrack(trackIndex);

  useEffect(() => {
    if (muted) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, [muted, trackIndex]);

  return (
    <AnimatePresence>
      {visible && !muted ? (
        <m.p
          animate={{ opacity: 1, y: 0 }}
          aria-live="polite"
          className="now-playing"
          exit={{ opacity: 0, y: -8 }}
          initial={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
        >
          <Music aria-hidden="true" size={15} />
          <span className="sr-only">{t('player.nowPlaying')}</span>
          <strong>{track.title}</strong> {track.artist}
        </m.p>
      ) : null}
    </AnimatePresence>
  );
}

function NameTagModal() {
  const hasSetName = useCharacterStore((state) => state.hasSetName);
  const setName = useCharacterStore((state) => state.setName);
  const { t } = useTranslation();
  const [value, setValue] = useState('');

  if (hasSetName) return null;

  return (
    <div className="terms-modal-backdrop" role="presentation">
      <section
        aria-labelledby="name-modal-title"
        aria-modal="true"
        className="terms-modal"
        role="dialog"
      >
        <p className="eyebrow">{t('nameTag.welcome')}</p>
        <h2 id="name-modal-title">{t('nameTag.title')}</h2>
        <p>{t('nameTag.body')}</p>
        <input
          maxLength={20}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t('nameTag.placeholder')}
          value={value}
        />
        <div className="terms-modal-actions">
          <button className="primary-button" onClick={() => setName(value || t('nameTag.visitor'))} type="button">
            {t('nameTag.continue')}
          </button>
          <button className="secondary-button" onClick={() => setName(t('nameTag.visitor'))} type="button">
            {t('nameTag.skip')}
          </button>
        </div>
      </section>
    </div>
  );
}

function EntryScreen() {
  const enterRoom = usePortfolioStore((state) => state.enterRoom);
  const setOverlay = usePortfolioStore((state) => state.setOverlay);
  const audioStarted = usePortfolioStore((state) => state.audioStarted);
  const startAudio = usePortfolioStore((state) => state.startAudio);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [consent, setConsentState] = useState(() => getConsent());
  const [showLegal, setShowLegal] = useState(false);
  const termsAccepted = consent !== null;

  useEffect(() => {
    const sync = () => setConsentState(getConsent());
    window.addEventListener('portfolio-consent', sync);
    return () => window.removeEventListener('portfolio-consent', sync);
  }, []);

  function enterPortfolio(recruiterMode = false) {
    if (!audioStarted) {
      startAudio();
    }

    enterRoom(recruiterMode);
  }

  return (
    <>
      <section className={`entry-screen ${termsAccepted ? '' : 'is-locked'}`} aria-label={t('entry.menuLabel')}>
        <div className="entry-hero">
          <div className="entry-copy">
            <h1>{t('entry.title', { name: aboutProfile.name })}</h1>
            <p className="eyebrow">{t('entry.eyebrow')}</p>
            <p>{t('entry.intro')}</p>
            <div className="entry-actions">
              <button className="primary-button" onClick={() => enterPortfolio(false)} type="button">
                <Map size={18} />
                {t('entry.enter')}
              </button>
              <button className="secondary-button" onClick={() => navigate('/recruiter')} type="button">
                <Laptop size={18} />
                {t('entry.recruiter')}
              </button>
              <button
                className="secondary-button"
                onClick={() => setOverlay('about')}
                type="button"
              >
                <Info size={18} />
                {t('entry.about')}
              </button>
              <button
                className="secondary-button"
                onClick={() => setOverlay('settings')}
                type="button"
              >
                <Settings size={18} />
                {t('entry.settings')}
              </button>
            </div>
            <VinylMusicPlayer />
          </div>
          <figure className="entry-portrait" aria-label={t('entry.portrait', { name: aboutProfile.name })}>
            <img
              alt={t('entry.portrait', { name: aboutProfile.name })}
              decoding="async"
              fetchPriority="high"
              height={1013}
              sizes="(max-width: 760px) 92vw, 380px"
              src="/assets/Me/yo-760.webp"
              srcSet="/assets/Me/yo-400.webp 400w, /assets/Me/yo-760.webp 760w"
              width={760}
            />
          </figure>
        </div>
        <LegalFooter />
      </section>

      {!termsAccepted ? (
        <div className="terms-modal-backdrop" role="presentation">
          <section
            aria-describedby="terms-modal-copy"
            aria-labelledby="terms-modal-title"
            aria-modal="true"
            className="terms-modal"
            role="dialog"
          >
            <p className="eyebrow">{t('consent.eyebrow')}</p>
            <h2 id="terms-modal-title">{t('consent.title')}</h2>
            <p id="terms-modal-copy">{t('consent.copy')}</p>
            {showLegal ? (
              <div className="terms-modal-legal">
                <LegalText open />
              </div>
            ) : (
              <button className="legal-link" onClick={() => setShowLegal(true)} type="button">
                {t('consent.readLegal')}
              </button>
            )}
            <div className="terms-modal-actions">
              <button className="primary-button" onClick={() => setConsent('accepted')} type="button">
                {t('consent.accept')}
              </button>
              <button className="secondary-button" onClick={() => setConsent('declined')} type="button">
                {t('consent.decline')}
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {termsAccepted ? <NameTagModal /> : null}
    </>
  );
}

function RecruiterNav() {
  const setOverlay = usePortfolioStore((state) => state.setOverlay);
  const { t } = useTranslation();

  return (
    <nav className="recruiter-nav" aria-label={t('nav.label')}>
      <span className="recruiter-nav-brand">{t('nav.brand')}</span>
      <button onClick={() => setOverlay('about')} type="button">
        <UserRound size={15} /> <span className="nav-label">{t('nav.about')}</span>
      </button>
      <button onClick={() => setOverlay('projects')} type="button">
        <FolderKanban size={15} /> <span className="nav-label">{t('nav.projects')}</span>
      </button>
      <button onClick={() => setOverlay('bookshelf')} type="button">
        <BookOpen size={15} /> <span className="nav-label">{t('nav.skills')}</span>
      </button>
      <button onClick={() => setOverlay('computer')} type="button">
        <FileText size={15} /> <span className="nav-label">{t('nav.resume')}</span>
      </button>
      <button onClick={() => setOverlay('mailbox')} type="button">
        <Mail size={15} /> <span className="nav-label">{t('nav.contact')}</span>
      </button>
      <Link to="/recruiter">
        <Briefcase size={15} /> <span className="nav-label">{t('nav.fullPage')}</span>
      </Link>
      <button onClick={() => setOverlay('settings')} type="button">
        <Settings size={15} /> <span className="nav-label">{t('nav.settings')}</span>
      </button>
    </nav>
  );
}

function TutorialMascot({
  nearestHint,
  hasMoved,
  hasInteracted,
}: {
  nearestHint: string | null;
  hasMoved: boolean;
  hasInteracted: boolean;
}) {
  const tutorialSeen = usePortfolioStore((state) => state.tutorialSeen);
  const markTutorialSeen = usePortfolioStore((state) => state.markTutorialSeen);
  const { t } = useTranslation();

  if (tutorialSeen) return null;

  const touch = typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const action = touch ? t('tutorial.actionTouch') : t('tutorial.actionKey');
  const tutorialText = !hasMoved
    ? touch
      ? t('tutorial.moveTouch')
      : t('tutorial.moveKeys')
    : !hasInteracted
      ? nearestHint
        ? t('tutorial.nearHint', { action, hint: nearestHint })
        : t('tutorial.nearMarker', { action })
      : t('tutorial.great');

  return (
    <aside className="mascot-dialogue">
      <p className="speaker">{t('tutorial.speaker')}</p>
      <p>{tutorialText}</p>
      <div className="dialogue-actions">
        <button onClick={markTutorialSeen} type="button">
          {t('tutorial.gotIt')}
        </button>
      </div>
    </aside>
  );
}

function MobileControls({ label, onInteract }: { label: string | null; onInteract: () => void }) {
  return (
    <div className="mobile-controls">
      <VirtualJoystick />
      {label ? (
        <button className="mobile-action" onClick={onInteract} type="button">
          <span aria-hidden="true">E</span>
          <em>{label}</em>
        </button>
      ) : null}
    </div>
  );
}

type RoomInteractable = RoomObject | DoorObject;

function isDoor(interactable: RoomInteractable): interactable is DoorObject {
  return 'kind' in interactable && interactable.kind === 'door';
}

function RoomStateBridge({
  onMove,
  onNearestObjectChange,
}: {
  onMove: () => void;
  onNearestObjectChange: (nextNearestObject: RoomInteractable | null) => void;
}) {
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const playerPosition = usePortfolioStore((state) => state.playerPosition);
  const nearestObject = useMemo(() => {
    const room = rooms[currentRoomId];
    return getNearestObject<RoomInteractable>([...room.objects, ...room.doors], playerPosition);
  }, [currentRoomId, playerPosition]);

  useEffect(() => {
    onNearestObjectChange(nearestObject);
  }, [nearestObject, onNearestObjectChange]);

  useEffect(() => {
    const [spawnX, , spawnZ] = rooms[currentRoomId].spawnPoint;
    const dx = Math.abs(playerPosition[0] - spawnX);
    const dz = Math.abs(playerPosition[2] - spawnZ);
    if (dx > 0.2 || dz > 0.2) {
      onMove();
    }
  }, [currentRoomId, onMove, playerPosition]);

  return null;
}

function RoomTransitionFade({ roomId }: { roomId: string }) {
  const previousRoomIdRef = useRef(roomId);
  const [fadeKey, setFadeKey] = useState(0);

  useEffect(() => {
    if (previousRoomIdRef.current === roomId) return;

    previousRoomIdRef.current = roomId;
    setFadeKey((currentFadeKey) => currentFadeKey + 1);
  }, [roomId]);

  if (fadeKey === 0) return null;

  return (
    <m.div
      animate={{ opacity: 0 }}
      className="room-transition-fade"
      initial={{ opacity: 1 }}
      key={fadeKey}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    />
  );
}

export default function RoomExperience() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const data = usePortfolioData();
  const enteredRoom = usePortfolioStore((state) => state.enteredRoom);
  const activeOverlay = usePortfolioStore((state) => state.activeOverlay);
  const setOverlay = usePortfolioStore((state) => state.setOverlay);
  const setRoom = usePortfolioStore((state) => state.setRoom);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const closeUp = Boolean(getFocusView(activeOverlay, currentRoomId));
  const recruiterMode = usePortfolioStore((state) => state.recruiterMode);
  const sessionRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const recruiterModeRef = useRef(recruiterMode);
  // map intro: plays once per session when walking in through "Enter Room"
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (!enteredRoom) return;
    if (!recruiterMode && !usePortfolioStore.getState().activeOverlay && shouldPlayIntro()) setIntro(true);
    // only the moment of entering matters
  }, [enteredRoom]);
  const [hasMoved, setHasMoved] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [nearestObject, setNearestObject] = useState<RoomInteractable | null>(null);
  const [overlayLoaded, setOverlayLoaded] = useState(false);
  const projectOpen = usePortfolioStore((state) => state.openedProject !== null);

  useEffect(() => {
    recruiterModeRef.current = recruiterMode;
  }, [recruiterMode]);

  const handleNearestObjectChange = useCallback((nextNearestObject: RoomInteractable | null) => {
    setNearestObject((currentNearestObject) =>
      currentNearestObject?.id === nextNearestObject?.id ? currentNearestObject : nextNearestObject,
    );
  }, []);

  useEffect(() => {
    if (!enteredRoom) return;
    // analytics only run for visitors who accepted them (see lib/consent.ts)
    sessionRef.current = getAnalyticsSessionId(createSessionId);
    if (!sessionRef.current) return;

    void trackVisit(sessionRef.current, recruiterMode).catch(() => undefined);
  }, [enteredRoom, recruiterMode]);

  useEffect(() => {
    if (!sessionRef.current || !activeOverlay) return;

    void logDialogue(sessionRef.current, activeOverlay).catch(() => undefined);
    setHasInteracted(true);
  }, [activeOverlay]);

  useEffect(() => {
    // the project page lives in the overlay bundle too
    if (activeOverlay || projectOpen) {
      setOverlayLoaded(true);
    }
  }, [activeOverlay, projectOpen]);

  const interact = useCallback(() => {
    if (!nearestObject || activeOverlay) return;
    if (isDoor(nearestObject)) {
      if (nearestObject.picker) setOverlay('rooms');
      else setRoom(nearestObject.targetRoom);
    }
    else setOverlay(nearestObject.overlay);
  }, [activeOverlay, nearestObject, setOverlay, setRoom]);

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;

      if (event.key === 'Escape') {
        // a project page closes first, back to the panel or close-up under it
        const { openedProject, closeProject } = usePortfolioStore.getState();
        if (openedProject) closeProject();
        else setOverlay(null);
      }

      const normalizedKey = event.key?.toLowerCase?.();
      if (normalizedKey === 'e' && !event.repeat) interact();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [interact, setOverlay]);

  useEffect(() => {
    function onUnload() {
      if (!sessionRef.current) return;
      const duration = Math.floor((Date.now() - startedAtRef.current) / 1000);
      void endVisit(sessionRef.current, duration, recruiterModeRef.current).catch(() => undefined);
    }

    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      onUnload();
    };
  }, []);

  return (
    <main className="room-app">
      {!enteredRoom ? <EntryScreen /> : null}
      {enteredRoom ? (
        <>
          <RoomStateBridge
            onMove={() => setHasMoved(true)}
            onNearestObjectChange={handleNearestObjectChange}
          />
          <RecruiterNav />
          {/* the player would cover the furniture during a close-up */}
          <NowPlayingToast />
          <Suspense
            fallback={
              <section className="loading-screen" aria-label={t('hud.loadingRoom')}>
                {t('hud.loadingRoom')}
              </section>
            }
          >
            <RoomStage
              activeObjectId={nearestObject?.id ?? null}
              nearestHint={nearestObject ? localized.worldHint(nearestObject) : null}
              paused={Boolean(activeOverlay) && !closeUp}
              roomId={currentRoomId}
            />
          </Suspense>
          <RoomTransitionFade roomId={currentRoomId} />
          {intro ? (
            <Suspense fallback={<div className="map-intro" />}>
              <MapIntro onDone={() => setIntro(false)} />
            </Suspense>
          ) : null}
          {activeOverlay ? null : (
            <TutorialMascot
              hasInteracted={hasInteracted}
              hasMoved={hasMoved}
              nearestHint={nearestObject ? localized.worldHint(nearestObject) : null}
            />
          )}
          {closeUp ? null : <MobileControls label={activeOverlay ? null : nearestObject ? localized.worldLabel(nearestObject) : null} onInteract={interact} />}
          {closeUp ? null : (
            <button className="floating-contact" onClick={() => setOverlay('mailbox')} type="button">
              <Mail size={18} />
              {t('hud.contact')}
            </button>
          )}
        </>
      ) : null}
      {overlayLoaded ? (
        <Suspense fallback={activeOverlay ? <div className="overlay-backdrop" /> : null}>
          <PortfolioOverlay {...data} />
        </Suspense>
      ) : null}
    </main>
  );
}
