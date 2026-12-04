# Contributing

How to add a video to the series and how to change the shared toolkit. For setup and commands, see the [README](README.md).

## Making a video with an AI coding agent

This is the expected workflow (see [How videos are made](README.md#how-videos-are-made)). Open the repository in a coding agent that can edit files, run commands and view images, and give it a brief. Review its actions against [AGENTS.md](AGENTS.md), including its checklist for a new video; do not assume an agent will follow those instructions.

Using AI agents is at your own risk. Agents act with your permissions: they can run commands, change or delete files, expose data, and follow malicious instructions. Run them only in an environment you control and are prepared to lose, such as a container, VM, or disposable account, and review what they do. The author accepts no liability; see the [license's warranty disclaimer](LICENSE).

**A good brief** says what happens and what matters, and leaves the rest to the agent:

- **The action:** the setting, who or what is in it, and how it ends.
- **Length and formats:** for example "about 30 seconds, wide and vertical".
- **Style and sound:** for example "detailed models", "include sound and music".
- **Anything that must be shown:** the moments the video exists for.

The two current briefs are good examples; each video's README quotes its own. The battle video's started as:

> A side-scrolling game with two bases far apart. The player's team pushes left to right; the base builds tanks and squads of soldiers; the player flies a helicopter. Show the player about to win: tanks on the ground, the gunship in the air, destroying the enemy base.

**Reviewing:** look at the frames the agent shows you, then watch and listen to the finished renders yourself; the agent can't judge timing or sound. Ask for changes in plain terms, as you would with an animator. When it's done, check that the video's README records the brief and the main follow-up requests.

## Adding a video

The steps, whether an agent or a person does them:

1. Create `videos/<date>-<slug>/`, dated the day the video is started (e.g. `2026-12-03-orbit-explainer`). The date keeps folders in order; the CLI also accepts just the slug.
2. Add `video.tsx` whose default export is `defineVideo({...})` from `lib/video.ts`: title, fps, length, formats, a `Frame` component that returns one `<svg>` frame, and optionally a `soundtrack()` returning a mono buffer. For the video log it also gives a `summary` (one to three sentences of Markdown), `tags` from `lib/tags.ts`, and a `posterFrame`. The existing videos' `video.tsx` files are short templates to start from.
3. Render, check the output, then add a `README.md` (the brief, what it shows, its files, the shared code it uses or adds, assets and licenses), a `preview.jpg` contact sheet and a 480x270 `thumb.jpg`, and add a row with the thumbnail to the videos table in the [README](README.md).
4. Run `npm run site` and check the video's entry and page in the preview (`npm run site:serve`).

## When a video doesn't work out

Keep it, but mark it so it isn't published: add `doNotPublish: '<why, in a sentence>'` to its `defineVideo({...})`. The code stays in the repository and still renders, so the attempt and what went wrong remain visible, but:

- `npm run site` leaves it out of the video log (home page, tag pages and feed) and removes any media an earlier build published for it.
- `npm run videos` lists it with "not published" and the reason.

Also add a **Status** line near the top of its README saying it isn't published and why, and remove its row from the videos table in the [README](README.md). Here "not published" means excluded from the video log; it does not make files private. In a public repository, the source, documentation, tracked previews and Git history remain accessible. To include the video in the log after all, delete the field and add the row back.

Reuse nothing from a video that was reviewed and not liked: none of its characters, art, effects, HUD, timing helpers, camera or sound is promoted to `lib/` or copied into another video, however good a piece looks. Missing a few good things costs less than carrying a disliked video's choices into new ones. Shared code it gave to liked videos before it was reviewed stays where it is. Its README's shared-code section says so instead of naming candidates. (This is about videos the person didn't like, not ones simply waiting for review.)

## Tags

Tags are a curated list in `lib/tags.ts`, so they stay consistent and every tag page has a description. Prefer an existing tag. Add a new one only when it describes something a viewer would browse by (a kind of video, a viewpoint, a technique), and give it a label and a one-line description. Formats are not tags; the site lists them on each video's page.

## Sharing code between videos

- Each new video should look for ways to grow the shared code and assets: reuse what's in `lib/`, extend it where the new video needs a bit more, and promote pieces from earlier videos that it can use. Don't force it. A video that shares nothing is fine, and an abstraction made to share one thing is worse than a little duplication.
- Code starts in the video that needs it. Move it to `lib/` when a second video wants it, generalizing only as far as both need.
- Each video's README lists what it took from, added to or promoted into `lib/`, and names likely candidates for promotion (none for a video that was reviewed and not liked; see [When a video doesn't work out](#when-a-video-doesnt-work-out)).
- Shared code is used by finished videos. After changing anything in `lib/`, run `npm run typecheck` and re-render the affected older videos (or at least key frames with `npm run frame`) to check they still work. If a change would alter how a finished video looks or sounds, prefer an option with the old behaviour as the default.
- A video never imports from another video's folder. Copy it, or promote it to `lib/`.

## Writing frame components

- Frames are rendered by resvg, which crashes on some unusual SVG. Read the rules in [lib/render/README.md](lib/render/README.md) before writing components that fade or scale things.
- `frame` can be fractional, because motion blur averages sub-frames. Sample discrete things such as counters and on-screen numbers at `Math.round(frame)`, or they ghost.

## Assets

Don't use external assets (footage, music, fonts, images) without a license that allows it. Record the source and license of any asset in the video's README.
