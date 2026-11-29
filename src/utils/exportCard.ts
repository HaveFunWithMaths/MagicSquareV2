import {
  COLOR_TOKEN_STYLES,
  evaluateGroup,
  type ColorToken,
  type MagicPattern,
} from '../math/patterns';
import { formatProofTerm } from '../math/solver';
import type { InputMode } from './urlParams';

export type HoloCardFormat = 'square' | 'story';

export interface HoloCardOptions {
  format: HoloCardFormat;
  matrix: number[][];
  magicSum: number;
  mode: InputMode;
  dateStr: string;
  recipientName: string;
}

const BIRTHDAY_TAGS = ['DD', 'MM', 'CC', 'YY'] as const;
const CUSTOM_TAGS = ['A', 'B', 'C', 'D'] as const;

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHudBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  len: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x, y + dy * len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * len, y);
  ctx.stroke();
}

export function formatReadableDate(dateStr: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!parts) return dateStr;
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const months = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ];
  const mon = months[month - 1] ?? parts[2];
  return `${String(day).padStart(2, '0')} ${mon} ${String(year).padStart(4, '0')}`;
}

export function drawCanvasHudFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  padX: number,
  padY: number,
): { cardW: number; cardH: number } {
  const isStory = height > width;

  // 1. Deep Obsidian canvas background
  ctx.fillStyle = '#07090F';
  ctx.fillRect(0, 0, width, height);

  // Subtle top cyan radial glow
  const topGlow = ctx.createRadialGradient(
    width / 2,
    isStory ? 340 : 180,
    40,
    width / 2,
    isStory ? 440 : 280,
    760,
  );
  topGlow.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
  topGlow.addColorStop(0.55, 'rgba(168, 85, 247, 0.06)');
  topGlow.addColorStop(1, 'rgba(7, 9, 15, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, height);

  // Static dot grid
  ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
  const step = 32;
  for (let gx = 24; gx < width; gx += step) {
    for (let gy = 24; gy < height; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Main HUD card frame
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  drawRoundedRect(ctx, padX, padY, cardW, cardH, 28);
  ctx.fillStyle = 'rgba(16, 20, 31, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1F2937';
  ctx.stroke();

  // HUD Corner Brackets
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const brInset = 20;
  const brLen = 34;
  drawHudBracket(ctx, padX + brInset, padY + brInset, 1, 1, brLen);
  drawHudBracket(ctx, padX + cardW - brInset, padY + brInset, -1, 1, brLen);
  drawHudBracket(ctx, padX + brInset, padY + cardH - brInset, 1, -1, brLen);
  drawHudBracket(ctx, padX + cardW - brInset, padY + cardH - brInset, -1, -1, brLen);

  return { cardW, cardH };
}

export function drawCyberGlassGrid(
  ctx: CanvasRenderingContext2D,
  opts: {
    matrix: number[][];
    mode: InputMode;
    gridLeft: number;
    gridTop: number;
    gridSize: number;
    gap: number;
    pattern?: MagicPattern | null;
    spotlightGroupIndex?: number | null;
    spotlightOnly?: boolean;
    highlightRow0Only?: boolean;
  },
): void {
  const {
    matrix,
    mode,
    gridLeft,
    gridTop,
    gridSize,
    gap,
    pattern = null,
    spotlightGroupIndex = null,
    spotlightOnly = false,
    highlightRow0Only = false,
  } = opts;

  const cellSize = (gridSize - gap * 3) / 4;
  const row0Tags = mode === 'birthday' ? BIRTHDAY_TAGS : CUSTOM_TAGS;

  const cellToken = new Map<string, { token: ColorToken; groupIdx: number }>();
  if (pattern) {
    pattern.groups.forEach((group, groupIdx) => {
      for (const [r, c] of group.cells) {
        cellToken.set(`${r},${c}`, { token: group.color, groupIdx });
      }
    });
  }

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const baseX = gridLeft + c * (cellSize + gap);
      const baseY = gridTop + r * (cellSize + gap);
      const val = matrix[r][c];
      const isTopRow = r === 0;

      const match = cellToken.get(`${r},${c}`);
      const isPatternActive = Boolean(pattern);
      const isVisibleMatch = Boolean(
        match &&
          (!spotlightOnly ||
            spotlightGroupIndex === null ||
            match.groupIdx === spotlightGroupIndex),
      );
      const isSpotlighted =
        match && spotlightGroupIndex !== null && match.groupIdx === spotlightGroupIndex;

      let scale = 1;
      let alpha = 1;
      let fillStyle = '#151B2B';
      let borderColor = '#2A344A';
      let textColor = '#F1F5F9';
      let tagColor = 'rgba(34, 211, 238, 0.85)';
      let glowShadow: string | null = null;

      if (isPatternActive) {
        if (isVisibleMatch && match) {
          const style = COLOR_TOKEN_STYLES[match.token];
          fillStyle = style.bg;
          borderColor = style.border;
          textColor = style.text;
          tagColor = style.border;
          glowShadow = style.border;
          scale = isSpotlighted ? 1.045 : 1.015;
        } else {
          alpha = 0.28;
          scale = 0.98;
        }
      } else if (highlightRow0Only && isTopRow) {
        const cyan = COLOR_TOKEN_STYLES.c1;
        fillStyle = cyan.bg;
        borderColor = cyan.border;
        textColor = cyan.text;
        tagColor = cyan.border;
        glowShadow = cyan.border;
      }

      const drawSize = cellSize * scale;
      const offset = (cellSize - drawSize) / 2;
      const x = baseX + offset;
      const y = baseY + offset;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (glowShadow) {
        ctx.shadowColor = glowShadow;
        ctx.shadowBlur = isSpotlighted ? 22 : 12;
      }

      drawRoundedRect(ctx, x, y, drawSize, drawSize, Math.max(12, drawSize * 0.13));
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = isSpotlighted ? 3.5 : 2.5;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      // Row 0 identity tag (DD, MM, CC, YY or A, B, C, D)
      if (isTopRow) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = tagColor;
        ctx.font = `700 ${Math.round(cellSize * 0.13)}px "JetBrains Mono", monospace`;
        ctx.fillText(row0Tags[c], x + drawSize * 0.1, y + drawSize * 0.09);
      }

      // Tile Number
      const valStr = String(val);
      const baseNumSize = Math.round(cellSize * 0.36);
      const adjustedNumSize =
        valStr.length >= 4
          ? Math.round(baseNumSize * 0.72)
          : valStr.length === 3
            ? Math.round(baseNumSize * 0.86)
            : baseNumSize;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textColor;
      ctx.font = `700 ${adjustedNumSize}px "JetBrains Mono", monospace`;
      ctx.fillText(valStr, x + drawSize / 2, y + drawSize / 2 + (isTopRow ? 5 : 1));

      ctx.restore();
    }
  }
}

