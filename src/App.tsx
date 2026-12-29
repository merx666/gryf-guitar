import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ScreenName, PlayerRank, PitchDetectionResult, TourSong, NoteHit } from './types';
import { getRankTitle, BADGES_LIST } from './data/badgesData';
import { audio } from './audio/audioEngine';
import { sfx } from './audio/sfxPlayer';
import { trackEvent } from './lib/analytics';

import { Header } from './components/Header';
import { MainMenu } from './components/MainMenu';

const TourView = lazy(() => import('./components/TourView').then((m) => ({ default: m.TourView })));
const SongsView = lazy(() => import('./components/SongsView').then((m) => ({ default: m.SongsView })));
const GearView = lazy(() => import('./components/GearView').then((m) => ({ default: m.GearView })));
const ProfileView = lazy(() => import('./components/ProfileView').then((m) => ({ default: m.ProfileView })));
const HighwayView = lazy(() => import('./components/HighwayView').then((m) => ({ default: m.HighwayView })));

const TunerModal = lazy(() => import('./components/TunerModal').then((m) => ({ default: m.TunerModal })));
const FretboardModal = lazy(() => import('./components/FretboardModal').then((m) => ({ default: m.FretboardModal })));
const LatencyCalibrationModal = lazy(() =>
  import('./components/LatencyCalibrationModal').then((m) => ({ default: m.LatencyCalibrationModal })),
);
const TabImportModal = lazy(() =>
  import('./components/TabImportModal').then((m) => ({ default: m.TabImportModal })),
);

const EMPTY_PITCH: PitchDetectionResult = {
  detected: false,
  frequency: 0,
  midiNote: 0,
  noteName: '-',
  octave: 0,
  cents: 0,
  clarity: 0,
};

