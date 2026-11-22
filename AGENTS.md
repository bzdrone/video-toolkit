# Video Toolkit

Read README.md and CONTRIBUTING.md before changing the project. The README describes what the project is and how it works; CONTRIBUTING.md covers adding videos, sharing code, and writing frame components.

- Build videos from code and reproducible steps. Keep source (scripts, templates, compositions) in the repository; keep rendered output out of Git unless it is a deliberate example.
- Prefer one working template rendered end to end over broad scaffolding.
- Each video lives in `videos/<YYYY-MM-DD>-<slug>/` with its own README and preview. Shared code lives in `lib/`. With each new video, look for ways to broaden the shared code and assets: reuse `lib/`, extend it, or promote pieces of earlier videos the new one can use. Don't force it. Move code to `lib/` only when a second video actually needs it. A video never imports from another video's folder.
- After changing `lib/`, typecheck and re-render (at least key frames of) the older videos that use it. Do not silently change how a finished video looks or sounds.
- Ask before adding dependencies, installing toolchains (Node packages, Python libraries, Blender, ffmpeg), or using paid or keyed services such as text-to-speech APIs.
- Do not use unlicensed external assets (footage, music, fonts, images). Record the source and license of any asset added.
- Do not claim a video works without rendering it and checking the output.
- Keep docs describing the project as it is. History belongs in Git.
