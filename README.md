# Fly by Neuron

[Launch the simulator](https://urcraft.github.io/fly-by-neuron/)

A browser-only scent-navigation experiment: a FlyWire-derived connectome supplies the forward-speed and turning commands for a hovering drone in Three.js. A conventional controller holds altitude. Neural weights are fixed; this app does not train a fly to fly a drone.

**Assisted cargo delivery.** Select a banana, apple, or block and start a mission. The fixed neural model follows an artificial scent cue to the cargo, a visibly labeled conventional controller attaches a suction cup, raises the load above the glass rim, transports it to the box, and lowers it onto the base. Cargo swing is simplified and does not affect the drone. See [DELIVERY_EXPERIMENT.md](DELIVERY_EXPERIMENT.md) for the protocol, authority boundaries, failure behavior, and verification.

**Stationary odor discrimination.** Open **How it works & credits → Open stationary odor experiment** (`?experiment=odor`) to present measured ethyl acetate / ethyl butyrate profiles, inspect downstream activity, and run a 148-trial benchmark with intact, disabled, and shuffled synapses. The drone stays in hover hold. See [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md) for protocol, data provenance, and results—including the strong shuffled-control performance.

**Environment vision:** add dark posts and choose environment input to drive the neural visual populations from the drone’s view. A stationary inspection mode, blank/swapped controls, a 126-trial response assay, and optional engineered neural avoidance are available. The initial avoidance benchmark had no post overlaps but missed 4 of 15 source approaches; general obstacle navigation is not solved. This coarse two-field input does not establish biological looming detection. See [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md).

**AU Herning interior:** the flight lab now opens inside the supplied atrium reconstruction. Use **Environment** to return to the open arena and **Ceiling** to reveal the interior. Follow and pilot cameras, object editing, scent field and reset work in both environments. Architecture is scenery: walls do not enter the neural sensory model, block scent or cause collisions. The existing 6 × 6 m source area and flight dynamics are retained. [Integration and source provenance](src/environments/au-herning/SOURCE.md).

## Run locally

Requires Node.js 22.12+ and a modern browser with WebGL, Web Workers, and gzip DecompressionStream support. Node 24.12 was used for validation. All neural assets are bundled; npm installs the development dependencies. No Python, GPU account, external API, robot simulator, or backend is required.

```sh
npm ci
npm run verify-assets
npm run dev
```

Open the local address printed by Vite (normally http://127.0.0.1:5173). Opening index.html directly from the filesystem will not work. Production:

```sh
npm run build
npm run preview
```

The browser loads roughly 17 MB of model, anatomy, and application assets before transport compression. Computation and rendering run locally. Slow devices run simulation time slower than wall time. The app makes no external runtime requests, uses no CDN, and has no analytics.

## Use the lab

Flight gets most of the workspace. Expand **Scene objects**, **Signals & motion**, **Reproducibility & files**, or **Experimental vision** below it when needed. Pause, Reset and brain connection remain visible. The odor page starts a fresh session; save a scene before leaving to preserve its configuration. See [UI_DECISIONS.md](UI_DECISIONS.md) for the control review and revisit criteria.

For the current development checkpoint and open agenda, see [HANDOFF.md](HANDOFF.md).

- **Cockpit live** remains visible in orbit, follow, and pilot views. Pilot camera follows the drone from behind and above in third person. The inset becomes smaller and moves up on narrow screens. Both views share the same accepted drone pose and command state. The original procedural fly sits in an open cockpit. Its front legs follow speed and steering levers with two-link inverse kinematics; folded wings and four bracing legs complete the illustration. Lever positions display the accepted neural command before connection/hold gating. The amber, separated clutch indicates disconnected or hover-hold controls; odor mode parks the levers. This is an enlarged visual explanation, not simulated limb control or biomechanics. Camera and pilot animation do not feed back into neural inputs or drone dynamics.

- The drone starts hovering at 0.65 m with one banana scent source and one unscented block. Neural simulation starts after both brain and anatomy are ready.
- Add a banana, apple, block, or dark visual post. Select an object in the scene or list; drag it on the floor or edit X/Z. Orbit the view by dragging empty space, zoom with the wheel, or switch to the follow camera.
- Banana objects use Alexander Shulha's locally bundled CC0 model from Poly Haven; its appearance does not alter the shared artificial scent identity. See [asset provenance](public/models/banana/SOURCE.md).
- Each object has independently adjustable intensity (0–2), exponential decay range (0.25–4 m), and an emission toggle. Up to 50 sources are supported. The source appearance does not select a distinct odor identity.
- Enable Scent field to view the combined, direction-independent concentration on the floor. Antennal input also depends on heading, so the heatmap is not the final neural stimulus.
- Pause waits for any already-running neural batch to complete, then freezes simulation at the next 0.1-second boundary. Resume continues that state. Background tabs pause and require an explicit resume.
- Reset reapplies the entered uint32 seed and clears the drone, neural state, trail, and current run telemetry. Objects, connection status, and ablation setting stay as configured. Changing the seed takes effect on Reset.
- Disconnect zeros commands while the neural model continues. The drone decelerates through the same dynamics; its altitude remains held. Disable synaptic transmission also resets the run: sensory cells still fire, but downstream signals should vanish.
- Drag the brain to orbit, use its slice slider, or reset its view. Brightness represents spikes accumulated over the most recent ten neural ticks. Active count is unique cells firing within that update.
- Save/load scene round-trips object settings and seed. Loading resets the current run, preserving the current connected/ablation setting. Telemetry export includes source-edit events, neural inputs and outputs, commands, and actual drone state.
- Cargo delivery temporarily replaces ordinary scent input with one mission cue. The status distinguishes brain navigation from assisted pickup/transport/placement; Cancel restores ordinary sensing without changing source settings.

## Architecture

```text
Object positions, intensity, range
              ↓
Left/right artificial scent encoder
              ↓
Full supplied connectome in a Web Worker
              ↓
ALPN left/right + descending activity → filtered decoder
              ↓
Forward speed + yaw rate → damped drone dynamics
              ↓
New pose → next sensory update
```

In neural navigation, the sensory encoder is the only part of the control pipeline that receives object coordinates. The separately labeled delivery assistance uses coordinates for pickup, transport, and placement. The neural decoder and drone dynamics do not receive targets, waypoints, a source bearing, or object identities. Source distances are calculated separately for display and evaluation.

### Neural model

Adapted from Microfly source revision `abbd56a178678c63b6380ad61985392e83fd4182`. The pinned FlyBrain binary retains 139,255 neurons and 2,698,236 directed weighted edges, reportedly derived from FlyWire FAFB v783. This is the supplied aggregated graph, not a claim to reproduce all original synapses.

Microfly's neural dynamics are retained: membrane decay 0.94 per tick, refractory counter 3, threshold 1, incoming absolute weights normalized to total gain 3, and probabilistic external sensory input with amplitude 1.1 and probability 0.6 × stimulus. An optional per-neuron olfactory drive was added for the discrimination experiment; the original broad-input navigation path is retained. All cells are evaluated each tick. There is no synaptic plasticity or learning.

The app requests ten neural ticks for every 0.1 seconds of simulation time. A single worker batch is outstanding at most. Each accepted response advances drone dynamics through six substeps. Rendering interpolates between committed poses. Generation IDs invalidate responses from runs that have been reset. Neural ticks are toy model steps, not calibrated biological milliseconds.

For each enabled source, concentration is `0.95 × intensity × exp(-distance/range)`. Microfly's heading gain and left/right bearing split are applied per source; contributions are summed and each sensory input is clamped to [0,1]. Default navigation retains Microfly's constant visual background. Optional environment vision replaces it with coarse post-silhouette drive (see VISION_EXPERIMENT.md). Mechanosensory input is zero in the open arena.

ALPN left/right firing contrast controls turning. Descending firing supplies forward drive, gated by downstream olfactory activity. The unchanged neural decoder uses EMA coefficient 0.3, maximum forward speed 0.24 m/s, and maximum yaw rate 0.7 rad/s.

### Drone and world

Drone yaw-rate and horizontal-velocity responses use exponential damping with time constants 0.25 s and 0.35 s. Ordinary navigation holds altitude at 0.65 m; delivery assistance raises it to 0.85 m for rim clearance. Positive yaw turns from +X toward −Z; all flight distances use the horizontal X/Z plane. Banking, propeller motion, and the enlarged drone model are illustrations. This is not a rigid-body or rotor-thrust simulator.

The 6 × 6 m floor is a visual reference and source-placement area, not an invisible wall. A drone may fly outside it. Objects emit scent but do not collide with the drone. Outside an explicitly started delivery mission, sources remain present after an approach; there is no automatic capture, terminal braking, collection, reward, or hidden homing. Optional engineered avoidance can slow and turn from downstream visual activity, without physical collision enforcement. Multiple sources can produce competing signals and ambiguous steering. The drone can circle or overshoot.

### Files and interfaces

- `src/model.js`: pure scent encoder, flight dynamics, scene validation.
- `src/brain-core.js`: upstream neural dynamics and decoder, with optional per-neuron olfactory input; `src/brain-worker.js`: navigation orchestration.
- `src/session.js`: simulation state, single outstanding batch, generation handling, samples, and events.
- `src/arena.js`, `src/brain-view.js`, `src/main.js`: scene, anatomy, and UI.
- `src/environment.js`, `src/environments/au-herning/`: presentation-only interior adapter and pinned architectural source.

Scene format version 1 contains `seed` and `objects`, plus optional validated `vision` settings (mode, avoidance, hold), `delivery.box` coordinates, and `environment` (`herning` or `open`); every object contains `id`, `kind`, `name`, `x`, `z`, `intensity`, `range`, and `enabled`. New scene exports include the environment and box position; older files use the default corner box. Camera/ceiling preferences are view settings and are not serialized. Imports validate bounded numeric values and unique IDs and reject unknown versions. Exported telemetry retains the most recent 36,000 samples (one hour of simulation time); delivery samples include the active controller and mission state. Events are retained for the current reset session. No data is automatically uploaded or saved. `window.flyFlight.state()` exposes a read-only diagnostic snapshot.

## Validation

```sh
npm test
npm run verify-assets
npm run experiment
npm run build
npm run test:delivery-browser
```

Browser checks require a running Vite development or production-preview server and a Chromium installation:

```sh
npx playwright install chromium
npm run test:browser
npm run test:environment-browser
```

Set `FLY_FLIGHT_URL` to test a different address (for example production preview at http://127.0.0.1:4173). Set `CHROMIUM_PATH` to a specific Chromium executable if needed. Screenshots, downloaded scene/telemetry, and check results go to `test-results/`. Approach results go to `validation/approaches.json`. See [VALIDATION.md](VALIDATION.md) for measured results and their limits.

## Provenance and limitations

Original application code is Apache-2.0, matching Microfly. The separately sourced AU Herning code has no explicit upstream license at the pinned revision and is not relicensed here; see its [source record](src/environments/au-herning/SOURCE.md). The adapted files include the extended neural input interface and lightly adapted anatomical viewer. The workers, encoders, drone, session scheduling, UI, and tests are adapted or newly authored here. DoOR-derived odor profiles retain their separate CC BY-SA 4.0 license. Source licenses and attribution are preserved in LICENSE, NOTICE, and licenses/.

- Microfly: https://huggingface.co/spaces/lvwerra/microfly/tree/abbd56a178678c63b6380ad61985392e83fd4182
- FlyBrain (MIT): https://github.com/snedea/flybrain/tree/9191824d17871b7851645782d53d23f213ddb938
- FlyWire publication: https://doi.org/10.1038/s41586-024-07558-y
- Anatomical tissue mesh (GPL-3.0): https://github.com/navis-org/navis-flybrains/tree/273333c8d8bf5adeebebd274e554621462e388bd

`provenance.json` lists included data hashes and source revisions. `upstream-provenance.json` preserves Microfly's original record, including robot assets that are not shipped here. The unchanged tissue PLY is distributed with its separate GPL-3.0 license and tissue-source.md; it is not relicensed under Apache. Original datasets retain their terms.

The graph's transmitter signs, normalization, cell dynamics, sensory encoding, and output mapping are strong simplifications. In particular, upstream treatment of glutamate and modulatory transmitter classes is not a validated account of their action. Anatomical coordinates are one representative point per neuron, not reconstructed arbors or verified soma locations. Successful software tests do not validate the model biologically, establish consciousness, or demonstrate learning.

See [ALTERNATIVES.md](ALTERNATIVES.md) for the directions deliberately deferred, [RESEARCH.md](RESEARCH.md) for literature, repository audits, and unimplemented experiments, and [AGENTS.md](AGENTS.md) for contributor guidance.
