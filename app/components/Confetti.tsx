"use client";

import { useEffect, useRef } from "react";

interface ConfettiProps {
  trigger: number;
  accentColor: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  shape: "rect" | "circle";
}

export function Confetti({ trigger, accentColor }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (trigger === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const palette = [
      accentColor,
      "#f8fafc",
      "#fbbf24",
      "#38bdf8",
      "#f472b6",
      "#a78bfa",
    ];

    const particles: Particle[] = [];
    const count = 130;
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const originX = fromLeft
        ? canvas.width * 0.25 + (Math.random() - 0.5) * 140
        : canvas.width * 0.75 + (Math.random() - 0.5) * 140;
      const originY = canvas.height * 0.42;
      const angle = (Math.random() * Math.PI) / 1.4 - Math.PI / 1.15;
      const speed = 7 + Math.random() * 11;

      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed * (fromLeft ? 0.6 : -0.6) + (Math.random() - 0.5) * 5,
        vy: -Math.abs(Math.sin(angle) * speed) - 2,
        size: 5 + Math.random() * 6,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        opacity: 1,
        shape: Math.random() > 0.35 ? "rect" : "circle",
      });
    }

    let rafId = 0;
    const startedAt = performance.now();

    const frame = (now: number) => {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26; // gravity
        p.vx *= 0.992; // drag
        p.rotation += p.rotationSpeed;
        if (elapsed > 2200) {
          p.opacity = Math.max(0, p.opacity - 0.018);
        }
        if (p.opacity <= 0 || p.y > canvas.height + 40) continue;
        alive++;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (alive > 0 && elapsed < 5200) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [trigger, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
