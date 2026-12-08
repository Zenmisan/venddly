/**
 * Records /demo to an MP4. Steps the demo clock frame by frame, so the video is smooth on any machine.
 *   bun scripts/record-demo.ts [--url http://localhost:5175] [--fps 30] [--from 0] [--to 61000] [--theme light|dark] [--out public/demo/venddly-demo.mp4]
 * Needs chromium and ffmpeg on PATH, and the web dev server running.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEMO_LENGTH } from '../src/features/demo/demoTimeline';

const arg = (k: string, d: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1]! : d;
};
const base = arg('url', 'http://localhost:5175');
const fps = Number(arg('fps', '30'));
const from = Number(arg('from', '0'));
const to = Number(arg('to', String(DEMO_LENGTH)));
const theme = arg('theme', 'light');
const out = arg('out', theme === 'dark' ? 'public/demo/venddly-demo-dark.mp4' : 'public/demo/venddly-demo.mp4');
const port = 9333 + Math.floor(Math.random() * 500);

const profile = mkdtempSync(join(tmpdir(), 'vd-rec-'));
const frames = mkdtempSync(join(tmpdir(), 'vd-frames-'));
const browser = Bun.spawn(
  ['chromium', '--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1920,1080', 'about:blank'],
  { stdout: 'ignore', stderr: 'ignore' },
);

try {
  let targets: Array<{ type: string; webSocketDebuggerUrl: string }> = [];
  for (let i = 0; i < 50 && !targets.length; i++) {
    await Bun.sleep(200);
    targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json() as never, () => []);
    targets = targets.filter((x) => x.type === 'page');
  }
  if (!targets.length) throw new Error('Chromium did not start');

  const ws = new WebSocket(targets[0]!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map<number, (v: { result?: unknown; error?: { message: string } }) => void>();
  ws.onmessage = (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.id && pending.has(msg.id)) pending.get(msg.id)!(msg), pending.delete(msg.id);
  };
  const send = <T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}) =>
    new Promise<T>((resolve, reject) => {
      const n = ++id;
      pending.set(n, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result as T)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
  await send('Page.enable');
  await send('Page.navigate', { url: `${base}/demo?record` });
  for (let i = 0; i < 100; i++) {
    await Bun.sleep(200);
    const r = await send<{ result: { value: boolean } }>('Runtime.evaluate', { expression: 'typeof window.__setDemoTime === "function" && document.fonts.status === "loaded"', returnByValue: true });
    if (r.result.value) break;
    if (i === 99) throw new Error('Demo page did not load. Is the dev server running?');
  }

  const total = Math.ceil(((to - from) / 1000) * fps);
  const started = Date.now();
  for (let f = 0; f < total; f++) {
    const t = from + (f * 1000) / fps;
    await send('Runtime.evaluate', { expression: `window.__setDemoTime(${t})`, awaitPromise: true });
    const shot = await send<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    await Bun.write(join(frames, `${String(f).padStart(5, '0')}.jpg`), Buffer.from(shot.data, 'base64'));
    if (f % (fps * 5) === 0) console.log(`frame ${f}/${total} (${Math.round((Date.now() - started) / 1000)}s)`);
  }
  ws.close();

  const ff = Bun.spawnSync(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(frames, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', out]);
  if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString()}`);
  console.log(`Saved ${out} (${total} frames, ${((to - from) / 1000).toFixed(1)}s)`);
} finally {
  browser.kill();
  rmSync(profile, { recursive: true, force: true });
  rmSync(frames, { recursive: true, force: true });
}
