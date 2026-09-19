# Validation results

## Leg removal and upstream window update — 2026-09-19

Removed four decorative landing struts and applied upstream `bb3e1b0..c9982d5` (opaque office windows and upper glazing). Verified previous source-blob hashes before applying the changes and refreshed provenance. All 14 environment browser checks pass; desktop/narrow screenshots were inspected. Production build and all eight scientific asset hashes pass. Neural/suction mechanics are unchanged. [Browser checks](validation/herning-c9982d5-browser.json), [drone](validation/drone-no-legs.png), [narrow layout](validation/herning-c9982d5-mobile.png).

## Suction delivery correction — 2026-09-19

The claw is replaced by a suction cup fitted to measured mesh points and normals. The cargo approach retains neural scent control; pickup, raised transport to the distant box, and placement use labeled programmed assistance. The box leg no longer depends on weak distant scent response. Transport retracts the cable to 0.045 m and holds 0.85 m altitude, with a cargo-origin clearance gate above the 0.275 m rim. Placement accounts for apple/block mesh bottoms and completion holds position.

All 28 unit/full-graph tests pass, including six integrated far-corner transport cases. The original four-heading navigation experiment reproduces its previous results. Full-graph seed-23 default-layout missions complete for apple (40.2 s), banana (41.8 s), and block (39.8 s); [retained measurements](validation/suction-mission.json). Those runs use analytic contact fixtures, while the browser measures actual mesh contacts. They are not a multi-seed neural pickup benchmark.

All 13 dedicated delivery browser checks pass: surface contact, raised carrying, assisted box transport, supported release, retraction, completion, browser errors, and narrow layout. All 36 existing navigation browser checks also pass ([results](validation/suction-navigation-browser.json)). The production build passes with the existing bundle-size advisory. [Delivery results](validation/suction-delivery-browser.json), [carrying](validation/suction-carrying.png), [placement](validation/suction-placement.png), [desktop](validation/suction-desktop.png), [narrow](validation/suction-mobile.png). A separate five-check browser run verifies banana and block mesh contact. [Apple contact](validation/suction-contact-apple.png), [banana contact](validation/suction-contact-banana.png), [block contact](validation/suction-contact-block.png), [contact checks](validation/suction-contact-browser.json). The original three-minute browser travel timeout expired while normal motion was still progressing under slow software rendering. The final repeat uses the open arena for motion and the atrium for completion views, with a longer wall-clock limit. A repeated check also caught and fixed a one-frame floor-height reset when refreshing the object editor after delivery.


## Assisted cargo delivery — 2026-09-19

The cargo stage adds 4 focused unit checks (22 total repository tests) and a 10-check end-to-end browser run. The browser run verifies the cargo-only cue, assistance takeover, grip/lift, box cue switch, placement, release, retraction, completion status, lack of uncaught errors, and 390 px layout. The existing 36 navigation browser checks and 14 environment checks also pass. All ran against the development server with installed Chrome; `npm run build` passed with the existing chunk-size advisory.

Retained evidence: [browser result](validation/delivery-browser.json), [carrying view](validation/delivery-carrying.png), [placement view](validation/delivery-placement.png), [desktop completion](validation/delivery-desktop.png), and [narrow completion](validation/delivery-mobile.png). The tested cargo and box were deliberately nearby; these checks validate orchestration and rendering rather than long-range neural navigation reliability.

## Persistent cockpit and banana asset (2026-09-18)

Building overview and its special camera state are removed. The scissored cockpit feed now renders in orbit, follow, and pilot views. Banana objects display the locally bundled `bananas_b` node from Alexander Shulha's CC0 Poly Haven model; object behavior and scent encoding are unchanged. The 2,475,492-byte GLB and its SHA-256 are recorded in [asset provenance](public/models/banana/SOURCE.md).

The production build, all 18 unit/full-graph tests, 36 navigation browser checks, and 14 environment browser checks pass. Checks cover the realistic asset load, persistent cockpit visibility in all three views, removed overview control, local-only runtime requests, environment switching, import/export, and narrow layout. Desktop and 390 px layouts were visually inspected. Evidence: [desktop](validation/cockpit-banana-desktop.png), [narrow](validation/cockpit-banana-mobile.png), [navigation checks](validation/cockpit-banana-browser.json), and [environment checks](validation/cockpit-banana-environment-browser.json).

## Simulation-first UI cleanup (2026-09-18)

The experiment tabs were removed and the flight viewport now receives about three quarters of the desktop workspace width. Scene editing, telemetry, reproducibility/files, and experimental vision remain available as collapsed disclosures; run controls and actionable notices remain visible. The stationary odor experiment is preserved at `?experiment=odor` and linked from the credits disclosure. The decisions and revisit criteria are recorded in [UI_DECISIONS.md](UI_DECISIONS.md).

