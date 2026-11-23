# Video Toolkit

Read README.md and CONTRIBUTING.md before changing the project. The README describes what the project is and how it works; CONTRIBUTING.md covers adding videos, sharing code, and writing frame components.

- Build videos from code and reproducible steps. Keep source (scripts, templates, compositions) in the repository; keep rendered output out of Git unless it is a deliberate example.
- Prefer one working template rendered end to end over broad scaffolding.
- Still images (character sheets, slides, thumbnails) live in `stills/<YYYY-MM-DD>-<slug>/` with a `still.tsx` (see `lib/still.ts`) and a README, and render with `npm run still`. They follow the same rules as videos: built from code, rendered and checked before claiming they work, shared code in `lib/`.
- Each video lives in `videos/<YYYY-MM-DD>-<slug>/` with its own README and preview. Shared code lives in `lib/`. With each new video, look for ways to broaden the shared code and assets: reuse `lib/`, extend it, or promote pieces of earlier videos the new one can use. Don't force it. Move code to `lib/` only when a second video actually needs it. A video never imports from another video's folder.
- After changing `lib/`, typecheck and re-render (at least key frames of) the older videos that use it. Do not silently change how a finished video looks or sounds.
- Ask before adding dependencies, installing toolchains (Node packages, Python libraries, Blender, ffmpeg), or using paid or keyed services such as text-to-speech APIs.
- Do not use unlicensed external assets (footage, music, fonts, images). Record the source and license of any asset added.
- Do not claim a video works without rendering it and checking the output.
- When the person says a video didn't work and shouldn't be published, don't delete it: set `doNotPublish` with their reason in its `video.tsx`, add a Status line to its README, and take its row out of the README's videos table (see CONTRIBUTING.md).
- Keep docs describing the project as it is. History belongs in Git.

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
