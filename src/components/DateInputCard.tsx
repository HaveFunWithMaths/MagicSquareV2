import { type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Hash,
  Sparkles,
} from 'lucide-react';
import type { FourNumbers, MagicSquareError } from '../math/solver';
import { splitDateString } from '../math/solver';
import type { InputMode } from '../utils/urlParams';

interface DateInputCardProps {
  mode: InputMode;
  dateStr: string;
  customInputs: [string, string, string, string];
  recipientName: string;
  error: MagicSquareError | null;
  onModeChange: (mode: InputMode) => void;
  onDateChange: (dateStr: string) => void;
  onCustomInputChange: (index: number, value: string) => void;
  onRecipientNameChange: (name: string) => void;
  onSelectRamanujan: () => void;
  onSelectToday: () => void;
  onSelectRandom: () => void;
  onSwitchToCustomWithCurrentDate: () => void;
}

const CUSTOM_LABELS = ['A', 'B', 'C', 'D'] as const;
const DATE_TAGS = ['DD', 'MM', 'CC', 'YY'] as const;

export function DateInputCard({
  mode,
  dateStr,
  customInputs,
  recipientName: _recipientName,
  error,
  onModeChange,
  onDateChange,
  onCustomInputChange,
  onRecipientNameChange: _onRecipientNameChange,
  onSelectRamanujan,
  onSelectToday,
  onSelectRandom,
  onSwitchToCustomWithCurrentDate,
}: DateInputCardProps) {
  const splitDate = splitDateString(dateStr);

  const duplicateSet = new Set(error?.duplicates ?? []);
  const invalidSet = new Set(error?.invalidIndices ?? []);

  const handleCustomKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const raw = customInputs[idx].trim();
    if (!/^-?\d+$/.test(raw)) return;
    e.preventDefault();
    const nextVal = Number(raw) + (e.key === 'ArrowUp' ? 1 : -1);
    onCustomInputChange(idx, String(nextVal));
  };

  return (
    <section
      aria-label="Date and Number Input"
      className="hud-panel hud-brackets rounded-xl p-3.5 sm:p-4 space-y-3"
    >
      {/* Mode Switch Tabs */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          role="tablist"
          aria-label="Input mode"
          className="inline-flex p-0.5 rounded-lg bg-[#07090F] border border-[#1F2937]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'birthday'}
            onClick={() => onModeChange('birthday')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'birthday'
                ? 'bg-[#00F0FF] text-[#07090F]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Birthday</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'custom'}
            onClick={() => onModeChange('custom')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'custom'
                ? 'bg-[#00F0FF] text-[#07090F]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Hash className="w-3.5 h-3.5" aria-hidden="true" />
            <span>4 Custom Numbers</span>
          </button>
        </div>
      </div>

      {/* Mode Body */}
      {mode === 'birthday' ? (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <label className="flex-1 block">
              <span className="sr-only">Enter birthday</span>
              <input
                type="date"
                value={dateStr}
                min="0100-01-01"
                max="9999-12-31"
                onChange={(e) => onDateChange(e.target.value)}
                aria-label="Birthday date"
                className="w-full h-10 px-3 rounded-lg bg-[#07090F] border border-[#2A344A] focus:border-[#00F0FF] focus:outline-none font-mono text-sm text-[#F1F5F9]"
              />
            </label>

            {/* Live DD / MM / CC / YY breakdown */}
            <div className="grid grid-cols-4 gap-1.5 sm:w-[232px] shrink-0">
              {DATE_TAGS.map((tag, idx) => {
                const val = splitDate ? (splitDate as FourNumbers)[idx] : null;
                const isDup = val !== null && duplicateSet.has(val);
                return (
                  <div
                    key={tag}
                    className={`rounded-lg px-2 py-1 border text-center ${
                      isDup
                        ? 'bg-rose-500/15 border-rose-400/70 text-rose-200'
                        : 'bg-[#151B2B] border-[#2A344A] text-slate-200'
                    }`}
                  >
                    <div className="text-[9px] font-mono tracking-wider text-slate-400">
                      {tag}
                    </div>
                    <div className="font-mono font-bold text-xs tabular-nums">
                      {val !== null ? String(val).padStart(2, '0') : '--'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {CUSTOM_LABELS.map((label, idx) => {
            const rawVal = customInputs[idx];
            const numVal = /^-?\d+$/.test(rawVal.trim()) ? Number(rawVal.trim()) : null;
            const isDup = numVal !== null && duplicateSet.has(numVal);
            const isInvalid = invalidSet.has(idx);
            return (
              <label key={label} className="block">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-[#00F0FF] mb-1">
                  Key {label}
                </span>
                <input
                  type="text"
                  inputMode="text"
                  value={rawVal}
                  onChange={(e) => onCustomInputChange(idx, e.target.value)}
                  onKeyDown={(e) => handleCustomKeyDown(idx, e)}
                  aria-label={`Custom number ${label}`}
                  placeholder="0"
                  className={`w-full h-10 px-2 rounded-lg bg-[#07090F] border text-center font-mono font-bold text-sm tabular-nums focus:outline-none transition-colors ${
                    isDup || isInvalid
                      ? 'border-rose-400 text-rose-200 focus:border-rose-300'
                      : 'border-[#2A344A] text-[#F1F5F9] focus:border-[#00F0FF]'
                  }`}
                />
              </label>
            );
          })}
        </div>
      )}

      {/* Preset Chips */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onSelectRamanujan}
          className="shrink-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#151B2B] border border-[#2A344A] hover:border-[#00F0FF]/60 text-[11px] sm:text-xs font-medium text-slate-200 transition-colors cursor-pointer"
        >
          Ramanujan (22 Dec 1887)
        </button>
        <button
          type="button"
          onClick={onSelectToday}
          className="shrink-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#151B2B] border border-[#2A344A] hover:border-[#00F0FF]/60 text-[11px] sm:text-xs font-medium text-slate-200 transition-colors cursor-pointer"
        >
          Today
        </button>
        <button
          type="button"
          onClick={onSelectRandom}
          className="shrink-0 inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#00F0FF]/12 border border-[#00F0FF]/50 hover:bg-[#00F0FF]/20 text-[11px] sm:text-xs font-semibold text-[#00F0FF] transition-colors cursor-pointer"
        >
          <span>Surprise Me 🎲</span>
        </button>
      </div>

      {/* Duplicate or Invalid Alert */}
      {error && error.errorType === 'duplicate' && (
        <div
          role="alert"
          className="rounded-lg bg-rose-950/50 border border-rose-500/60 p-3 space-y-2.5"
        >
          <div className="flex items-start gap-2 text-xs text-rose-100">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-mono leading-relaxed">
              // DUPLICATE KEY DETECTED ({error.duplicates.join(', ')}) — A true Magic Square needs
              16 one-of-a-kind numbers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToCustomWithCurrentDate}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#151B2B] border border-rose-400/50 hover:border-[#00F0FF] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Hash className="w-3 h-3 text-[#00F0FF]" aria-hidden="true" />
              <span>Use 4 Custom Numbers</span>
            </button>
            <button
              type="button"
              onClick={onSelectRandom}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#00F0FF] text-[#07090F] hover:bg-[#5CF6FF] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Try a Random Date</span>
            </button>
          </div>
        </div>
      )}

      {error && error.errorType === 'invalid' && (
        <div
          role="status"
          className="rounded-lg bg-amber-950/40 border border-amber-500/50 px-3 py-2 text-xs text-amber-200 font-mono"
        >
          {error.message}
        </div>
      )}
    </section>
  );
}
