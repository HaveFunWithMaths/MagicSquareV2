import { CheckCircle2 } from 'lucide-react';
import {
  COLOR_TOKEN_STYLES,
  evaluateGroup,
  type MagicPattern,
} from '../math/patterns';
import { formatProofTerm } from '../math/solver';

interface ProofStripProps {
  matrix: number[][];
  activePattern: MagicPattern;
  pinnedGroupId: string | null;
  hoveredGroupId: string | null;
  onPinGroup: (groupId: string | null) => void;
  onHoverGroup: (groupId: string | null) => void;
}

export function ProofStrip({
  matrix,
  activePattern,
  pinnedGroupId,
  hoveredGroupId,
  onPinGroup,
  onHoverGroup,
}: ProofStripProps) {
  const effectiveSpotlightId = hoveredGroupId ?? pinnedGroupId;
  const proofGroup =
    activePattern.groups.find((g) => g.id === effectiveSpotlightId) ??
    activePattern.groups[0];

  const { values, sum } = evaluateGroup(matrix, proofGroup);
  const proofColor = COLOR_TOKEN_STYLES[proofGroup.color];
  const equation = values.map((v, idx) => formatProofTerm(v, idx === 0)).join(' + ');

  return (
    <section
      aria-label="Live pattern sum verification"
      className="hud-panel rounded-xl p-2.5 sm:p-3 space-y-2"
    >
      {/* Colored Sum Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {activePattern.groups.map((group) => {
          const style = COLOR_TOKEN_STYLES[group.color];
          const groupEval = evaluateGroup(matrix, group);
          const isSelected = effectiveSpotlightId === group.id;
          const isPinned = pinnedGroupId === group.id;

          return (
            <button
              key={group.id}
              type="button"
              onMouseEnter={() => onHoverGroup(group.id)}
              onMouseLeave={() => onHoverGroup(null)}
              onClick={() => onPinGroup(isPinned ? null : group.id)}
              aria-pressed={isPinned}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: isSelected ? style.solid : style.pillBg,
                color: isSelected ? style.solidText : style.pillText,
                border: `1px solid ${style.pillBorder}`,
              }}
            >
              <span>{group.label}:</span>
              <span className="tabular-nums font-bold">{groupEval.sum}</span>
              <span aria-hidden="true">✓</span>
            </button>
          );
        })}

        {pinnedGroupId && activePattern.groups.length > 1 && (
          <button
            type="button"
            onClick={() => onPinGroup(null)}
            className="px-2 py-1 rounded-full text-[11px] font-mono text-slate-300 bg-[#151B2B] border border-[#2A344A] hover:border-slate-500 cursor-pointer"
          >
            Show all
          </button>
        )}
      </div>

      {/* Exact Arithmetic Proof Equation */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#07090F] border border-[#1F2937] px-3 py-2">
        <div className="flex items-center gap-2 flex-wrap font-mono text-xs sm:text-sm">
          <span
            className="font-bold"
            style={{ color: proofColor.pillText }}
          >
            {proofGroup.label}:
          </span>
          <span className="text-slate-100 tabular-nums">
            {equation} = <strong className="text-white">{sum}</strong>
          </span>
          <CheckCircle2
            className="w-4 h-4 text-emerald-400 shrink-0"
            aria-label="Verified"
          />
        </div>
        {activePattern.groups.length > 1 && !pinnedGroupId && (
          <span className="text-[11px] text-slate-400">
            Tap a pill to spotlight
          </span>
        )}
      </div>
    </section>
  );
}
