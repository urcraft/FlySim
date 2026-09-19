# Resume FlySim

Updated 2026-09-19. Read [AGENTS.md](AGENTS.md) for project constraints and commit policy, then this note for session context.

## Drone silhouette and environment refresh

Removed the four decorative drone landing legs; the winch, cable, suction cup, and cockpit fly remain. Refreshed AU Herning to `c9982d5508bb9340308d95253b83745c80f6c2c3`, importing opaque room windows after verifying the four original Git-blob hashes. The adapter and simulation are unchanged. All 14 environment browser checks, eight scientific asset hashes, production build, and desktop/narrow visual inspection pass. [Leg-free drone](validation/drone-no-legs.png), [browser checks](validation/herning-c9982d5-browser.json).

ChatGPT Sites project identity is stored in `.openai/hosting.json`; reuse it for future publications. Run `npm run build` then `node scripts/package-site.mjs` to package static output plus license/provenance notices. The archive is in ignored `.cache/`. Credentials must remain ephemeral and must not be saved in the repository.

## Assisted cargo delivery

The latest correction replaces the claw with a swivel-mounted suction cup and measures contact on the rendered mesh (apple shoulder, clear of the stem). After neural cargo approach, labeled programmed assistance now owns pickup, transport, and placement. The old box scent-navigation leg could stall at a distant destination. Transport retracts the cable to 0.045 m and raises altitude to 0.85 m before crossing the rim; the drone holds after completing delivery. Inspect suction cup provides a close camera. Glass uses transparent standard material so the cockpit inset remains visible.

Validation: 28 unit/full-graph tests, 13 delivery browser checks, five additional contact checks, 36 navigation browser checks, and production build pass.

The mesh contact photo is retained in [suction-contact-apple.png](validation/suction-contact-apple.png). Full-graph fixed-seed default-layout runs complete for apple, banana, and block; see [mission results](validation/suction-mission.json). This does not establish arbitrary-layout neural pickup reliability. See [DELIVERY_EXPERIMENT.md](DELIVERY_EXPERIMENT.md) and [VALIDATION.md](VALIDATION.md) for current protocol and checks.

## UI cleanup

The flight view now occupies about three quarters of desktop workspace width with a taller viewport and compact introduction. Experiment tabs are removed. Bottom controls are grouped into four collapsed disclosures; run controls and notices stay visible. The stationary odor experiment remains available via a secondary credits link (`?experiment=odor`), which starts a separate fresh page session. All keep/move/remove decisions and revisit criteria are recorded in [UI_DECISIONS.md](UI_DECISIONS.md).

Validation passes: production build, all 18 unit/full-graph tests, 33 navigation browser checks, 15 environment checks, 22 vision checks, and 13 odor checks. Desktop and 390 px screenshots were inspected; retained evidence is linked from [VALIDATION.md](VALIDATION.md).

The latest UI follow-up removes Building overview, keeps the live cockpit inset visible in orbit/follow/pilot views, and replaces the procedural banana with the `bananas_b` node from Alexander Shulha's locally bundled CC0 Poly Haven model. Scene behavior and the shared artificial scent channel are unchanged. See [UI decisions](UI_DECISIONS.md) and [banana provenance](public/models/banana/SOURCE.md).

## Current delivery

The standalone repository is on `master`. Completed application stages:

- `54719a0`: navigation and stationary odor-discrimination baseline.
- `e168559`: environment post silhouettes and controlled visual assay.
- `d277fa9`: engineered neural avoidance, intervention controls and retained failures.
- `eb49756`: original procedural cockpit fly, command levers, foreleg IK and pilot camera.
- `4c04599`: redesigned fly anatomy and cockpit integrated into the drone hull.

The environment integration was committed as `6c1a78c`. The AU Herning atrium is now the default rendering environment; the open arena remains selectable. The integration preserves the graph, encoder, decoder, dynamics and 6 × 6 m source-placement bounds. No wall sensing, scent occlusion or collisions were introduced. Source revision, adaptations, original hashes and separate source-license status are recorded in [SOURCE.md](src/environments/au-herning/SOURCE.md).

Use Ceiling, Follow camera and Pilot camera to inspect the building. Scene exports include a validated optional environment field; old scenes retain the selected environment. Environment switching does not reset or advance simulation state. Building failures are visible and Open arena remains usable. The four upstream TypeScript modules were converted to local JavaScript; photo assets and comparison UI were omitted, as was the extra planar-reflection pass. No runtime network dependency was added.

Pilot camera uses a third-person angle behind and above the drone, preserving the liked cockpit angle in a small live inset. This is implemented in one renderer with a second scissored camera pass, sharing the main pass shadow map. The main camera follows drone heading without inheriting body banking; the cockpit inset retains the original body-relative view. The inset shrinks and moves above the drone on narrow layouts and now remains live in every camera view. Neural and flight behavior are unchanged. Scientific research candidates below remain proposals, not automatic commitments.

