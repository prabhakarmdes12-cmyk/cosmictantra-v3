'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useKashiVoice } from '@/lib/ai/useKashiVoice';
import { playBell, playConch } from '@/lib/chitiAudio';

export interface ShravanQueueItem {
  key: string;
  label: string;
  original: string;
  hindi?: string;
}

export interface ShravanSessionMeta {
  slug: string;
  title: string;
  sectionId: string;
  sectionTitle: string;
  editionId: string;
}

export type RepeatLoopTarget = 1 | 3 | 11 | 21 | 108;

interface ShravanContextValue {
  meta: ShravanSessionMeta | null;
  queue: ShravanQueueItem[];
  currentIndex: number;
  currentItem: ShravanQueueItem | null;
  isPlaying: boolean;
  isPaused: boolean;
  rate: number;
  includeMeaning: boolean;
  repeatTarget: RepeatLoopTarget;
  completedLoops: number;
  bellEnabled: boolean;
  speechSupported: boolean;
  playQueue: (
    meta: ShravanSessionMeta,
    items: ShravanQueueItem[],
    startIndex?: number,
    options?: { includeMeaning?: boolean; repeatTarget?: RepeatLoopTarget }
  ) => void;
  pauseOrResume: () => void;
  stop: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setRate: (rate: number) => void;
  setIncludeMeaning: (v: boolean) => void;
  setRepeatTarget: (count: RepeatLoopTarget) => void;
  setBellEnabled: (v: boolean) => void;
}

const ShravanContext = createContext<ShravanContextValue | null>(null);
const SHRAVAN_STORAGE_KEY = 'ct_shravan_session_v1';

