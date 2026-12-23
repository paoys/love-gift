export type FrameStats = {
  frames: number;
  durationMs: number;
  fps: number;
  avg: number;
  p95: number;
  max: number;
  longFrames: number;
};

/** Summarise requestAnimationFrame deltas (ms). A frame is "long" when it exceeds longThreshold. */
export function summarizeFrames(deltas: number[], longThreshold = 25): FrameStats {
  const clean = deltas.filter((d) => Number.isFinite(d) && d > 0);
  if (!clean.length) return { frames: 0, durationMs: 0, fps: 0, avg: 0, p95: 0, max: 0, longFrames: 0 };
  const sorted = [...clean].sort((a, b) => a - b);
  const sum = clean.reduce((total, d) => total + d, 0);
  const avg = sum / clean.length;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.95) - 1));
  return {
    frames: clean.length,
    durationMs: Math.round(sum),
    fps: avg > 0 ? 1000 / avg : 0,
    avg,
    p95: sorted[index],
    max: sorted[sorted.length - 1],
    longFrames: clean.filter((d) => d > longThreshold).length,
  };
}

export function formatStats(stats: FrameStats): string {
  if (!stats.frames) return "Collecting frames…";
  return `${stats.fps.toFixed(0)} fps · p95 ${stats.p95.toFixed(1)}ms · max ${stats.max.toFixed(1)}ms · long ${stats.longFrames}/${stats.frames}`;
}
