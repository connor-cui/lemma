# ChatGPT as a second generator for reels and images (owner, 2026-12-12)

The owner linked their ChatGPT account for **reel and image generation only**. Claude prompts
ChatGPT for the pieces it's better at, then cuts them together with Claude's own rendering.
Nothing else in Lemma (research, code, captions, planning, replies) goes through ChatGPT.

## How it's connected
- ChatGPT runs in the owner's signed-in ChatGPT session (Plus plan) in the Claude desktop app's built-in
  browser pane (chatgpt.com). Only **local** sessions on the owner's computer can use it; cloud routines
  can't, so they plan with Claude-only formats and leave ChatGPT pieces to a local session.
- Mode: regular **ChatGPT** (not Work, not Codex): image generation lives there, and Claude owns all
  code. Temporary chats can't generate images.
- Everything happens in the ChatGPT project **Lemma Reels** (project-only memory, so it neither reads
  nor leaks into the owner's other chats). Its instructions are `chatgpt-project-instructions.md`
  (re-paste that file if they ever change). Sources: the reel spec as a pasted text source.
- The chat "Summarize Asset Briefing" in that project is the standing briefing: ChatGPT confirmed the
  seven hard rules there. Send asset requests in that chat (or a new chat in the project) using the
  ASSET / POST / SIZE / SCENE / MUST / AVOID block.
- GitHub: the OpenAI GitHub plugin is connected to the owner's account and can read connor-cui/lemma
  (tested 2026-12-12). ChatGPT uses it read-only for reference; it never edits the repo or opens PRs.
- Claude types prompts in the pane, waits for the result and saves the image or clip to
  `social/.tmp/chatgpt/<post>/` (git-ignored). The owner can watch in the pane at any time.
- Never type or change the owner's ChatGPT password, settings, plan or memory, and never use the
  account for anything but Lemma reel/image assets. Keep it to a handful of generations per post.
- No API key is involved (the OpenAI API is billed separately; Lemma stays free).

## Who makes what

| Piece | Who | Why |
|---|---|---|
| Math text, LaTeX, choices, numbers, captions, any on-screen words | Claude | ChatGPT misspells and miscalculates text inside images; Claude's KaTeX renders exactly |
| Live simulations (dice re-rolls, counters, arrows, highlights) | Claude (`quant-reel.mjs`) | Must be correct and frame-timed to the voice |
| Voice, music, sound effects, timing, safe zones, encoding | Claude (`tts.py`, `music.mjs`, ffmpeg) | Exact sync and Instagram specs |
| Illustrated or photo-style objects: dice, coins, cards, elevators, eggs, rooms, characters | ChatGPT image generation | Richer, more tactile art than code shapes |
| Backgrounds, textures, scene-setting establishing shots | ChatGPT | Same |
| Cover art (the object, inside the central 3:4) | ChatGPT art + Claude's title text on top | Best of both |
| Short motion clips (if the owner's plan includes video generation) | ChatGPT video | Only for B-roll; never for anything the puzzle depends on |
| Alternate visual directions when unsure | Both | Owner rule: make both and post both as A/B |

## Rules
1. ChatGPT art never carries the puzzle's logic or any text. Claude overlays every word and number,
   so a wrong detail in the art can't change the problem. Prompt for "no text, no numbers, no letters".
2. Never ask for firm logos, real people, real brands or another creator's style or characters.
   Firm logos come only from `social/brand/` as the format spec says.
3. Check every image before use: no stray text or watermarks, the object count and colors match the
   puzzle (e.g. exactly 12 dice), nothing that hints at the answer.
4. Disclosure: AI-generated visuals count as AI content. The caption already says "AI voiceover";
   when ChatGPT art is used, say "AI voiceover and visuals", and the owner turns on the AI label.
5. Record each ChatGPT asset in the post's `post.json` under `"assets"`:
   `{"file": "...", "source": "ChatGPT image generation", "prompt": "...", "date": "YYYY-MM-DD"}`.
6. Compositing: import ChatGPT stills into the reel page as `<img>` layers (or ffmpeg overlays for
   clips) under Claude's animated layers; keep everything critical above the bottom 420 px.

## Prompt template (images)
"Vertical 1080x1920 image for a math puzzle video. <object and scene>. Dark, pure black background,
clean studio lighting, high detail, centered with empty space above and below for text.
No text, no numbers, no letters, no logos, no watermark."
