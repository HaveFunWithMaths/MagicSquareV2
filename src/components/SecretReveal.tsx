import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { findMatrixDuplicates, FORMULA_MATRIX } from '../math/solver';
import type { InputMode } from '../utils/urlParams';

interface SecretRevealProps {
  isDecrypted: boolean;
  gateOpen: boolean;
  currentI: number;
  optimalI: number;
  matrix: number[][];
  mode: InputMode;
  onCloseGate: () => void;
  onUnlock: () => void;
  onLock: () => void;
  onChangeI: (nextI: number) => void;
}

// Valid frequency dial positions from -10 to +10, skipping 0
const DIAL_VALUES = [
  -10, -9, -8, -7, -6, -5, -4, -3, -2, -1,
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
] as const;

type BlueprintStep = 0 | 1 | 2;

const BLUEPRINT_STEPS = [
  {
    id: 0,
    badge: 'Step 1',
    title: 'Name A, B, C, D',
  },
  {
    id: 1,
    badge: 'Step 2',
    title: 'Fill the Grid',
  },
  {
    id: 2,
    badge: 'Step 3',
    title: 'Pick i & Check',
  },
] as const;

const OFFSET_MAGNITUDE_MATRIX: readonly (readonly (0 | 1 | 2 | 3)[])[] = [
  [0, 0, 0, 0],
  [1, 1, 3, 3],
  [2, 2, 2, 2],
  [1, 1, 1, 1],
];

const BIRTHDAY_KEY_TAGS = ['DD', 'MM', 'CC', 'YY'] as const;
const CUSTOM_KEY_TAGS = ['A', 'B', 'C', 'D'] as const;

