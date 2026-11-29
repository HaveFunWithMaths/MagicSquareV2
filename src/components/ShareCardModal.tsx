import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Link2,
  RectangleVertical,
  Square,
  X,
} from 'lucide-react';
import {
  drawHoloCard,
  triggerBlobDownload,
  triggerCanvasDownload,
  type HoloCardFormat,
} from '../utils/exportCard';
import {
  drawVideoFrame,
  getSupportedVideoFormat,
  PREVIEW_TIMESTAMP_MS,
  recordAllPatternsVideo,
} from '../utils/exportVideo';
import type { InputMode } from '../utils/urlParams';

interface ShareCardModalProps {
  isOpen: boolean;
  matrix: number[][];
  magicSum: number;
  mode: InputMode;
  dateStr: string;
  recipientName: string;
  linkCopied: boolean;
  onCopyLink: () => void;
  onClose: () => void;
}

type ExportKind = 'video' | 'image';

export function ShareCardModal({
  isOpen,
  matrix,
  magicSum,
  mode,
  dateStr,
  recipientName,
  linkCopied,
  onCopyLink,
  onClose,
}: ShareCardModalProps) {
  const [exportKind, setExportKind] = useState<ExportKind>('video');
  const [format, setFormat] = useState<HoloCardFormat>('square');
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [lastVideoBlob, setLastVideoBlob] = useState<{
    blob: Blob;
    extension: 'mp4' | 'webm';
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cancelRecordingRef = useRef<(() => void) | null>(null);

  const videoSupported = getSupportedVideoFormat() !== null;

  // Cleanup active recording if modal closes or inputs change
  useEffect(() => {
    if (!isOpen) {
      cancelRecordingRef.current?.();
      cancelRecordingRef.current = null;
      setIsRecording(false);
      setProgress(0);
      setStatusLabel('');
      setVideoError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setLastVideoBlob(null);
    setVideoError(null);
  }, [matrix, magicSum, mode, dateStr, format]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelRecordingRef.current?.();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !canvasRef.current || isRecording) return;
    let cancelled = false;

    const render = () => {
      if (cancelled || !canvasRef.current) return;
      if (exportKind === 'image') {
        drawHoloCard(canvasRef.current, {
          format,
          matrix,
          magicSum,
          mode,
          dateStr,
          recipientName,
        });
      } else {
        drawVideoFrame(
          canvasRef.current,
          { format, matrix, magicSum, mode, dateStr },
          PREVIEW_TIMESTAMP_MS,
        );
      }
    };

    render();
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(render);
    }

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    exportKind,
    format,
    matrix,
    magicSum,
    mode,
    dateStr,
    recipientName,
    isRecording,
  ]);

  if (!isOpen) return null;

  const baseFilename = `ramanujan-magic-square-${magicSum}-${format}`;

  const handleDownloadImage = () => {
    if (!canvasRef.current) return;
    triggerCanvasDownload(canvasRef.current, `${baseFilename}.png`);
  };

  const handleExportVideo = async () => {
    if (!canvasRef.current || isRecording) return;

    if (lastVideoBlob) {
      triggerBlobDownload(lastVideoBlob.blob, `${baseFilename}-all9.${lastVideoBlob.extension}`);
      return;
    }

    setVideoError(null);
    setIsRecording(true);
    setProgress(0);
    setStatusLabel('Starting 9-pattern video capture...');

    const task = recordAllPatternsVideo(
      canvasRef.current,
      { format, matrix, magicSum, mode, dateStr },
      (ratio, label) => {
        setProgress(ratio);
        setStatusLabel(label);
      },
    );
    cancelRecordingRef.current = task.cancel;

    try {
      const result = await task.promise;
      setLastVideoBlob({ blob: result.blob, extension: result.extension });
      triggerBlobDownload(result.blob, `${baseFilename}-all9.${result.extension}`);
      setStatusLabel('Saved video with all 9 patterns & calculations!');
      setProgress(1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video export failed.';
      if (msg !== 'Recording cancelled.') {
        setVideoError(msg);
      }
    } finally {
      cancelRecordingRef.current = null;
      setIsRecording(false);
    }
  };

  const handleCancelRecording = () => {
    cancelRecordingRef.current?.();
    cancelRecordingRef.current = null;
    setIsRecording(false);
    setProgress(0);
    setStatusLabel('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-square-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRecording) onClose();
      }}
    >
      <div className="hud-panel hud-brackets w-full max-w-2xl max-h-[92vh] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#1F2937]">
          <div>
            <h2
              id="save-square-title"
              className="font-display text-lg sm:text-xl font-bold tracking-wide text-white"
            >
              SAVE MAGIC SQUARE
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5">
              Export all 9 patterns + calculations as Video, or save a PNG image (Sum {magicSum})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleCancelRecording();
              onClose();
            }}
            aria-label="Close save magic square modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#151B2B] border border-[#2A344A] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {/* Export Kind + Aspect Format Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[#07090F] border border-[#1F2937]">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportKind('video')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  exportKind === 'video'
                    ? 'bg-[#00F0FF] text-[#07090F]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Video (All 9 Screens)</span>
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportKind('image')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  exportKind === 'image'
                    ? 'bg-[#00F0FF] text-[#07090F]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Image (PNG)</span>
              </button>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#07090F] border border-[#1F2937]">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setFormat('square')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  format === 'square'
                    ? 'bg-[#151B2B] text-[#00F0FF] border border-[#00F0FF]/50'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1:1</span>
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setFormat('story')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  format === 'story'
                    ? 'bg-[#151B2B] text-[#00F0FF] border border-[#00F0FF]/50'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <RectangleVertical className="w-3.5 h-3.5" aria-hidden="true" />
                <span>9:16</span>
              </button>
            </div>
          </div>

          {/* Canvas Preview */}
          <div className="flex justify-center bg-[#07090F] border border-[#1F2937] rounded-xl p-3 sm:p-4">
            <canvas
              ref={canvasRef}
              className={`rounded-lg shadow-xl border border-[#1F2937] ${
                format === 'square'
                  ? 'w-full max-w-[330px] aspect-square'
                  : 'h-[350px] sm:h-[395px] w-auto aspect-[9/16]'
              }`}
            />
          </div>

          {/* Recording Progress / Error */}
          {(isRecording || statusLabel) && exportKind === 'video' && (
            <div className="rounded-xl bg-[#07090F] border border-[#1F2937] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#00F0FF]">{statusLabel}</span>
                <span className="text-slate-300 tabular-nums">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#151B2B] overflow-hidden">
                <div
                  className="h-full bg-[#00F0FF] transition-all duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {videoError && (
            <p className="text-xs font-mono text-rose-300 bg-rose-950/40 border border-rose-500/50 rounded-lg px-3 py-2">
              {videoError}
            </p>
          )}

          {/* Footer CTAs */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#151B2B] border border-[#2A344A] hover:border-[#00F0FF]/60 text-xs font-mono text-slate-200 cursor-pointer"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Link Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-[#00F0FF]" aria-hidden="true" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>

            {exportKind === 'image' ? (
              <button
                type="button"
                onClick={handleDownloadImage}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#5CF6FF] text-sm font-bold text-[#07090F] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  Download {format === 'square' ? '1080×1080' : '1080×1920'} PNG
                </span>
              </button>
            ) : isRecording ? (
              <button
                type="button"
                onClick={handleCancelRecording}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/70 hover:bg-rose-500/30 text-sm font-bold text-rose-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Cancel Recording</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!videoSupported}
                onClick={handleExportVideo}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00F0FF] hover:bg-[#5CF6FF] disabled:opacity-50 text-sm font-bold text-[#07090F] transition-colors cursor-pointer"
              >
                <Film className="w-4 h-4" aria-hidden="true" />
                <span>
                  {lastVideoBlob
                    ? `Download Video (.${lastVideoBlob.extension.toUpperCase()})`
                    : 'Record & Save Video (All 9 Screens)'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
