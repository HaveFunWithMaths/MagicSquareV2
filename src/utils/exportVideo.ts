import { MAGIC_PATTERNS } from '../math/patterns';
import {
  drawCalculationProofPanel,
  drawCanvasHudFrame,
  drawCyberGlassGrid,
  drawRoundedRect,
  formatReadableDate,
  type HoloCardFormat,
} from './exportCard';
import type { InputMode } from './urlParams';

export interface VideoExportOptions {
  format: HoloCardFormat;
  matrix: number[][];
  magicSum: number;
  mode: InputMode;
  dateStr: string;
}

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
}

const INTRO_MS = 900;
const SCENE_MS = 1800;
const OUTRO_MS = 1000;
export const PREVIEW_TIMESTAMP_MS = INTRO_MS + 150;
export const TOTAL_VIDEO_MS = INTRO_MS + MAGIC_PATTERNS.length * SCENE_MS + OUTRO_MS;

export function getSupportedVideoFormat(): {
  mimeType: string;
  extension: 'mp4' | 'webm';
} | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        return item;
      }
    } catch {
      // Try next candidate
    }
  }
  return { mimeType: '', extension: 'webm' };
}

/**
 * Draws a single video frame at elapsedMs (0..TOTAL_VIDEO_MS) for the 9-screen calculation showcase.
 */
export function drawVideoFrame(
  canvas: HTMLCanvasElement,
  options: VideoExportOptions,
  elapsedMs: number,
): void {
  const { format, matrix, magicSum, mode, dateStr } = options;
  const width = 1080;
  const height = format === 'square' ? 1080 : 1920;
  const isStory = format === 'story';

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const padX = 48;
  const padY = isStory ? 88 : 42;
  const { cardW, cardH } = drawCanvasHudFrame(ctx, width, height, padX, padY);
  const centerX = width / 2;

  // Header
  const headerY = padY + (isStory ? 84 : 52);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#22D3EE';
  ctx.font = `700 ${isStory ? 22 : 19}px "JetBrains Mono", monospace`;
  ctx.fillText('RAMANUJAN MAGIC SQUARE', centerX, headerY);

  const subY = headerY + (isStory ? 54 : 40);
  const keyText =
    mode === 'birthday'
      ? `DATE KEY · ${formatReadableDate(dateStr)}`
      : `CUSTOM CIPHER · [${matrix[0].join(' · ')}]`;
  ctx.fillStyle = '#F1F5F9';
  ctx.font = `700 ${isStory ? 38 : 30}px "Chakra Petch", sans-serif`;
  ctx.fillText(keyText, centerX, subY);

  // Magic Sum Badge
  const badgeY = subY + (isStory ? 66 : 48);
  const badgeW = isStory ? 360 : 310;
  const badgeH = isStory ? 56 : 46;
  drawRoundedRect(ctx, centerX - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 12);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  ctx.stroke();

  ctx.fillStyle = '#22D3EE';
  ctx.font = `700 ${isStory ? 26 : 23}px "JetBrains Mono", monospace`;
  ctx.fillText(`MAGIC SUM: ${magicSum}`, centerX, badgeY + 1);

  // Determine active scene
  const inIntro = elapsedMs < INTRO_MS;
  const patternsEnd = INTRO_MS + MAGIC_PATTERNS.length * SCENE_MS;
  const inOutro = elapsedMs >= patternsEnd;

  let activePatternIndex = 0;
  let spotlightGroupIndex: number | null = null;
  let bannerText = '16 UNIQUE NUMBERS · 9 AMAZING PATTERNS';
  let progressRatio = 0;

  if (inIntro) {
    bannerText = `WATCH ALL 9 PATTERNS SUM TO ${magicSum}`;
    progressRatio = 0.04;
  } else if (inOutro) {
    activePatternIndex = MAGIC_PATTERNS.length - 1;
    spotlightGroupIndex = MAGIC_PATTERNS[activePatternIndex].groups.length - 1;
    bannerText = `ALL 9 PATTERNS VERIFIED = ${magicSum} ✓`;
    progressRatio = 1;
  } else {
    const patternElapsed = elapsedMs - INTRO_MS;
    activePatternIndex = Math.min(
      MAGIC_PATTERNS.length - 1,
      Math.floor(patternElapsed / SCENE_MS),
    );
    const sceneProgress = (patternElapsed % SCENE_MS) / SCENE_MS;
    const pat = MAGIC_PATTERNS[activePatternIndex];
    spotlightGroupIndex = Math.min(
      pat.groups.length - 1,
      Math.floor(sceneProgress * pat.groups.length),
    );
    const activeGroupLabel = pat.groups[spotlightGroupIndex].label;
    bannerText = `PATTERN 0${activePatternIndex + 1} / 09 — ${pat.title.toUpperCase()} (${activeGroupLabel.toUpperCase()})`;
    progressRatio = (activePatternIndex + sceneProgress) / MAGIC_PATTERNS.length;
  }

  const activePattern = MAGIC_PATTERNS[activePatternIndex];

  // Pattern Banner + Slim Scanline Progress Bar
  const bannerY = badgeY + (isStory ? 74 : 52);
  ctx.fillStyle = inOutro ? '#34D399' : '#F8FAFC';
  ctx.font = `700 ${isStory ? 28 : 22}px "Chakra Petch", sans-serif`;
  ctx.fillText(bannerText, centerX, bannerY);

  const barW = isStory ? 740 : 620;
  const barH = 6;
  const barX = centerX - barW / 2;
  const barY = bannerY + (isStory ? 28 : 20);
  drawRoundedRect(ctx, barX, barY, barW, barH, 3);
  ctx.fillStyle = '#151B2B';
  ctx.fill();

  const fillW = Math.max(10, barW * Math.min(1, Math.max(0, progressRatio)));
  drawRoundedRect(ctx, barX, barY, fillW, barH, 3);
  ctx.fillStyle = inOutro ? '#34D399' : '#22D3EE';
  ctx.fill();

  // 4x4 Cyber Glass Grid
  const gridSize = isStory ? 660 : 428;
  const gap = isStory ? 16 : 12;
  const gridLeft = centerX - gridSize / 2;
  const gridTop = barY + (isStory ? 44 : 24);

  drawCyberGlassGrid(ctx, {
    matrix,
    mode,
    gridLeft,
    gridTop,
    gridSize,
    gap,
    pattern: inIntro ? null : activePattern,
    spotlightGroupIndex,
    spotlightOnly: true,
    highlightRow0Only: inIntro,
  });

  // Calculation Proof Box directly below grid
  const proofX = padX + (isStory ? 42 : 46);
  const proofW = cardW - (isStory ? 84 : 92);
  const proofY = gridTop + gridSize + (isStory ? 48 : 22);
  const proofH = isStory ? 450 : 232;

  if (inIntro) {
    drawRoundedRect(ctx, proofX, proofY, proofW, proofH, 18);
    ctx.fillStyle = '#07090F';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1F2937';
    ctx.stroke();

    ctx.fillStyle = '#22D3EE';
    ctx.font = `700 ${isStory ? 30 : 22}px "JetBrains Mono", monospace`;
    ctx.fillText(
      `ROW 0 KEYS:  ${matrix[0].join(' + ')} = ${magicSum}`,
      centerX,
      proofY + proofH * 0.42,
    );
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isStory ? 24 : 18}px "Inter", sans-serif`;
    ctx.fillText(
      'Starting 9-pattern calculation proof...',
      centerX,
      proofY + proofH * 0.65,
    );
  } else {
    drawCalculationProofPanel(ctx, {
      pattern: activePattern,
      matrix,
      spotlightGroupIndex,
      singleColorOnly: true,
      x: proofX,
      y: proofY,
      w: proofW,
      h: proofH,
      isStory,
    });
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${isStory ? 19 : 15}px "Inter", sans-serif`;
  ctx.fillText(
    "Inspired by Srinivasa Ramanujan's Mathematical Notebooks",
    centerX,
    padY + cardH - (isStory ? 36 : 22),
  );
}

