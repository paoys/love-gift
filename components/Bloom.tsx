"use client";
import { useEffect, useRef } from "react";

type BloomProps = {
  accent: string;
  cream: string;
  deep: string;
  onCover: () => void;
  onDone: () => void;
};

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [parseInt(value.slice(0, 2), 16) || 0, parseInt(value.slice(2, 4), 16) || 0, parseInt(value.slice(4, 6), 16) || 0];
}

function mix(a: string, b: string, amount: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const out = ca.map((v, i) => Math.round(v + (cb[i] - v) * amount));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

/** Petal-bloom transition themed with the gift's own colours. */
export default function Bloom({ accent, cream, deep, onCover, onDone }: BloomProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onCover();
      onDone();
      return;
    }
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth;
    const h = innerHeight;
    c.width = w * d;
    c.height = h * d;
    g.scale(d, d);

    const palette = [accent, mix(accent, cream, 0.38), mix(accent, cream, 0.64), mix(accent, deep, 0.32), cream, mix(accent, "#ffffff", 0.3)];
    const sprites = palette.map((color) => {
      const s = document.createElement("canvas");
      s.width = s.height = 256;
      const x = s.getContext("2d")!;
      x.translate(128, 128);
      x.fillStyle = color;
      for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 7; i++) {
          x.save();
          x.rotate(i * 0.9 + layer * 0.4);
          x.globalAlpha = 0.75;
          x.beginPath();
          x.ellipse(0, 62 - layer * 17, 46 - layer * 9, 62 - layer * 14, 0, 0, 7);
          x.fill();
          x.restore();
        }
      x.fillStyle = mix(cream, accent, 0.22);
      x.beginPath();
      x.arc(0, 0, 14, 0, 7);
      x.fill();
      return s;
    });

    const step = Math.max(70, Math.sqrt((w * h) / 90));
    const far = Math.hypot(w, h) / 2;
    const flowers: { x: number; y: number; wait: number; r: number }[] = [];
    for (let y = 0; y < h + step; y += step * 0.75)
      for (let x = 0; x < w + step; x += step * 0.75)
        flowers.push({ x, y, wait: (Math.hypot(x - w / 2, y - h / 2) / far) * 700, r: Math.random() * 6 });

    let t = 0;
    let last = 0;
    let covered = false;
    let finished = false;
    let raf = 0;
    const cover = () => {
      if (covered) return;
      covered = true;
      onCover();
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      onDone();
    };
    const frame = (now: number) => {
      if (finished) return;
      t += last ? Math.min(now - last, 60) : 0;
      last = now;
      const open = Math.max(0, (t - 1600) / 900);
      const shift = open * open * (w / 2 + step * 2);
      g.clearRect(0, 0, w, h);
      flowers.forEach((f, i) => {
        const k = Math.min(1, Math.max(0, (t - f.wait) / 500));
        if (!k) return;
        const size = step * 2 * k * (2 - k);
        const x = f.x + (f.x < w / 2 ? -shift : shift);
        g.save();
        g.translate(x, f.y);
        g.rotate(f.r + k);
        g.drawImage(sprites[i % sprites.length], -size / 2, -size / 2, size, size);
        g.restore();
      });
      if (t > 1300) cover();
      if (open < 1) raf = requestAnimationFrame(frame);
      else finish();
    };
    raf = requestAnimationFrame(frame);
    // Wall-clock fallbacks: if frames are throttled (background tab, low-power
    // device, headless browser) the gift still opens and the canvas is removed.
    const coverTimer = setTimeout(cover, 1500);
    const doneTimer = setTimeout(finish, 3400);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(coverTimer);
      clearTimeout(doneTimer);
    };
  }, [accent, cream, deep, onCover, onDone]);

  return <canvas ref={ref} aria-hidden className="bloom" />;
}
