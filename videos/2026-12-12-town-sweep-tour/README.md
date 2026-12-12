# Town sweep: World Tour (2026-12-12)

A 45-second two-town gameplay previs for **Town sweep**, played out back-to-back by the deterministic simulation across two distinct new locations: **Level 4 — Canal District** (a European canal city of cobblestone boulevards, turquoise canals, moored barges, and six arched stone bridges) and **Level 5 — Main Street USA** (a classic small-town Americana grid centered on a green Courthouse Town Square, flanked by a baseball diamond, suburban swimming pools, red-brick storefronts with striped awnings, a retro diner, yellow school buses, and a white municipal water tower). Format: `wide` (1920x1080).

![Frames from Town sweep: World Tour](preview.jpg)

```sh
npm run render -- town-sweep-tour
npm run frame -- town-sweep-tour 420,900,1060 wide
npx tsx videos/2026-12-12-town-sweep-tour/summary.ts
```

## Brief

Made with an AI coding agent to explore new, immediately recognizable locations for Town sweep before building 3D previsions, sprite sheets, and game assets. The original brief (lightly edited for typos):

> Let's focus on the video toolkit side of things first. I want to create a new video that includes two new towns. Let's brainstorm possible locations. I think one is a European city. I was originally thinking snowy alpine but could be swayed. Less ideas about the other one. Maybe Town USA? They should be almost immediately recognizable themes.

Follow-up after brainstorming:

> Let's create the new video directory and include all of these ideas as possibilities for now and future Town sweep locations. Let's go with European canal city and Main Street USA city. It's a Town sweep gameplay previs across two new towns. Let's keep the defined process: 2D previs first, with 3D previs, sprite sheets and other game assets later.

Choices left to the agent:

- **Format and pacing:** `wide` (1920x1080) at 30 fps, ~45 seconds total, split evenly between Level 4 (Canal District, ~22.3 s, 3 waves / 10 enemies) and Level 5 (Main Street USA, ~22.4 s, 3 waves / 11 enemies), with cumulative score carrying across both towns.
- **Canal District layout:** Two north-south turquoise canals (`x = 300` and `x = 700`) with stone quays, moored colorful barges plus two gently gliding boats, six arched stone bridges (`y = 100, 500, 900`), cobblestone boulevards (no yellow road stripes), narrow European gable rowhouses with green inner courtyards, and a central cobbled market square with striped café umbrellas and a stone monument. Powerups spawn on the west and east bridges so tank duels happen right over the water.
- **Main Street USA layout:** Wide north-south Main Street (`x = 500`) with double-yellow centerlines, diagonal street parking, and red-brick storefronts with striped awnings looping around a square green Courthouse Town Square (white octagonal bandstand gazebo, red-white-blue bunting, waving flagpole, and corner oak trees). The four corner blocks anchor instant Americana reads: a Little League baseball diamond, a brick schoolhouse with a basketball court and two yellow school buses, a white municipal water tower beside a firehouse and red fire engine, and a retro chrome-and-teal diner with a checkered patio. Outer residential blocks feature white picket fences and bright turquoise backyard swimming pools.
- **Audio:** Reuses Town sweep's 150 BPM synthesized groove, sound effects, and victory fanfare from `lib/town-sweep/audio.ts`, adding a short clear sting and riser into Main Street USA.

## Inspiration