/**
 * Records an animated 9-screen showcase video (with live calculation proofs) directly from the canvas.
 */
export function recordAllPatternsVideo(
  canvas: HTMLCanvasElement,
  options: VideoExportOptions,
  onProgress: (ratio: number, label: string) => void,
): { promise: Promise<VideoExportResult>; cancel: () => void } {
  let cancelled = false;
  let rafId = 0;
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;

  const cleanupMedia = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  };

  const cancel = () => {
    cancelled = true;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore stop errors on cancel
      }
    }
    cleanupMedia();
  };

  const promise = new Promise<VideoExportResult>((resolve, reject) => {
    const formatInfo = getSupportedVideoFormat();
    if (!formatInfo || typeof canvas.captureStream !== 'function') {
      reject(new Error('Your browser does not support in-browser video recording.'));
      return;
    }

    // Ensure target canvas resolution is set before capturing stream
    drawVideoFrame(canvas, options, 0);

    try {
      stream = canvas.captureStream(30);
      recorder = formatInfo.mimeType
        ? new MediaRecorder(stream, {
            mimeType: formatInfo.mimeType,
            videoBitsPerSecond: 4_500_000,
          })
        : new MediaRecorder(stream);
    } catch (err) {
      cleanupMedia();
      reject(err instanceof Error ? err : new Error('Failed to start video recorder.'));
      return;
    }

    const chunks: BlobPart[] = [];
    const activeMimeType = recorder.mimeType || formatInfo.mimeType || 'video/webm';
    const extension: 'mp4' | 'webm' = activeMimeType.includes('mp4') ? 'mp4' : 'webm';

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      cleanupMedia();
      reject(new Error('Video recording encountered an unexpected error.'));
    };

    recorder.onstop = () => {
      cleanupMedia();
      if (cancelled) {
        reject(new Error('Recording cancelled.'));
        return;
      }
      const blob = new Blob(chunks, { type: activeMimeType });
      if (blob.size === 0) {
        reject(new Error('Recorded video was empty.'));
        return;
      }
      resolve({ blob, mimeType: activeMimeType, extension });
    };

    recorder.start(250);
    const startTime = performance.now();

    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const clamped = Math.min(elapsed, TOTAL_VIDEO_MS);

      drawVideoFrame(canvas, options, clamped);

      const ratio = clamped / TOTAL_VIDEO_MS;
      let statusLabel = 'Recording intro...';
      if (clamped >= INTRO_MS + MAGIC_PATTERNS.length * SCENE_MS) {
        statusLabel = 'Finalizing 9-pattern summary...';
      } else if (clamped >= INTRO_MS) {
        const idx = Math.min(
          MAGIC_PATTERNS.length - 1,
          Math.floor((clamped - INTRO_MS) / SCENE_MS),
        );
        statusLabel = `Recording Pattern ${idx + 1} of 9 (${MAGIC_PATTERNS[idx].shortTitle})`;
      }
      onProgress(ratio, statusLabel);

      if (elapsed >= TOTAL_VIDEO_MS) {
        window.setTimeout(() => {
          if (!cancelled && recorder && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 180);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
  });

  return { promise, cancel };
}
