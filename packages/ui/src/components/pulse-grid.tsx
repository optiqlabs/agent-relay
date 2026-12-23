import { useEffect, useRef } from 'react';
import { gridSpec, readGridTokens } from '../utils/pulse-grid.util';

const CELL_PX = 4;
const PITCH_PX = 10;
const STEP_MS = 80;
const CHANGE_CHANCE = 0.22;

/** Quiet squares behind a page with little on it. The parent needs `relative isolate`. */
export function PulseGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const { ink, peak } = readGridTokens(canvas);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let squares: number[] = [];
    let cols = 1;

    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      squares.forEach((opacity, index) => {
        context.fillStyle = `hsl(${ink} / ${opacity})`;
        const x = (index % cols) * PITCH_PX;
        context.fillRect(x, Math.floor(index / cols) * PITCH_PX, CELL_PX, CELL_PX);
      });
    };
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const spec = gridSpec(width, height, PITCH_PX);
      cols = Math.max(1, spec.cols);
      squares = Array.from({ length: cols * spec.rows }, () => Math.random() * peak);
      draw();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const timer = setInterval(() => {
      if (reduced.matches || document.hidden) return;
      squares = squares.map((opacity) =>
        Math.random() < CHANGE_CHANCE ? Math.random() * peak : opacity,
      );
      draw();
    }, STEP_MS);

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pulse-vignette pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
