import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  COLOR_TOKEN_STYLES,
  MAGIC_PATTERNS,
  type ColorToken,
  type MagicPattern,
} from '../math/patterns';

interface PatternDeckProps {
  activePatternIndex: number;
  onSelectPattern: (index: number) => void;
}

export function PatternMiniSvg({
  pattern,
  size = 34,
}: {
  pattern: MagicPattern;
  size?: number;
}) {
  const colorByCell = new Map<string, string>();
  for (const group of pattern.groups) {
    const hex = COLOR_TOKEN_STYLES[group.color as ColorToken].solid;
    for (const [r, c] of group.cells) {
      colorByCell.set(`${r},${c}`, hex);
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => {
          const fill = colorByCell.get(`${r},${c}`) ?? '#1E293B';
          return (
            <rect
              key={`${r}-${c}`}
              x={2 + c * 8.5}
              y={2 + r * 8.5}
              width={6.5}
              height={6.5}
              rx={1.5}
              fill={fill}
            />
          );
        }),
      )}
    </svg>
  );
}

export function PatternDeck({
  activePatternIndex,
  onSelectPattern,
}: PatternDeckProps) {
  const prefersReducedMotion = useReducedMotion();
  const mobilePillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activePattern = MAGIC_PATTERNS[activePatternIndex];

  useEffect(() => {
    const pill = mobilePillRefs.current[activePatternIndex];
    if (pill && typeof pill.scrollIntoView === 'function') {
      pill.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [activePatternIndex, prefersReducedMotion]);

  return (
    <section
      aria-label="Magic Patterns Deck"
      className="hud-panel hud-brackets rounded-xl p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00F0FF] font-semibold">
          9 MAGIC PATTERNS
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          {activePattern.title}
        </span>
      </div>

      {/* Mobile Pattern Pill Rail (< lg) */}
      <div className="lg:hidden">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {MAGIC_PATTERNS.map((pattern, index) => {
            const isActive = index === activePatternIndex;
            return (
              <button
                key={pattern.id}
                ref={(el) => {
                  mobilePillRefs.current[index] = el;
                }}
                type="button"
                onClick={() => onSelectPattern(index)}
                aria-current={isActive ? 'true' : undefined}
                className={`shrink-0 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#00F0FF]/15 border-[#00F0FF] text-white'
                    : 'bg-[#151B2B] border-[#2A344A] text-slate-300 hover:border-slate-500'
                }`}
              >
                <PatternMiniSvg pattern={pattern} size={26} />
                <div>
                  <div className="text-[10px] font-mono text-[#00F0FF] leading-none">
                    #{index + 1}
                  </div>
                  <div className="text-xs font-semibold whitespace-nowrap leading-tight mt-0.5">
                    {pattern.shortTitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop 3x3 Visual Mini-Grid Selector (lg+) */}
      <div className="hidden lg:grid grid-cols-3 gap-2.5">
        {MAGIC_PATTERNS.map((pattern, index) => {
          const isActive = index === activePatternIndex;
          return (
            <button
              key={pattern.id}
              type="button"
              onClick={() => onSelectPattern(index)}
              aria-current={isActive ? 'true' : undefined}
              className={`group flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#00F0FF]/12 border-[#00F0FF] text-white shadow-[0_0_16px_rgba(0,240,255,0.16)]'
                  : 'bg-[#151B2B]/80 border-[#2A344A] text-slate-300 hover:border-[#00F0FF]/50 hover:text-white'
              }`}
            >
              <PatternMiniSvg pattern={pattern} size={38} />
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-[#00F0FF] leading-none">
                  0{index + 1}
                </div>
                <div className="text-xs font-semibold truncate mt-1">
                  {pattern.shortTitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className="hidden lg:flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>Tap any pattern to highlight</span>
        <span>Keys: ← / → to cycle</span>
      </p>
    </section>
  );
}
