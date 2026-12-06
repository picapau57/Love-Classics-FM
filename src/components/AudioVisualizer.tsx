import { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  isPlaying: boolean;
}

/**
 * Visualizador de ondas sonoras para o player ao vivo.
 * Anima suavemente quando a transmissão do YouTube está tocando e recolhe ao pausar.
 */
export function AudioVisualizer({ isPlaying }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const barCount = 44;
    const smoothed = new Float32Array(barCount);

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.floor(rect.width * dpr);
        const targetH = Math.floor(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      phase += 0.045;
      const gap = Math.max(2 * dpr, w / (barCount * 3.1));
      const barWidth = (w - gap * (barCount - 1)) / barCount;

      for (let i = 0; i < barCount; i++) {
        let target = 0.06;

        if (isPlaying && !prefersReducedMotion) {
          const waveA = Math.sin(phase * 1.35 + i * 0.28) * 0.24;
          const waveB = Math.cos(phase * 0.85 - i * 0.19) * 0.18;
          const envelope = Math.sin((i / barCount) * Math.PI);
          target = Math.max(0.12, (0.38 + waveA + waveB) * (0.45 + 0.55 * envelope));
        } else if (isPlaying && prefersReducedMotion) {
          target = 0.28 + 0.12 * Math.sin((i / barCount) * Math.PI);
        }

        smoothed[i] += (target - smoothed[i]) * (isPlaying ? 0.18 : 0.12);

        const barHeight = Math.max(3 * dpr, smoothed[i] * (h * 0.9));
        const x = i * (barWidth + gap);
        const y = h - barHeight;

        const gradient = ctx.createLinearGradient(0, y, 0, h);
        gradient.addColorStop(0, isPlaying ? '#E8BE6B' : 'rgba(212, 168, 83, 0.35)');
        gradient.addColorStop(0.55, isPlaying ? '#D4A853' : 'rgba(212, 168, 83, 0.2)');
        gradient.addColorStop(1, isPlaying ? '#7C2942' : 'rgba(124, 41, 66, 0.25)');

        ctx.fillStyle = gradient;
        const radius = Math.min(barWidth / 2, 3 * dpr);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <div className="w-full" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-12 block" />
    </div>
  );
}
