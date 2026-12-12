# Video Toolkit

Read README.md and CONTRIBUTING.md before changing the project. The README describes what the project is and how it works; CONTRIBUTING.md covers adding videos, sharing code, and writing frame components.

- Build code-rendered videos from code and reproducible steps. Keep source (scripts, templates, compositions) in the repository; keep rendered output out of Git unless it is a deliberate example.
- Keep game previs and rendering work self-contained in this repository. Do not reference or depend on separate game-project directories; game names and credited inspirations can still be named.
- Assets made here (sprite sheets, models, sound packs, music) are for any project to use. Describe them by their own layout, grid and license; don't name the projects that use them or shape them around one.
- Prefer one working template rendered end to end over broad scaffolding.
- Still images (character sheets, slides, thumbnails) live in `stills/<YYYY-MM-DD>-<slug>/` with a `still.tsx` (see `lib/still.ts`) and a README, and render with `npm run still`. They follow the same rules as videos: built from code, rendered and checked before claiming they work, shared code in `lib/`. Commit only a still set's code and README, never the rendered sheets. They render to `renders/` and are rebuilt from the code. Unlike videos, still sets have no committed preview or thumbnail.
- Each video lives in `videos/<YYYY-MM-DD>-<slug>/` with its own README and preview. Shared code lives in `lib/`. With each new video, look for ways to broaden the shared code and assets: reuse `lib/`, extend it, or promote pieces of earlier videos the new one can use. Don't force it. Move code to `lib/` only when a second video actually needs it. A video never imports from another video's folder.
- After changing `lib/`, typecheck and re-render (at least key frames of) the older videos that use it. Do not silently change how a finished video looks or sounds.
- Ask before adding dependencies, installing toolchains (Node packages, Python libraries, Blender, ffmpeg), or using paid or keyed services such as text-to-speech APIs.
- Do not use unlicensed external assets (footage, music, fonts, images). Record the source and license of any asset added.
- Every video is code-rendered, model-generated or mixed (see the README). Mark its kind in the README's videos table and its own README. For model-generated or mixed videos, keep the prompts, inputs, generator, model and settings in the video's folder, record which parts were generated, and record what the generator's terms allow. Ask before using a video generation service; it is a paid service.
- Do not claim a video works without rendering it and checking the output.
- When the person says a video didn't work and shouldn't be published, don't delete it: set `doNotPublish` with their reason in its `video.tsx`, add a Status line to its README, and take its row out of the README's videos table (see CONTRIBUTING.md). Reuse nothing from a video the person reviewed and didn't like: don't promote any of its code or assets to `lib/` or copy them into other videos. Shared code it already gave to liked videos stays.
- Keep docs describing the project as it is. History belongs in Git.
- Videos about real events: research first, keep to reported facts, cite the sources and the date the facts were checked in the video itself and its README, present allegations as allegations with the other side's response, and name organizations rather than individuals. Say so when Anthropic or its people are involved, and keep the script neutral.
- The otter host's running bit is that every game needs more explosions. Keep it explicitly about games and on-screen, in-game explosions, in scripts, prints, captions and docs.
- On Windows, a PNG open in a viewer or Explorer preview can't be overwritten (`UNKNOWN: unknown error, open ...`). Retry, or render elsewhere with `npm run still -- --out <dir>`. To prove a refactor of shared code changes nothing, render to a separate folder before and after and compare hashes.

## Kinds of work with a guide

- **Inspiration previs:** when the person wants a video about a game they love or are influenced by, follow `guides/inspiration-previs.md`. Name the inspiration clearly; abstract and rename everything else.
- **3D previs:** when the person wants a 3D version of a 2D previs video, follow `guides/3d-previs.md`. Replay the same game from `lib/<game>/`, with the 2D video proven unchanged after the move.
- **Sprite sheets:** when the person wants a video's art as game assets, follow `guides/sprite-sheets.md`. The sheet draws from the video's own code (moved to `lib/` first, with the video's frames proven unchanged), on a transparent background, with its layout recorded in the still set's README.
- **Sound packs:** when the person wants a video's synthesized sound effects or soundtrack-derived game cues as WAV assets, follow `guides/sound-packs.md`. Sound packs live in `sounds/<YYYY-MM-DD>-<slug>/` with `pack.ts` (`lib/sound-pack.ts`) and a `README.md`, export from `lib/` with the companion video's soundtrack WAV proven hash-identical, and render via `npm run sfx` to `renders/` (never commit rendered WAVs).
- **Soundtracks only:** audio exists to accompany a video or previs; its existing effects and soundtrack-derived game cues may also be exported via a sound pack. This project does not make independent standalone music, and does not use generative audio models or recorded music samples.

## Exploring characters and formats

Recurring pieces (hosts, sets, episode formats) are designed before videos use them; see the README's "Exploring characters and formats".

- Save the written brief first (`characters/<name>/` or `shows/<name>/`) and update it with each round of feedback.
- Explore in a still set. Make each round a new page rather than replacing the last, quote the person's feedback in the still set's README, and record what was ruled out in the brief.
- Settled designs move to `lib/` when a video needs them: the host is `lib/otter/`, the chalkboard explainer is `lib/explainer/`. The Holt's set (`stills/2026-11-22-holt-set/Holt.tsx`) is next, when its first episode is built.

## Checklist for a new video

When asked to make a video from a brief:

1. Read the brief for the action, length, formats, style and sound. Ask only about decisions that change the video substantially; make sensible choices for the rest and say what you chose.
2. Keep it original: a genre or familiar mechanics are fine; recreating a specific existing game, film or character is not.
3. Create `videos/<today's date>-<slug>/` with a `video.tsx`. Reuse `lib/` first, and promote code from earlier videos when this one needs it (re-check those videos afterwards).
4. Build in small steps, rendering key frames with `npm run frame` in every format and looking at them before moving on. For simulations or scripted timing, print a summary (event times, counts) to check the action before drawing it.
5. Render the soundtrack and check its levels across the video. You can't hear it; say so, and ask the person to listen.
6. Run `npm run typecheck`, render every format in full, and check frames taken from the finished MP4s (for example a contact sheet made with ffmpeg) at the key moments.
7. Fill in the video's `summary`, `tags` (from `lib/tags.ts`) and `posterFrame` in `video.tsx`, build the video log with `npm run site`, and check its entry and page. Write the video's README: the brief (quoted, lightly edited for typos) and main follow-up requests, choices you made that the brief left open, what happens, how it works, files, shared code used or added, assets and licenses. Add a `preview.jpg` contact sheet, a 480x270 `thumb.jpg` of one representative frame, and a row with the thumbnail in the README's videos table.
8. Report what you checked and what you couldn't (sound, pacing), and don't commit until asked.
