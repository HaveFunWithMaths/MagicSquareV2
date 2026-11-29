import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Grid3X3, ImageDown, Lock, Sparkles } from 'lucide-react';
import { MAGIC_PATTERNS } from './math/patterns';
import {
  buildMatrix,
  formatDateISO,
  generateRandomValidDate,
  RAMANUJAN_DATE,
  RAMANUJAN_NUMBERS,
  solveMagicSquare,
  splitDateString,
  type MagicSquareError,
  type MagicSquareSuccess,
} from './math/solver';
import { Header } from './components/Header';
import { DateInputCard } from './components/DateInputCard';
import { MagicSquare } from './components/MagicSquare';
import { ProofStrip } from './components/ProofStrip';
import { PatternDeck } from './components/PatternDeck';
import { SecretReveal } from './components/SecretReveal';
import { AllTricksModal } from './components/AllTricksModal';
import { ShareCardModal } from './components/ShareCardModal';
import { soundEngine } from './utils/sound';
import {
  buildShareUrl,
  parseUrlState,
  syncUrlParams,
  type InputMode,
} from './utils/urlParams';

const TOUR_DURATION_MS = 2600;

export function App() {
  const initialUrlState = useMemo(() => parseUrlState(), []);

  const [mode, setMode] = useState<InputMode>(initialUrlState.mode);
  const [dateStr, setDateStr] = useState<string>(initialUrlState.dateStr);
  const [customInputs, setCustomInputs] = useState<[string, string, string, string]>(
    initialUrlState.customInputs,
  );
  const [recipientName, setRecipientName] = useState<string>(initialUrlState.recipientName);

  // Solve initial state synchronously so first paint is instant with zero spinners
  const initialSolve = useMemo<MagicSquareSuccess>(() => {
    const raw =
      initialUrlState.mode === 'custom'
        ? initialUrlState.customInputs
        : splitDateString(initialUrlState.dateStr) ?? RAMANUJAN_NUMBERS;
    const res = solveMagicSquare(raw);
    if (res.ok) return res;
    const fallback = solveMagicSquare(RAMANUJAN_NUMBERS);
    if (fallback.ok) return fallback;
    throw new Error('Failed to solve Ramanujan default square.');
  }, [initialUrlState]);

  const [lastValidSquare, setLastValidSquare] = useState<MagicSquareSuccess>(initialSolve);
  const [activePatternIndex, setActivePatternIndex] = useState<number>(0);
  const [pinnedGroupId, setPinnedGroupId] = useState<string | null>(null);
  const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [tourCycleKey, setTourCycleKey] = useState<number>(0);
  const [revealKey, setRevealKey] = useState<number>(0);

  // Secret Reveal state: ALWAYS starts strictly locked
  const [isDecrypted, setIsDecrypted] = useState<boolean>(false);
  const [secretGateOpen, setSecretGateOpen] = useState<boolean>(false);
  const [secretOverrideI, setSecretOverrideI] = useState<number | null>(null);

  // Modals & UI feedback
  const [allTricksOpen, setAllTricksOpen] = useState<boolean>(false);
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  const prevInputsSignatureRef = useRef<string>(initialSolve.inputs.join(','));
  const copyTimerRef = useRef<number | null>(null);
  const secretSectionRef = useRef<HTMLDivElement | null>(null);

  // Live evaluation of current mode's inputs
  const currentEvaluation = useMemo(() => {
    if (mode === 'birthday') {
      const split = splitDateString(dateStr);
      if (!split) {
        const invalidErr: MagicSquareError = {
          ok: false,
          errorType: 'invalid',
          message: 'Enter a valid calendar date (YYYY-MM-DD).',
          duplicates: [],
          invalidIndices: [],
          parsedValues: [],
        };
        return invalidErr;
      }
      return solveMagicSquare(split);
    }
    return solveMagicSquare(customInputs);
  }, [mode, dateStr, customInputs]);

  const inputError = currentEvaluation.ok ? null : currentEvaluation;

  // Update lastValidSquare whenever inputs yield a valid new square
  useEffect(() => {
    if (!currentEvaluation.ok) {
      if (currentEvaluation.errorType === 'duplicate') {
        soundEngine.playCollision();
      }
      return;
    }

    const sig = currentEvaluation.inputs.join(',');
    const inputsChanged = sig !== prevInputsSignatureRef.current;
    setLastValidSquare(currentEvaluation);

    if (inputsChanged) {
      prevInputsSignatureRef.current = sig;
      setSecretOverrideI(null);
      setRevealKey((k) => k + 1);
      soundEngine.playDateLock();
    }
  }, [currentEvaluation]);

  // Keep URL query params synced for valid squares
  useEffect(() => {
    syncUrlParams(
      { mode, dateStr, customInputs, recipientName },
      currentEvaluation.ok,
    );
  }, [mode, dateStr, customInputs, recipientName, currentEvaluation.ok]);

  // Auto-Play "Watch the Magic" 2.6s tour timer
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setTimeout(() => {
      setActivePatternIndex((prev) => {
        const next = (prev + 1) % MAGIC_PATTERNS.length;
        soundEngine.playPatternStep(next);
        return next;
      });
      setPinnedGroupId(null);
      setHoveredGroupId(null);
      setTourCycleKey((k) => k + 1);
    }, TOUR_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, activePatternIndex, tourCycleKey]);

  const handleSelectPattern = useCallback((index: number) => {
    setIsAutoPlaying(false);
    setActivePatternIndex(index);
    setPinnedGroupId(null);
    setHoveredGroupId(null);
    soundEngine.playPatternStep(index);
  }, []);

  const handleStepPattern = useCallback((delta: -1 | 1) => {
    setIsAutoPlaying(false);
    setActivePatternIndex((prev) => {
      const next = (prev + delta + MAGIC_PATTERNS.length) % MAGIC_PATTERNS.length;
      soundEngine.playPatternStep(next);
      return next;
    });
    setPinnedGroupId(null);
    setHoveredGroupId(null);
  }, []);

  // Keyboard arrow navigation (← / →)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (allTricksOpen || shareModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepPattern(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepPattern(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allTricksOpen, shareModalOpen, handleStepPattern]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
  };

  const handleCopyLink = async () => {
    const url = buildShareUrl({ mode, dateStr, customInputs, recipientName });
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback copy
      const area = document.createElement('textarea');
      area.value = url;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setLinkCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleModeChange = (nextMode: InputMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'custom') {
      const split = splitDateString(dateStr);
      if (split) {
        setCustomInputs(split.map(String) as [string, string, string, string]);
      }
    }
    setMode(nextMode);
  };

  const handleSelectRamanujan = () => {
    setMode('birthday');
    setDateStr(RAMANUJAN_DATE);
  };

  const handleSelectToday = () => {
    const now = new Date();
    const iso = formatDateISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
    setMode('birthday');
    setDateStr(iso);
  };

  const handleSelectRandom = () => {
    const nextDate = generateRandomValidDate(dateStr);
    setMode('birthday');
    setDateStr(nextDate);
  };

  const handleSwitchToCustomWithCurrentDate = () => {
    const split = splitDateString(dateStr);
    if (split) {
      setCustomInputs(split.map(String) as [string, string, string, string]);
    }
    setMode('custom');
  };

  const handleCustomInputChange = (index: number, value: string) => {
    setCustomInputs((prev) => {
      const next = [...prev] as [string, string, string, string];
      next[index] = value;
      return next;
    });
  };

  const handleUnlockSecret = () => {
    setIsDecrypted(true);
    setSecretOverrideI(null);
    soundEngine.playSecretUnlock();
    window.requestAnimationFrame(() => {
      secretSectionRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'nearest',
      });
    });
  };

  const handleLockSecret = () => {
    setIsDecrypted(false);
    setSecretOverrideI(null);
    soundEngine.playSecretLock();
  };

  const effectiveI =
    isDecrypted && secretOverrideI !== null ? secretOverrideI : lastValidSquare.i;

  const secretMatrix = useMemo(() => {
    if (isDecrypted && secretOverrideI !== null) {
      const [a, b, c, d] = lastValidSquare.inputs;
      return buildMatrix(a, b, c, d, secretOverrideI);
    }
    return lastValidSquare.matrix;
  }, [isDecrypted, secretOverrideI, lastValidSquare]);

  const activePattern = MAGIC_PATTERNS[activePatternIndex];
  const spotlightGroupId = hoveredGroupId ?? pinnedGroupId;

  return (
    <div className="min-h-screen cyber-grid-bg flex flex-col">
      <Header
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        linkCopied={linkCopied}
        onCopyLink={handleCopyLink}
      />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-6 pb-5">
        <div className="flex flex-col gap-3.5 lg:grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:items-stretch lg:gap-4">
          {/* Left Column on Desktop (Magic Square + Proof Strip) */}
          <div className="contents lg:flex lg:flex-col lg:gap-3.5">
            <div className="order-2 lg:order-none">
              <MagicSquare
                matrix={lastValidSquare.matrix}
                magicSum={lastValidSquare.magicSum}
                mode={mode}
                recipientName={recipientName}
                activePattern={activePattern}
                activePatternIndex={activePatternIndex}
                totalPatterns={MAGIC_PATTERNS.length}
                isAutoPlaying={isAutoPlaying}
                tourCycleKey={tourCycleKey}
                tourDurationMs={TOUR_DURATION_MS}
                spotlightGroupId={spotlightGroupId}
                revealKey={revealKey}
                isDecrypted={false}
                hasFallbackNotice={Boolean(inputError)}
                onToggleAutoPlay={() => {
                  setIsAutoPlaying((prev) => !prev);
                  setTourCycleKey((k) => k + 1);
                }}
                onPrevPattern={() => handleStepPattern(-1)}
                onNextPattern={() => handleStepPattern(1)}
              />
            </div>

            <div className="order-3 lg:order-none">
              <ProofStrip
                matrix={lastValidSquare.matrix}
                activePattern={activePattern}
                pinnedGroupId={pinnedGroupId}
                hoveredGroupId={hoveredGroupId}
                onPinGroup={setPinnedGroupId}
                onHoverGroup={setHoveredGroupId}
              />
            </div>
          </div>

          {/* Right Column on Desktop (Input Card + Pattern Deck + Unified Action Bar) */}
          <div className="contents lg:flex lg:flex-col lg:gap-3.5">
            <div className="order-1 lg:order-none">
              <DateInputCard
                mode={mode}
                dateStr={dateStr}
                customInputs={customInputs}
                recipientName={recipientName}
                error={inputError}
                onModeChange={handleModeChange}
                onDateChange={setDateStr}
                onCustomInputChange={handleCustomInputChange}
                onRecipientNameChange={setRecipientName}
                onSelectRamanujan={handleSelectRamanujan}
                onSelectToday={handleSelectToday}
                onSelectRandom={handleSelectRandom}
                onSwitchToCustomWithCurrentDate={handleSwitchToCustomWithCurrentDate}
              />
            </div>

            <div className="order-4 lg:order-none">
              <PatternDeck
                activePatternIndex={activePatternIndex}
                onSelectPattern={handleSelectPattern}
              />
            </div>

            <section
              aria-label="Ramanujan Quote"
              className="order-5 lg:order-none hud-panel rounded-xl px-4 py-3 border-[#00F0FF]/25 bg-gradient-to-r from-[#10141F] via-[#131B2E] to-[#10141F]"
            >
              <blockquote className="text-xs sm:text-sm lg:text-[14px] italic text-slate-100 leading-snug">
                &ldquo;An equation means nothing to me unless it expresses a thought of God.&rdquo;
              </blockquote>
              <p className="mt-1 text-right font-mono text-[11px] sm:text-xs font-semibold tracking-wide text-[#00F0FF]">
                — Srinivasa Ramanujan
              </p>
            </section>

            <div className="order-6 lg:order-none grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setAllTricksOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-[#10141F] border border-[#1F2937] hover:border-[#00F0FF]/65 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Grid3X3 className="w-4 h-4 text-[#00F0FF] shrink-0" aria-hidden="true" />
                <span>View All 9 Tricks</span>
              </button>

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-[#10141F] border border-[#1F2937] hover:border-[#FCEE0A]/65 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors cursor-pointer"
              >
                <ImageDown className="w-4 h-4 text-[#FCEE0A] shrink-0" aria-hidden="true" />
                <span>Save Magic Square</span>
              </button>

              {isDecrypted ? (
                <button
                  type="button"
                  onClick={handleLockSecret}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-[#9D4EDD]/20 border border-[#9D4EDD]/70 hover:bg-[#9D4EDD]/30 text-xs font-semibold text-purple-100 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#C77DFF] shrink-0" aria-hidden="true" />
                  <span>Hide Secret</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSecretGateOpen(true)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-[#10141F] border border-[#2A344A] hover:border-[#9D4EDD]/80 hover:text-white text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#C77DFF] shrink-0" aria-hidden="true" />
                  <span>Decrypt the Secret</span>
                </button>
              )}
            </div>
          </div>

          {/* Full-width Decrypted Secret Panel (spans both columns on desktop when unlocked) */}
          <div ref={secretSectionRef} className="order-7 lg:order-none lg:col-span-2">
            <SecretReveal
              isDecrypted={isDecrypted}
              gateOpen={secretGateOpen}
              currentI={effectiveI}
              optimalI={lastValidSquare.i}
              matrix={secretMatrix}
              mode={mode}
              onCloseGate={() => setSecretGateOpen(false)}
              onUnlock={handleUnlockSecret}
              onLock={handleLockSecret}
              onChangeI={setSecretOverrideI}
            />
          </div>
        </div>
      </main>

      <footer className="w-full max-w-[1120px] mx-auto px-3 sm:px-6 pb-4 pt-2.5 border-t border-[#1F2937]/70">
        <p className="text-[11px] sm:text-xs text-slate-400 text-center leading-relaxed">
          Inspired by <strong className="text-slate-200 font-medium">Srinivasa Ramanujan</strong> —
          his famous 22 Dec 1887 birthday magic square appears in his mathematical notebooks.
        </p>
      </footer>

      <AllTricksModal
        isOpen={allTricksOpen}
        matrix={lastValidSquare.matrix}
        magicSum={lastValidSquare.magicSum}
        activePatternIndex={activePatternIndex}
        onSelectPattern={handleSelectPattern}
        onClose={() => setAllTricksOpen(false)}
      />

      <ShareCardModal
        isOpen={shareModalOpen}
        matrix={lastValidSquare.matrix}
        magicSum={lastValidSquare.magicSum}
        mode={mode}
        dateStr={dateStr}
        recipientName={recipientName}
        linkCopied={linkCopied}
        onCopyLink={handleCopyLink}
        onClose={() => setShareModalOpen(false)}
      />
    </div>
  );
}

export default App;
