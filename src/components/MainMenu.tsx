import React, { useState } from 'react';
import {
  Compass,
  Music,
  Sliders,
  Trophy,
  Guitar,
  Activity,
  Flame,
  ArrowRight,
  Disc,
} from 'lucide-react';
import { ScreenName, PlayerRank } from '../types';
import { sfx } from '../audio/sfxPlayer';
import { useTranslation } from '../i18n/LanguageContext';
import { getRankTitle, BADGES_LIST } from '../data/badgesData';
import { TOUR_SONGS } from '../data/tourData';
import { trackEvent } from '../lib/analytics';

interface MainMenuProps {
  onNavigate: (screen: ScreenName) => void;
  onOpenTuner: () => void;
  onOpenFretboard: () => void;
  onOpenCalibration: () => void;
  onOpenImport: () => void;
  playerRank: PlayerRank;
  isMicActive: boolean;
  onToggleMic: () => void;
}

const TOTAL_BUILTIN_SONGS = TOUR_SONGS.length + 8;

export const MainMenu: React.FC<MainMenuProps> = ({
  onNavigate,
  onOpenTuner,
  onOpenFretboard,
  onOpenCalibration,
  onOpenImport,
  playerRank,
}) => {
  const { t, language } = useTranslation();
  const isPl = language === 'pl';
  // Active slice (0 = Play, 1 = Songs, 2 = Gear, 3 = Profile)
  const [activeSlice, setActiveSlice] = useState<number>(0);
  const localizedRankTitle = getRankTitle(playerRank.level, t);

  const handleNav = (screen: ScreenName) => {
    sfx.play('select');
    onNavigate(screen);
  };

  const handleSliceClick = (idx: number) => {
    if (activeSlice !== idx) {
      sfx.play('tap');
      setActiveSlice(idx);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col justify-between overflow-hidden select-none font-['Barlow']">
      {/* 4-Slice Accordion Layout (honest, verified live capabilities only) */}
      <div className="slices-container">
        {/* SLICE 1: PLAY */}
        <section
          onClick={() => handleSliceClick(0)}
          className={`slice ${activeSlice === 0 ? 'open' : ''}`}
          aria-label={t('menu.play')}
        >
          <img
            src={`${import.meta.env.BASE_URL}menu/stage-noir.webp`}
            alt={isPl ? 'Scena Noir' : 'Stage Noir'}
            className="slice-still"
            draggable={false}
          />
          <div className="slice-shade" />

          <div className="slice-tab">
            <span className="slice-tab-badge">3</span>
            <span className="slice-tab-title">{t('menu.play')}</span>
            <Compass className="w-8 h-8 text-[#f2ead8] stroke-[1.8]" />
          </div>

          <div className="slice-body">
            <div>
              <div className="slice-header-subtitle">
                {isPl ? 'Trasa • Autostrada Nut 3D & Tryby' : 'Tour • 3D Highway & Modes'}
              </div>
              <h2 className="slice-header-title">{t('menu.play')}</h2>

              <div className="menu-row">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('tour');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Trasa Koncertowa' : 'Career Tour'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Wybierz ćwiczenie i śledź postępy na trasie'
                      : 'Start with a practice track and follow your progress through the tour'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('select');
                    onOpenFretboard();
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Gryf i Eksplorator Skal' : 'Fretboard & Scale Explorer'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Wizualizacja 15 progów, 12 tonik i 6 skal z odsłuchem referencyjnym'
                      : 'Explore 15 frets across 12 root notes and 6 interactive scales with audio preview'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('play');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Autostrada Nut 3D / 2D' : 'Launch Note Highway'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Detekcja wysokości dźwięku YIN na żywo z trybami prędkości 0.5x, 0.75x i 1.0x'
                      : 'Real-time YIN pitch detection with 0.5x, 0.75x & 1.0x practice speeds'}
                  </span>
                </button>
              </div>
            </div>

            <div className="slice-facts">
              <div className="slice-fact-item">
                <span className="slice-fact-val">{isPl ? 'Rozdział 1' : 'Chapter 1'}</span>
                <span className="slice-fact-lbl">{isPl ? 'Start Trasy' : 'Tour Entry'}</span>
              </div>
              <div className="slice-fact-item">
                <span className="slice-fact-val">
                  <em>★ {playerRank.starsEarned}</em> / {playerRank.starsTotal}
                </span>
                <span className="slice-fact-lbl">{isPl ? 'Zdobyte Gwiazdki' : 'Stars Earned'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* SLICE 2: SONGS */}
        <section
          onClick={() => handleSliceClick(1)}
          className={`slice ${activeSlice === 1 ? 'open' : ''}`}
          aria-label={t('menu.songs')}
        >
          <img
            src={`${import.meta.env.BASE_URL}menu/stage-phosphor.webp`}
            alt={isPl ? 'Scena Fosfor' : 'Stage Phosphor'}
            className="slice-still"
            draggable={false}
          />
          <div className="slice-shade" />

          <div className="slice-tab">
            <span className="slice-tab-badge">{TOTAL_BUILTIN_SONGS}</span>
            <span className="slice-tab-title">{t('menu.songs')}</span>
            <Music className="w-8 h-8 text-[#f2ead8] stroke-[1.8]" />
          </div>

          <div className="slice-body">
            <div>
              <div className="slice-header-subtitle">
                {isPl ? 'Katalog Utworów & Własne Tabulatury' : 'Practice Catalog & Custom Charts'}
              </div>
              <h2 className="slice-header-title">{t('menu.songs')}</h2>

              <div className="menu-row">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('songs');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>
                      {isPl
                        ? `Biblioteka Ćwiczeń (${TOTAL_BUILTIN_SONGS} utworów)`
                        : `Built-In Song Library (${TOTAL_BUILTIN_SONGS} tracks)`}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Przeglądaj utwory według gatunku, tempa BPM i stroju z lokalnym zapisem gwiazdek'
                      : 'Filter rock, blues & metal practice charts by tempo, genre, tuning, and local mastery'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('select');
                    trackEvent('tab_import_started', { method: 'main_menu' });
                    onOpenImport();
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Importuj Tabulaturę (.json / ASCII .txt)' : 'Import Tab Chart (.json / ASCII .txt)'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Wczytaj pliki JSON NoteHit[] lub 6-strunową tabulaturę ASCII bezpośrednio na autostradę'
                      : 'Load NoteHit[] JSON files or 6-string ASCII guitar tabs directly onto the highway'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('play');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Szybki Start — Klasyczny Riff' : 'Quick Play — Classic Riffs'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Otwórz natychmiast przykładowy zestaw riffów w widoku 3D lub 2D Canvas'
                      : 'Jump straight into the default rock riff medley on the 3D WebGL or 2D Canvas lane'}
                  </span>
                </button>
              </div>
            </div>

            <div className="slice-facts">
              <div className="slice-fact-item">
                <span className="slice-fact-val">{TOTAL_BUILTIN_SONGS}</span>
                <span className="slice-fact-lbl">{isPl ? 'Wbudowanych Utworów' : 'Playable Charts'}</span>
              </div>
              <div className="slice-fact-item">
                <span className="slice-fact-val">JSON · ASCII Tab</span>
                <span className="slice-fact-lbl">{isPl ? 'Obsługiwany Import' : 'Chart Import'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* SLICE 3: GEAR */}
        <section
          onClick={() => handleSliceClick(2)}
          className={`slice ${activeSlice === 2 ? 'open' : ''}`}
          aria-label={t('menu.gear')}
        >
          <img
            src={`${import.meta.env.BASE_URL}menu/stage-forge.webp`}
            alt={isPl ? 'Scena Kuźnia' : 'Stage Forge'}
            className="slice-still"
            draggable={false}
          />
          <div className="slice-shade" />

          <div className="slice-tab">
            <span className="slice-tab-badge">DSP</span>
            <span className="slice-tab-title">{t('menu.gear')}</span>
            <Sliders className="w-8 h-8 text-[#f2ead8] stroke-[1.8]" />
          </div>

          <div className="slice-body">
            <div>
              <div className="slice-header-subtitle">Web Audio Amp • Tuner • Calibration</div>
              <h2 className="slice-header-title">{t('menu.gear')}</h2>

              <div className="menu-row">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('select');
                    onOpenTuner();
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Stroik Chromatyczny' : 'Chromatic Strobe Tuner'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? '24-segmentowa tarcza stroboskopowa z odsłuchem strun E2–E4'
                      : '24-segment strobe wheel with cent deviation readout and E2–E4 reference tones'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('gear');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Wirtualny Wzmacniacz & Efekty' : 'Virtual Guitar Amp & FX Pedals'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Kanały Clean / Crunch / High-Gain, bramka szumów, filtr 50 Hz, Chorus i Delay'
                      : 'Clean/Crunch/High-Gain amp channels, noise gate, 50 Hz hum filter, Chorus & Delay'}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('select');
                    onOpenCalibration();
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Kalibracja Opóźnienia (Latencji)' : 'Audio Latency Calibration'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Asystent 90 BPM i suwak -150 ms do +150 ms dla interfejsów audio USB'
                      : '90 BPM 8-hit sync wizard and -150 ms to +150 ms manual compensation for audio interfaces'}
                  </span>
                </button>
              </div>
            </div>

            <div className="slice-facts">
              <div className="slice-fact-item">
                <span className="slice-fact-val">YIN · 70–1400 Hz</span>
                <span className="slice-fact-lbl">{isPl ? 'Detektor DSP' : 'Pitch Engine'}</span>
              </div>
              <div className="slice-fact-item">
                <span className="slice-fact-val">50 Hz Notch</span>
                <span className="slice-fact-lbl">{isPl ? 'Bramka i Filtr' : 'Noise Control'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* SLICE 4: PROFILE */}
        <section
          onClick={() => handleSliceClick(3)}
          className={`slice ${activeSlice === 3 ? 'open' : ''}`}
          aria-label={t('menu.profile')}
        >
          <img
            src={`${import.meta.env.BASE_URL}menu/stage-horizon.webp`}
            alt={isPl ? 'Scena Horyzont' : 'Stage Horizon'}
            className="slice-still"
            draggable={false}
          />
          <div className="slice-shade" />

          <div className="slice-tab">
            <span className="slice-tab-badge">
              {t('header.level')} {playerRank.level}
            </span>
            <span className="slice-tab-title">{t('menu.profile')}</span>
            <Trophy className="w-8 h-8 text-[#f2ead8] stroke-[1.8]" />
          </div>

          <div className="slice-body">
            <div>
              <div className="slice-header-subtitle">
                {isPl ? 'Lokalne Postępy, Rangi i Odznaki' : 'Local Progress, Ranks & Badges'}
              </div>
              <h2 className="slice-header-title">{t('menu.profile')}</h2>

              <div className="menu-row">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNav('profile');
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Kariera i Odznaki' : 'Career Stats & Badges'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? `Postęp rangi XP, zdobyte gwiazdki i ${BADGES_LIST.length} odznak zapisanych lokalnie`
                      : `Track XP rank progression, stars earned, and ${BADGES_LIST.length} locally persisted badges`}
                  </span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('select');
                    onOpenFretboard();
                  }}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Atlas Skal na Gryfie' : 'Open Scale Explorer'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Ćwicz pentatoniki, skale bluesowe i modalne w 12 tonacjach'
                      : 'Practice minor pentatonic, blues, major, dorian & mixolydian shapes'}
                  </span>
                </button>

                <a
                  href="/docs/"
                  onClick={() => trackEvent('documentation_read', { doc_section: 'main_menu' })}
                  className="menu-action-item group"
                >
                  <span className="menu-item-title flex items-center justify-between">
                    <span>{isPl ? 'Dokumentacja & Konfiguracja Audio' : 'Docs & Audio Setup Guide'}</span>
                    <ArrowRight className="w-4 h-4 text-[#e0392b] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </span>
                  <span className="menu-item-desc">
                    {isPl
                      ? 'Jak skonfigurować interfejs USB lub mikrofon i skalibrować latencję'
                      : 'Guide to USB audio interfaces, acoustic mic calibration, and JSON/ASCII tabs'}
                  </span>
                </a>
              </div>
            </div>

            <div className="slice-facts">
              <div className="slice-fact-item">
                <span className="slice-fact-val">
                  {t('header.level')} {playerRank.level}
                </span>
                <span className="slice-fact-lbl">{localizedRankTitle}</span>
              </div>
              <div className="slice-fact-item">
                <span className="slice-fact-val">
                  <em>{playerRank.badgesEarned}</em> / {BADGES_LIST.length}
                </span>
                <span className="slice-fact-lbl">{t('profile.badges')}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {React.createElement('gryf-privacy', { lang: language, key: language })}
      {/* Honest Footer Bar */}
      <footer className="app-footer w-full flex flex-wrap items-center justify-between gap-3 px-8 py-3 bg-[#0b0907] border-t border-[#f2ead821] text-xs text-[#f2ead870] font-['Barlow_Condensed'] uppercase tracking-wider">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded bg-[#1e1b18] border border-[#f2ead821] text-[#f2ead8] font-mono text-[10px]">
            MIT
          </span>
          <span>{t('menu.footerTagline')}</span>
        </div>

        <div className="hidden lg:flex items-center gap-3 text-[#f2ead8b3]">
          <a href="/open-source-rocksmith-alternative/" className="hover:text-[#e2b04a] transition-colors">
            About Gryf
          </a>
          <span>·</span>
          <a href="/guitar-tuner/" className="hover:text-[#e2b04a] transition-colors">
            Web Tuner
          </a>
          <span>·</span>
          <a href="/fretboard/" className="hover:text-[#e2b04a] transition-colors">
            Scales
          </a>
          <span>·</span>
          <a href="/docs/" className="hover:text-[#e2b04a] transition-colors">
            Docs
          </a>
          <span>·</span>
          <a
            href="https://github.com/merx666/gryf-guitar"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('outbound_github_click', { placement: 'footer' })}
            className="text-[#e2b04a] font-bold hover:underline"
          >
            GitHub
          </a>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenTuner}
            className="flex items-center gap-1.5 text-[#f2ead8] hover:text-[#e2b04a] transition-colors cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('header.tuner')}</span>
          </button>
          <span className="text-[#f2ead821]">·</span>
          <button
            onClick={onOpenFretboard}
            className="flex items-center gap-1.5 text-[#f2ead8] hover:text-[#e2b04a] transition-colors cursor-pointer"
          >
            <Guitar className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('header.fretboard')}</span>
          </button>
          <span className="text-[#f2ead821]">·</span>
          <button
            onClick={onOpenCalibration}
            className="flex items-center gap-1.5 text-[#f2ead8] hover:text-[#e2b04a] transition-colors cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('menu.calibration')}</span>
          </button>
          <span className="text-[#f2ead821]">·</span>
          <button
            onClick={() => {
              trackEvent('tab_import_started', { method: 'footer' });
              onOpenImport();
            }}
            className="flex items-center gap-1.5 text-[#f2ead8] hover:text-[#e2b04a] transition-colors cursor-pointer"
          >
            <Disc className="w-3.5 h-3.5 text-purple-400" />
            <span>{t('menu.importTab')}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
