import { useEffect, useRef } from 'react';

interface TelemetryPulse {
  x: number;
  y: number;
  phase: number;
  speed: number;
  isAlert: boolean;
}

/**
 * Motion de fundo temático de Segurança Pública e Estatística:
 * combina grade coordenada sutil, varredura de monitoramento (radar/AISP),
 * colunas estatísticas animadas e séries temporais contínuas.
 */
export function HeroMotionCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = 0;
    let height = 0;
    let animationId = 0;
    let t = 0;

    const barCount = 26;
    const barSeeds = Array.from({ length: barCount }, (_, i) => ({
      base: 0.14 + ((i * 37) % 100) / 320,
      phase: i * 0.45,
      speed: 0.7 + (i % 4) * 0.18,
    }));

    const pulses: TelemetryPulse[] = [
      { x: 0.14, y: 0.34, phase: 0.2, speed: 0.02, isAlert: true },
      { x: 0.84, y: 0.28, phase: 1.5, speed: 0.018, isAlert: false },
      { x: 0.22, y: 0.68, phase: 2.8, speed: 0.022, isAlert: false },
      { x: 0.78, y: 0.64, phase: 4.1, speed: 0.019, isAlert: true },
      { x: 0.9, y: 0.48, phase: 0.9, speed: 0.016, isAlert: false },
    ];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Grade estatística / cartográfica sutil
      const gridStep = 64;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // 2. Colunas de histograma estatístico na base do Hero
      const barSlot = width / barCount;
      const barW = Math.max(barSlot * 0.42, 6);
      for (let i = 0; i < barCount; i++) {
        const b = barSeeds[i];
        const osc = prefersReduced
          ? 0
          : Math.sin(t * b.speed + b.phase) * 0.045;
        const barH = Math.max(height * (b.base + osc), 18);
        const bx = i * barSlot + (barSlot - barW) / 2;
        const by = height - barH;

        ctx.fillStyle =
          i % 5 === 0
            ? 'rgba(56, 189, 248, 0.14)'
            : 'rgba(148, 163, 184, 0.09)';
        ctx.fillRect(bx, by, barW, barH);
      }

      // 3. Curvas de série temporal estatística em azul-gelo e prata sobre azul CIESP
      const curves = [
        {
          yBase: 0.74,
          amp: 26,
          freq: 0.0042,
          speed: 0.55,
          color: 'rgba(56, 189, 248, 0.30)',
          lw: 1.8,
        },
        {
          yBase: 0.68,
          amp: 22,
          freq: 0.0051,
          speed: -0.4,
          color: 'rgba(203, 213, 225, 0.22)',
          lw: 1.4,
        },
      ];

      for (const c of curves) {
        ctx.beginPath();
        ctx.strokeStyle = c.color;
        ctx.lineWidth = c.lw;
        for (let x = 0; x <= width; x += 12) {
          const y =
            height * c.yBase +
            Math.sin(x * c.freq + t * c.speed) * c.amp +
            Math.cos(x * c.freq * 0.6 - t * c.speed * 0.8) * (c.amp * 0.4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // 4. Anéis de monitoramento geográfico (estilo radar / setores AISP)
      for (const p of pulses) {
        const px = p.x * width;
        const py = p.y * height;
        const cycle = prefersReduced ? 0.5 : (p.phase + t * 0.65) % 1;
        const ringRadius = 8 + cycle * 34;
        const ringAlpha = (1 - cycle) * 0.32;

        ctx.beginPath();
        ctx.strokeStyle = p.isAlert
          ? `rgba(56, 189, 248, ${ringAlpha})`
          : `rgba(203, 213, 225, ${ringAlpha})`;
        ctx.lineWidth = 1.2;
        ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = p.isAlert
          ? 'rgba(56, 189, 248, 0.55)'
          : 'rgba(203, 213, 225, 0.45)';
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        t += 0.016;
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