The production build passes with the existing chunk-size advisory. All 18 unit/full-graph tests, 33 navigation browser checks, 15 environment checks, 22 vision checks, and 13 odor checks pass against production preview. Desktop and 390 px layouts were visually inspected. Evidence: [desktop](validation/ui-cleanup-desktop.png), [narrow](validation/ui-cleanup-mobile.png), [navigation checks](validation/ui-cleanup-browser.json), [environment checks](validation/ui-cleanup-environment-browser.json), [vision checks](validation/ui-cleanup-vision-browser.json), and [odor checks](validation/ui-cleanup-odor-browser.json).

## AU Herning upstream refresh (2026-09-18)

Updated the vendored environment from `b20891b` to `bb3e1b0`, including revised facade/floor geometry, pendant placement and the new procedural campus surroundings. Verified the previous original Git blob hashes and reproduced the existing local adaptations before replacement. The four current originals have SHA-256 records in [environment provenance](src/environments/au-herning/provenance.json). No neural, sensory, flight, camera or worker code changed.

Production build passes with the existing chunk-size advisory. The environment browser suite passes all 15 existing checks against production preview, including cameras/inset, switching without simulation changes, scene import/export, narrow layout, local-only requests and visible load-failure fallback. [Browser results](validation/herning-refresh-browser.json). The updated [overview](validation/herning-refresh-overview.png), [pilot](validation/herning-refresh-pilot.png) and [narrow layout](validation/herning-refresh-mobile.png) were visually inspected. The first run timed out opening the separate failed-import page while the successful WebGL scene was still active. The browser harness now closes that scene before the isolated failure check. Scientific benchmark results were not regenerated for this scenery refresh. The added trees increase rendered geometry; these checks do not establish a device performance budget.

## Third-person pilot camera and cockpit inset (2026-09-18)

Pilot camera now follows behind and above the drone, with the original cockpit angle in a live inset. Desktop and 390 px layouts were visually inspected; the narrow inset was moved up and reduced to keep the drone visible. Both camera passes use the same pose and command state. The inset renders in the existing WebGL context and reuses the main view's shadow map. This adds a second scene render while Pilot camera is active; no performance budget is claimed.

Production build passes with the existing chunk-size advisory. The navigation browser suite passes all 30 checks, including behind/above camera placement, inset visibility and narrow bounds, and immediate hiding on camera exit. The 15 environment checks also pass. An initial concurrent browser run timed out opening its delayed-initialization page; the navigation suite was rerun alone. Neural-model tests and scientific experiments were not rerun because this stage changes presentation only.

Evidence: [desktop](validation/pilot-tps-desktop.png), [narrow](validation/pilot-tps-mobile.png), [navigation checks](validation/pilot-tps-browser.json), [environment checks](validation/pilot-tps-environment-browser.json).

## AU Herning environment integration (2026-09-18)

The pinned procedural interior is display only. The original 18 unit/full-graph tests pass (scene validation now also covers the optional environment field). All 8 scientific asset hashes verify, and the production build passes with the existing chunk-size advisory. The neural engine, navigation scheduling, flight dynamics and sensory encoders are unchanged; navigation, odor and avoidance benchmark result files were not regenerated.

Against production preview, 26 existing navigation browser checks and 15 new environment checks pass. New checks cover indoor cameras, overview/ceiling controls, open-arena switching, unchanged paused pose/commands/stimulus/objects/generation, environment scene round-trip, narrow layout, local-only requests and visible failed building loading with a working open-arena fallback. [Environment results](validation/herning-environment-browser.json), [navigation results](validation/herning-navigation-browser.json).

Desktop and 390 px narrow layouts, flight framing, building overview and cockpit views were visually inspected. Retained evidence: [flight](validation/herning-flight.png), [overview](validation/herning-overview.png), [narrow](validation/herning-mobile.png), [pilot](validation/herning-pilot.png). Software WebGL checks are not a device performance benchmark. Architecture does not enter the controlled post-silhouette encoder or prevent penetration; these results establish presentation integration, not building-aware navigation.

## Cockpit pilot presentation (2026-09-16)

The subsequent visual revision replaces the raised platform and overhead rails with an oval cockpit shell, dark footwell and integrated console. The original fly artwork now uses a tapered banded abdomen, faceted eyes, feathered antennae, bristles, swept veined wing membranes and tapered legs with outward-bending foreleg IK. The 18 tests and 26 browser checks pass; production build passes with the existing size advisory. Close-up, arena and narrow views were visually reviewed, including correction of hull/footwell intersection. Latest preview: [revised cockpit](validation/pilot-redesign-close.png). Previous delivery screenshots below are retained as historical evidence.

The original procedural cockpit fly is a display of accepted speed/yaw commands. All 18 unit/full-graph tests pass, including constant-length foreleg IK at command extrema and independent connection/hold gating. The expanded navigation browser suite passes 26 checks, including pilot camera transitions, pause, disconnected intent, ablated neutral levers and narrow layout. Separate browser checks confirm visual hold disengages the clutch and odor mode parks the pilot. Production build passes with the existing chunk-size advisory. Desktop and narrow screenshots were visually inspected: [desktop](validation/pilot-desktop.png), [narrow](validation/pilot-mobile.png), [browser results](validation/pilot-browser.json). These checks validate presentation and software behavior, not biological limb control. The neural engine and flight dynamics are unchanged.

