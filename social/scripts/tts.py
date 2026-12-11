"""Makes voiceover lines with word timings, for social/scripts/quant-reel.mjs.

Usage: python social/scripts/tts.py <lines.json> <out-dir> [voice] [pitch] [rate]
lines.json is a JSON list of strings. Writes <out-dir>/NN.mp3 and <out-dir>/words.json:
[{"file": "01.mp3", "words": [{"w": "Can", "start": 0.05, "end": 0.21}, ...]}, ...] (seconds).
Uses edge-tts (Microsoft's free online neural voices). Default voice is deep and male.
"""

import asyncio
import json
import os
import sys

import edge_tts


async def line(text, path, voice, pitch, rate):
    words = []
    com = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate, boundary="WordBoundary")
    with open(path, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                words.append({"w": chunk["text"], "start": round(s, 3), "end": round(s + chunk["duration"] / 1e7, 3)})
    if not words:
        raise RuntimeError(f"no word timings for: {text}")
    return words


async def main():
    src, out = sys.argv[1], sys.argv[2]
    voice = sys.argv[3] if len(sys.argv) > 3 else "en-US-ChristopherNeural"
    pitch = sys.argv[4] if len(sys.argv) > 4 else "-4Hz"
    rate = sys.argv[5] if len(sys.argv) > 5 else "+0%"
    os.makedirs(out, exist_ok=True)
    lines = json.load(open(src, encoding="utf-8"))
    res = []
    for i, item in enumerate(lines):
        # an entry is a string, or {"text": ..., "rate": "+6%"} to change that line's speed
        text = item["text"] if isinstance(item, dict) else item
        line_rate = item.get("rate", rate) if isinstance(item, dict) else rate
        name = f"{i + 1:02d}.mp3"
        for attempt in range(3):
            try:
                words = await line(text, os.path.join(out, name), voice, pitch, line_rate)
                break
            except Exception:
                if attempt == 2:
                    raise
                await asyncio.sleep(2)
        res.append({"file": name, "text": text, "rate": line_rate, "words": words})
        print(name, text)
    json.dump({"voice": voice, "pitch": pitch, "rate": rate, "lines": res}, open(os.path.join(out, "words.json"), "w"), indent=1)


asyncio.run(main())
