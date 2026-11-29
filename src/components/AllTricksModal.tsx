import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  COLOR_TOKEN_STYLES,
  MAGIC_PATTERNS,
  type ColorToken,
} from '../math/patterns';

interface AllTricksModalProps {
  isOpen: boolean;
  matrix: number[][];
  magicSum: number;
  activePatternIndex: number;
  onSelectPattern: (index: number) => void;
  onClose: () => void;
}

export function AllTricksModal({
  isOpen,
  matrix,
  magicSum,
  activePatternIndex,
  onSelectPattern,
  onClose,
}: AllTricksModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-tricks-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hud-panel hud-brackets w-full max-w-4xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#1F2937]">
          <div>
            <h2
              id="all-tricks-title"
              className="font-display text-lg sm:text-xl font-bold tracking-wide text-white"
            >
              ALL 9 HIDDEN MAGIC PATTERNS
            </h2>
            <p className="text-xs font-mono text-[#00F0FF] mt-0.5">
              Every color-coded group sums to {magicSum} ✓ — Click any card to inspect
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close all 9 tricks gallery"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#151B2B] border border-[#2A344A] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {MAGIC_PATTERNS.map((pattern, index) => {
            const cellColor = new Map<string, ColorToken>();
            for (const g of pattern.groups) {
              for (const [r, c] of g.cells) {
                cellColor.set(`${r},${c}`, g.color);
              }
            }
            const isActive = index === activePatternIndex;

            return (
              <button
                key={pattern.id}
                type="button"
                onClick={() => {
                  onSelectPattern(index);
                  onClose();
                }}
                className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#00F0FF]/10 border-[#00F0FF]'
                    : 'bg-[#07090F] border-[#1F2937] hover:border-[#00F0FF]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-[#00F0FF]">
                      PATTERN 0{index + 1}
                    </span>
                    <h3 className="font-display text-sm font-bold text-white truncate">
                      {pattern.title}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    {magicSum}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {matrix.map((row, r) =>
                    row.map((val, c) => {
                      const token = cellColor.get(`${r},${c}`);
                      const style = token ? COLOR_TOKEN_STYLES[token] : null;
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="aspect-square rounded-md flex items-center justify-center font-mono text-xs font-bold tabular-nums border"
                          style={{
                            backgroundColor: style ? style.bg : '#151B2B',
                            color: style ? style.text : '#94A3B8',
                            borderColor: style ? style.border : '#2A344A',
                            opacity: style ? 1 : 0.4,
                          }}
                        >
                          {val}
                        </div>
                      );
                    }),
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
