'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, ChevronDown, ChevronUp, Pause, Play, Repeat, SkipBack, SkipForward, SlidersHorizontal, Volume2, X } from 'lucide-react';
import { ChitiBadge } from '@chiti/ui';
import { useShravan, type RepeatLoopTarget } from './ShravanContext';

const REPEAT_OPTIONS: RepeatLoopTarget[] = [1, 3, 11, 21, 108];
const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];

export function ShravanMiniPlayer() {
  const {
    meta,
    queue,
    currentIndex,
    currentItem,
    isPlaying,
    isPaused,
    rate,
    repeatTarget,
    completedLoops,
    bellEnabled,
    speechSupported,
    pauseOrResume,
    stop,
    nextTrack,
    prevTrack,
    setRate,
    setRepeatTarget,
    setBellEnabled,
  } = useShravan();
  const [controlsOpen, setControlsOpen] = useState(false);

  if (!meta || queue.length === 0) return null;

  return (
    <aside
      aria-label="Persistent Shravan Audio Player"
      data-testid="shravan-mini-player"
      className="fixed bottom-3 inset-x-3 sm:left-auto sm:right-6 sm:w-[440px] z-50 rounded-2xl px-3.5 py-2.5 shadow-xl border backdrop-blur-md"
      style={{
        background: 'linear-gradient(135deg, #270C38 0%, #3E1257 100%)',
        borderColor: 'rgba(212, 175, 55, 0.45)',
        color: '#FFFFFF',
      }}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Volume2 size={13} className="shrink-0" style={{ color: '#FFE7AC' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: '#FFE7AC' }}>
              Shravan · Device Read-Aloud
            </span>
            {repeatTarget > 1 && (
              <ChitiBadge variant="warning" size="sm">
                {Math.min(completedLoops + 1, repeatTarget)}/{repeatTarget}x
              </ChitiBadge>
            )}
          </div>

          <Link
            href={`/granth/${encodeURIComponent(meta.slug)}/read?section=${encodeURIComponent(meta.sectionId)}`}
            className="block text-sm font-bold truncate hover:underline"
            style={{ fontFamily: 'var(--font-editorial)', color: '#FFFFFF' }}
          >
            {meta.title}
          </Link>

          <div className="text-[11px] truncate" style={{ color: '#EADDF0' }}>
            {currentItem?.label || meta.sectionTitle} · {currentIndex + 1}/{queue.length}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={prevTrack}
            disabled={currentIndex === 0}
            aria-label="Previous passage"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
          >
            <SkipBack size={13} />
          </button>

          <button
            type="button"
            onClick={pauseOrResume}
            aria-label={isPlaying && !isPaused ? 'Pause recitation' : 'Resume recitation'}
            className="px-2.5 py-1.5 rounded-lg font-semibold text-xs inline-flex items-center gap-1"
            style={{ background: '#D4AF37', color: '#1C0D29' }}
          >
            {isPlaying && !isPaused ? <Pause size={13} /> : <Play size={13} />}
            <span className="hidden min-[380px]:inline">{isPlaying && !isPaused ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={nextTrack}
            disabled={currentIndex >= queue.length - 1}
            aria-label="Next passage"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
          >
            <SkipForward size={13} />
          </button>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            aria-expanded={controlsOpen}
            aria-label="Toggle repeat and speed controls"
            className="p-1.5 rounded-lg hover:bg-white/15 inline-flex items-center"
            style={{ color: '#FFE7AC' }}
          >
            <SlidersHorizontal size={13} />
            {controlsOpen ? <ChevronDown size={12} className="ml-0.5" /> : <ChevronUp size={12} className="ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={stop}
            aria-label="Close Shravan player"
            className="p-1.5 rounded-lg hover:bg-white/15"
            style={{ color: '#EADDF0' }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {!speechSupported && (
        <div className="mt-2 text-[11px] px-2.5 py-1 rounded bg-white/10" style={{ color: '#FFE7AC' }}>
          Browser speech synthesis is unavailable on this device; continue reading the full verified text cleanly.
        </div>
      )}

      {controlsOpen && (
        <div className="mt-2.5 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 text-[11px]">
          <button
            type="button"
            onClick={() => setBellEnabled(!bellEnabled)}
            title="Toggle opening temple bell / shankh chime"
            className="px-2 py-1 rounded border inline-flex items-center gap-1"
            style={{
              borderColor: bellEnabled ? '#FFE7AC' : 'rgba(255,255,255,0.2)',
              color: bellEnabled ? '#FFE7AC' : '#CDB8D2',
            }}
          >
            <Bell size={11} />
            <span>Bell</span>
          </button>

          <div className="inline-flex items-center rounded border border-white/20 overflow-hidden">
            <span className="px-1.5 text-[10px] opacity-80 inline-flex items-center">
              <Repeat size={10} />
            </span>
            {REPEAT_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRepeatTarget(opt)}
                className="px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  background: repeatTarget === opt ? '#FFE7AC' : 'transparent',
                  color: repeatTarget === opt ? '#251347' : '#EADDF0',
                }}
              >
                {opt}x
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded border border-white/20 overflow-hidden">
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setRate(sp)}
                className="px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  background: rate === sp ? 'rgba(255,255,255,0.22)' : 'transparent',
                  color: '#FFFFFF',
                }}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