/**
 * Renders a crisp high-DPI Magic Square PNG onto the provided HTMLCanvasElement.
 */
export function drawHoloCard(canvas: HTMLCanvasElement, options: HoloCardOptions): void {
  const { format, matrix, magicSum, mode, dateStr, recipientName } = options;
  const width = 1080;
  const height = format === 'square' ? 1080 : 1920;
  const isStory = format === 'story';

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const padX = 56;
  const padY = isStory ? 110 : 52;
  const { cardW, cardH } = drawCanvasHudFrame(ctx, width, height, padX, padY);

  // Header Section
  const centerX = width / 2;
  let cursorY = padY + (isStory ? 118 : 74);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('RAMANUJAN MAGIC SQUARE', centerX, cursorY);

  cursorY += isStory ? 74 : 52;
  const cleanName = recipientName.trim();
  const titleText = cleanName
    ? `${cleanName.toUpperCase()}'S MAGIC SQUARE`
    : mode === 'birthday'
      ? `DATE KEY · ${formatReadableDate(dateStr)}`
      : `CUSTOM CIPHER · [${matrix[0].join(' · ')}]`;

  ctx.fillStyle = '#F1F5F9';
  const titleFontSize = titleText.length > 24 ? 38 : 44;
  ctx.font = `700 ${titleFontSize}px "Chakra Petch", sans-serif`;
  ctx.fillText(titleText, centerX, cursorY);

  // Magic Sum Badge
  cursorY += isStory ? 84 : 56;
  const badgeW = 360;
  const badgeH = 62;
  drawRoundedRect(ctx, centerX - badgeW / 2, cursorY - badgeH / 2, badgeW, badgeH, 14);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  ctx.stroke();

  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(`MAGIC SUM: ${magicSum}`, centerX, cursorY + 1);

  // 4x4 Cyber Glass Grid
  const gridSize = isStory ? 760 : 576;
  const gap = isStory ? 18 : 14;
  const gridLeft = centerX - gridSize / 2;
  const gridTop = isStory ? cursorY + 96 : cursorY + 62;

  drawCyberGlassGrid(ctx, {
    matrix,
    mode,
    gridLeft,
    gridTop,
    gridSize,
    gap,
    highlightRow0Only: true,
  });

  // Footer Caption
  const footerTop = gridTop + gridSize + (isStory ? 96 : 48);
  if (isStory) {
    drawRoundedRect(ctx, padX + 64, footerTop - 20, cardW - 128, 128, 18);
    ctx.fillStyle = 'rgba(21, 27, 43, 0.75)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1F2937';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 22px "Chakra Petch", sans-serif';
    ctx.fillText('16 UNIQUE NUMBERS · 9 AMAZING PATTERNS', centerX, footerTop + 20);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 25px "Inter", sans-serif';
    ctx.fillText(
      `Every row, column, diagonal & corner sums to ${magicSum}`,
      centerX,
      footerTop + 68,
    );

    ctx.fillStyle = '#64748B';
    ctx.font = '500 20px "Inter", sans-serif';
    ctx.fillText(
      "Inspired by Srinivasa Ramanujan's Mathematical Notebooks",
      centerX,
      padY + cardH - 58,
    );
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 23px "Inter", sans-serif';
    ctx.fillText(
      `Every row, column, diagonal & corner sums to ${magicSum}`,
      centerX,
      footerTop + 6,
    );

    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px "Inter", sans-serif';
    ctx.fillText(
      "16 unique numbers · 9 amazing patterns · Srinivasa Ramanujan's Notebooks",
      centerX,
      padY + cardH - 36,
    );
  }
}

