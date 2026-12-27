import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Flashlight,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import gateBackdrop from './assets/images/blackwood_gate_rain_1798384520301.jpg';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { TouchControls } from './components/TouchControls';
import { LastBellEngine } from './game/engine';
import {
  CHAPTER_TITLES,
  ChapterId,
  EndingId,
  FLOOR_LABELS,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  ITEM_LABELS,
  SETTINGS_STORAGE_KEY,
} from './game/types';

function loadInitialSettings(): GameSettings {
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0);
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        soundEnabled: parsed.soundEnabled ?? true,
        voiceEnabled: parsed.voiceEnabled ?? true,
        sensitivity: typeof parsed.sensitivity === 'number' ? parsed.sensitivity : 1.0,
        showTouchControls: parsed.showTouchControls ?? Boolean(isTouch),
        graphicsQuality:
          parsed.graphicsQuality === 'low' ||
          parsed.graphicsQuality === 'medium' ||
          parsed.graphicsQuality === 'high'
            ? parsed.graphicsQuality
            : 'medium',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    soundEnabled: true,
    voiceEnabled: true,
    sensitivity: 1.0,
    showTouchControls: Boolean(isTouch),
    graphicsQuality: 'medium',
  };
}

const ENDING_META: Record<EndingId, { label: string; summary: string; tag: string }> = {
  dismissed: {
    label: 'Ending A — Dismissed',
    tag: 'True Ending',
    summary:
      'You rang the Great Last Bell on the rooftop and stepped out into dawn. Twenty years of silence finally ended.',
  },
  alone: {
    label: 'Ending B — Escape Alone',
    tag: 'Bittersweet Ending',
    summary:
      'You escaped through the main gate without ringing the Great Bell. Somewhere upstairs, the extra class waits for tomorrow night.',
  },
  stay: {
    label: 'Ending C — Still In Class',
    tag: 'Secret Ending',
    summary:
      'You sat down in empty Desk #12 inside Classroom 3-A. Your name will stay on the register forever.',
  },
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LastBellEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'menu',
    chapter: 1,
    floor: 'f1',
    roomName: 'Classroom 1-B',
    clockText: '12:00 AM',
    objective: 'Search the teacher desk for a Flashlight',
    inventory: [],
    hasFlashlight: false,
    flashlightOn: false,
    crouched: false,
    running: false,
    hiding: false,
    footstepCount: 0,
    danger: 0,
    stamina: 1,
    prompt: null,
    whisper: '',
    noteTitle: null,
    noteBody: null,
    labSwitches: 0,
    bellsRung: 0,
    rooftopBellRung: false,
    notesRead: 0,
    totalNotes: 8,
    pointerLocked: false,
    cutsceneId: 'morning',
    cutsceneLineIdx: 0,
    cutsceneLine: null,
    endingId: null,
    detentionReason: '',
    chancesLeft: 3,
    endingsUnlocked: [],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new LastBellEngine(canvas, settings, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount engine once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = (patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      engineRef.current?.updateSettings(next);
      return next;
    });
  };

  const chapterMeta = CHAPTER_TITLES[hud.chapter];

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#05080f] text-[#e8e3d9] select-none">
      {/* Live 3D Blackwood High School Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full block" />

      {/* Subtle Dread Vignette when Watcher is close */}
      {hud.screen === 'playing' && hud.danger > 0.08 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(ellipse at center, transparent 42%, rgba(92, 16, 24, ${Math.min(
              0.55,
              hud.danger * 0.58
            )}) 100%)`,
          }}
        />
      )}

      {/* Locker slat silhouette while hiding */}
      {hud.screen === 'playing' && hud.hiding && (
        <div className="fixed inset-0 z-10 pointer-events-none locker-slats" />
      )}

      {/* ================= COMMERCIAL HORROR TITLE MENU ================= */}
      {hud.screen === 'menu' && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden"
          style={{
            paddingTop: 'max(24px, env(safe-area-inset-top))',
            paddingBottom: 'max(22px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(28px, env(safe-area-inset-left))',
            paddingRight: 'max(28px, env(safe-area-inset-right))',
          }}
        >
          {/* Full-bleed rain-soaked Blackwood gate with slow cinematic drift */}
          <img
            src={gateBackdrop}
            alt="Blackwood High School in the rain"
            className="fixed inset-0 w-full h-full object-cover opacity-58 pointer-events-none menu-drift"
          />
          <div className="fixed inset-0 pointer-events-none menu-vignette" />
          <div className="fixed inset-0 pointer-events-none vhs-scanlines opacity-20" />

          {/* Top atmospheric header bar */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3 text-[10px] sm:text-[11px] font-mono-num uppercase tracking-[0.32em] text-[#9ea8b8]/80">
              <span>Blackwood High</span>
              <span className="text-[#a83333]/80">|</span>
              <span className="menu-flicker">11:58 PM</span>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-[#a7b0be]/80 hover:text-[#f2ede4] transition-colors cursor-pointer"
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#a83333]" />
              )}
              <span className="hidden sm:inline">{settings.soundEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          </div>

          {/* Left-aligned AAA horror title & vertical menu rail */}
          <div className="relative z-10 max-w-2xl my-auto fade-in-slow sm:pl-6 lg:pl-12">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.42em] text-[#b44b4b] mb-3 hud-text-shadow">
              November 14, 1996
            </div>
            <h1 className="horror-title text-[clamp(44px,8.2vw,92px)] font-bold leading-[0.92] tracking-[0.1em] uppercase text-[#ede8de]">
              The Last
              <br />
              Bell
            </h1>

            <div className="mt-5 flex items-center gap-4">
              <div className="h-px w-16 sm:w-24 bg-[#9e2f2f]" />
              <p className="text-xs sm:text-sm italic font-serif text-[#b9c1ce]/90 tracking-[0.04em] hud-text-shadow">
                “When the last bell rings, everyone goes home.”
              </p>
            </div>

            <nav
              aria-label="Main Menu"
              className="mt-10 sm:mt-12 flex flex-col items-start gap-2.5 sm:gap-3"
            >
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="menu-item menu-item-primary text-base sm:text-lg font-semibold text-[#f3eee5] hud-text-shadow cursor-pointer"
              >
                New Story
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('chapters')}
                className="menu-item text-sm sm:text-base text-[#b7c0ce] hud-text-shadow cursor-pointer"
              >
                Chapters
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('settings')}
                className="menu-item text-sm sm:text-base text-[#b7c0ce] hud-text-shadow cursor-pointer"
              >
                Settings
              </button>
            </nav>

            <div className="mt-8 text-[10px] font-mono-num uppercase tracking-[0.28em] text-[#848f9f]">
              Endings Discovered &nbsp;
              <span className="text-[#d6cbb7]">
                {hud.endingsUnlocked.length} / 3
              </span>
            </div>
          </div>

          {/* Quiet commercial bottom bar */}
          <div className="relative z-10 flex items-center justify-between text-[10px] uppercase tracking-[0.28em] text-[#7c8798]/80">
            <span>Headphones Recommended</span>
            <span className="hidden sm:inline">Psychological Horror</span>
          </div>
        </div>
      )}

      {/* ================= CHAPTER SELECT ================= */}
      {hud.screen === 'chapters' && (
        <div
          className="fixed inset-0 z-20 flex flex-col p-6 sm:p-10 overflow-y-auto"
          style={{ backgroundColor: 'rgba(4,6,11,0.9)' }}
        >
          <div className="flex items-center justify-between max-w-4xl w-full mx-auto mb-8">
            <div>
              <div className="text-[11px] uppercase tracking-[0.28em] text-[#9eb0c9]">
                Blackwood Archive
              </div>
              <h2 className="horror-title text-3xl sm:text-4xl font-semibold uppercase tracking-[0.06em] mt-1">
                Select Chapter
              </h2>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.openScreen('menu')}
              className="flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#dce3ed]/30 hover:border-[#dce3ed]/70 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl w-full mx-auto">
            {([1, 2, 3, 4, 5] as ChapterId[]).map((ch) => {
              const info = CHAPTER_TITLES[ch];
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => engineRef.current?.startChapter(ch)}
                  className="text-left p-5 border border-[#dce3ed]/20 hover:border-[#d8b473] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                  style={{ backgroundColor: 'rgba(12, 16, 26, 0.85)' }}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#c99b5d]">
                      <span>0{ch}</span>
                      <span>{FLOOR_LABELS[info.floor]}</span>
                    </div>
                    <div className="text-base font-semibold text-[#ede8de] mt-2">{info.title}</div>
                    <p className="text-xs text-[#9eb0c9] mt-1.5 leading-relaxed">{info.subtitle}</p>
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.22em] text-[#dce3ed]/80">
                    Start Chapter →
                  </div>
                </button>
              );
            })}
          </div>

          {hud.endingsUnlocked.length > 0 && (
            <div className="max-w-4xl w-full mx-auto mt-8 pt-6 border-t border-[#dce3ed]/15">
              <div className="text-[11px] uppercase tracking-[0.24em] text-[#9eb0c9] mb-3">
                Unlocked Endings
              </div>
              <div className="flex flex-wrap gap-3">
                {hud.endingsUnlocked.map((eid) => (
                  <span
                    key={eid}
                    className="text-xs tracking-[0.06em] px-3 py-1.5 border border-[#d8b473]/40 text-[#ebd5a7]"
                  >
                    {ENDING_META[eid].label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SETTINGS ================= */}
      {hud.screen === 'settings' && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(4,6,11,0.9)' }}
        >
          <div
            className="w-full max-w-md border border-[#dce3ed]/22 p-6 sm:p-8"
            style={{ backgroundColor: 'rgba(10,14,22,0.94)' }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="horror-title text-2xl font-semibold uppercase tracking-[0.08em]">
                Settings
              </h2>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('menu')}
                className="p-1.5 text-[#9eb0c9] hover:text-white cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 text-sm">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-2 text-[#dce3ed]">
                  {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  Sound & Rain Ambience
                </span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                  className="accent-[#d8b473] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#dce3ed]">English Cutscene Voices</span>
                <input
                  type="checkbox"
                  checked={settings.voiceEnabled}
                  onChange={(e) => updateSettings({ voiceEnabled: e.target.checked })}
                  className="accent-[#d8b473] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#dce3ed]">Touch Controls (Mobile)</span>
                <input
                  type="checkbox"
                  checked={settings.showTouchControls}
                  onChange={(e) => updateSettings({ showTouchControls: e.target.checked })}
                  className="accent-[#d8b473] w-4 h-4"
                />
              </label>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[#dce3ed]">Look Sensitivity</span>
                  <span className="text-xs font-mono text-[#c99b5d]">
                    {settings.sensitivity.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => updateSettings({ sensitivity: Number(e.target.value) })}
                  className="w-full horror-range"
                />
              </div>

              <div>
                <div className="text-[#dce3ed] mb-2">Graphics (FPS Priority)</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateSettings({ graphicsQuality: q })}
                      className={`py-2 text-xs uppercase tracking-[0.14em] border cursor-pointer transition-colors ${
                        settings.graphicsQuality === q
                          ? 'border-[#d8b473] bg-[#d8b473]/20 text-[#f3dfb7]'
                          : 'border-[#dce3ed]/20 text-[#9eb0c9] hover:border-[#dce3ed]/50'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => engineRef.current?.openScreen('menu')}
              className="mt-7 w-full py-2.5 text-xs uppercase tracking-[0.2em] border border-[#dce3ed]/35 hover:border-[#d8b473] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ================= CUTSCENE OVERLAY ================= */}
      {hud.screen === 'cutscene' && hud.cutsceneLine && (
        <CutsceneOverlay
          cutsceneId={hud.cutsceneId}
          lineIdx={hud.cutsceneLineIdx}
          line={hud.cutsceneLine}
          onNext={() => engineRef.current?.advanceCutscene()}
          onSkip={() => engineRef.current?.skipCutscene()}
        />
      )}

      {/* ================= GAMEPLAY HUD (MINIMAL & UNBOXED) ================= */}
      {hud.screen === 'playing' && (
        <>
          <div className="fixed top-0 inset-x-0 z-10 flex items-start justify-between px-4 sm:px-6 pt-3 pointer-events-none hud-text-shadow">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#c99b5d]">
                {FLOOR_LABELS[hud.floor]} · {hud.roomName}
              </div>
              <div className="text-xs sm:text-sm text-[#e8e3d9]/92 mt-0.5 max-w-md truncate">
                {hud.objective}
              </div>
            </div>

            <div className="flex items-start gap-4 shrink-0">
              <div className="text-right">
                <div className="text-sm sm:text-base font-mono tracking-[0.14em] text-[#ede8de]">
                  {hud.clockText}
                </div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#9eb0c9]">
                  {chapterMeta.title.split(':')[0]} · Notes {hud.notesRead}/{hud.totalNotes}
                </div>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('paused')}
                className="pointer-events-auto p-1.5 text-[#dce3ed]/80 hover:text-white cursor-pointer"
                aria-label="Pause"
              >
                <Pause className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Crosshair */}
          {!hud.noteTitle && !hud.hiding && (
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
              <div
                className={`w-1.5 h-1.5 rounded-full transition-transform ${
                  hud.prompt ? 'scale-150 bg-[#f2ca80]' : 'bg-[#dce3ed]/65'
                }`}
              />
            </div>
          )}

          {/* Footstep Tally Warning when Running */}
          {hud.footstepCount > 0 && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center hud-text-shadow">
              <div className="text-[11px] uppercase tracking-[0.28em] text-[#e0887e]">
                Footsteps Heard {hud.footstepCount} / 10
              </div>
            </div>
          )}

          {/* Whisper / Story Feedback Text */}
          {hud.whisper && (
            <div className="fixed bottom-24 sm:bottom-20 inset-x-6 z-10 text-center pointer-events-none">
              <p className="text-sm sm:text-base text-[#ede6d8] tracking-[0.02em] hud-text-shadow italic">
                {hud.whisper}
              </p>
            </div>
          )}

          {/* Center Interaction Prompt */}
          {hud.prompt && !hud.noteTitle && (
            <div className="fixed top-[56%] left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center hud-text-shadow">
              <span className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#f5d89e]">
                {settings.showTouchControls ? hud.prompt : `[E] ${hud.prompt}`}
              </span>
            </div>
          )}

          {/* Bottom-left compact status (Inventory & Flashlight) */}
          {!settings.showTouchControls && (
            <div className="fixed bottom-4 left-5 z-10 pointer-events-none flex items-center gap-4 text-[11px] uppercase tracking-[0.18em] text-[#b8c3d4] hud-text-shadow">
              {hud.hasFlashlight && (
                <span className="flex items-center gap-1.5 text-[#ebd5a7]">
                  <Flashlight className="w-3.5 h-3.5" />
                  <span>{hud.flashlightOn ? 'Light On' : 'Light Off'}</span>
                </span>
              )}
              {hud.inventory.filter((i) => i !== 'flashlight').length > 0 && (
                <span className="truncate max-w-[55vw]">
                  {hud.inventory
                    .filter((i) => i !== 'flashlight')
                    .map((i) => ITEM_LABELS[i])
                    .join(' · ')}
                </span>
              )}
            </div>
          )}

          {/* Touch Controls for Android / Mobile */}
          {settings.showTouchControls && !hud.noteTitle && (
            <TouchControls
              crouched={hud.crouched}
              running={hud.running}
              hiding={hud.hiding}
              hasFlashlight={hud.hasFlashlight}
              flashlightOn={hud.flashlightOn}
              hasPrompt={Boolean(hud.prompt)}
              onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
              onLook={(dx, dy) => engineRef.current?.applyTouchLook(dx, dy)}
              onUse={() => engineRef.current?.interact()}
              onCrouch={() => engineRef.current?.toggleCrouch()}
              onToggleRun={() => engineRef.current?.toggleRun()}
              onHide={() => engineRef.current?.toggleQuickHide()}
              onToggleLight={() => engineRef.current?.toggleFlashlight()}
            />
          )}

          {/* Note / Clue Reader Modal */}
          {hud.noteTitle && (
            <div
              className="fixed inset-0 z-30 flex items-center justify-center p-6"
              style={{ backgroundColor: 'rgba(3, 5, 9, 0.78)' }}
            >
              <div
                className="w-full max-w-md border border-[#d8c8a2]/40 p-6 sm:p-7 text-[#1f1a14]"
                style={{ backgroundColor: '#e5dac3' }}
              >
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#6b5539] mb-1">
                  Recovered School Record
                </div>
                <h3 className="text-lg font-serif font-bold mb-3">{hud.noteTitle}</h3>
                <p className="text-sm leading-relaxed whitespace-pre-line font-serif">
                  {hud.noteBody}
                </p>
                <button
                  type="button"
                  onClick={() => engineRef.current?.closeNote()}
                  className="mt-6 w-full py-2.5 text-xs uppercase tracking-[0.2em] bg-[#241d15] text-[#f0e6d2] hover:bg-[#3a2f22] cursor-pointer"
                >
                  Close Note
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= PAUSED ================= */}
      {hud.screen === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(4,6,11,0.82)' }}
        >
          <div className="w-full max-w-xs text-center space-y-3">
            <h2 className="horror-title text-4xl font-semibold uppercase tracking-[0.1em] mb-6">
              Paused
            </h2>
            <button
              type="button"
              onClick={() => engineRef.current?.resumeGame()}
              className="w-full py-3 text-xs font-semibold uppercase tracking-[0.22em] bg-[#d8b473] text-[#11100c] hover:bg-[#ecd098] cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.retryCurrentChapter()}
              className="w-full py-3 text-xs uppercase tracking-[0.2em] border border-[#dce3ed]/30 hover:border-[#dce3ed]/70 cursor-pointer"
            >
              Restart Chapter
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.openScreen('menu')}
              className="w-full py-3 text-xs uppercase tracking-[0.2em] border border-[#dce3ed]/20 text-[#9eb0c9] hover:text-white cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* ================= DETENTION (CAUGHT / 6:00 AM) ================= */}
      {hud.screen === 'detention' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(8, 5, 8, 0.94)' }}
        >
          <div className="max-w-md space-y-5">
            <div className="text-[11px] uppercase tracking-[0.3em] text-[#cf7f75]">
              Blackwood High School · Detention
            </div>
            <h2 className="horror-title text-4xl sm:text-5xl font-bold uppercase tracking-[0.06em] text-[#f0ebe2]">
              Still In Class
            </h2>
            <p className="text-sm text-[#c4ccd8] leading-relaxed">{hud.detentionReason}</p>
            <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => engineRef.current?.retryCurrentChapter()}
                className="flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] bg-[#d8b473] text-[#11100c] hover:bg-[#ecd098] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Chapter {hud.chapter}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('menu')}
                className="px-6 py-3 text-xs uppercase tracking-[0.2em] border border-[#dce3ed]/30 hover:border-[#dce3ed]/70 cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ENDING SCREEN ================= */}
      {hud.screen === 'ending' && hud.endingId && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-6 text-center">
          <img
            src={gateBackdrop}
            alt="Blackwood High School"
            className="fixed inset-0 w-full h-full object-cover opacity-32 pointer-events-none"
          />
          <div
            className="fixed inset-0 pointer-events-none"
            style={{ backgroundColor: 'rgba(4,6,11,0.78)' }}
          />
          <div className="relative z-10 max-w-lg space-y-4">
            <div className="text-[11px] uppercase tracking-[0.3em] text-[#d8b473]">
              {ENDING_META[hud.endingId].tag} · {hud.endingsUnlocked.length} / 3 Unlocked
            </div>
            <h2 className="horror-title text-4xl sm:text-5xl font-bold uppercase tracking-[0.06em]">
              {ENDING_META[hud.endingId].label}
            </h2>
            <p className="text-sm sm:text-base text-[#cbd3df] leading-relaxed">
              {ENDING_META[hud.endingId].summary}
            </p>
            <div className="pt-5 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('chapters')}
                className="px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] bg-[#d8b473] text-[#11100c] hover:bg-[#ecd098] cursor-pointer"
              >
                Replay Chapters
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openScreen('menu')}
                className="px-6 py-3 text-xs uppercase tracking-[0.2em] border border-[#dce3ed]/35 hover:border-[#dce3ed]/75 cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
