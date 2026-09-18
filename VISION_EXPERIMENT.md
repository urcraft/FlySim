# Environment vision and post assay

The original navigation baseline remains the default. Select **Environment · post silhouettes** in the collapsed Experimental vision panel, or **Load one-post trial** to inspect a stationary drone looking toward one post. Add and drag **Post** objects; their scent toggle does not affect visibility. Release **Hold position for visual inspection** to run the original scent decoder with environment-driven visual input. Enable **Engineered neural avoidance** to add the downstream visual readout described below. The preset uses a source at (2.5, 0), intensity 1 and range 4 m, and a post at (1, 0); the centered encounter deliberately exposes the current controller's limitations.

## Sensory scene and mapping

At each accepted simulation boundary, `src/vision-core.js` samples 48 × 12 equal-angular rays over a forward 180° horizontal × 90° vertical field from the drone's committed position, altitude and yaw. Rays intersect upright cylinders of radius 0.18 m and height 1.4 m; the arena renders the same cylinders. Hits are dark, misses light. Multiple posts form a union of silhouettes, with no double counting. AU Herning architecture (including walls and building columns), floor, fruit, blocks, drone, lighting, trail, UI and the observer's orbit/follow camera are excluded from this controlled sensory scene. This is geometric silhouette rendering, not RGB capture of the entire Three.js scene.

The mean darkness of each half-field drives its existing left/right visual sensory population uniformly (5,892 left, 5,458 right). Baseline in this mode is zero. The existing probabilistic event rule (0.6 × strength, amplitude 1.1) and all neural weights/dynamics remain unchanged. This is an engineered darkness-sensitive input, not a calibrated photoreceptor model or recovered retinotopic map. The half-field preview shows the samples actually used for stimulation. Swapped control exchanges hemisphere drives while displaying the original image; blank control delivers an all-white field. Constant mode preserves the original 0.2925 background drive.

Objects and pose reach only the sensory encoder. The worker receives scalar sensory drive, never post coordinates, distances, identities, or desired avoidance actions. Visual stimulation can also affect the existing scent/motor circuit through the graph; environment mode is an explicitly separate input condition, not a new claim about the original baseline.

## Downstream measurements

Before any trials, select cells receiving at least 80% of their total absolute incoming normalized weight as positive connections from one visual hemisphere. Exclude every directly stimulated visual, olfactory and mechanosensory cell. This selects **469 left and 40 right** cells. These are connectivity-defined measurement pools, not annotated LPLC2 populations or natural motor pathways. Report mean spikes per neuron per model tick, separately for each side; unequal pool sizes and different response gains remain limitations.

The full graph test confirms side-dependent downstream responses, deterministic resets, no response to blank input, no response in these pools to the tested odor-only drive, and zero downstream response after synapse ablation despite sensory spikes. These are software/model measurements, not biological validation.

## Stationary assay

Run `npm run experiment:vision`. It writes [validation/vision-assay.json](validation/vision-assay.json): 126 trials, comprising three seeds (1101–1103), two sides, seven stimuli, and intact/disabled/shuffled wiring. Each trial resets, runs 40 blank baseline ticks, then twelve batches of ten stimulus ticks. There is no odor drive, movement, fitted classifier, or training.

An expanding post moves from 2 m to 0.35 m at bearing ±0.35 radians; receding reverses distance. Translation crosses ±0.8 radians at 1 m. Static keeps the post at 1 m. Brightness-matched input redistributes each expanding frame's mean retinal darkness equally across the two fields. This preserves the sum of hemisphere scalar drives, not an exactly matched count of expected input events across unequal sensory populations. Temporal shuffle uses the same expanding frames in a predetermined order. Blank has no visual drive. The JSON records all parameters, input traces and downstream firing fractions. One shuffled graph (seed 7401) is measured at the same predefined output cells; these cells were selected for intact visual connectivity, so attenuation after rewiring is not an unbiased test of connectome superiority.

