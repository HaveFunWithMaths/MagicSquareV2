import { useRef, type TouchEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import {
  COLOR_TOKEN_STYLES,
  type ColorToken,
  type MagicPattern,
} from '../math/patterns';
import { findMatrixDuplicates, FORMULA_MATRIX } from '../math/solver';
import type { InputMode } from '../utils/urlParams';

interface MagicSquareProps {
  matrix: number[][];
  magicSum: number;
  mode: InputMode;
  recipientName: string;
  activePattern: MagicPattern;
  activePatternIndex: number;
  totalPatterns: number;
  isAutoPlaying: boolean;
  tourCycleKey: number;
  tourDurationMs: number;
  spotlightGroupId: string | null;
  revealKey: number;
  isDecrypted: boolean;
  hasFallbackNotice: boolean;
  onToggleAutoPlay: () => void;
  onPrevPattern: () => void;
  onNextPattern: () => void;
}

const ROW0_BIRTHDAY_TAGS = ['DD', 'MM', 'CC', 'YY'] as const;
const ROW0_CUSTOM_TAGS = ['A', 'B', 'C', 'D'] as const;

export function MagicSquare({
  matrix,
  magicSum,
  mode,
  recipientName,
  activePattern,
  activePatternIndex,
  totalPatterns,
  isAutoPlaying,
  tourCycleKey,
  tourDurationMs,
  spotlightGroupId,
  revealKey,
  isDecrypted,
  hasFallbackNotice,
  onToggleAutoPlay,
  onPrevPattern,
  onNextPattern,
}: MagicSquareProps) {
  const prefersReducedMotion = useReducedMotion();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Determine cell highlight colors for active pattern (or spotlighted group only)
  const cellColorMap = new Map<string, ColorToken>();
  const visibleGroups = spotlightGroupId
    ? activePattern.groups.filter((g) => g.id === spotlightGroupId)
    : activePattern.groups;

  for (const group of visibleGroups) {
    for (const [r, c] of group.cells) {
      cellColorMap.set(`${r},${c}`, group.color);
    }
  }

  const hasAnyHighlight = cellColorMap.size > 0;
  const duplicateValues = isDecrypted ? new Set(findMatrixDuplicates(matrix)) : new Set<number>();
  const row0Tags = mode === 'birthday' ? ROW0_BIRTHDAY_TAGS : ROW0_CUSTOM_TAGS;
  const cleanName = recipientName.trim();

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        onNextPattern();
      } else {
        onPrevPattern();
      }
    }
  };

  const hasStatusPills =
    Boolean(cleanName) || hasFallbackNotice || duplicateValues.size > 0;

  return (
    <section aria-label="Ramanujan 4 by 4 Magic Square">
      {/* 4x4 Grid Frame with Integrated HUD Header */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="hud-panel hud-brackets rounded-2xl p-3 sm:p-3.5 touch-pan-y select-none space-y-2"
      >
        {/* Integrated Top Bar: Watch the Magic + Magic Sum */}
        <div className="space-y-2 pb-2.5 border-b border-[#1F2937]/85">
          {hasStatusPills && (
            <div className="flex flex-wrap items-center gap-1.5">
              {cleanName && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#9D4EDD]/20 border border-[#9D4EDD]/60 font-display text-[11px] font-bold tracking-wider text-purple-100 uppercase">
                  <Sparkles className="w-3 h-3 text-[#C77DFF]" aria-hidden="true" />
                  {cleanName}&apos;s Square
                </span>
              )}

              {hasFallbackNotice && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/50 text-[11px] font-mono text-amber-200">
                  Last valid grid
                </span>
              )}

              {duplicateValues.size > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/70 text-[11px] font-mono text-rose-200">
                  <AlertCircle className="w-3 h-3 text-rose-300" aria-hidden="true" />
                  Collision: {Array.from(duplicateValues).join(', ')}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleAutoPlay}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                isAutoPlaying
                  ? 'bg-[#00F0FF] text-[#07090F] shadow-[0_0_16px_rgba(0,240,255,0.35)]'
                  : 'bg-[#00F0FF]/14 border border-[#00F0FF]/55 text-[#00F0FF] hover:bg-[#00F0FF]/22'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Pause Tour</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Watch the Magic</span>
                </>
              )}
            </button>

            {/* Magic Sum HUD Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#00F0FF]/12 border border-[#00F0FF]/60 shadow-[0_0_20px_rgba(0,240,255,0.16)]">
              <span className="text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#00F0FF]">
                MAGIC SUM
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={magicSum}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.9 }}
                  transition={{ duration: 0.18 }}
                  className="font-mono font-bold text-base sm:text-xl text-white tabular-nums leading-none"
                >
                  {magicSum}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Slim Glowing Cyan Scanline Progress Bar */}
          <div className="h-1 w-full rounded-full bg-[#151B2B] overflow-hidden">
            {isAutoPlaying ? (
              <motion.div
                key={`${activePatternIndex}-${tourCycleKey}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: tourDurationMs / 1000,
                  ease: 'linear',
                }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full bg-[#00F0FF] shadow-[0_0_10px_#00F0FF]"
              />
            ) : (
              <div
                className="h-full bg-[#00F0FF]/45 transition-all duration-200"
                style={{
                  width: `${((activePatternIndex + 1) / totalPatterns) * 100}%`,
                }}
              />
            )}
          </div>

          {/* Active Pattern Title + Stepper */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs sm:text-sm font-mono text-[#00F0FF] font-bold truncate">
              {activePattern.title}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                {String(activePatternIndex + 1).padStart(2, '0')} /{' '}
                {String(totalPatterns).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={onPrevPattern}
                aria-label="Previous pattern"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-[#151B2B] border border-[#2A344A] text-slate-300 hover:text-white hover:border-[#00F0FF]/60 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNextPattern}
                aria-label="Next pattern"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-[#151B2B] border border-[#2A344A] text-slate-300 hover:text-white hover:border-[#00F0FF]/60 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-4 gap-2 sm:gap-2.5 w-full max-w-[356px] sm:max-w-[368px] lg:max-w-[356px] xl:max-w-[368px] mx-auto aspect-square"
        >
          {matrix.map((row, r) =>
            row.map((val, c) => {
              const token = cellColorMap.get(`${r},${c}`);
              const tokenStyle = token ? COLOR_TOKEN_STYLES[token] : null;
              const isHighlighted = Boolean(tokenStyle);
              const isDimmed = hasAnyHighlight && !isHighlighted;
              const isDupCell = duplicateValues.has(val);
              const valStr = String(val);
              const isLongNum = valStr.length >= 4;
              const formula = FORMULA_MATRIX[r][c];

              const tileBg = tokenStyle ? tokenStyle.bg : '#151B2B';
              const tileText = tokenStyle ? tokenStyle.text : '#F1F5F9';
              const tileBorder = isDupCell
                ? '#FB7185'
                : tokenStyle
                  ? tokenStyle.border
                  : '#2A344A';

              const tagColor = tokenStyle ? tokenStyle.border : 'rgba(34, 211, 238, 0.85)';
              const subValueColorClass = tokenStyle ? 'text-white/85' : 'text-slate-300';

              return (
                <motion.div
                  key={`${r}-${c}-${revealKey}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.86, y: 6 }
                  }
                  animate={{
                    opacity: isDimmed ? 0.28 : 1,
                    scale: isHighlighted ? 1.05 : isDimmed ? 0.98 : 1,
                    y: 0,
                  }}
                  transition={
                    isHighlighted
                      ? {
                          type: 'spring',
                          stiffness: 420,
                          damping: 26,
                          opacity: { duration: 0.18 },
                        }
                      : {
                          duration: 0.2,
                          delay: revealKey === 0 ? 0 : (r + c) * 0.024,
                        }
                  }
                  className="relative aspect-square"
                  style={{
                    zIndex: isHighlighted ? 10 : 1,
                    perspective: '700px',
                  }}
                >
                  {/* Synchronized 3D Flip Container for Secret Reveal */}
                  <motion.div
                    initial={false}
                    animate={
                      prefersReducedMotion
                        ? { rotateX: 0 }
                        : { rotateX: isDecrypted ? 180 : 0 }
                    }
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full h-full"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Front Face (Numeric Magic Square) */}
                    <div
                      className="absolute inset-0 rounded-xl border-2 flex flex-col items-center justify-center p-1 transition-colors duration-150"
                      style={{
                        backgroundColor: tileBg,
                        color: tileText,
                        borderColor: tileBorder,
                        boxShadow: tokenStyle ? tokenStyle.glow : 'none',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        opacity: prefersReducedMotion && isDecrypted ? 0 : 1,
                      }}
                    >
                      {r === 0 && (
                        <span
                          className="absolute top-1 left-1.5 font-mono text-[9px] sm:text-[10px] font-bold tracking-wider leading-none"
                          style={{ color: tagColor }}
                        >
                          {row0Tags[c]}
                        </span>
                      )}

                      {isDupCell && (
                        <span className="absolute top-1 right-1 px-1 rounded bg-rose-600 text-white font-mono text-[8px] font-bold">
                          DUP
                        </span>
                      )}

                      <span
                        className={`font-mono font-bold tabular-nums leading-none tracking-tight ${
                          isLongNum
                            ? 'text-[clamp(0.85rem,3.6vw,1.2rem)]'
                            : 'text-[clamp(1.1rem,5vw,1.65rem)]'
                        }`}
                      >
                        {val}
                      </span>
                    </div>

                    {/* Back Face (Secret Formula + Current Value) */}
                    <div
                      className="absolute inset-0 rounded-xl border-2 flex flex-col items-center justify-center p-1 transition-colors duration-150"
                      style={{
                        backgroundColor: tileBg,
                        color: tileText,
                        borderColor: tileBorder,
                        boxShadow: tokenStyle ? tokenStyle.glow : 'none',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: prefersReducedMotion ? 'none' : 'rotateX(180deg)',
                        opacity: prefersReducedMotion && !isDecrypted ? 0 : 1,
                        pointerEvents: isDecrypted ? 'auto' : 'none',
                      }}
                    >
                      {r === 0 && (
                        <span
                          className="absolute top-1 left-1.5 font-mono text-[9px] sm:text-[10px] font-bold tracking-wider leading-none"
                          style={{ color: tagColor }}
                        >
                          {row0Tags[c]}
                        </span>
                      )}

                      {isDupCell && (
                        <span className="absolute top-1 right-1 px-1 rounded bg-rose-600 text-white font-mono text-[8px] font-bold">
                          DUP
                        </span>
                      )}

                      <span className="font-mono font-bold text-[clamp(0.82rem,3.2vw,1.08rem)] leading-tight tracking-tight">
                        {formula}
                      </span>
                      <span
                        className={`mt-1 font-mono text-[10px] sm:text-xs font-semibold tabular-nums leading-none ${subValueColorClass}`}
                      >
                        = {val}
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              );
            }),
          )}
        </div>

        <p className="text-center text-[11px] font-mono text-slate-400 sm:hidden">
          Swipe left or right on the grid to cycle patterns
        </p>
      </div>
    </section>
  );
}
