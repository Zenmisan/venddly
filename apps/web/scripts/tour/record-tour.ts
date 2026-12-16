/**
 * Records the narrated demo video (docs/demo_video/SCRIPT.md) as one MP4 clip per shot, then joins them.
 *   bun scripts/tour/record-tour.ts [--url http://localhost:5199] [--fps 30] [--only s4a,s4b] [--stills] [--out ../../docs/demo_video/out]
 * Needs chromium and ffmpeg on PATH, and the web dev server running in mock mode (VITE_API_MODE=mock).
 * Shot timings live in shots.ts; once the voiceover exists, timings are matched to it there.
 * --stills writes one JPEG per shot (middle frame) to check framing quickly.
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SHOTS, type Shot } from './shots';

const arg = (k: string, d: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1]! : d;
};
const base = arg('url', 'http://localhost:5199');
const fps = Number(arg('fps', '30'));
const only = arg('only', '').split(',').filter(Boolean);
const stills = process.argv.includes('--stills');
const outDir = resolve(arg('out', '../../docs/demo_video/out'));
const W = 1920;
const H = 1080;
mkdirSync(join(outDir, 'clips'), { recursive: true });

const port = 9333 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'vd-tour-'));
const browser = Bun.spawn(
  ['chromium', '--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, 'about:blank'],
  { stdout: 'ignore', stderr: 'ignore' },
);

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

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
    new Promise<T>((res, rej) => {
      const n = ++id;
      pending.set(n, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result as T)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const evaluate = async <T>(expression: string) =>
    (await send<{ result: { value: T } }>('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const shoot = async () => Buffer.from((await send<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64');

  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send('Page.enable');

  const open = async (url: string, ready: string) => {
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) {
      await Bun.sleep(150);
      if (await evaluate<boolean>(`document.readyState === 'complete' && document.fonts.status === 'loaded' && (${ready})`).catch(() => false)) break;
      if (i === 99) throw new Error(`Page did not load: ${url}`);
    }
    await Bun.sleep(1200); // let entrance animations and queries settle
  };

  const encode = (frames: string, out: string, fadeIn: boolean, fadeOut: boolean, seconds: number) => {
    const fades = [fadeIn ? 'fade=t=in:st=0:d=0.4' : '', fadeOut ? `fade=t=out:st=${Math.max(0, seconds - 0.4)}:d=0.4` : ''].filter(Boolean).join(',');
    const ff = Bun.spawnSync([
      'ffmpeg', '-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(frames, '%05d.jpg'),
      ...(fades ? ['-vf', fades] : []),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-r', String(fps), out,
    ]);
    if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString()}`);
  };

  const record = async (shot: Shot) => {
    const frames = mkdtempSync(join(tmpdir(), 'vd-tour-frames-'));
    const total = Math.round(shot.seconds * fps);
    try {
      if (shot.kind === 'card') {
        const q = new URLSearchParams({ t: shot.title, s: shot.sub ?? '', k: shot.kicker ?? '', list: (shot.list ?? []).join('|'), ...(shot.logo ? { logo: '1' } : {}) });
        await open(`${base}/scripts/tour/card.html?${q}`, 'window.__cardReady === true');
        const still = await shoot();
        if (stills) return void writeFileSync(join(outDir, `${shot.id}.jpg`), still);
        for (let f = 0; f < total; f++) await Bun.write(join(frames, `${String(f).padStart(5, '0')}.jpg`), still);
      } else if (shot.kind === 'page') {
        if (shot.theme) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: shot.theme }] });
        await open(`${base}${shot.path}`, shot.ready ?? 'true');
        if (shot.setup) await evaluate(shot.setup);
        const maxY = await evaluate<number>('Math.max(0, document.scrollingElement.scrollHeight - innerHeight)');
        const from = Math.min(shot.scrollFrom ?? 0, maxY);
        const to = Math.min(shot.scrollTo === 'bottom' ? maxY : (shot.scrollTo ?? 0), maxY);
        const hold = shot.hold ?? 0.2; // fraction of the shot held still at the start and at the end
        for (let f = 0; f < total; f++) {
          const p = total <= 1 ? 0 : f / (total - 1);
          const x = Math.min(1, Math.max(0, (p - hold) / Math.max(0.0001, 1 - 2 * hold)));
          await evaluate(`window.scrollTo(0, ${Math.round(from + (to - from) * ease(x))})`);
          if (stills && f !== Math.floor(total / 2)) continue;
          const img = await shoot();
          if (stills) return void writeFileSync(join(outDir, `${shot.id}.jpg`), img);
          await Bun.write(join(frames, `${String(f).padStart(5, '0')}.jpg`), img);
        }
      } else {
        // Scripted chat demo: step the /demo clock frame by frame (same as scripts/record-demo.ts).
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: shot.theme ?? 'dark' }] });
        await open(`${base}/demo?record`, 'typeof window.__setDemoTime === "function"');
        const span = shot.to - shot.from;
        for (let f = 0; f < total; f++) {
          const t = shot.from + (span * f) / Math.max(1, total - 1);
          if (stills && f !== Math.floor(total / 2)) continue;
          await evaluate(`window.__setDemoTime(${t})`);
          const img = await shoot();
          if (stills) return void writeFileSync(join(outDir, `${shot.id}.jpg`), img);
          await Bun.write(join(frames, `${String(f).padStart(5, '0')}.jpg`), img);
        }
      }
      encode(frames, join(outDir, 'clips', `${shot.id}.mp4`), shot.fadeIn ?? true, shot.fadeOut ?? true, shot.seconds);
    } finally {
      rmSync(frames, { recursive: true, force: true });
    }
  };

  const list = SHOTS.filter((s) => !only.length || only.includes(s.id));
  for (const shot of list) {
    const t0 = Date.now();
    await record(shot);
    console.log(`${shot.id} ${stills ? 'still' : `${shot.seconds}s`} done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ws.close();

  if (!stills) {
    const missing = SHOTS.filter((s) => !existsSync(join(outDir, 'clips', `${s.id}.mp4`)));
    if (missing.length) {
      console.log(`Not joining yet; missing clips: ${missing.map((m) => m.id).join(', ')}`);
    } else {
      const listFile = join(outDir, 'clips.txt');
      writeFileSync(listFile, SHOTS.map((s) => `file 'clips/${s.id}.mp4'`).join('\n'));
      const out = join(outDir, 'venddly-demo-video-silent.mp4');
      const ff = Bun.spawnSync(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', out]);
      if (ff.exitCode !== 0) throw new Error(`ffmpeg concat failed: ${ff.stderr.toString()}`);
      console.log(`Saved ${out} (${SHOTS.reduce((a, s) => a + s.seconds, 0).toFixed(1)}s)`);
    }
  }
} finally {
  browser.kill();
  rmSync(profile, { recursive: true, force: true });
}
