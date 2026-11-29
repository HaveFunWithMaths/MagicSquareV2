import { Check, Link2, Volume2, VolumeX } from 'lucide-react';

interface HeaderProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  linkCopied: boolean;
  onCopyLink: () => void;
}

export function Header({
  soundEnabled,
  onToggleSound,
  linkCopied,
  onCopyLink,
}: HeaderProps) {
  return (
    <header className="w-full max-w-[1120px] mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 sm:gap-x-4 sm:gap-y-0.5 pb-3 border-b border-[#1F2937]/75">
        <div
          title="Srinivasa Ramanujan (1887–1920)"
          className="relative shrink-0 w-10 h-10 sm:w-14 sm:h-14 sm:row-span-2 rounded-xl overflow-hidden border border-[#22D3EE]/55 bg-[#10141F] shadow-[0_0_18px_rgba(34,211,238,0.2)]"
        >
          <img
            src="/Ramanujan.jpeg"
            alt="Portrait of Srinivasa Ramanujan"
            className="w-full h-full object-cover object-top grayscale contrast-110"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
          />
        </div>

        <h1 className="min-w-0 font-display text-[14px] min-[400px]:text-[16px] sm:text-2xl lg:text-[26px] font-bold tracking-normal sm:tracking-wide text-[#00F0FF] leading-tight whitespace-nowrap">
          RAMANUJAN MAGIC SQUARE
        </h1>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 sm:row-span-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Muted'}
            className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-[#00F0FF]/15 border-[#00F0FF]/60 text-[#00F0FF]'
                : 'bg-[#10141F] border-[#1F2937] text-slate-400 hover:text-slate-200 hover:border-slate-600'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onCopyLink}
            aria-label="Copy shareable link"
            className={`inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-9 sm:px-3 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
              linkCopied
                ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                : 'bg-[#10141F] border-[#1F2937] text-slate-200 hover:border-[#00F0FF]/60 hover:text-[#00F0FF]'
            }`}
          >
            {linkCopied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Copy Link</span>
              </>
            )}
          </button>
        </div>

        <p className="col-span-3 sm:col-span-1 sm:col-start-2 text-xs sm:text-[13px] text-slate-300/90 max-w-2xl leading-snug">
          Enter any Date. Watch 16 unique numbers form 9 amazing patterns all add up to the same
          Magic Sum.
        </p>
      </div>
    </header>
  );
}