/**
 * Draws a single calculation equation proof panel for a given MagicPattern on canvas.
 */
export function drawCalculationProofPanel(
  ctx: CanvasRenderingContext2D,
  opts: {
    pattern: MagicPattern;
    matrix: number[][];
    spotlightGroupIndex: number | null;
    singleColorOnly?: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
    isStory: boolean;
  },
): void {
  const {
    pattern,
    matrix,
    spotlightGroupIndex,
    singleColorOnly = false,
    x,
    y,
    w,
    h,
    isStory,
  } = opts;

  drawRoundedRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#07090F';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#1F2937';
  ctx.stroke();

  const groups = pattern.groups;
  const count = groups.length;
  const innerPadX = isStory ? 28 : 22;
  const innerPadY = isStory ? 22 : 14;
  const usableH = h - innerPadY * 2;
  const rowHeight = usableH / count;

  groups.forEach((group, idx) => {
    const style = COLOR_TOKEN_STYLES[group.color];
    const { values, sum } = evaluateGroup(matrix, group);
    const equation = values.map((v, tIdx) => formatProofTerm(v, tIdx === 0)).join(' + ');
    const fullText = `${group.label}:  ${equation} = ${sum} ✓`;
    const isActive = spotlightGroupIndex === idx;
    const useNeutralMuted = singleColorOnly && spotlightGroupIndex !== null && !isActive;

    const rowY = y + innerPadY + idx * rowHeight;
    const rowMidY = rowY + rowHeight / 2;

    if (isActive) {
      drawRoundedRect(ctx, x + 12, rowY + 3, w - 24, rowHeight - 6, 10);
      ctx.fillStyle = style.bg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = style.border;
      ctx.stroke();
    }

    const baseSize =
      count === 1
        ? isStory
          ? 30
          : 26
        : count === 2
          ? isStory
            ? 27
            : 23
          : isStory
            ? 24
            : 20;

    const shrink =
      fullText.length > 42 ? 0.76 : fullText.length > 34 ? 0.86 : 1;
    const fontSize = Math.round(baseSize * shrink);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;

    // Colored label prefix (muted when another single sum is spotlighted)
    const labelStr = `${group.label}: `;
    ctx.fillStyle = useNeutralMuted ? '#64748B' : style.solid;
    ctx.fillText(labelStr, x + innerPadX, rowMidY);

    const labelWidth = ctx.measureText(labelStr).width;
    ctx.fillStyle = useNeutralMuted ? '#64748B' : isActive ? '#FFFFFF' : '#CBD5E1';
    ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillText(`${equation} = `, x + innerPadX + labelWidth, rowMidY);

    const eqWidth = ctx.measureText(`${equation} = `).width;
    ctx.fillStyle = useNeutralMuted ? '#64748B' : '#34D399';
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillText(`${sum} ✓`, x + innerPadX + labelWidth + eqWidth, rowMidY);

    ctx.restore();
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerBlobDownload(blob, filename);
  }, 'image/png');
}
