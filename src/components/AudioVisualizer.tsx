import { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
}

/**
 * Visualizador de espectro sonoro via Web Audio API + Canvas.
 * Mantém animação suave com fallback harmônico caso um stream MP3 externo
 * esteja tocando sem cabeçalhos CORS.
 */
export function AudioVisualizer({ analyser, isPlaying }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const barCount = 44;
    const smoothed = new Float32Array(barCount);
    const freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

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

      let hasLiveSignal = false;
      if (isPlaying && analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        for (let i = 0; i < Math.min(freqData.length, 32); i++) {
          if (freqData[i] > 2) {
            hasLiveSignal = true;
            break;
          }
        }
      }

      phase += 0.045;
      const gap = Math.max(2 * dpr, w / (barCount * 3.1));
      const barWidth = (w - gap * (barCount - 1)) / barCount;

      for (let i = 0; i < barCount; i++) {
        let target = 0.06;

        if (isPlaying && !prefersReducedMotion) {
          if (hasLiveSignal && freqData) {
            const binIndex = Math.floor((i / barCount) * Math.min(freqData.length * 0.65, 64));
            const normalized = freqData[binIndex] / 255;
            // Enfatiza frequências musicais médias e suaves
            const envelope = 0.55 + 0.45 * Math.sin((i / barCount) * Math.PI);
            target = Math.max(0.1, normalized * envelope);
          } else {
            // Fallback orgânico quando a mídia externa não expõe FFT via CORS
            const waveA = Math.sin(phase * 1.4 + i * 0.28) * 0.25;
            const waveB = Math.cos(phase * 0.8 - i * 0.17) * 0.18;
            const envelope = Math.sin((i / barCount) * Math.PI);
            target = Math.max(0.12, (0.36 + waveA + waveB) * (0.45 + 0.55 * envelope));
          }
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
  }, [analyser, isPlaying]);

  return (
    <div className="w-full" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-12 block" />
    </div>
  );
}
