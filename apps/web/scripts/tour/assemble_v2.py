"""Cut the recorded clips to the voiceover with no speed changes and no padding of the audio.
Each scene's clips play at normal speed; they are trimmed (too long) or held on their last frame
(too short) so the scene ends exactly where the narrator pauses.
  python3 scripts/tour/assemble_v2.py <voiceover> <clips dir> <out.mp4>"""
import subprocess, sys, os
audio, clips, out = sys.argv[1], sys.argv[2], sys.argv[3]
# Scene ends in the voiceover (SCRIPT_v2.md scenes 1..12), snapped to the narrator's pauses.
CUTS = [0, 19.7, 31.4, 41.2, 70.1, 85.6, 98.9, 106.6, 125.2, 140.3, 162.3, 182.3, 192.6]
SCENES = [['s1a', 's1b'], ['s2'], ['s3'], ['s4a', 's4b', 's4c'], ['s5'], ['s6a'], ['s7'], ['s8a'], ['s9'], ['s10a', 's10b'], ['s10c'], ['s11']]
def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
tmp = os.path.join(os.path.dirname(out), 'fit2'); os.makedirs(tmp, exist_ok=True)
fitted = []
for i, ids in enumerate(SCENES):
    target = CUTS[i + 1] - CUTS[i]
    lens = {s: dur(os.path.join(clips, f'{s}.mp4')) for s in ids}
    total = sum(lens.values())
    for s in ids:
        want = target * lens[s] / total
        src = os.path.join(clips, f'{s}.mp4'); f = os.path.join(tmp, f'{s}.mp4')
        hold = max(0.0, want - lens[s])
        vf = f'fps=30,tpad=stop_mode=clone:stop_duration={hold:.3f}' if hold > 0 else 'fps=30'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-vf', vf, '-t', f'{want:.3f}', '-an',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', f], check=True)
        fitted.append(f)
lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write('\n'.join(f"file '{f}'" for f in fitted))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', audio,
                '-filter_complex', '[1:a]loudnorm=I=-16:TP=-1.5[a]', '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
print('saved', out)
