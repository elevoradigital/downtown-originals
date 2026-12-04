import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { MOTION_EASINGS } from '../lib/motion';

interface OpeningCurtainProps {
  onStartReveal?: () => void;
  onComplete: () => void;
}

/**
 * Editorial Runway Opening Curtain
 * Features a matte-obsidian split-shutter architecture with electric cobalt seam flash,
 * split-horizon masked Oswald wordmark, and live tabular progress readout.
 * Automatically skipped for reduced-motion preferences.
 */
export const OpeningCurtain: React.FC<OpeningCurtainProps> = ({
  onStartReveal,
  onComplete,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<'loading' | 'revealing' | 'done'>('loading');
  const [progress, setProgress] = useState(0);

  const onStartRevealRef = useRef(onStartReveal);
  const onCompleteRef = useRef(onComplete);
  onStartRevealRef.current = onStartReveal;
  onCompleteRef.current = onComplete;

  const [isMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });

  const loadDurationMs = isMobile ? 760 : 960;
  const shutterDurationSec = isMobile ? 0.48 : 0.65;

  useEffect(() => {
    if (shouldReduceMotion) {
      setPhase('done');
      onStartRevealRef.current?.();
      onCompleteRef.current();
      return;
    }

    let animationFrameId: number;
    const startTime = performance.now();

    const updateProgress = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / loadDurationMs, 1);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        animationFrameId = requestAnimationFrame(updateProgress);
      } else {
        setPhase('revealing');
        onStartRevealRef.current?.();
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProgress(100);
        setPhase('revealing');
        onStartRevealRef.current?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shouldReduceMotion, loadDurationMs]);

  useEffect(() => {
    if (phase === 'revealing') {
      const doneTimer = setTimeout(() => {
        setPhase('done');
        onCompleteRef.current();
      }, shutterDurationSec * 1000 + 80);
      return () => clearTimeout(doneTimer);
    }
  }, [phase, shutterDurationSec]);

  const handleSkip = () => {
    if (phase === 'loading') {
      setProgress(100);
      setPhase('revealing');
      onStartRevealRef.current?.();
    }
  };

  if (shouldReduceMotion || phase === 'done') {
    return null;
  }

  return (
    <AnimatePresence>
      <div
        id="openingCurtain"
        aria-label="Downtown Originals Intro Animation"
        className={`fixed inset-0 z-[100] overflow-hidden select-none ${
          phase === 'revealing' ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Top Split Shutter Panel (Carries Drop Badge + DOWNTOWN) */}
        <motion.div
          initial={{ y: '0%' }}
          animate={{ y: phase === 'revealing' ? '-100%' : '0%' }}
          transition={{
            duration: shutterDurationSec,
            ease: MOTION_EASINGS.editorial,
          }}
          className="absolute top-0 left-0 right-0 h-1/2 bg-[#09090b] border-b border-white/10 will-change-transform flex flex-col justify-end items-center px-6 pb-3.5 sm:pb-5"
        >
          {/* Subtle Architectural Grid Hairlines */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: MOTION_EASINGS.editorial }}
              className="flex items-center gap-2 px-3 py-1 mb-3.5 sm:mb-4 border border-white/15 bg-white/[0.04] backdrop-blur-sm font-label-code text-[10px] sm:text-xs uppercase tracking-[0.22em] text-white/80"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse" />
              <span>DROP 04 // SURPLUS METROPOLIS</span>
            </motion.div>

            <div className="overflow-hidden">
              <motion.span
                initial={{ y: '115%' }}
                animate={{ y: '0%' }}
                transition={{
                  duration: isMobile ? 0.4 : 0.52,
                  ease: MOTION_EASINGS.editorial,
                }}
                className="block font-display-hero text-5xl sm:text-7xl md:text-[84px] leading-[0.88] uppercase text-white font-bold tracking-tight"
              >
                DOWNTOWN
              </motion.span>
            </div>
          </div>
        </motion.div>

        {/* Bottom Split Shutter Panel (Carries ORIGINALS + Progress + Skip) */}
        <motion.div
          initial={{ y: '0%' }}
          animate={{ y: phase === 'revealing' ? '100%' : '0%' }}
          transition={{
            duration: shutterDurationSec,
            ease: MOTION_EASINGS.editorial,
          }}
          className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#09090b] border-t border-white/10 will-change-transform flex flex-col justify-start items-center px-6 pt-3.5 sm:pt-5 pb-6"
        >
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="overflow-hidden mb-5 sm:mb-6">
              <motion.span
                initial={{ y: '-115%' }}
                animate={{ y: '0%' }}
                transition={{
                  duration: isMobile ? 0.4 : 0.52,
                  delay: 0.06,
                  ease: MOTION_EASINGS.editorial,
                }}
                className="block font-display-hero text-5xl sm:text-7xl md:text-[84px] leading-[0.88] uppercase text-secondary-fixed font-bold tracking-tight"
              >
                ORIGINALS
              </motion.span>
            </div>

            {/* Hairline Progress Meter & Numeric Readout */}
            <div className="w-56 sm:w-72 flex flex-col gap-2">
              <div className="flex items-center justify-between font-label-code text-[10px] uppercase tracking-[0.2em] text-white/60">
                <span>OWN YOUR EVERYDAY</span>
                <span className="tabular-nums text-white font-semibold">
                  {String(progress).padStart(3, '0')}%
                </span>
              </div>
              <div className="w-full h-[2px] bg-white/15 overflow-hidden relative">
                <div
                  className="h-full bg-secondary-container transition-[width] duration-75 ease-out relative"
                  style={{ width: `${progress}%` }}
                >
                  <span className="absolute right-0 top-0 bottom-0 w-3 bg-white shadow-[0_0_8px_#ffffff]" />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Telemetry & Instant Skip Trigger */}
          <div className="relative z-10 mt-auto w-full flex items-center justify-between font-label-code text-[10px] uppercase tracking-widest text-white/45">
            <span className="hidden sm:inline">CONTEMPORARY STREETWEAR &amp; FORMALS</span>
            <span className="sm:hidden">SERIES 04 ARCHIVE</span>
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[36px] px-3 py-1.5 border border-white/15 bg-white/[0.05] text-white/80 hover:text-white hover:border-white/40 transition-colors cursor-pointer"
            >
              SKIP INTRO [ESC]
            </button>
          </div>
        </motion.div>

        {/* Center Electric Cobalt Horizon Seam */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0.75 }}
          animate={{
            scaleX: 1,
            opacity: phase === 'revealing' ? 0 : 1,
          }}
          transition={{
            scaleX: {
              duration: phase === 'revealing' ? 0.1 : loadDurationMs / 1000,
              ease: MOTION_EASINGS.editorial,
            },
            opacity: { duration: 0.18 },
          }}
          className="absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-secondary-container to-transparent origin-center z-20 pointer-events-none"
        />
      </div>
    </AnimatePresence>
  );
};