Validated locally on Windows with Node.js 24.12.0, Three.js 0.164.1, Vite 8.2.2, and Chromium through Playwright. These are independently executed software checks for this application, not upstream results or biological validation.

**Odor extension:** four additional unit/full-graph tests bring the suite to 11 passing tests. The new 13-check odor browser suite matches the offline 148-trial benchmark exactly. See [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md) for the new protocol, control results, and evidence. The table and approach pilot below record the original navigation validation.

**Visual extension:** 17 unit/full-graph tests pass; the 126-trial visual assay is recorded in [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md). Original navigation approach JSON is unchanged and all 8 currently pinned asset hashes verify. The avoidance benchmark has 0/15 overlaps and 11/15 approaches, versus 9/15 overlaps and 15/15 approaches with avoidance off. These include three empty-scene runs; detailed controls and failures are in VISION_EXPERIMENT.md. The historical table below remains the original navigation delivery.

## Automated checks

| Check | Result |
| --- | --- |
| Included upstream SHA-256 asset hashes | 6 / 6 verified |
| Unit and full-connectome tests (`npm test`) | 7 / 7 passed |
| Production build (`npm run build`) | Passed |
| Browser checks against production preview | 20 / 20 passed |
| Uncaught errors in main browser scenario | None |
| Desktop and mobile layout | Inspected at 1440 px and 390 px viewport widths; no horizontal mobile overflow |

The build emits Vite's advisory that the combined Three.js/application chunk is over 500 kB uncompressed (about 537 kB, 138 kB gzip). This is not a build failure. Neural and anatomical data are separate static assets. No performance guarantee for phones or different GPUs is inferred from the checks; browser testing used software WebGL on this host.

Tests exercise the complete supplied graph (139,255 neurons, 2,698,236 edges). Mirrored inputs reverse decoded yaw; removed scent eliminates drive after settling; synapse ablation leaves sensory spikes but no ALPN/descending response or commands. Seeded resets reproduce neural activity and decoder results exactly.

Pure-model checks cover scent geometry, distance/range/intensity changes, mixtures, saturation, disabled/removed sources, coordinate orientation, bounded drone motion, altitude hold, and disconnect deceleration. Session checks cover one outstanding batch, pause, and stale-generation rejection.

Browser checks cover actual neural-driven movement and anatomy updates; heatmap and camera toggles; pause; object creation, numeric position/intensity/range editing, muting and deletion; scene download/upload; anatomy slicing; disconnected and ablated motion; active reset; telemetry export; responsive layout; early settings changes during asset loading; and visible handling of a missing graph asset. Direct pointer dragging is implemented but was not separately asserted in the automated browser suite. No physical hardware or public deployment was exercised.

## Single-source approach pilot

Setup: seed 23, source at X=0.8 m / Z=−0.6 m, intensity 1, range 1.25 m, drone at the origin. Four starting headings, each run for 30 simulation seconds. Success means entering a horizontal radius of 0.25 m around the source at least once.

| Initial heading | Closest distance | First entry within 25 cm | Distance at 30 s |
| --- | ---: | ---: | ---: |
| 0° | 0.017 m | 4.0 s | 0.422 m |
| 90° | 0.028 m | 4.3 s | 0.380 m |
| 180° | 0.004 m | 7.3 s | 0.226 m |
| −90° | 0.026 m | 6.7 s | 0.367 m |

All four connected runs approached the source. All four zero-command disconnected controls stayed at their initial 1.0 m distance. The pilot's disconnected control integrates zero commands rather than rerunning neural computation; the separate browser check verifies that a disconnected neural model continues spiking while the drone stays still after reset.

**The drone does not settle reliably over the source.** It continues forward, overshoots, and circles. Only one source layout and one seed were tested in this pilot. These observations establish a useful demonstration baseline, not generalized navigation, training, or precise target capture. Multiple-source performance has not been benchmarked. No hidden target-following controller or terminal braking was added.

Raw results: [approaches.json](validation/approaches.json). Production browser results: [browser.json](validation/browser.json). Screenshots: [desktop](validation/desktop.png), [mobile](validation/mobile.png).

## Reproduce

```sh
npm ci
npm run verify-assets
npm test
npm run experiment
npm run build
npm run preview
```

In a second terminal, install Chromium if needed and run `npm run test:browser` with `FLY_FLIGHT_URL=http://127.0.0.1:4173/`. An optional `CHROMIUM_PATH` selects an installed executable. Commands to set environment variables depend on your shell; the script defaults to the development URL on port 5173 when no URL is supplied.

The automated browser script writes fresh evidence under `test-results/`; retained evidence under `validation/` records this delivery. Approach output under `validation/approaches.json` is regenerated by `npm run experiment`.
