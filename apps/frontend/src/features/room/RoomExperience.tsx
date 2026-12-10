'use client';

import { Link, useNavigate } from 'react-router-dom';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import {
  BookOpen,
  Briefcase,
  FileText,
  FolderKanban,
  Info,
  Laptop,
  Mail,
  Map,
  Settings,
  SkipBack,
  SkipForward,
  UserRound,
  Minimize2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCharacterStore } from '@/lib/character-store';
import { logDialogue, trackVisit, endVisit } from '@/lib/api';
import { getAnalyticsSessionId, getConsent, setConsent } from '@/lib/consent';
import { LegalCard, LegalText } from '@/features/legal/Legal';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { usePortfolioData } from '@/lib/usePortfolioData';
import { usePortfolioStore } from '@/lib/store';
import { getNearestObject, type RoomObject } from './room-objects';
import { rooms, type DoorObject } from './rooms';
import { VirtualJoystick } from './VirtualJoystick';
import { getFocusView } from './focus';
import { VolumeMixer } from '@/components/VolumeMixer';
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

const PLAYER_MIN_KEY = 'portfolio-player-minimized';

function VinylMusicPlayer({ variant = 'floating' }: { variant?: 'entry' | 'floating' }) {
  const muted = usePortfolioStore((state) => state.muted);
  const setMuted = usePortfolioStore((state) => state.setMuted);
  const currentTrackIndex = usePortfolioStore((state) => state.currentTrackIndex);
  const setCurrentTrackIndex = usePortfolioStore((state) => state.setCurrentTrackIndex);
  const trackIndex = normalizeTrackIndex(currentTrackIndex);
  const track = getMusicTrack(trackIndex);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [minimized, setMinimized] = useState(() => variant === 'floating' && localStorage.getItem(PLAYER_MIN_KEY) === '1');

  function minimize(next: boolean) {
    setMinimized(next);
    setMixerOpen(false);
    localStorage.setItem(PLAYER_MIN_KEY, next ? '1' : '0');
  }

  if (minimized) {
    // just the record: it keeps spinning while music plays, a click brings the player back
    return (
      <aside className={`vinyl-player vinyl-player-floating is-minimized ${muted ? 'is-paused' : ''}`.trim()} aria-label="Music player">
        <button aria-label={`Show music player, ${track.title}`} className="vinyl-record" onClick={() => minimize(false)} type="button">
          <span />
        </button>
      </aside>
    );
  }

  function changeTrack(direction: 1 | -1) {
    setCurrentTrackIndex((trackIndex + direction + musicTracks.length) % musicTracks.length);
    if (muted) {
      setMuted(false);
    }
  }

  return (
    <aside className={`vinyl-player vinyl-player-${variant} ${muted ? 'is-paused' : ''}`.trim()} aria-label="Music player">
      <button
        aria-label={muted ? 'Play music' : 'Mute music'}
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
      <div className="vinyl-controls" aria-label="Music controls">
        <button aria-label="Previous song" onClick={() => changeTrack(-1)} type="button">
          <SkipBack size={17} />
        </button>
        <button aria-label={muted ? 'Play music' : 'Mute music'} onClick={() => setMuted(!muted)} type="button">
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <button aria-label="Next song" onClick={() => changeTrack(1)} type="button">
          <SkipForward size={17} />
        </button>
        <button
          aria-expanded={mixerOpen}
          aria-label="Volume levels"
          className={mixerOpen ? 'is-active' : ''}
          onClick={() => setMixerOpen((open) => !open)}
          type="button"
        >
          <SlidersHorizontal size={16} />
        </button>
        {variant === 'floating' ? (
          <button aria-label="Minimize music player" onClick={() => minimize(true)} type="button">
            <Minimize2 size={16} />
          </button>
        ) : null}
      </div>
      {mixerOpen ? <VolumeMixer className="vinyl-mixer" /> : null}
    </aside>
  );
}

