import { useEffect, useRef } from 'react';
import { getAnalyser } from '../sound.js';

const BARS = 48;

/** Bars that follow the sound that is playing, from low notes to high ones. */
export default function SoundBars() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const pen = canvas.getContext('2d');
    const analyser = getAnalyser();
    const levels = new Uint8Array(analyser.frequencyBinCount); // 0 to 255 each
    let frame;

    const draw = () => {
      analyser.getByteFrequencyData(levels);
      canvas.width = canvas.clientWidth; // setting the size also clears it
      canvas.height = canvas.clientHeight;
      pen.fillStyle = getComputedStyle(canvas).color;
      const step = canvas.width / BARS;
      for (let i = 0; i < BARS; i += 1) {
        const height = (levels[i + 1] / 255) * canvas.height;
        pen.fillRect(i * step, canvas.height - height, step - 4, height);
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="sound-bars" aria-hidden="true" />;
}
