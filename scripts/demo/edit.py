"""Phase 6.5B demo edit — scene assembly, re-timing, captions, mix.

Per scene: PNG sequence -> H.264 (frame-dropped if the recorded shot is longer than
its narration, ping-ponged if shorter), captions burned from an ASS file, scene audio
padded to the picture length. Then concat + a single final encode.
"""
import json, os, subprocess, sys, pathlib

V = pathlib.Path("/home/user/video")
FR = V / "frames"
AU = V / "audio"
CA = V / "cards"
B = V / "build"
B.mkdir(exist_ok=True)
FPS = 30

SCENES = [
    ("01-title",     "card:01-title.png",       "01-title.mp3",      "01 · MIRASHAQ  v0.1.0 BETA"),
    ("02-home",      "frames:02-home",          "02-home.mp3",       "02 · HOMEPAGE"),
    ("03-situations","frames:03-situations",    "03-situations.mp3", "03 · SITUATIONS"),
    ("04-agent",     "frames:04-agent",         "04-agent.mp3",      "04 · AGENTIC INTAKE"),
    ("05-shares",    "frames:05-shares",        "05-shares.mp3",     "05 · DETERMINISTIC SHARES"),
    ("06-process",   "frames:06-process",       "06-process.mp3",    "06 · PROCESS + SOURCES"),
    ("07-drafts",    "frames:07-drafts",        "07-drafts.mp3",     "07 · PAPERS + HUMAN GATE"),
    ("08-evidence",  "card:08-evidence.png",    "08-evidence.mp3",   "08 · EVIDENCE"),
    ("09-boundaries","card:09-boundaries.png",  "09-boundaries.mp3", "09 · BOUNDARIES"),
    ("10-end",       "card:10-end.png",         "10-end.mp3",        "10 · BETA"),
]

def run(args, **kw):
    r = subprocess.run(args, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        print("CMD FAILED:", " ".join(args)[:400])
        print(r.stderr[-3000:])
        sys.exit(1)
    return r

def dur(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "csv=p=0", str(path)], text=True).strip()
    return float(out)

def count(d):
    return len([p for p in os.listdir(d) if p.endswith(".png")])

# ---------- captions ----------
ASS_HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00101816,&H96101816,-1,0,0,0,100,100,0,0,3,10,0,2,150,150,84,1
Style: Bug,DejaVu Sans,20,&H00E6F2F1,&H00E6F2F1,&H00101816,&H96000000,-1,0,0,0,100,100,0,0,3,6,0,3,40,40,46,1
Style: Scene,DejaVu Sans,22,&H00D9E8E5,&H00D9E8E5,&H00101816,&H96000000,-1,0,0,0,100,100,0,0,3,6,0,1,44,44,44,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def caption_lines(text, max_chars=64):
    """Phrase-aware split: at punctuation, then at clause marks, then at word count."""
    chunks, cur = [], ""
    for ch in text:
        cur += ch
        if len(cur) >= max_chars and ch in " ,.;:":
            chunks.append(cur.strip()); cur = ""
        elif len(cur) >= max_chars + 26:
            cut = cur.rfind(" ")
            chunks.append(cur[:cut].strip()); cur = cur[cut:]
    if cur.strip():
        chunks.append(cur.strip())
    return [c for c in chunks if c]

def build_ass(scene_id, text, start, end, scene_label, ass_path):
    lines = []
    # persistent bug + scene label across the whole timeline
    lines.append(f"Dialogue: 0,{ts(0)},{ts(24*3600)},Bug,,0,0,0,,MirasHaq · v0.1.0 BETA")
    lines.append(f"Dialogue: 1,{ts(start)},{ts(end)},Scene,,0,0,0,,{scene_label}")
    chunks = caption_lines(text)
    total_chars = sum(len(c) for c in chunks) or 1
    t = start + 0.25
    span = max(1.0, (end - start) - 0.45)
    for c in chunks:
        d = span * (len(c) / total_chars)
        d = max(1.15, min(d, 4.2))
        lines.append(f"Dialogue: 2,{ts(t)},{ts(t + d)},Cap,,0,0,0,,{c}")
        t += d
    with open(ass_path, "w") as f:
        f.write(ASS_HEAD + "\n".join(lines) + "\n")