function NameTagModal() {
  const hasSetName = useCharacterStore((state) => state.hasSetName);
  const setName = useCharacterStore((state) => state.setName);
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
        <p className="eyebrow">Welcome</p>
        <h2 id="name-modal-title">What should we call you?</h2>
        <p>This name appears as a tag above your character.</p>
        <input
          maxLength={20}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Your name"
          value={value}
        />
        <div className="terms-modal-actions">
          <button className="primary-button" onClick={() => setName(value || 'Visitor')} type="button">
            Continue
          </button>
          <button className="secondary-button" onClick={() => setName('Visitor')} type="button">
            Skip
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
      <section className={`entry-screen ${termsAccepted ? '' : 'is-locked'}`} aria-label="Portfolio entry menu">
        <div className="entry-hero">
          <div className="entry-copy">
            <h1>{aboutProfile.name}&apos;s Developer Room</h1>
            <p className="eyebrow">Full-Stack Developer Portfolio</p>
            <p>
              Welcome to a little part of my head. Explore the room to see my work, skills, and experience. You can also use Recruiter Mode to view a more concise version of the portfolio.
            </p>
            <div className="entry-actions">
              <button className="primary-button" onClick={() => enterPortfolio(false)} type="button">
                <Map size={18} />
                Enter Room
              </button>
              <button className="secondary-button" onClick={() => navigate('/recruiter')} type="button">
                <Laptop size={18} />
                Recruiter Mode
              </button>
              <button
                className="secondary-button"
                onClick={() => {
                  enterPortfolio(false);
                  setOverlay('about');
                }}
                type="button"
              >
                <Info size={18} />
                About
              </button>
              <button
                className="secondary-button"
                onClick={() => {
                  enterPortfolio(false);
                  setOverlay('settings');
                }}
                type="button"
              >
                <Settings size={18} />
                Settings
              </button>
            </div>
            <VinylMusicPlayer variant="entry" />
          </div>
          <figure className="entry-portrait" aria-label={`${aboutProfile.name} portrait`}>
            <img
              alt={`${aboutProfile.name} portrait`}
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
        <LegalCard />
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
            <p className="eyebrow">Terms &amp; privacy</p>
            <h2 id="terms-modal-title">Can I count your visit?</h2>
            <p id="terms-modal-copy">
              With your permission the portfolio records anonymous usage: a random session ID, whether you used
              Recruiter Mode, your device type, which sections you opened and how long you stayed. No ads, no
              third-party trackers. Declining changes nothing in how the portfolio works. 
            </p>
            {showLegal ? (
              <div className="terms-modal-legal">
                <LegalText open />
              </div>
            ) : (
              <button className="legal-link" onClick={() => setShowLegal(true)} type="button">
                Read the privacy notice and terms of use
              </button>
            )}
            <div className="terms-modal-actions">
              <button className="primary-button" onClick={() => setConsent('accepted')} type="button">
                Accept and continue
              </button>
              <button className="secondary-button" onClick={() => setConsent('declined')} type="button">
                Continue without analytics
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
  const muted = usePortfolioStore((state) => state.muted);
  const setMuted = usePortfolioStore((state) => state.setMuted);

  return (
    <nav className="recruiter-nav" aria-label="Recruiter shortcuts">
      <span className="recruiter-nav-brand">Recruiter Mode</span>
      <button onClick={() => setOverlay('about')} type="button">
        <UserRound size={15} /> About
      </button>
      <button onClick={() => setOverlay('projects')} type="button">
        <FolderKanban size={15} /> Projects
      </button>
      <button onClick={() => setOverlay('bookshelf')} type="button">
        <BookOpen size={15} /> Skills
      </button>
      <button onClick={() => setOverlay('computer')} type="button">
        <FileText size={15} /> Resume
      </button>
      <button onClick={() => setOverlay('mailbox')} type="button">
        <Mail size={15} /> Contact
      </button>
      <Link to="/recruiter">
        <Briefcase size={15} /> Full page
      </Link>
      <button aria-label="Toggle audio" onClick={() => setMuted(!muted)} type="button">
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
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

  if (tutorialSeen) return null;

  const touch = typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const action = touch ? 'tap the action button' : 'press E';
  const tutorialText = !hasMoved
    ? touch
      ? 'Drag the joystick to walk around the room.'
      : 'Use WASD or arrow keys to move around the room.'
    : !hasInteracted
      ? nearestHint
        ? `Good. Now ${action}: ${nearestHint}.`
        : `Good. Walk near a glowing marker, then ${action} to interact.`
      : 'Great. You can keep exploring or use Recruiter shortcuts at the top.';

  return (
    <aside className="mascot-dialogue">
      <p className="speaker">Pixel</p>
      <p>{tutorialText}</p>
      <div className="dialogue-actions">
        <button onClick={markTutorialSeen} type="button">
          Got it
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
          {label}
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
    if (activeOverlay) {
      setOverlayLoaded(true);
    }
  }, [activeOverlay]);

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
        setOverlay(null);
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
          {closeUp ? null : <VinylMusicPlayer />}
          <Suspense
            fallback={
              <section className="loading-screen" aria-label="Preparing the room">
                Preparing the room…
              </section>
            }
          >
            <RoomStage
              activeObjectId={nearestObject?.id ?? null}
              nearestHint={nearestObject?.hint ?? null}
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
              nearestHint={nearestObject?.hint ?? null}
            />
          )}
          {closeUp ? null : <MobileControls label={activeOverlay ? null : (nearestObject?.label ?? null)} onInteract={interact} />}
          {closeUp ? null : (
            <button className="floating-contact" onClick={() => setOverlay('mailbox')} type="button">
              <Mail size={18} />
              Contact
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
