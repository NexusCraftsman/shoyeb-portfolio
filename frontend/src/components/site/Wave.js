import { useEffect, useRef } from "react";

const COLORS = { listening: "92,225,255", speaking: "212,255,58", idle: "161,161,170" };

// Reads live loudness from the analyser, or fakes gentle motion when none is attached
const sample = (analyser, buf, t, mode, i, n) => {
  if (analyser && mode !== "idle") return buf[Math.floor((i / n) * buf.length * 0.7)] / 255;
  const base = mode === "idle" ? 0.04 : 0.35;
  return base * (0.6 + 0.4 * Math.sin(t / 180 + i * 0.6)) * (mode === "idle" ? 1 : 0.7 + Math.random() * 0.3);
};

const useDraw = (ref, analyserRef, mode, draw, alwaysOn) => {
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.offsetWidth * dpr;
    c.height = c.offsetHeight * dpr;
    ctx.scale(dpr, dpr);
    const buf = new Uint8Array(128);
    let id = null, visible = false;
    const frame = (t) => {
      const an = analyserRef.current;
      if (an) an.getByteFrequencyData(buf);
      ctx.clearRect(0, 0, c.offsetWidth, c.offsetHeight);
      draw(ctx, c.offsetWidth, c.offsetHeight, (i, n) => sample(an, buf, t, mode, i, n), COLORS[mode]);
    };
    const loop = (t) => { frame(t); id = visible ? requestAnimationFrame(loop) : null; };
    const active = mode !== "idle" || alwaysOn;
    frame(0);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && active;
      if (visible && id === null) id = requestAnimationFrame(loop);
    });
    io.observe(c);
    return () => { io.disconnect(); if (id !== null) cancelAnimationFrame(id); };
  }, [ref, analyserRef, mode, draw, alwaysOn]);
};

const drawRing = (ctx, w, h, level, rgb) => {
  const n = 48, cx = w / 2, cy = h / 2, r = w * 0.3;
  ctx.lineCap = "round";
  ctx.shadowBlur = 12;
  ctx.shadowColor = `rgba(${rgb},0.9)`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const len = 2 + level(i < n / 2 ? i : n - i, n / 2) * w * 0.17;
    ctx.strokeStyle = `rgba(${rgb},0.9)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
    ctx.stroke();
  }
};

const drawStrip = (ctx, w, h, level, rgb) => {
  const n = 64, gap = w / n;
  ctx.shadowBlur = 16;
  ctx.shadowColor = `rgba(${rgb},0.8)`;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(i - n / 2) / (n / 2);
    const v = Math.max(0.04, level(Math.floor(d * n / 2), n / 2) * (1 - d * 0.5));
    const bh = v * h * 0.9;
    ctx.fillStyle = `rgba(${rgb},${0.45 + v * 0.55})`;
    ctx.fillRect(i * gap + gap * 0.2, (h - bh) / 2, gap * 0.6, bh);
  }
};

export const VoiceRing = ({ analyserRef, mode, children }) => {
  const ref = useRef(null);
  useDraw(ref, analyserRef, mode, drawRing, true);
  return (
    <div data-testid="voice-ring" data-mode={mode} className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      {children}
    </div>
  );
};

export const VoiceStrip = ({ analyserRef, mode }) => {
  const ref = useRef(null);
  useDraw(ref, analyserRef, mode, drawStrip, false);
  const on = mode !== "idle";
  return (
    <div data-testid="voice-strip" className={`overflow-hidden border-b border-white/10 transition-[height,opacity] duration-500 ${on ? "h-16 opacity-100" : "h-0 opacity-0"}`}>
      <canvas ref={ref} className="h-16 w-full" />
    </div>
  );
};
