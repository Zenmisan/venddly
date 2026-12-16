"""Fit the recorded clips to the voiceover: each scene's clips are re-timed to the scene's narration,
with a short gap between scenes, then audio and video are joined into the final MP4.
  python3 scripts/tour/assemble.py <voiceover> <clips dir> <out.mp4>
Scene boundaries (seconds into the voiceover) come from its pauses; see docs/demo_video/SCRIPT.md."""
import re, subprocess, sys, os
audio, clips, out = sys.argv[1], sys.argv[2], sys.argv[3]
AUDIO_LEN = 152.65
CUTS = [0, 19.5, 28.5, 38.0, 60.7, 74.6, 90.5, 98.8, 113.4, 130.0, 150.7, AUDIO_LEN]  # scene 1..11
LEAD, GAP, TAIL = 2.0, 3.0, 4.0
shots = open(os.path.join(os.path.dirname(__file__), 'shots.ts')).read()
SHOTS = [(m[0], int(m[1]), float(m[2])) for m in re.findall(r"id: '(s\w+)', scene: (\d+), seconds: ([\d.]+)", shots)]
tmp = os.path.join(os.path.dirname(out), 'fit'); os.makedirs(tmp, exist_ok=True)
fitted = []
for scene in range(1, 12):
    a, b = CUTS[scene - 1], CUTS[scene]
    target = (b - a) + (LEAD if scene == 1 else 0) + (GAP if scene < 11 else TAIL)
    items = [s for s in SHOTS if s[1] == scene]
    nominal = sum(s[2] for s in items)
    for sid, _, sec in items:
        dur = target * sec / nominal
        f = os.path.join(tmp, f'{sid}.mp4')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(clips, f'{sid}.mp4'),
                        '-vf', f'setpts=PTS*{dur / sec:.6f},fps=30', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', f], check=True)
        fitted.append(f)
lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write('\n'.join(f"file '{f}'" for f in fitted))
# Audio: lead silence, each scene's narration followed by a gap.
parts, labels = [], []
for i in range(11):
    a, b = CUTS[i], CUTS[i + 1]
    pad = (LEAD * 1000 if i == 0 else 0)
    after = GAP if i < 10 else TAIL
    parts.append(f"[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS,adelay={int(pad)}|{int(pad)},apad=pad_dur={after}[p{i}]")
    labels.append(f"[p{i}]")
fc = ';'.join(parts) + ';' + ''.join(labels) + f"concat=n=11:v=0:a=1,loudnorm=I=-16:TP=-1.5[a]"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', audio,
                '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
print('saved', out)