## Latest environment refresh

Upstream main was fetched and integrated at `bb3e1b0384886438abda4dc2333131dcaa29f2e6`: corrected side facade and pendant positions, plus campus paths, grass strips, road/parking context, lights and trees. Original Git blob hashes and local adaptations were verified before replacing the vendored modules. FlySim's lighting/placement adapter and the TPS/cockpit-inset cameras are unchanged. Production build and all 15 environment browser checks pass; updated overview, cockpit and narrow layouts were inspected. See [source record](src/environments/au-herning/SOURCE.md) and [refresh evidence](validation/herning-refresh-browser.json).

## Visual design feedback to retain

The user requested inspiration from other procedural fly demos, explicitly without copying their code. All cockpit code and geometry are original; no external fly assets or runtime dependencies were added.

The user rejected the initial fly as visually poor: stacked round forms, stick legs, a large raised platform, and obstructive overhead rails. Preserve the subsequent direction: tapered banded abdomen, faceted red eyes without cartoon pupils, fine antennae/bristles, thin veined wings, tapered legs and an oval cockpit with dark footwell and integrated console. The user acknowledged the revision and requested this handoff; do not assume further aesthetic approval beyond that.

Inspect the [latest cockpit preview](validation/pilot-redesign-close.png) before changing it. The older `pilot-desktop.png` and `pilot-mobile.png` show the rejected first version and remain historical evidence.

`src/pilot.js` owns original geometry and two-link foreleg IK. `src/arena.js` mounts the cockpit and implements the third-person pilot camera and cockpit inset; `src/main.js` passes accepted neural commands and connection/hold flags. The left lever displays forward speed, the right displays yaw. Disconnection opens an amber clutch while neural intent may continue moving the levers. Hover hold also disengages it; odor mode centers the levers. These are illustrative display mappings with no control authority. The neural graph, sensory encoder and flight dynamics are unchanged.

## Verification and running locally

- Latest camera stage: third-person Pilot camera with cockpit inset, desktop/narrow screenshots in `validation/pilot-tps-*.png`, production build, 30 navigation browser checks and 15 environment browser checks pass. See [validation notes](VALIDATION.md) for the expanded navigation browser suite.

- Latest integration: 18 unit/full-graph tests pass, 26 navigation browser checks and 15 environment browser checks pass against production preview, and the production build passes with the existing chunk-size advisory. All 8 scientific asset hashes still verify. See [environment checks](validation/herning-environment-browser.json) and [flight preview](validation/herning-flight.png).
- Desktop, narrow and arena views were inspected. IK is checked at command extrema; browser checks cover pause, camera changes, disconnected intent and ablated neutral controls.
- Earlier cockpit evidence: [pilot-redesign-browser.json](validation/pilot-redesign-browser.json). Earlier standalone browser probes also checked visual hold and odor-mode parking; the full odor benchmark was not rerun for this visual revision.
- At handoff, production preview is listening at `http://127.0.0.1:4173/`; the development server is not running. Check the port before starting another server; the process may not survive a later restart. Use `npm run dev` if needed.
- Browser validation used installed Chrome with `CHROMIUM_PATH` set to its local executable; see [AGENTS.md](AGENTS.md) for portable commands. No new dependencies were installed.

## Open agenda and scientific limits

The user asked whether a smaller network could do the same task. No advantage or necessity of the full graph has been demonstrated. A smaller trained network and conventional reactive controller, given equivalent sensory inputs and output bounds, would be useful separately labeled comparisons on unseen layouts. This comparison is proposed, not implemented.

Other candidates, with detail in [RESEARCH.md](RESEARCH.md) and [ALTERNATIVES.md](ALTERNATIVES.md):

- Stronger odor controls: multiple independently shuffled graphs, sensory-vector and random-projection baselines, more odors and independently sampled evaluation trials.
- Spatial/temporal visual sensing and a readout that distinguishes approaching obstacles from harmless side posts; evaluate any tuning with new seeds and layouts.
- Broader navigation tests, including competing sources, overshoot and settling. Reliable source capture remains unsolved.

Retain the negative results: intact odor discrimination scored 36/36 versus 34/36 for one shuffled graph. Avoidance achieved zero overlaps but only 11/15 approaches (5/9 in direct-obstacle layouts); swapped vision also avoided overlaps but largely failed approaches. See [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md) and [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md).

## Resource-measurement caveat

An earlier chat response estimated simulation memory/CPU from unidentified active browser renderer processes. The renderer-to-FlySim association was not verified, the tab's active state was not confirmed, isolated browser attempts were blocked, and shared GPU counters reported invalid samples. Do not cite the reported 0.5–0.7 GB / 0.5–1.5% machine CPU or GPU percentages as a measured FlySim budget. Vite alone was positively identified at about 106 MiB working set with zero sampled CPU over five seconds. A reliable future benchmark needs verified tab/process attribution, confirmed running/paused states, and valid counters; no reproducible resource benchmark was added.
