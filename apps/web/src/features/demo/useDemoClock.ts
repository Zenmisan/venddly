import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { DEMO_LENGTH } from './demoTimeline';

declare global {
  interface Window {
    /** Set by the recorder: jump to time t and resolve after the frame has painted. */
    __setDemoTime?: (t: number) => Promise<void>;
  }
}

const nextPaint = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** `?record` = the recorder steps time frame by frame. Otherwise it plays live and loops. */
export function useDemoClock() {
  const recording = typeof location !== 'undefined' && new URLSearchParams(location.search).has('record');
  const [t, setT] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (recording) {
      window.__setDemoTime = async (ms) => {
        flushSync(() => setT(ms));
        await nextPaint();
      };
      return () => void delete window.__setDemoTime;
    }
    if (paused) return;
    let raf = 0;
    let start = performance.now() - t;
    const tick = (now: number) => {
      let next = now - start;
      if (next > DEMO_LENGTH + 2_000) {
        start = now;
        next = 0;
      }
      setT(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, paused]);

  return { t, recording, paused, togglePause: () => setPaused((p) => !p), restart: () => setT(0) };
}