| Intact input | Mean firing fraction, first 30 stimulus ticks | Last 30 ticks |
| --- | ---: | ---: |
| Expanding | 0.02383 | 0.12119 |
| Receding | 0.12354 | 0.02895 |
| Translating | 0.07306 | 0.07539 |
| Static | 0.06188 | 0.06499 |
| Brightness-matched | 0.02223 | 0.15685 |
| Temporally shuffled | 0.05821 | 0.07149 |
| Blank | 0 | 0 |

The table averages the two hemisphere firing fractions and six side/seed trials. Every disabled condition is zero. Shuffled expanding input still produces activity (0.000158 early, 0.001981 late). The brightness-matched response is strong: **the assay establishes darkness-dependent transmission, not selective detection of looming**. No statistical or biological advantage is claimed. Three seeds and one null graph are a small engineering pilot.

## State, export and limits

Changing visual controls resets neural, decoder and drone state while retaining objects. Hold position accepts neural batches and advances model/simulation time but conventionally zeros flight commands. Pause stops advancement; changing the observer camera does not alter the input. Odor mode hides this panel and runs its independent stationary worker with no visual drive. Scene JSON version 1 has an optional validated `vision` object and accepts a `post` kind; old files load with constant vision. Older app versions will reject scenes containing posts.

Telemetry includes the exact scalar input, visual settings, downstream responses, the pose used for sensory sampling, the resulting pose, source-edit events, and post clearance. Clearance is an evaluation-only horizontal swept-segment distance minus post radius and a separately specified 0.12 m drone test radius; the illustrated drone is enlarged and is not a collision mesh. Overlap is recorded but no collision response, boundary force, or hidden steering is applied. At the current 0.1 s step, a straight segment approximates the short curved flight path.

Run `npm test`, `npm run experiment:vision`, `npm run experiment:avoidance`, `npm run experiment`, `npm run verify-assets`, and `npm run build`. With production preview running, `npm run test:vision-browser` checks the UI, worker, controls, stationary state, exports, post editing, and responsive layout. Use `CHROMIUM_PATH` and `FLY_FLIGHT_URL` as for the existing browser suites.

## Research context

