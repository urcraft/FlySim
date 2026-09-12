# Environment vision and post assay

The original navigation baseline remains the default. Select **Environment · post silhouettes** in the Environment vision panel, or **Load one-post trial** to inspect a stationary drone looking toward one post. Add and drag **Post** objects; their scent toggle does not affect visibility. Release **Hold position for visual inspection** to run the original scent decoder with environment-driven visual input.

## Sensory scene and mapping

At each accepted simulation boundary, `src/vision-core.js` samples 48 × 12 equal-angular rays over a forward 180° horizontal × 90° vertical field from the drone's committed position, altitude and yaw. Rays intersect upright cylinders of radius 0.18 m and height 1.4 m; the arena renders the same cylinders. Hits are dark, misses light. Multiple posts form a union of silhouettes, with no double counting. Floor, fruit, blocks, drone, lighting, trail, UI and the observer's orbit/follow camera are excluded from this controlled sensory scene. This is geometric silhouette rendering, not RGB capture of the entire Three.js scene.

The mean darkness of each half-field drives its existing left/right visual sensory population uniformly (5,892 left, 5,458 right). Baseline in this mode is zero. The existing probabilistic event rule (0.6 × strength, amplitude 1.1) and all neural weights/dynamics remain unchanged. This is an engineered darkness-sensitive input, not a calibrated photoreceptor model or recovered retinotopic map. The half-field preview shows the samples actually used for stimulation. Swapped control exchanges hemisphere drives while displaying the original image; blank control delivers an all-white field. Constant mode preserves the original 0.2925 background drive.

Objects and pose reach only the sensory encoder. The worker receives scalar sensory drive, never post coordinates, distances, identities, or desired avoidance actions. Visual stimulation can also affect the existing scent/motor circuit through the graph; environment mode is an explicitly separate input condition, not a new claim about the original baseline.

## Downstream measurements

Before any trials, select cells receiving at least 80% of their total absolute incoming normalized weight as positive connections from one visual hemisphere. Exclude every directly stimulated visual, olfactory and mechanosensory cell. This selects **469 left and 40 right** cells. These are connectivity-defined measurement pools, not annotated LPLC2 populations or natural motor pathways. Report mean spikes per neuron per model tick, separately for each side; unequal pool sizes and different response gains remain limitations.

The full graph test confirms side-dependent downstream responses, deterministic resets, no response to blank input, no response in these pools to the tested odor-only drive, and zero downstream response after synapse ablation despite sensory spikes. These are software/model measurements, not biological validation.

## Stationary assay

Run `npm run experiment:vision`. It writes [validation/vision-assay.json](validation/vision-assay.json): 126 trials, comprising three seeds (1101–1103), two sides, seven stimuli, and intact/disabled/shuffled wiring. Each trial resets, runs 40 blank baseline ticks, then twelve batches of ten stimulus ticks. There is no odor drive, movement, fitted classifier, or training.

An expanding post moves from 2 m to 0.35 m at bearing ±0.35 radians; receding reverses distance. Translation crosses ±0.8 radians at 1 m. Static keeps the post at 1 m. Brightness-matched input redistributes each expanding frame's total drive equally across the two fields. Temporal shuffle uses the same expanding frames in a predetermined order. Blank has no visual drive. The JSON records all parameters, input traces and downstream firing fractions. One shuffled graph (seed 7401) is measured at the same predefined output cells; these cells were selected for intact visual connectivity, so attenuation after rewiring is not an unbiased test of connectome superiority.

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

Run `npm test`, `npm run experiment:vision`, `npm run experiment`, `npm run verify-assets`, and `npm run build`. With production preview running, `node scripts/vision-browser-check.mjs` checks the UI, worker, controls, stationary state, exports, post editing, and responsive layout. Use `CHROMIUM_PATH` and `FLY_FLIGHT_URL` as for the existing browser suites.

## Research context

Real fly visual pathways have spatial and temporal organization. The literature distinguishes visual looming responses and downstream spatial readouts: [Morimoto et al., Spatial readout of visual looming in the central brain of Drosophila](https://pmc.ncbi.nlm.nih.gov/articles/PMC7744102/). This implementation makes no claim to reproduce that circuit. Recovering a validated retinal mapping, separating expansion from brightness/translation, and measuring candidate annotated pathways remain research in [RESEARCH.md](RESEARCH.md).

Production browser verification passed 15 visual checks and all 20 existing navigation checks. Desktop (1440 px) and narrow (390 px) layouts were visually inspected. Retained evidence: [vision-browser.json](validation/vision-browser.json), [desktop](validation/vision-desktop.png), [narrow](validation/vision-mobile.png).
