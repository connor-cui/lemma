# ChatGPT reel assist: where we stopped (2026-12-12)

Branch `claude/chatgpt-reel-assist`, PR #22 (open, docs only; Claude's merge was blocked, the owner merges).

## Done
- ChatGPT account (Plus) signed in in the Claude desktop app's browser pane. Mode: regular ChatGPT
  (not Work, not Codex): it's the mode with image generation, and Claude owns the code.
- Project **Lemma Reels** created, with project-only memory. Its instructions are saved word for word
  from `chatgpt-project-instructions.md`.
- Source added: a condensed reel spec, pasted as text.
- GitHub: OpenAI's GitHub plugin was already connected to the owner's account (Oct 14). Permission is
  "Allow all". Test: ChatGPT read `social/formats/quant-puzzle-reel.md` from connor-cui/lemma.
- Briefing chat "Summarize Asset Briefing" in the project: ChatGPT repeated the 7 hard rules correctly.
- First asset made in that chat: cover art for quant puzzle #1 (`dice-multiple-of-6`). It's
  916x1717 PNG, 836 KB: 12 white dice, black pips, lime rim light, no text, top and bottom clear.
  Looks good.
- Friday Research routine (trig_01CxdLePQu2xAN9tdqJwfr1E) now leads with viral quant reels (1M+ views).
  HQ was updated with the Social ChatGPT robot and the Research "Viral" line.

## Stopped at: getting the image out of ChatGPT onto disk
- The page fetch to a localhost receiver is blocked by ChatGPT's page security (CSP).
- The viewer's Download button says "Your image is saved". The file isn't in `C:/Users/cslha/Downloads`,
  so the browser pane saves it somewhere else (still unknown).
- Next thing to try: the image's signed URL, found in the page's resource list
  (`performance.getEntriesByType('resource')`), shaped
  `https://chatgpt.com/backend-api/estuary/content?id=file_...&ts=...&p=fsns&cid=1&sig=...&v=0`.
  Try curl on it without cookies. It may need the session, and Claude never handles tokens or cookies.
  If it fails, ask the owner where the pane's downloads go, or have them drag the image into
  `social/.tmp/chatgpt/dice-multiple-of-6/`.

## After that
1. Save to `social/.tmp/chatgpt/<post>/` (git-ignore `social/.tmp/` if it isn't already).
2. Composite: Claude adds the lime "Quant Interview Question" header, the puzzle name and the footer
   over the art. Produce a cover.jpg (central 3:4 safe). Optionally use the art as the reel's cold-open
   backdrop in `quant-reel.mjs`.
3. Log the asset in the post's `post.json` under `"assets"`. Use "AI voiceover and visuals" in the caption.
4. Add the working download method to `chatgpt-assist.md`, then close this handoff.