Real fly visual pathways have spatial and temporal organization. The literature distinguishes visual looming responses and downstream spatial readouts: [Morimoto et al., Spatial readout of visual looming in the central brain of Drosophila](https://pmc.ncbi.nlm.nih.gov/articles/PMC7744102/). This implementation makes no claim to reproduce that circuit. Recovering a validated retinal mapping, separating expansion from brightness/translation, and measuring candidate annotated pathways remain research in [RESEARCH.md](RESEARCH.md).

Production browser verification passed 15 visual checks and all 20 existing navigation checks. Desktop (1440 px) and narrow (390 px) layouts were visually inspected. Retained evidence: [vision-browser.json](validation/vision-browser.json), [desktop](validation/vision-desktop.png), [narrow](validation/vision-mobile.png).

## Engineered avoidance

`src/avoidance.js` takes only the original scent decoder's command and downstream left/right visual firing fractions. It has no object, image, pose, distance, target bearing or odor-label input. It does not train synapses or a readout. Its explicitly chosen constants are recorded with the experiment:

- Smooth both visual fractions with EMA coefficient 0.3. Activation is `clip((left + right − 0.02) / 0.14, 0, 1)`; this is an engineering activation scale, not a collision probability.
- Turn away from the stronger response. At activation ≥0.25, retain the chosen turn side until activation drops below 0.1. A relative difference of at most 0.1 is treated as approximate symmetry and chooses right. Pool asymmetry is not calibrated away.
- Multiply scent forward speed by `(1 − activation)`, and blend scent yaw with the avoidance turn, bounded to ±0.7 rad/s. High visual activity can stop forward movement while turning continues. Off passes through the original scent command exactly.
- Reset clears the visual filters and retained turn. Brain disconnect zeros the combined command; synapse ablation removes visual downstream activity and the original motor signal. No physical collision prevention is added.

This is brightness-driven reactive steering, not demonstrated biological collision avoidance or learned flight. The two half-fields discard the spatial and temporal detail needed to distinguish threatening expansion from many harmless silhouettes. A visible post beside the route can cause unnecessary braking and turning.

## Avoidance evaluation and retained failures

`npm run experiment:avoidance` records [validation/avoidance-experiment.json](validation/avoidance-experiment.json). The fixed decoder is evaluated with seeds **1201–1203**, separate from development seeds 23/31 and visual-assay seeds. Each run lasts 30 simulation seconds. The source is at (2.5, 0), intensity 1, range 4 m. Five layouts place a post at (1, 0), (1, −0.2), (1, +0.2), (1, +1.2), or omit it. Each of six conditions gets 15 runs. Approach means entering a 0.25 m source radius; overlap is scored independently throughout the full run.

| Condition | Runs with post overlap | Source approaches |
| --- | ---: | ---: |
| Neural avoidance | 0/15 | 11/15 |
| Avoidance off, same environment input | 9/15 | 15/15 |
| Blank vision, avoidance enabled | 9/15 | 15/15 |
| Swapped vision, avoidance enabled | 0/15 | 3/15 |
| Synapses disabled | 0/15 | 0/15 |
| Brain disconnected | 0/15 | 0/15 |

Three of the 15 runs per condition have no post. Restricting to the nine center/left/right obstacle runs, avoidance has **0/9 overlaps and 5/9 approaches**, versus **9/9 overlaps and 9/9 approaches** with avoidance off. Every centered avoidance trial misses the source; one left-offset trial also misses (minimum source distance 0.334 m). The controller turns excessively and can wander or stall. Do not report zero overlaps as a solved navigation task: swapped inputs also prevent contact here, while only the three empty scenes achieve approaches. Disconnected and disabled controls remain stationary.

The clear-side post causes unnecessary activation for 64–77% of the run with avoidance, delaying approaches to 13.1–13.6 s versus 10.2–11.0 s with avoidance off. Empty-scene avoidance and off trajectories are identical; visual activation is zero. The retained JSON includes clearance, approach time, overlap time, source distance, travelled distance, turn effort, activation fraction, and trajectory samples. In disconnected runs activation fraction describes the internal decoder, whose commands are not applied.

An earlier weak-scent development pilot (source range 1.25 m) produced 0/10 approaches with avoidance and 1/10 with it off; both empty-scene controls stalled. It is preserved in [research/avoidance-low-scent-pilot.json](research/avoidance-low-scent-pilot.json) and can be reproduced with `node scripts/avoidance-experiment.mjs --low-scent-pilot`. The stronger-scent development pilot is in [research/avoidance-development-pilot.json](research/avoidance-development-pilot.json), reproducible with `node scripts/avoidance-experiment.mjs --pilot`. Increasing scene scent range supplied a usable movement baseline; neural dynamics and decoder constants were not changed between those pilots or tuned against evaluation seeds.

These are small deterministic simulation benchmarks, not broad success rates, statistical significance tests, or biological validation. General layouts, near-start obstacles, multiple posts, moving obstacles, and retinotopic/looming circuits remain unvalidated. Any future tuning needs new evaluation seeds and layouts; preserve these failures.

Final avoidance verification: 17 unit/full-graph tests, 24 visual/avoidance browser checks, and all 20 original navigation browser checks pass. Production build passes (the existing chunk-size advisory remains). The browser neural response matches offline replay exactly; commands and motion agree within 1e-12, allowing browser/Node floating-point rounding. Desktop and narrow layouts were inspected. Evidence: [avoidance-browser.json](validation/avoidance-browser.json), [replay](validation/avoidance-replay.json), [desktop](validation/avoidance-desktop.png), [narrow](validation/avoidance-mobile.png).
