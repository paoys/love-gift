"use client";
import { useEffect, useRef, useState } from "react";
import { formatStats, summarizeFrames, type FrameStats } from "@/lib/perf";

/** Add ?perf=1 to any page to see live frame timings (fps, p95, longest frame, long frames). */
export default function PerfHud() {
  const [enabled, setEnabled] = useState(false);
  const [stats, setStats] = useState<FrameStats | null>(null);
  const deltas = useRef<number[]>([]);

  useEffect(() => {
    setEnabled(new URLSearchParams(location.search).get("perf") === "1");
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let last = performance.now();
    let lastReport = last;
    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      if (delta > 0 && delta < 1000) deltas.current.push(delta);
      if (now - lastReport >= 300) {
        setStats(summarizeFrames(deltas.current));
        deltas.current = [];
        lastReport = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="perf-hud" role="status" aria-live="off" title="Frame timings (?perf=1)">
      <span className="perf-dot" aria-hidden />
      {stats ? formatStats(stats) : "Collecting frames…"}
    </div>
  );
}