# ---------- assemble ----------
narration = json.load(open(V / "narration.json" / ".." / "narration.json")) if False else None
nar = json.loads((V / "narration.json").read_text())

segments = []
timeline = 0.0
for sid, src, mp3, label in SCENES:
    mp3p = AU / mp3
    ad = dur(mp3p)
    seg_out = B / f"{sid}.mp4"
    mode = src.split(":")[0]

    if mode == "card":
        # cards hold for the narration length with a very slow zoom (Ken Burns)
        total = ad + 0.35
        img = CA / src.split(":", 1)[1]
        vf = (f"scale=2200:-1,zoompan=z='min(zoom+0.00035,1.06)':d={int(total*FPS)}:"
              f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps={FPS},format=yuv420p")
        run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", str(img), "-t", f"{total:.3f}",
             "-vf", vf, "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-r", str(FPS), str(seg_out)])
    else:
        d = FR / src.split(":", 1)[1]
        fr = sorted(os.listdir(d))
        rec_len = len(fr) / 15.0
        # Picture must always be at least as long as the narration, otherwise the
        # last sentence gets clipped. Pad by ping-ponging the tail instead of freezing.
        need = max(rec_len, ad + 0.45)
        frames_wanted = int(round(need * FPS))
        seq = [str(d / fr[i]) for i in range(len(fr))]
        if frames_wanted > len(seq):
            tail = seq[int(len(seq) * 0.55):][::-1]
            while len(seq) < frames_wanted:
                seq = seq + tail
        # resample (nearest neighbour) down to exactly frames_wanted
        n0 = len(seq)
        idx = [min(n0 - 1, int(i * n0 / frames_wanted)) for i in range(frames_wanted)]
        ordered = B / f"{sid}-seq"
        if ordered.exists():
            import shutil; shutil.rmtree(ordered)
        ordered.mkdir(parents=True)
        for i, src_i in enumerate(idx):
            os.link(seq[src_i], ordered / f"{i:05d}.png")
        run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", str(ordered / "%05d.png"),
             "-vf", "format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
             "-r", str(FPS), str(seg_out)])

    real = dur(seg_out)
    # audio padded to picture
    a_out = B / f"{sid}.m4a"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3p), "-af",
         f"aresample=48000,atrim=0:{real:.3f},apad=whole_dur={real:.3f}",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{real:.3f}", str(a_out)])

    ass = B / f"{sid}.ass"
    build_ass(sid, nar[sid], timeline, timeline + real, label, ass)
    segments.append((sid, seg_out, a_out, ass, real, timeline))
    print(f"{sid:14s} picture {real:6.2f}s  narration {ad:6.2f}s  timeline {timeline:7.2f}s")
    timeline += real

# a single concatenated caption track over the whole timeline, then one encode
all_ass = B / "all.ass"
with open(all_ass, "w") as out:
    out.write(ASS_HEAD)
    for sid, _, _, ass, _, _ in segments:
        body = open(ass).read().split("[Events]\n", 1)[1]
        for ln in body.splitlines():
            if ln.startswith("Dialogue:"):
                out.write(ln + "\n")

# concat video-only, then audio-only, then burn captions in ONE encode and mux
with open(B / "concat_v.txt", "w") as f:
    for sid, v, a, _, _, _ in segments:
        f.write(f"file '{v}'\n")
with open(B / "concat_a.txt", "w") as f:
    for sid, v, a, _, _, _ in segments:
        f.write(f"file '{a}'\n")

run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(B / "concat_v.txt"),
     "-c", "copy", str(B / "joined_v.mp4")])
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(B / "concat_a.txt"),
     "-c", "copy", str(B / "joined_a.m4a")])
print("joined video", dur(B / "joined_v.mp4"), "audio", dur(B / "joined_a.m4a"))

outfile = V / "mirashaq-demo-v0.1-beta.mp4"
run(["ffmpeg", "-y", "-v", "error", "-i", str(B / "joined_v.mp4"), "-i", str(B / "joined_a.m4a"),
     "-vf", f"ass={all_ass},format=yuv420p",
     "-map", "0:v:0", "-map", "1:a:0",
     "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-profile:v", "high", "-level", "4.1",
     "-pix_fmt", "yuv420p", "-r", str(FPS), "-movflags", "+faststart",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", str(outfile)])

print("\nFINAL:", outfile, f"{dur(outfile):.2f}s")