Like [Town sweep](../2026-11-22-town-sweep/), this previs is inspired by **Crossfire** (Jay Sullivan, On-Line Systems, 1981, Apple II): a fixed top-down street grid with enemies arriving from three sides, bonus items near the centre, and level clears by destroying every enemy. What was kept and left behind, along with the checked sources, are recorded in [Town sweep's Inspiration section](../2026-11-22-town-sweep/README.md#inspiration). Both new town themes, layouts, landmarks, and multi-town tour structure are original to Town sweep.

## What happens

1. **Level 4 — Canal District (0:00–0:22):** The player's blue tank rolls up the central cobblestone island as three waves of enemy buggies and tanks arrive from the left, right, and top roads and cross the six stone canal bridges. The tank grabs Rapid Fire on the west bridge and a Bonus Star on the east bridge, trading shells across the turquoise canals before clearing all 10 enemies (`TOWN CLEAR — NEXT STOP: MAIN STREET USA`).
2. **Town-to-town shutter wipe (0:22):** Navy-and-gold shutters close and open across the playfield on a riser and crash hit.
3. **Level 5 — Main Street USA (0:22–0:45):** With score carrying over (`3600`), the tank drives up wide Main Street past diagonal parked cars and brick shop awnings to defend the Courthouse Town Square against three waves (11 enemies). Picking up Triple Shot and a Bonus Star around the square, it clears the final wave for a `TOUR CLEAR` tally (`2/2` towns, `21/21` enemies, `4/4` items, `7450` points, 3 stars).

## Future Town Sweep locations

Brainstormed top-down location themes saved here for future Town sweep levels, 2D/3D previsions, and block sheets. From straight down, each relies on distinct road surfaces, roof silhouettes, central landmarks, vegetation, and props:

| Location | Status | Instant top-down visual cues |
|---|---|---|
| **Original Town (Level 3)** | Built ([Town sweep](../2026-11-22-town-sweep/)) | Temperate modern town: grey asphalt, yellow dashes, mixed roofs, lawns, parking lots, central stone roundabout fountain |
| **European Canal City (Level 4)** | Built (this video) | Cobblestone boulevards, turquoise canals with moored barges, arched stone bridges, narrow terracotta/slate gable rowhouses, cobbled market square with café umbrellas |
| **Main Street USA (Level 5)** | Built (this video) | Wide double-yellow Main Street with angled parking, brick shopfronts + striped awnings, square Courthouse lawn & white gazebo, baseball diamond, suburban pools, yellow school buses, retro diner, water tower |
| **Snowy Alpine Village** | Candidate | Steep dark-wood/slate chalet roofs capped with crisp snowdrifts, snow-dusted cobblestone lanes with tire tracks, frosted pines, warm glowing roof dormers, central frozen rink or striped winter market stalls |
| **Mediterranean Old Town** | Candidate | Tight terracotta-orange tile roofs, pale limestone cobblestone alleys, columnar cypresses & olive trees, bright café umbrellas around a tiled piazza, turquoise harbor edge |
| **Southwest / Route 66 Town (USA)** | Candidate | Dusty red-ochre desert earth, sun-bleached highway asphalt, flat adobe/stucco roofs, roadside motel with turquoise kidney-shaped pool, diner lot, water tower, saguaro cacti, vintage cars/pickups |
| **Old West Frontier Town (USA)** | Candidate | Wide dusty dirt roads with wagon ruts, timber boardwalks, weathered wood & corrugated-tin false-front roofs, rail depot with train tracks along one edge, water tower & corral |
| **Japanese District (Kyoto / Tokyo)** | Candidate | Either traditional (curved dark-slate tiled roofs, pink cherry-blossom trees, red torii gate, stone garden courtyard) or modern (dark asphalt with diagonal scramble crosswalk, dense flat roofs with bright rooftop signs) |

## How it works

Both levels run in the shared deterministic simulation engine (`simulateLevel()` in `lib/town-sweep/sim.ts`) on custom road networks built with `lib/town-sweep/network.ts`:

- `towns/canal.ts` omits north-south roads along `x = 300` and `x = 700` (the canals) so all east-west travel funnels across the six arched stone bridges at `y = 100, 500, 900`.
- `towns/main-street.ts` replaces the central roundabout with a rectangular road loop around the Courthouse Town Square (`(500, 500)`) and defines the 16 Americana landmark and residential blocks.
- Each town's static layer (`art/CanalTown.tsx`, `art/MainStreetTown.tsx`) is serialized to SVG once via `renderToStaticMarkup`, leaving only water ripples/drifting barges, the waving Town Square flag, units, and effects to render per frame.
- `summary.ts` checks kill counts, item pickups, player health, and Canal District bridge crossings before rendering.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: wide format, duration, frame component, soundtrack, metadata |
| `sim.ts` | Wave/item schedules for both towns, sequential simulation runs, global-to-stage frame mapping |
| `summary.ts` | Pre-render simulation check (kills, items, duration, Canal District bridge crossings) |
| `towns/canal.ts` | Canal District road graph (bridged canals), rowhouse blocks, boats, café umbrellas |
| `towns/main-street.ts` | Main Street USA road graph (Courthouse Square loop), 16 landmark/suburban blocks, parked cars |
| `art/CanalTown.tsx` | Static European Canal City SVG + animated canal ripples and drifting barges |
| `art/MainStreetTown.tsx` | Static Main Street USA SVG + animated Town Square flag |
| `Hud.tsx` | Two-town HUD panels (active town badge, tour progress), level intros, wave banners, Tour Clear tally |
| `Scene.tsx` | Composes each frame with shared units/effects and the sliding shutter wipe between towns |
| `audio.ts` | Synthesized soundtrack mixing shared Town sweep music/SFX from both levels' event logs |

## Shared code

Uses `lib/` for rendering, animation, text, top-down buildings/trees/cars/vehicles/items (`lib/topdown/`), and audio (`lib/audio/`, `lib/town-sweep/audio.ts`).

To avoid duplicating Town sweep's game engine and combat art, this video promoted the following into `lib/town-sweep/`:

- `lib/town-sweep/network.ts` — reusable `RoadNetwork` builder (graph, Floyd-Warshall shortest paths, `pointAt`, `locate`)
- `simulateLevel()` and `stateAtFrom()` in `lib/town-sweep/sim.ts` — parameterized level runner while keeping the original Town sweep exports unchanged
- `lib/town-sweep/Units.tsx` and `lib/town-sweep/Effects.tsx` — promoted from `videos/2026-11-22-town-sweep/art/`
- `lib/topdown/canal-town.tsx` and `lib/topdown/main-street.tsx` — promoted from this video's town artwork when the [Canal District](../../stills/2026-12-12-canal-district-blocks/) and [Main Street USA](../../stills/2026-12-12-main-street-blocks/) block sprite sheets needed the same components (reference frames `420`, `900`, `1060` hashed before and after and matched byte-for-byte)

`videos/2026-11-22-town-sweep` was verified unchanged after promotion: key frames across `wide` (330, 876), `square` (330), and `vertical` (330) plus `out/2026-11-22-town-sweep/soundtrack.wav` produced identical SHA-256 hashes before and after.

Candidates for later promotion when 3D previsions need them: a multi-level HUD variant into `lib/town-sweep/Hud.tsx`.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. Text uses the system's Arial Black / Arial fonts. The rendered video and its tracked images (`preview.jpg`, `thumb.jpg`) are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