const ViewLoader: React.FC = () => (
  <div className="flex-1 flex items-center justify-center bg-[#0b0907] text-xs font-mono uppercase tracking-widest text-[#f2ead8]/60">
    Loading...
  </div>
);

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>(() => {
    if (typeof window === 'undefined') return 'menu';
    const view = new URLSearchParams(window.location.search).get('view');
    if (view === 'tour' || view === 'songs' || view === 'gear' || view === 'profile' || view === 'play') {
      return view;
    }
    return 'menu';
  });

  const [isTunerOpen, setIsTunerOpen] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tool') === 'tuner',
  );
  const [isFretboardOpen, setIsFretboardOpen] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tool') === 'fretboard',
  );
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tool') === 'calibration',
  );
  const [isImportOpen, setIsImportOpen] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tool') === 'import',
  );

  const [isMicActive, setIsMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [detectedPitch, setDetectedPitch] = useState<PitchDetectionResult | null>(null);

  const [selectedSong, setSelectedSong] = useState<TourSong | null>(null);
  const [customSongNotes, setCustomSongNotes] = useState<NoteHit[] | null>(null);

  const [unlockedBadgeIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('gryf_unlocked_badges');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage failure
    }
    return [];
  });

  const [earnedStars, setEarnedStars] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('gryf_earned_stars');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage failure
    }
    return {};
  });

  const [playerRank, setPlayerRank] = useState<PlayerRank>(() => {
    try {
      const saved = localStorage.getItem('gryf_player_rank');
      if (saved) {
        const parsed = JSON.parse(saved) as PlayerRank;
        return {
          ...parsed,
          badgesTotal: BADGES_LIST.length,
        };
      }
    } catch {
      // ignore storage failure
    }
    return {
      level: 1,
      title: 'Gitarzysta Sypialniany',
      xpCurrent: 0,
      xpNext: 150,
      starsTotal: 110,
      starsEarned: 0,
      badgesEarned: unlockedBadgeIds.length,
      badgesTotal: BADGES_LIST.length,
    };
  });

  const tool = isTunerOpen ? 'tuner' : isFretboardOpen ? 'fretboard' : isCalibrationOpen
    ? 'calibration' : isImportOpen ? 'import' : currentScreen === 'gear' ? 'gear' : null;
  const previousTool = React.useRef<string | null>(null);
  useEffect(() => {
    if (tool && tool !== previousTool.current) trackEvent('tool_start', { tool });
    previousTool.current = tool;
  }, [tool]);

  useEffect(() => {
    try {
      localStorage.setItem('gryf_player_rank', JSON.stringify(playerRank));
    } catch {
      // ignore storage failure
    }
  }, [playerRank]);

  useEffect(() => {
    try {
      localStorage.setItem('gryf_earned_stars', JSON.stringify(earnedStars));
    } catch {
      // ignore storage failure
    }
  }, [earnedStars]);

  useEffect(() => {
    try {
      localStorage.setItem('gryf_unlocked_badges', JSON.stringify(unlockedBadgeIds));
    } catch {
      // ignore storage failure
    }
  }, [unlockedBadgeIds]);

  useEffect(() => {
    const unsubscribe = audio.onPitch((result) => {
      setDetectedPitch(result);
    });
    return () => unsubscribe();
  }, []);

  const toggleMic = async () => {
    setMicError(null);
    if (isMicActive) {
      audio.stopMicrophone();
      setIsMicActive(false);
      setDetectedPitch(null);
      sfx.play('click_subtle');
      return;
    }

    const success = await audio.startMicrophone();
    if (success) {
      setIsMicActive(true);
      sfx.play('hit_perfect');
    } else {
      setMicError(
        'Microphone / audio interface permission was denied or unavailable. Check browser permissions and try again.',
      );
    }
  };

  const handleSelectSong = (song: TourSong) => {
    setSelectedSong(song);
    setCustomSongNotes(null);
    setCurrentScreen('play');
  };

  const handleLoadCustomSong = (title: string, artist: string, notes: NoteHit[]) => {
    setSelectedSong({
      id: 'custom-' + Date.now(),
      chapter: 1,
      order: 999,
      title,
      artist,
      genre: 'Custom Tab',
      year: 2026,
      about: 'User-imported tab chart.',
      tempo: 110,
      tuning: 'Standard E',
      teaches: ['Custom Chart'],
      uses: ['Note Highway'],
      notesCount: notes.length,
      durationMs: 180000,
      file: 'custom.json',
    });
    setCustomSongNotes(notes);
    setCurrentScreen('play');
  };

  const handleSongComplete = (score: number, accuracy: number, starsEarned: number) => {
    if (!selectedSong) return;

    const prevStars = earnedStars[selectedSong.id] || 0;
    const updatedStars =
      starsEarned > prevStars ? { ...earnedStars, [selectedSong.id]: starsEarned } : earnedStars;
    if (starsEarned > prevStars) {
      setEarnedStars(updatedStars);
    }

    try {
      const prevCount = parseInt(localStorage.getItem('gryf_runs_count') || '0', 10) || 0;
      const prevAvg = parseFloat(localStorage.getItem('gryf_avg_accuracy') || '0') || 0;
      const nextCount = prevCount + 1;
      const nextAvg = (prevAvg * prevCount + accuracy) / nextCount;
      localStorage.setItem('gryf_runs_count', String(nextCount));
      localStorage.setItem('gryf_avg_accuracy', nextAvg.toFixed(1));
    } catch {
      // ignore storage failure
    }

    const gainedXP = Math.round(score / 5) + starsEarned * 50;
    setPlayerRank((prev) => {
      let newXp = prev.xpCurrent + gainedXP;
      let newLvl = prev.level;
      let nextThreshold = prev.xpNext;
      let newTitle = prev.title;

      if (newXp >= nextThreshold && newLvl < 50) {
        newLvl += 1;
        newXp -= nextThreshold;
        nextThreshold = Math.round(nextThreshold * 1.3);
        newTitle = getRankTitle(newLvl);
      }

      return {
        ...prev,
        level: newLvl,
        title: newTitle,
        xpCurrent: newXp,
        xpNext: nextThreshold,
        starsEarned: Object.values(updatedStars).reduce((a, b) => a + b, 0),
        badgesEarned: unlockedBadgeIds.length,
        badgesTotal: BADGES_LIST.length,
      };
    });
  };

  return (
    <div className="flex flex-col w-screen h-dvh bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {currentScreen !== 'play' && (
        <Header
          currentScreen={currentScreen}
          onNavigate={(screen) => {
            sfx.play('click_subtle');
            setCurrentScreen(screen);
          }}
          onOpenTuner={() => setIsTunerOpen(true)}
          onOpenFretboard={() => setIsFretboardOpen(true)}
          onOpenCalibration={() => setIsCalibrationOpen(true)}
          detectedPitch={detectedPitch}
          isMicActive={isMicActive}
          onToggleMic={toggleMic}
          playerRank={playerRank}
        />
      )}

      {micError && (
        <div
          role="alert"
          className="px-6 py-2.5 bg-[#e0392b]/20 border-b border-[#e0392b] text-xs text-[#f2ead8] flex items-center justify-between gap-4 z-50"
        >
          <span>{micError}</span>
          <button
            onClick={() => setMicError(null)}
            className="px-2 py-0.5 rounded bg-[#0b0907]/70 border border-[#f2ead8]/20 text-[11px] font-bold uppercase cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col overflow-hidden relative">
        {currentScreen === 'menu' && (
          <MainMenu
            onNavigate={(screen) => setCurrentScreen(screen)}
            onOpenTuner={() => setIsTunerOpen(true)}
            onOpenFretboard={() => setIsFretboardOpen(true)}
            onOpenCalibration={() => setIsCalibrationOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            playerRank={playerRank}
            isMicActive={isMicActive}
            onToggleMic={toggleMic}
          />
        )}

        <Suspense fallback={<ViewLoader />}>
          {currentScreen === 'tour' && (
            <TourView
              onBack={() => setCurrentScreen('menu')}
              onSelectSong={handleSelectSong}
              earnedStars={earnedStars}
            />
          )}

          {currentScreen === 'songs' && (
            <SongsView
              onBack={() => setCurrentScreen('menu')}
              onSelectSong={handleSelectSong}
              onOpenImport={() => setIsImportOpen(true)}
              earnedStars={earnedStars}
            />
          )}

          {currentScreen === 'gear' && <GearView onBack={() => setCurrentScreen('menu')} />}

          {currentScreen === 'profile' && (
            <ProfileView
              onBack={() => setCurrentScreen('menu')}
              playerRank={playerRank}
              unlockedBadgeIds={unlockedBadgeIds}
            />
          )}

          {currentScreen === 'play' && (
            <HighwayView
              isMicActive={isMicActive}
              songTitle={selectedSong?.title || 'Practice Riff'}
              artist={selectedSong?.artist || 'Warmup'}
              tempo={selectedSong?.tempo || 120}
              notes={customSongNotes || undefined}
              onExit={() => setCurrentScreen('menu')}
              onSongComplete={handleSongComplete}
            />
          )}
        </Suspense>
      </main>

      <Suspense fallback={null}>
        {isTunerOpen && (
          <TunerModal isMicActive={isMicActive} onToggleMic={toggleMic} micError={micError} currentPitch={detectedPitch || EMPTY_PITCH} onClose={() => setIsTunerOpen(false)} />
        )}

        {isFretboardOpen && <FretboardModal onClose={() => setIsFretboardOpen(false)} />}

        {isCalibrationOpen && (
          <LatencyCalibrationModal
            currentOffsetMs={audio.settings.latencyOffsetMs}
            onSaveOffset={(offset) => {
              audio.settings.latencyOffsetMs = offset;
            }}
            onClose={() => setIsCalibrationOpen(false)}
            currentPitch={detectedPitch || EMPTY_PITCH}
          />
        )}

        {isImportOpen && (
          <TabImportModal
            isOpen={isImportOpen}
            onClose={() => setIsImportOpen(false)}
            onLoadCustomSong={handleLoadCustomSong}
          />
        )}
      </Suspense>
    </div>
  );
};

export default App;