export function ShravanProvider({ children }: { children: React.ReactNode }) {
  const voice = useKashiVoice();

  const [meta, setMeta] = useState<ShravanSessionMeta | null>(null);
  const [queue, setQueue] = useState<ShravanQueueItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rate, setRateState] = useState(1.0);
  const [includeMeaning, setIncludeMeaning] = useState(true);
  const [repeatTarget, setRepeatTarget] = useState<RepeatLoopTarget>(1);
  const [completedLoops, setCompletedLoops] = useState(0);
  const [bellEnabled, setBellEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);

  const hydratedRef = useRef(false);
  const playGenerationRef = useRef(0);
  const stateRef = useRef({
    queue,
    currentIndex,
    rate,
    includeMeaning,
    repeatTarget,
    completedLoops,
    meta,
  });
  stateRef.current = {
    queue,
    currentIndex,
    rate,
    includeMeaning,
    repeatTarget,
    completedLoops,
    meta,
  };

  useEffect(() => {
    setSpeechSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    if (typeof window === 'undefined') return;
    try {
      const raw = window.sessionStorage.getItem(SHRAVAN_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        meta?: ShravanSessionMeta | null;
        queue?: ShravanQueueItem[];
        currentIndex?: number;
        rate?: number;
        includeMeaning?: boolean;
        repeatTarget?: RepeatLoopTarget;
        completedLoops?: number;
      };
      if (parsed.meta && Array.isArray(parsed.queue) && parsed.queue.length > 0) {
        setMeta(parsed.meta);
        setQueue(parsed.queue);
        setCurrentIndex(Math.min(Math.max(0, parsed.currentIndex ?? 0), parsed.queue.length - 1));
        if (typeof parsed.rate === 'number') setRateState(parsed.rate);
        if (typeof parsed.includeMeaning === 'boolean') setIncludeMeaning(parsed.includeMeaning);
        if (parsed.repeatTarget) setRepeatTarget(parsed.repeatTarget);
        if (typeof parsed.completedLoops === 'number') setCompletedLoops(parsed.completedLoops);
      }
    } catch {
      // ignore corrupted session storage
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current || typeof window === 'undefined') return;
    try {
      if (!meta || queue.length === 0) {
        window.sessionStorage.removeItem(SHRAVAN_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(
          SHRAVAN_STORAGE_KEY,
          JSON.stringify({
            meta,
            queue,
            currentIndex,
            rate,
            includeMeaning,
            repeatTarget,
            completedLoops,
          })
        );
      }
    } catch {
      // ignore quota errors
    }
  }, [completedLoops, currentIndex, includeMeaning, meta, queue, rate, repeatTarget]);

  const speakAtIndex = useCallback(
    (
      gen: number,
      items: ShravanQueueItem[],
      idx: number,
      loopDone: number,
      opts: { rate: number; includeMeaning: boolean; repeatTarget: RepeatLoopTarget }
    ) => {
      if (gen !== playGenerationRef.current) return;
      const item = items[idx];
      if (!item) return;

      if (!voice.voiceEnabled) {
        voice.toggleVoice();
      }

      const speech =
        opts.includeMeaning && item.hindi?.trim()
          ? `${item.original.replace(/\n/g, ' ')}। भावार्थ: ${item.hindi}`
          : item.original.replace(/\n/g, ' ');

      window.setTimeout(() => {
        if (gen !== playGenerationRef.current) return;
        voice.speak(speech, {
          rate: opts.rate,
          onDone: () => {
            if (gen !== playGenerationRef.current) return;
            const cur = stateRef.current;
            if (idx + 1 < items.length) {
              const nextIdx = idx + 1;
              setCurrentIndex(nextIdx);
              speakAtIndex(gen, items, nextIdx, loopDone, {
                rate: cur.rate,
                includeMeaning: cur.includeMeaning,
                repeatTarget: cur.repeatTarget,
              });
            } else if (loopDone + 1 < cur.repeatTarget) {
              const nextLoop = loopDone + 1;
              setCompletedLoops(nextLoop);
              setCurrentIndex(0);
              speakAtIndex(gen, items, 0, nextLoop, {
                rate: cur.rate,
                includeMeaning: cur.includeMeaning,
                repeatTarget: cur.repeatTarget,
              });
            } else {
              setCompletedLoops(cur.repeatTarget);
            }
          },
        });
      }, 40);
    },
    [voice]
  );

  const playQueue = useCallback(
    (
      nextMeta: ShravanSessionMeta,
      items: ShravanQueueItem[],
      startIndex = 0,
      options?: { includeMeaning?: boolean; repeatTarget?: RepeatLoopTarget }
    ) => {
      if (!items.length) return;
      const clampedIdx = Math.min(Math.max(0, startIndex), items.length - 1);
      const nextInclude = options?.includeMeaning ?? includeMeaning;
      const nextRepeat = options?.repeatTarget ?? repeatTarget;

      if (bellEnabled && typeof window !== 'undefined') {
        if (nextMeta.slug.includes('aarti')) playBell();
        else if (nextMeta.slug.includes('shiva') || nextMeta.slug.includes('mrityunjaya')) playConch();
        else playBell();
      }

      playGenerationRef.current += 1;
      const gen = playGenerationRef.current;

      setMeta(nextMeta);
      setQueue(items);
      setCurrentIndex(clampedIdx);
      setCompletedLoops(0);
      if (options?.includeMeaning !== undefined) setIncludeMeaning(nextInclude);
      if (options?.repeatTarget !== undefined) setRepeatTarget(nextRepeat);

      speakAtIndex(gen, items, clampedIdx, 0, {
        rate,
        includeMeaning: nextInclude,
        repeatTarget: nextRepeat,
      });
    },
    [bellEnabled, includeMeaning, rate, repeatTarget, speakAtIndex]
  );

  const stop = useCallback(() => {
    playGenerationRef.current += 1;
    voice.stop();
    setQueue([]);
    setMeta(null);
    setCurrentIndex(0);
    setCompletedLoops(0);
  }, [voice]);

  const pauseOrResume = useCallback(() => {
    if (voice.isPaused) {
      voice.resume();
    } else if (voice.isSpeaking) {
      voice.pause();
    } else if (queue.length > 0 && meta) {
      playGenerationRef.current += 1;
      speakAtIndex(playGenerationRef.current, queue, currentIndex, completedLoops, {
        rate,
        includeMeaning,
        repeatTarget,
      });
    }
  }, [completedLoops, currentIndex, includeMeaning, meta, queue, rate, repeatTarget, speakAtIndex, voice]);

  const nextTrack = useCallback(() => {
    if (currentIndex + 1 >= queue.length) return;
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    playGenerationRef.current += 1;
    speakAtIndex(playGenerationRef.current, queue, nextIdx, completedLoops, {
      rate,
      includeMeaning,
      repeatTarget,
    });
  }, [completedLoops, currentIndex, includeMeaning, queue, rate, repeatTarget, speakAtIndex]);

  const prevTrack = useCallback(() => {
    if (currentIndex - 1 < 0) return;
    const prevIdx = currentIndex - 1;
    setCurrentIndex(prevIdx);
    playGenerationRef.current += 1;
    speakAtIndex(playGenerationRef.current, queue, prevIdx, completedLoops, {
      rate,
      includeMeaning,
      repeatTarget,
    });
  }, [completedLoops, currentIndex, includeMeaning, queue, rate, repeatTarget, speakAtIndex]);

  const setRate = useCallback(
    (nextRate: number) => {
      setRateState(nextRate);
      if (voice.isSpeaking && queue.length > 0) {
        playGenerationRef.current += 1;
        speakAtIndex(playGenerationRef.current, queue, currentIndex, completedLoops, {
          rate: nextRate,
          includeMeaning,
          repeatTarget,
        });
      }
    },
    [completedLoops, currentIndex, includeMeaning, queue, repeatTarget, speakAtIndex, voice.isSpeaking]
  );

  return (
    <ShravanContext.Provider
      value={{
        meta,
        queue,
        currentIndex,
        currentItem: queue[currentIndex] ?? null,
        isPlaying: voice.isSpeaking,
        isPaused: voice.isPaused,
        rate,
        includeMeaning,
        repeatTarget,
        completedLoops,
        bellEnabled,
        speechSupported,
        playQueue,
        pauseOrResume,
        stop,
        nextTrack,
        prevTrack,
        setRate,
        setIncludeMeaning,
        setRepeatTarget,
        setBellEnabled,
      }}
    >
      {children}
    </ShravanContext.Provider>
  );
}

export function useShravan(): ShravanContextValue {
  const ctx = useContext(ShravanContext);
  if (!ctx) {
    throw new Error('useShravan must be used inside <ShravanProvider>');
  }
  return ctx;
}