export function SecretReveal({
  isDecrypted,
  gateOpen,
  currentI,
  optimalI,
  matrix,
  mode,
  onCloseGate,
  onUnlock,
  onLock,
  onChangeI,
}: SecretRevealProps) {
  const [blueprintStep, setBlueprintStep] = useState<BlueprintStep>(0);

  useEffect(() => {
    if (!gateOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseGate();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gateOpen, onCloseGate]);

  useEffect(() => {
    if (!isDecrypted) {
      setBlueprintStep(0);
    }
  }, [isDecrypted]);

  const duplicates = isDecrypted ? findMatrixDuplicates(matrix) : [];
  const dupSet = new Set(duplicates);
  const dialIndex = DIAL_VALUES.indexOf(currentI as (typeof DIAL_VALUES)[number]);
  const sliderIndex =
    dialIndex !== -1 ? dialIndex : currentI < 0 ? 0 : DIAL_VALUES.length - 1;

  const handleDialChange = (nextVal: number) => {
    setBlueprintStep(2);
    onChangeI(nextVal);
  };

  const stepI = (direction: -1 | 1) => {
    let next = currentI + direction;
    if (next === 0) {
      next = direction;
    }
    if (next < -10) next = -10;
    if (next > 10) next = 10;
    handleDialChange(next);
  };

  if (!isDecrypted) {
    if (!gateOpen) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="magician-gate-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseGate();
        }}
      >
        <div className="hud-panel hud-brackets w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl">
          <div className="flex items-center gap-2.5 text-[#C77DFF]">
            <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2
              id="magician-gate-title"
              className="font-display text-lg font-bold tracking-wide text-white"
            >
              MAGICIAN&apos;S CODE
            </h2>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">
            Warning: Once you peek behind the curtain, you&apos;ll see the hidden formula
            behind the trick. Ready to decrypt?
          </p>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCloseGate}
              className="px-4 py-2.5 rounded-xl bg-[#151B2B] border border-[#2A344A] hover:border-slate-500 text-xs sm:text-sm font-semibold text-slate-200 cursor-pointer"
            >
              Keep the Magic
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseGate();
                onUnlock();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#5CF6FF] text-xs sm:text-sm font-bold text-[#07090F] cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>Reveal the Formula</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const [a, b, c, d] = matrix[0];
  const magicSum = a + b + c + d;
  const keyTags = mode === 'birthday' ? BIRTHDAY_KEY_TAGS : CUSTOM_KEY_TAGS;
  const formattedOptimalI = optimalI > 0 ? `+${optimalI}` : String(optimalI);
  const formattedCurrentI = currentI > 0 ? `+${currentI}` : String(currentI);

  return (
    <section
      aria-label="Decrypted Secret Formula Controls"
      className="hud-panel hud-brackets rounded-2xl p-3.5 sm:p-5 space-y-3.5 border-[#9D4EDD]/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1F2937]/85">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-[#9D4EDD]/25 border border-[#9D4EDD]/70 font-mono text-[11px] font-bold text-purple-200">
            THE MATH SECRET
          </span>
          <span className="font-mono text-xs text-[#22D3EE] font-bold">
            i = {formattedCurrentI}
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {duplicates.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              Repeated numbers: {duplicates.join(', ')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              All 16 numbers are different
            </span>
          )}

          <button
            type="button"
            onClick={onLock}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#9D4EDD]/20 border border-[#9D4EDD]/65 hover:bg-[#9D4EDD]/30 text-xs font-semibold text-purple-100 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C77DFF]" aria-hidden="true" />
            <span>Hide Secret</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)] gap-3.5 lg:gap-4 items-start">
        {/* Left: Interactive i Slider + Math Takeaway */}
        <div className="space-y-3">
          {/* Choose a value for i */}
          <div className="rounded-xl bg-[#07090F] border border-[#1F2937] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-slate-200">
                Try a value for <span className="text-[#22D3EE]">i</span>
              </span>

              <div className="flex items-center gap-1.5">
                {currentI !== optimalI && (
                  <button
                    type="button"
                    onClick={() => handleDialChange(optimalI)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#151B2B] border border-[#2A344A] hover:border-[#22D3EE] text-[11px] font-mono text-[#22D3EE] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset ({formattedOptimalI})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => stepI(-1)}
                  disabled={currentI <= -10}
                  aria-label="Decrease i"
                  className="w-7 h-7 inline-flex items-center justify-center rounded bg-[#151B2B] border border-[#2A344A] hover:border-[#22D3EE] disabled:opacity-40 text-slate-200 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepI(1)}
                  disabled={currentI >= 10}
                  aria-label="Increase i"
                  className="w-7 h-7 inline-flex items-center justify-center rounded bg-[#151B2B] border border-[#2A344A] hover:border-[#22D3EE] disabled:opacity-40 text-slate-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={DIAL_VALUES.length - 1}
              step={1}
              value={sliderIndex}
              onChange={(e) => {
                const idx = Number(e.target.value);
                const nextVal = DIAL_VALUES[idx];
                if (nextVal !== undefined) {
                  handleDialChange(nextVal);
                }
              }}
              aria-label="Choose a value for i"
              className="w-full accent-[#22D3EE] cursor-pointer"
            />

            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>-10</span>
              <span className="text-[#22D3EE]">0 not allowed</span>
              <span>+10</span>
            </div>
          </div>

          {/* Simple 2-sentence math takeaway */}
          <div className="rounded-xl bg-[#07090F]/80 border border-[#1F2937] p-3.5">
            <p className="text-xs text-slate-300 leading-relaxed">
              Why does it always work? In every row, column, diagonal, and pattern, the{' '}
              <code className="text-[#22D3EE]">i</code> parts (<code className="text-slate-200">+i, −i, +2i, −2i, +3i, −3i</code>)
              add up to <code className="text-white">0</code>—so every group always equals{' '}
              <code className="text-slate-200">A + B + C + D</code>.
            </p>
          </div>
        </div>

        {/* Right: How to Do It on Paper (3-Step Guided Reveal — self-contained, main grid unaffected) */}
        <div className="rounded-xl bg-[#07090F] border border-[#1F2937] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-display font-bold tracking-wide text-[#FACC15]">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>HOW TO DO IT ON PAPER</span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            3 easy steps
          </span>
        </div>

        {/* 3 Step Tabs */}
        <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Paper Trick Steps">
          {BLUEPRINT_STEPS.map((step) => {
            const isActive = blueprintStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setBlueprintStep(step.id)}
                className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#22D3EE]/16 border-[#22D3EE] text-[#ECFEFF]'
                    : 'bg-[#10141F] border-[#1F2937] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#22D3EE]">
                  {step.badge}
                </div>
                <div className="text-[11px] font-semibold truncate leading-tight mt-0.5">
                  {step.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Self-contained Mini Blueprint Grid + Step Instructions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-0.5">
          {/* Self-contained 4x4 Mini Blueprint */}
          <div
            aria-label="Paper Blueprint 4x4 Preview"
            className="grid grid-cols-4 gap-1 w-full max-w-[216px] mx-auto sm:mx-0 shrink-0"
          >
            {matrix.map((row, r) =>
              row.map((val, col) => {
                const formula = FORMULA_MATRIX[r][col].replace(/\s+/g, '');
                const mag = OFFSET_MAGNITUDE_MATRIX[r][col];
                const isDup = dupSet.has(val);

                let cellStyle =
                  'bg-[#10141F] border-[#1F2937] text-slate-500';
                let cellLabel: string | number = val;

                if (blueprintStep === 0) {
                  if (r === 0) {
                    cellStyle =
                      'bg-[rgba(34,211,238,0.18)] border-[#22D3EE] text-[#ECFEFF]';
                    cellLabel = `${CUSTOM_KEY_TAGS[col]}=${val}`;
                  } else {
                    cellLabel = '?';
                  }
                } else if (blueprintStep === 1) {
                  if (r === 0) {
                    cellStyle =
                      'bg-[#151B2B] border-[#2A344A] text-slate-200';
                    cellLabel = `${CUSTOM_KEY_TAGS[col]}=${val}`;
                  } else if (mag === 1) {
                    cellStyle =
                      'bg-[rgba(250,204,21,0.18)] border-[#FACC15] text-[#FEFCE8]';
                    cellLabel = formula;
                  } else if (mag === 2) {
                    cellStyle =
                      'bg-[rgba(244,63,94,0.20)] border-[#FB7185] text-[#FFF1F2]';
                    cellLabel = formula;
                  } else {
                    cellStyle =
                      'bg-[rgba(168,85,247,0.22)] border-[#C084FC] text-[#FAF5FF]';
                    cellLabel = formula;
                  }
                } else {
                  if (isDup) {
                    cellStyle =
                      'bg-rose-500/20 border-rose-400 text-rose-100';
                  } else if (r === 0) {
                    cellStyle =
                      'bg-[rgba(34,211,238,0.18)] border-[#22D3EE] text-[#ECFEFF]';
                  } else {
                    cellStyle =
                      'bg-emerald-500/14 border-emerald-400/60 text-emerald-100';
                  }
                  cellLabel = val;
                }

                return (
                  <div
                    key={`${r}-${col}`}
                    className={`aspect-square rounded border flex items-center justify-center font-mono font-bold text-[9.5px] leading-none whitespace-nowrap px-0.5 tabular-nums ${cellStyle}`}
                  >
                    {cellLabel}
                  </div>
                );
              }),
            )}
          </div>

          {/* Step Guide Copy & Prev/Next */}
          <div className="flex-1 flex flex-col justify-between gap-2.5 min-w-0">
            {blueprintStep === 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">
                  1. Write the 1st row and name it A, B, C, D
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Split the date ({keyTags.join(' / ')}) and write the 1st row as{' '}
                  <code className="text-[#22D3EE]">
                    A={a}, B={b}, C={c}, D={d}
                  </code>
                  . Adding them (<code className="text-white">{a} + {b} + {c} + {d} = {magicSum}</code>)
                  gives your Magic Sum!
                </p>
              </div>
            )}

            {blueprintStep === 1 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">
                  2. Fill the rest of the grid using A, B, C, D and i
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Write 1st row as{' '}
                  <code className="text-slate-200">
                    A={a}, B={b}, C={c}, D={d}
                  </code>
                  . Then fill rows 2, 3, and 4 using the formulas shown (like{' '}
                  <span className="text-[#FACC15] font-mono">D+i</span>,{' '}
                  <span className="text-[#FB7185] font-mono">B−2i</span>,{' '}
                  <span className="text-[#C084FC] font-mono">A+3i</span>). In every line, the{' '}
                  <code className="text-[#22D3EE]">+i</code> and{' '}
                  <code className="text-[#22D3EE]">−i</code> cancel out to 0!
                </p>
              </div>
            )}

            {blueprintStep === 2 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">
                  3. Replace i with a number so nothing repeats
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Never use <code className="text-slate-200">i = 0</code> (row 2 would copy row 1).
                  Try <code className="text-[#22D3EE]">i = +1</code> first. If any two boxes match,
                  try <code className="text-slate-200">−1, +2, −2</code> until all 16 numbers are
                  different — here <code className="text-emerald-300">i = {formattedOptimalI}</code>{' '}
                  works!
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                disabled={blueprintStep === 0}
                onClick={() =>
                  setBlueprintStep((prev) => Math.max(0, prev - 1) as BlueprintStep)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#10141F] border border-[#1F2937] hover:border-slate-500 disabled:opacity-35 text-[11px] font-mono text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <span className="font-mono text-[10px] text-slate-400">
                {blueprintStep + 1} / 3
              </span>
              <button
                type="button"
                disabled={blueprintStep === 2}
                onClick={() =>
                  setBlueprintStep((prev) => Math.min(2, prev + 1) as BlueprintStep)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#10141F] border border-[#1F2937] hover:border-[#22D3EE] disabled:opacity-35 text-[11px] font-mono text-[#22D3EE] cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
