"""Phase 6.5B demo finalize — captions + mix, no re-assembly.

Rebuilds the caption track from scratch (one BETA bug for the whole runtime, one
scene label per scene, phrase-timed captions with a clean outline instead of an
opaque ticker bar), applies a short fade in/out, and muxes to the delivery file.
"""
import json, os, subprocess, sys, pathlib

V = pathlib.Path("/home/user/video")
B = V / "build"
FPS = 30

SCENES = [
    ("01-title",      "01 · MIRASHAQ  v0.1.0 BETA"),
    ("02-home",       "02 · HOMEPAGE"),
    ("03-situations", "03 · SITUATIONS"),
    ("04-agent",      "04 · AGENTIC INTAKE"),
    ("05-shares",     "05 · DETERMINISTIC SHARES"),
    ("06-process",    "06 · PROCESS + SOURCES"),
    ("07-drafts",     "07 · PAPERS + HUMAN GATE"),
    ("08-evidence",   "08 · EVIDENCE"),
    ("09-boundaries", "09 · BOUNDARIES"),
    ("10-end",        "10 · BETA"),
]

nar = json.loads((V / "narration.json").read_text())

def dur(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
        text=True).strip())

ASS_HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,58,&H00FFFFFF,&H00FFFFFF,&H00000000,&HAA000000,-1,0,0,0,100,100,0.2,0,1,4.2,2.2,2,120,120,64,1
Style: Bug,DejaVu Sans,21,&H00FFFFFF,&H00FFFFFF,&H00000000,&HB4101816,-1,0,0,0,100,100,0.6,0,3,9,0,3,30,30,26,1
Style: Scene,DejaVu Sans,21,&H00FFFFFF,&H00FFFFFF,&H00000000,&HB4101816,-1,0,0,0,100,100,0.8,0,3,9,0,1,30,30,26,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def caption_lines(text, max_chars=38):
    chunks, cur = [], ""
    for ch in text:
        cur += ch
        if len(cur) >= max_chars and ch in " ,.;:":
            chunks.append(cur.strip()); cur = ""
        elif len(cur) >= max_chars + 22:
            cut = cur.rfind(" ")
            if cut > 0:
                chunks.append(cur[:cut].strip()); cur = cur[cut:]
    if cur.strip():
        chunks.append(cur.strip())
    return [c for c in chunks if c]

total = 0.0
times = []
for sid, label in SCENES:
    d = dur(B / f"{sid}.mp4")
    times.append((sid, label, total, total + d))
    total += d

events = []
# exactly ONE bug for the whole film
events.append(f"Dialogue: 0,{ts(0)},{ts(total)},Bug,,0,0,0,,MirasHaq  ·  v0.1.0 BETA  ·  early beta")

for sid, label, start, end in times:
    events.append(f"Dialogue: 1,{ts(start + 0.2)},{ts(end)},Scene,,0,0,0,,{label}")
    text = nar[sid]
    chunks = caption_lines(text)
    total_chars = sum(len(c) for c in chunks) or 1
    span = max(1.0, (end - start) - 0.7)
    t = start + 0.30
    for c in chunks:
        d = max(1.25, min(span * (len(c) / total_chars), 4.4))
        if t + d > end - 0.15:
            d = max(0.9, end - 0.15 - t)
        if d <= 0.2:
            break
        esc = c.replace("{", "(").replace("}", ")")
        events.append(f"Dialogue: 2,{ts(t)},{ts(t + d)},Cap,,0,0,0,,{esc}")
        t += d + 0.06

ass = B / "all.ass"
ass.write_text(ASS_HEAD + "\n".join(events) + "\n")
print(f"caption events: {len(events)} · runtime {total:.2f}s · scenes {len(SCENES)}")

fade = 0.6
vf = (f"ass={ass},fade=t=in:st=0:d={fade},fade=t=out:st={total - fade:.2f}:d={fade},"
      "format=yuv420p")
af = f"afade=t=in:st=0:d={fade},afade=t=out:st={total - fade:.2f}:d={fade}"

out = V / "mirashaq-demo-v0.1-beta.tmp.mp4"
cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(B / "joined_v.mp4"), "-i", str(B / "joined_a_norm.m4a"),
       "-vf", vf, "-af", af, "-map", "0:v:0", "-map", "1:a:0",
       "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-tune", "stillimage", "-profile:v", "high", "-level", "4.1",
       "-pix_fmt", "yuv420p", "-r", str(FPS), "-movflags", "+faststart",
       "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", str(out)]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode != 0:
    print(r.stderr[-2500:]); sys.exit(1)
print("FINAL:", V / "mirashaq-demo-v0.1-beta.mp4", f"{dur(out):.2f}s", f"{os.path.getsize(out)/1e6:.1f} MB")
