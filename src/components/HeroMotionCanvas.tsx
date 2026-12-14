import { useEffect, useRef } from 'react';
import amazonasGeo from '../data/amazonasGeo.json';

type Ring = number[][];

interface MunFeature {
  properties: { codarea: string };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: Ring[] | Ring[][];
  };
}

interface ProjectedMun {
  codarea: string;
  rings: Ring[];
  seatLon: number;
  seatLat: number;
  isManaus: boolean;
  phase: number;
}

const MANAUS_CODAREA = '1302603';
const MANAUS_SEAT: [number, number] = [-60.0217, -3.119];

function computeRingCentroid(ring: Ring): [number, number] {
  if (ring.length === 0) return [0, 0];
  let sumLon = 0;
  let sumLat = 0;
  for (const pt of ring) {
    sumLon += pt[0];
    sumLat += pt[1];
  }
  return [sumLon / ring.length, sumLat / ring.length];
}

// Pré-processamento único dos 62 municípios oficiais do IBGE
const FEATURES = (amazonasGeo as { features: MunFeature[] }).features;

let MIN_LON = Infinity;
let MAX_LON = -Infinity;
let MIN_LAT = Infinity;
let MAX_LAT = -Infinity;

const MUNICIPALITIES: ProjectedMun[] = FEATURES.map((feat, idx) => {
  const rings: Ring[] =
    feat.geometry.type === 'Polygon'
      ? (feat.geometry.coordinates as Ring[])
      : (feat.geometry.coordinates as Ring[][]).flat();

  let largestRing = rings[0] ?? [];
  for (const ring of rings) {
    if (ring.length > largestRing.length) {
      largestRing = ring;
    }
    for (const [lon, lat] of ring) {
      if (lon < MIN_LON) MIN_LON = lon;
      if (lon > MAX_LON) MAX_LON = lon;
      if (lat < MIN_LAT) MIN_LAT = lat;
      if (lat > MAX_LAT) MAX_LAT = lat;
    }
  }

  const isManaus = feat.properties.codarea === MANAUS_CODAREA;
  const [cLon, cLat] = isManaus ? MANAUS_SEAT : computeRingCentroid(largestRing);

  return {
    codarea: feat.properties.codarea,
    rings,
    seatLon: cLon,
    seatLat: cLat,
    isManaus,
    phase: (idx * 0.137) % 1,
  };
});

const MID_LAT_COS = Math.cos((((MIN_LAT + MAX_LAT) / 2) * Math.PI) / 180);

/**
 * Motion territorial oficial: malha vetorial real do IBGE (62 municípios do Amazonas),
 * pontos nas sedes municipais e linhas convergindo para Manaus.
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
    const observer =
      typeof ResizeObserver !== 'undefined' && canvas.parentElement
        ? new ResizeObserver(() => resize())
        : null;
    if (observer && canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Grade cartográfica sutil
      const gridStep = 72;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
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

      // Projeção proporcional preservando aspecto real do Amazonas
      const geoW = (MAX_LON - MIN_LON) * MID_LAT_COS;
      const geoH = MAX_LAT - MIN_LAT;
      const scale = Math.min((width * 0.86) / geoW, (height * 0.92) / geoH);
      const drawW = geoW * scale;
      const drawH = geoH * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;

      const project = (lon: number, lat: number): [number, number] => [
        offsetX + (lon - MIN_LON) * MID_LAT_COS * scale,
        offsetY + (MAX_LAT - lat) * scale,
      ];

      // 1. Polígonos reais dos 62 municípios do Amazonas
      ctx.fillStyle = 'rgba(22, 48, 75, 0.34)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 0.8;

      for (const mun of MUNICIPALITIES) {
        ctx.beginPath();
        for (const ring of mun.rings) {
          for (let i = 0; i < ring.length; i++) {
            const [sx, sy] = project(ring[i][0], ring[i][1]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
      }

      // 2. Linhas convergindo das sedes municipais para Manaus
      const manaus = MUNICIPALITIES.find((m) => m.isManaus);
      const [capX, capY] = manaus
        ? project(manaus.seatLon, manaus.seatLat)
        : project(MANAUS_SEAT[0], MANAUS_SEAT[1]);

      for (let i = 0; i < MUNICIPALITIES.length; i++) {
        const mun = MUNICIPALITIES[i];
        if (mun.isManaus) continue;

        const [px, py] = project(mun.seatLon, mun.seatLat);
        const mx = (px + capX) / 2;
        const my = (py + capY) / 2 - Math.hypot(px - capX, py - capY) * 0.12;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(mx, my, capX, capY);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Pulso sutil em todas as rotas municipais convergindo para Manaus
        if (!prefersReduced) {
          const u = (t * 0.18 + mun.phase) % 1;
          const inv = 1 - u;
          const dotX = inv * inv * px + 2 * inv * u * mx + u * u * capX;
          const dotY = inv * inv * py + 2 * inv * u * my + u * u * capY;

          ctx.beginPath();
          ctx.fillStyle = 'rgba(147, 197, 253, 0.72)';
          ctx.arc(dotX, dotY, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Pontos nas sedes municipais e destaque em Manaus
      for (const mun of MUNICIPALITIES) {
        const [px, py] = project(mun.seatLon, mun.seatLat);

        if (mun.isManaus) {
          const pulse = prefersReduced ? 0.4 : (t * 0.4) % 1;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.5})`;
          ctx.lineWidth = 1.3;
          ctx.arc(px, py, 5 + pulse * 16, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.arc(px, py, 3.0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.52)';
          ctx.arc(px, py, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        t += 0.016;
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      observer?.disconnect();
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
