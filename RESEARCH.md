# Research notebook: fly connectomes, odors, vision, and control

Consolidated 12 September 2026 from the research and source audits for this project. This is a focused engineering/literature review, not a systematic review. It preserves findings that did not become code, including unsuccessful probes and speculative explanations of demonstrations.

Evidence labels matter: **literature** describes experiments on real animals; **source audit** describes inspected software; **measured here** describes our simulation runs; **proposal** and **speculation** are not established results. Results reported by another repository's authors were not independently reproduced here. Repository findings refer to the pinned revisions below, not a promise about later versions.

## Current status: what has and has not been built

| Direction | Status and outstanding research |
| --- | --- |
| Artificial scent navigation | Implemented with a full supplied graph, broad left/right input, and fixed decoder. Four headings approached one source in a one-seed pilot; reliable settling and general navigation remain unestablished. See [VALIDATION.md](VALIDATION.md). |
| Distinct odor input and downstream discrimination | Implemented as a stationary two-odor experiment with 34 measured responding channels. See [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md). This does not give scene objects distinct odors or preferences. |
| Odor mixtures | Linear mixtures are implemented as unscored probes. Real mixture interactions, component separation, and mixture-driven behavior remain unvalidated. |
| Spontaneous sensory activity and inhibition | Odor trials include a normalized baseline and can reduce input below it. Calibrated spontaneous firing, receptor kinetics, and odor-evoked inhibition are not implemented. Navigation still uses the original broad positive drive. |
| Odor-specific approach/avoidance | Not implemented. The original movement readout suppresses the restricted-population responses tested below. |
| Environment-driven vision and collision avoidance | Coarse two-field post-silhouette sensing and a stationary response assay are implemented; see [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md). An optional engineered avoidance readout is implemented; it avoids overlap in the first pilot but misses approaches. Validated retinotopy, looming selectivity, and biological avoidance remain unestablished. |
| Plumes, wind, hunger, learning, physical flight | Not implemented. These need new mechanisms and independent validation, rather than renamed UI settings. |

[README.md](README.md) describes the running app; [ALTERNATIVES.md](ALTERNATIVES.md) records design tradeoffs. This notebook supplies the underlying research and candidate experiments.

## Olfaction: literature and implications

### There is no simple number of simultaneous scents

Odor identity is represented by activity patterns across responding units, with overlapping tuning. DoOR 2.0 assembled responses to 693 odorants across 78 responding units, with incomplete coverage and heterogeneous measurements. Neither quantity is a maximum number of smells a fly can perceive at once. Molecular components, discriminable odor identities, and independently localized sources are different questions. [Münch & Galizia, 2016](https://www.nature.com/articles/srep21841).

Our navigation mode supports up to 50 emitting objects, but they all feed one artificial scent channel. The stationary mode presents ethyl acetate, ethyl butyrate, or their assumed linear mixture. The 53 annotated ORN types recovered in our audit and the 34 shared channels selected for the two-odor experiment are population counts, not perceptual-capacity estimates.

### Findings not yet reproduced by this model

| Finding from animal experiments | Implication and possible test |
| --- | --- |
| Vinegar attraction depends on specific glomeruli, including DM1 and VA2; recruitment of DM5 at higher concentration reduces attraction. | Uniformly scaling all inputs misses concentration-dependent recruitment and valence. Measure concentration-response profiles and selective pathway ablations before connecting them to movement. [Semmelhack & Wang, 2009](https://www.nature.com/articles/nature07983). |
| Geosmin activates the Or56a/DA2 pathway and suppresses food-related attraction. | Candidate aversion benchmark: attractive odor alone, geosmin alone, and mixtures. DA2 activation in our model cannot be assumed to produce natural avoidance. [Stensmyr et al., 2012](https://pubmed.ncbi.nlm.nih.gov/23217715/). |
| Opposing-valence mixtures involve selective inhibitory interactions in the antennal lobe; mixture ratio changes behavior. | Compare measured mixture responses with the current linear-input baseline. Separate receptor-level interactions from synaptic inhibition and readout choices. [Mohamed et al., 2019](https://www.nature.com/articles/s41467-019-09069-1). |
| Odors can inhibit baseline sensory activity, with behavioral consequences. | The current normalized spontaneous-response input is only a first approximation. Test excitation and suppression relative to baseline with validated dynamics and temporal response curves. [Cao et al., 2017](https://doi.org/10.1038/s41467-017-01185-0). |
| Walking flies use temporal relationships between the antennae to detect odor motion in complex plumes. | Replace the analytic bearing split with two spatial sensors sampling a time-varying field; test time reversal, antenna swapping, and temporal shuffling. Walking results do not directly validate drone flight. [Kadakia et al., 2022](https://pubmed.ncbi.nlm.nih.gov/36352224/). |
| Walking plume navigation includes stochastic decisions driven by odor encounter history. | Measure encounter timing, loss-of-odor search, and trajectories in intermittent fields rather than only distance in a smooth gradient. [2020 plume-navigation study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7609052/). |
| Hunger changes food-search sensory processing through insulin/sNPF-related modulation, including the Or42b/DM1 pathway. | A hunger model needs an explicit sensory or circuit mechanism and comparisons with fed/starved assays. A speed multiplier alone would be an engineered behavioral setting. [Root et al., 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3073827/). |
| Pairing an odor with particular dopamine-neuron activation induces odor-specific mushroom-body synaptic depression. | Add an explicit plasticity rule only with paired/unpaired, frozen-weight, and held-out evaluation controls. Readout training is a separate intervention. [Hige et al., 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4674068/). |
| Most individually activated ORN classes did not produce strong attraction or avoidance in the tested optogenetic assay; roughly one fifth did. | Avoid assigning a universal valence to every receptor channel. Population interactions, state, and assay context matter. [Tumkaya et al., 2022](https://elifesciences.org/articles/71238). |

The model's signed graph is not itself a validated account of inhibitory or neuromodulatory physiology. Transmitter-to-sign choices, uniform cell dynamics, incoming-weight normalization, and engineered sensory drive can alter the behaviors these papers measured.

## Historical feasibility audit: addressable odor populations

**Measured here, before the stationary experiment was implemented.** The original FlyBrain neuron-order table at `9191824d17871b7851645782d53d23f213ddb938` was joined by string-valued root ID to [FlyWire annotations at `8587524c1748ce5ef2080822a2fc890fc03bf597`](https://github.com/flyconnectome/flywire_annotations/tree/8587524c1748ce5ef2080822a2fc890fc03bf597).

- Graph: 139,255 neurons; annotation table: 139,248 rows; matched annotation rows: 139,241.
- Current broad olfactory inputs: 2,251 cells, of which 2,247 had an ORN-prefixed type label.
- These represented 53 ORN types, all represented on both sides; four sensory cells remained unassigned by this criterion.

| Group | Left cells | Right cells |
| --- | ---: | ---: |
| ORN_DM1 | 35 | 33 |
| ORN_VA2 | 34 | 33 |
| ORN_DA2 | 16 | 22 |
| ORN_DM5 | 21 | 21 |

An offline probe used the full graph, original dynamics/decoder, seed 23, and the navigation mode's constant visual background. Synthetic olfactory strengths were left 0.3/right 0.1, then reversed. Each condition ran 400 ticks and averaged commands over the last 100. Only the selected group's sensory cells received odor drive; cell counts and gains were not equalized.

| Stimulated population | Forward, stronger left | Turn, stronger left | Forward, stronger right | Turn, stronger right |
| --- | ---: | ---: | ---: | ---: |
| Broad olfactory input | 0.215 m/s | +0.536 rad/s | 0.219 m/s | −0.473 rad/s |
| DM1 only | 0 | 0 | 0 | 0 |
| VA2 only | 0 | 0 | 0 | 0 |
| DA2 only | 0 | 0 | 0 | 0 |
| DM5 only | 0 | 0 | 0 | 0 |

Restricted stimulation produced nonzero ALPN activity, approximately 0.00050–0.00216 combined mean firing fraction, compared with approximately 0.070 for broad stimulation. The movement decoder's 0.008 gate suppressed commands. This is evidence of a mismatch between a population-average decoder and restricted inputs, not evidence that the pathways are absent or that lowering the threshold would yield natural behavior. Background visual stimulation also prevents attributing every descending spike to odor.

The original raw output is preserved unchanged in [research/odor-population-audit.json](research/odor-population-audit.json). It is an exploratory one-seed archive, not a current regression test. The historical scratch reproducer was not migrated because it depended on external downloaded tables and the former app path. The current portable data-preparation and odor benchmark scripts reproduce the implemented experiment, not this historical probe.

This result motivated per-neuron stimulation and individual downstream measurements, now implemented in the stationary experiment. The original navigation decoder remains unchanged; odor-specific flight is still open research.

## Odor-discrimination follow-ups

The implemented protocol uses DoOR revision `db323a496577c4b4a72b5c2fcd1859e07521ffb5`, canonical responding-unit/glomerulus mappings, and a shared complete-case panel of 34 channels. Missing values are excluded consistently, not interpreted as biological zero. In particular, DA2 uses the canonical ab4B responding unit rather than isolated Or33a measurements; DM2 uses canonical Or22a rather than treating coexpressing Or22b as a separate population. Full preprocessing provenance is in [public/odor/profiles.json](public/odor/profiles.json).

The downstream external classifier reads pulse/washout activity of 685 ALPNs, excluding directly stimulated sensory cells. Intact connectivity scored 36/36 held-out A/B trials; synapses disabled scored 18/36 through deterministic ties; one shuffled graph scored 34/36. These results and the 148-trial protocol are recorded in [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md) and [validation/odor-benchmark.json](validation/odor-benchmark.json).

**What remains untested:**

1. **Connectome specificity.** Evaluate an ensemble of independently shuffled graphs, more trial seeds, and uncertainty across graphs. One shuffled graph already performs strongly; the small observed difference is not a demonstrated advantage of biological wiring.
2. **Information inherited from the input.** Compare a sensory-vector classifier and simple random projections with the downstream classifier. Normalize or match total drive while retaining odor patterns; include label-permutation controls. These are additional controls, not descriptions of the current benchmark.
3. **Concentration generalization.** Use more measured concentrations and independently sampled trials. Current 0.5×/1×/1.5× conditions reuse the same six evaluation seeds; those conditions are correlated. Scaling normalized consensus responses is not a measured concentration-response curve.
4. **Identity breadth.** Add adequately covered odors, deliberately similar profiles, and a predefined held-out evaluation set. A two-class result does not estimate odor capacity. Keep missingness and mapping exclusions explicit.
5. **Mixture physiology.** Compare measured mixtures with linear combinations, test suppression and ratio dependence, and keep air and mixture probes separate from single-odor accuracy. Component decoding requires its own labels and evaluation.
6. **Readout interpretation.** Examine baseline-subtracted responses, temporally resolved features, annotated projection-neuron populations, and selective silencing. Predefine feature choices before evaluating held-out trials.
7. **Behavior.** Only after stable response assays, compare a labeled engineered readout with candidate annotated downstream circuits. Test attraction/repulsion and approach/retreat reversals without feeding desired actions or source coordinates around the brain.

An external classifier's ability to label activity establishes distinguishable downstream signals under this protocol. It does not establish subjective smell, natural preference, learning in the brain, or the ability to separate spatial odor sources.

## Vision, navigation, and collision avoidance

### What real flies use

Vision is central to flight, including self-motion feedback, landing, and obstacle responses. Scent does not replace those functions. Studies distinguish landing and collision-avoidance responses and identify specific visual pathways involved in evasive flight. [Van Breugel & Dickinson, visual control of landing and obstacle avoidance](https://authors.library.caltech.edu/records/ve6y5-s8h29), [separate landing/avoidance pathways](https://authors.library.caltech.edu/records/xemby-zj572).

Looming is the expanding retinal image of an approaching object. A study of evasive flight turns found effects of silencing LPLC2 neurons, with different results for LC4 in that assay. Circuit involvement is behavior-dependent: looming-triggered escape, flight turning, and landing should not be conflated. [A visuomotor circuit for evasive flight turns in Drosophila](https://www.sciencedirect.com/science/article/pii/S0960982222019145), [looming size and velocity encoding](https://www.sciencedirect.com/science/article/pii/S0960982219301381).

Flying odor tracking combines olfactory and visual sensorimotor reflexes, including responses after encountering and losing a plume. This motivates wind, visual feedback, and odor history in future navigation assays. It does not validate our current radial concentration field or heading-based split. [Van Breugel & Dickinson, 2014](https://pubmed.ncbi.nlm.nih.gov/24440395/).

### Original baseline and current visual extension

Navigation gives the annotated visual groups a constant input of `0.45 × 0.65 = 0.2925`: 5,892 left and 5,458 right cells. These counts describe selected input groups, not the full number of visual neurons. In the original constant-background condition, no rendered pixels, optical flow, looming, object geometry, or camera pose drive them. The optional visual extension now derives two scalar drives from post silhouettes at the drone pose; see [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md). Odor trials provide no external visual stimulation. The anatomical display is an output visualization; it is not a sensory input.

The supplied anatomical points do not specify retinal viewing directions. A scene camera cannot simply be connected to these indices and called validated fly vision. Photoreceptors also have graded responses that a uniform spiking toy model does not automatically reproduce.

### Visual assay proposal and implemented first approximation

**Update:** the controlled post assay is implemented with expanding, receding, translating, static, brightness-matched, temporally shuffled, and blank inputs. Strong brightness-matched responses mean looming selectivity is not established. The mapping has only two uniform half-fields, and the readout uses connectivity-defined downstream cells rather than annotated LPLC2. The remaining proposal below requires a validated spatial mapping and candidate circuit measurements. See [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md).

Keep the drone stationary and present one expanding dark object against a controlled background. Define and document a retinotopic input mapping and preprocessing assumptions. Record candidate visual populations, including LPLC2 where the graph's annotations support identification, and downstream responses.

Compare approaching/expanding, receding/contracting, translating, and blank stimuli; include brightness-matched and temporally shuffled controls. Vary side, size, and expansion rate across held-out trials. Silence candidate pathways and distinguish specific looming responses from generic changes in brightness or total input. A failure to show selectivity is a useful result; do not add the desired avoidance output to conceal it.

**Implemented first behavioral test:** the downstream pool responses now supply an explicitly engineered braking/turning readout. In nine direct-obstacle evaluation runs it avoids all overlaps but approaches only five sources; swapped inputs also avoid overlaps while failing all nine approaches. A side-clearance control triggers unnecessary steering. Weak-scent and stronger-scent development pilots are retained in research/ and detailed in [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md). These failures motivate spatial/temporal sensing and new held-out layouts; tuning the current evaluation set would invalidate its held-out status.

The original proposed standard remains: only after the response assay should neural outputs supply braking or turning in a one-obstacle flight test. Compare disconnected and ablated controls, and score minimum clearance, collision rate, and unnecessary avoidance. Do not count physical collision clamping or scripted detours as neural avoidance.

Visual beacon navigation, optic-flow stabilization, and integration with wind/odor are separate follow-ups. Their input mappings and output semantics need separate validation. No evidence reviewed here guarantees that this graph with the current dynamics will acquire those functions merely by injecting camera pixels.

## Reference repositories: how the demonstrations were assembled

These projects share the broad pattern **connectome data + simplified neural dynamics + engineered sensory/motor interfaces + an environment or animation**. They do not all use the same graph, simulator, learning rule, or scientific claim. An aggregated edge count is not the same as the number of individual synaptic contacts.

### Microfly — the adopted foundation

[Microfly source at `abbd56a178678c63b6380ad61985392e83fd4182`](https://huggingface.co/spaces/lvwerra/microfly/tree/abbd56a178678c63b6380ad61985392e83fd4182) supplied the neural core, worker/decoder pattern, and anatomical view. Its graph comes from [FlyBrain at `9191824d17871b7851645782d53d23f213ddb938`](https://github.com/snedea/flybrain/tree/9191824d17871b7851645782d53d23f213ddb938): 139,255 neurons and 2,698,236 aggregated weighted edges associated with FlyWire FAFB v783.

In its normal robot mode, neural forward/turn commands feed an already trained MicroDuck locomotion policy. That low-level ONNX controller and MuJoCo supply gait/balance; the fly graph is not learning robot stabilization. The audited setup uses 14 joints, 61 observations, MuJoCo 3.11, ONNX Runtime 1.27, and a Pollen Robotics policy. The physics step is 0.005 s with four steps per policy update.

A separate direct-joint mode groups 1,297 descending neurons round-robin into 28 opposing pools for 14 joint targets, using `tanh(80 × difference)`. These are engineered assignments, not discovered joint semantics or learned balance; that mode can fall. Virtual-food collection and respawn are environment rules, not neural rewards or learning.

**Adopted:** a neural high-level controller, separately stabilized body, fixed graph, browser worker, anatomy. **Not adopted:** MicroDuck assets, ONNX gait policy, MuJoCo, arbitrary joint control, automatic source collection/respawn. Drone stabilization is simpler still: damped horizontal motion and exact altitude hold. An earlier deployment revision inspected was `89ba5406bb456a53b4fb6a14215216dd35a01d10`; the app's adaptation is pinned to the source revision above.

### fly-api — research scripts and associative-learning experiments

[dtch1997/fly-api at `a6ad07a810b1a43cd0356149c07b32105eb46d2a`](https://github.com/dtch1997/fly-api/tree/a6ad07a810b1a43cd0356149c07b32105eb46d2a) is a collection of experiments, not a common API powering all viral demos. It includes taste/feeding work based on the [Shiu et al. whole-brain model](https://www.nature.com/articles/s41586-024-07763-9), with sugar inputs, feeding output MN9, and bitter suppression, plus FlyGym/NeuroMechFly locomotion experiments.

The audited learning experiment uses an olfactory/mushroom-body subgraph of 8,991 neurons and approximately 792,000 edges. It modifies the circuit by zeroing DAN fast outputs, KC→KC connections, incoming ORN connections, and excitatory antennal-lobe local-neuron outputs to manage activity. These are substantive model interventions.

Six ORN classes receive 500 Hz stimulation for 0.5 s; odor A is paired five times with 60 Hz PAM stimulation, while odor B is unpaired. A dopamine-gated depression rule changes approximately 62,000 KC→MBON edges, with a 0.5 learning-rate factor; the output readout uses a 20× KC→MBON gain. Authors report approximately 99–100% suppression of paired-odor MBON responses across three seeds and overlap-dependent generalization. That is a neural-response result, not 100% success at a new skill. [Pinned learning report](https://github.com/dtch1997/fly-api/blob/a6ad07a810b1a43cd0356149c07b32105eb46d2a/experiments/learning/report.md).

Navigation compares two 150 ms virtual sniffs, resets neural voltage/refractory state between sniffs, and turns toward the side with lower modeled avoidance output. Engineered steering/arrival gains and a HybridTurningController with CPG/reflex machinery supply locomotion. This is not an uninterrupted brain-only walking simulation. The inspected code also depended on a hard-coded external annotation path, so reproduction needs data-path cleanup. [Pinned navigation report](https://github.com/dtch1997/fly-api/blob/a6ad07a810b1a43cd0356149c07b32105eb46d2a/experiments/navigation/report.md).

**Deferred use:** a candidate reference for explicitly modeled associative plasticity and paired/unpaired controls. Porting it would change our fixed-weight experiment and requires documenting circuit surgery, stimulation calibration, and readout gains.

### doomfly — game pixels, neural activity, and engineered actions

[nftechie/doomfly at `71ecf53d78eaffaf1a57ed7b0ccf5d458abc9f33`](https://github.com/nftechie/doomfly/tree/71ecf53d78eaffaf1a57ed7b0ccf5d458abc9f33) uses a MaleCNS graph of approximately 166,700 neurons, 25,582,938 directed edges, and 124,177,617 synaptic contacts. Python/C++ runs the network and ViZDoom; the browser is a viewer. This is materially larger and different from our FlyWire-derived browser graph.

Actual game RGB is mapped to 3,335 R1–R6 brightness inputs and 811 R8 color-proxy inputs. The retinal geometry/spectral mapping is inferred, and spiking photoreceptors are an approximation. A default BCI mapping converts DNp20 right-minus-left activity into turning, scales DNpe017 activity into forward motion, and uses DNpe017 spikes to fire. Another mapping uses DNa02, Dnp09/MDN, and MN9. Those game-action meanings and gains are engineered.

The experimental v6 learning path changes 4,184 KC→MBON11 edges, using eligibility traces and damage-associated PPL stimulation. Parameters include learning rate 0.001, a 1 s eligibility timescale, 1,800 s decay, 50 ms efficacy updates, bounded 0.1–2× weights, and 200 ms damage stimulation. This is an explicit optional mechanism; baseline fixed dynamics are not learning.

Author logs describe failed visual-recovery conditioning/survival attempts. In a historical pilot with one training seed and two held-out eight-second runs, learning and shuffled controls died at about 3.657 s on seed 61041 while frozen weights lasted eight seconds with 60 health; all died on seed 61042. Erasing memory restored the frozen trace. This supports an intervention having a causal, harmful effect in that pilot, not successful training. See the pinned repository's `doom-live-training.md`, `doom-learning-iteration-log.md`, and `doom-neuroscience-review.md`.

**Deferred use:** visual encoding and learning-control ideas. Python 3.11, C++ and substantial RAM/native simulation requirements do not fit the current browser-only scope. Author experiments were not rerun here.

### fly-wirehead — stimulation and presentation versus enjoyment

[mattyhempstead/fly-wirehead at `fcefe9441f80e25aab713411ebced53f5e5ea172`](https://github.com/mattyhempstead/fly-wirehead/tree/fcefe9441f80e25aab713411ebced53f5e5ea172) derives from [nftechie/stonkfly at `78ef3e05ab0fa086032098558d893667068944a0`](https://github.com/nftechie/stonkfly/tree/78ef3e05ab0fa086032098558d893667068944a0). It uses the larger MaleCNS graph with a C++ engine exposed through Python/ctypes. The visual scene is a procedural fly, phone, garden, and apparatus.

Browser video pixels are reduced to a 90×160 input; each frame can advance 50 ms of model time at 0.1 ms steps. The phone loops five clips on a three-second timer: the fly does not select them. Motion is animated from filtered neural rates, not reconstructed body mechanics.

Fifteen PAM11 neurons receive automatic 20 mV stimulation during playback, with an optional 200 ms manual intervention. A displayed 88 Hz can mean 66 spikes divided by 15 neurons and 0.05 s. It measures simulated firing, not dopamine concentration, experienced pleasure, addiction, or happiness. Optional plasticity affects 7,835 KC→MBON07/11 edges.

The authors' validation reports zero PAM spikes in a control and 261 spikes during a 200 ms stimulation window (87 Hz population mean), plus 3,087 changed edges with checkpoint/frozen controls. These are neural intervention checks, not evidence for the social post's subjective claims. The audited engine/model/validation files describe a native data-preparation pipeline of roughly 1.1 GB with C++17 and video tooling; these dependencies are not needed by our app.

**Deferred use:** clearly labeled stimulation experiments and observable intervention controls. The appearance of a happy fly is an illustration, not a measurement.

### fly-escape — a smaller browser-oriented model

[dzhng/fly-escape at `06540138d55127f87e69f8cca9982c4f1328be90`](https://github.com/dzhng/fly-escape/tree/06540138d55127f87e69f8cca9982c4f1328be90) uses Rust/WASM in a worker with a Three.js/TypeScript frontend. The inspected model selects 70,000 MaleCNS neurons and 798,715 edges, using seed populations, weighted neighbors, and a minimum synaptic-contact threshold of five. It is a selected graph, not the entire MaleCNS connectome.

Selection starts from descending/motor, LC/LPLC, lateral-horn, fruit-related olfactory, and a limited MBON set. Modulatory fast weights are zeroed and unknown transmitter classes are treated as positive. Fixed dynamics include a 1 ms step, 20 ms membrane time constant, threshold 1, noise 0.015, input scale 0.0002, baseline 0.05, and bounded voltages. These are model choices, not properties guaranteed by the connectome.

Olfaction uses engineered lateral contrast and saturation `concentration / (concentration + 0.55)`. Paired RGB signals are mapped to Tm2/Tm20 inputs. Motor readouts use descending/motor voltage and olfactory spike differences; kinematics and collisions live in the environment. No synaptic learning was found in the inspected fixed graph path.

**Deferred use:** WASM performance, explicit input mappings, and browser ablation patterns. Replacing our graph with this selected graph would change the scientific experiment, not just its runtime.

### Other references encountered

- [philshiu/Drosophila_brain_model](https://github.com/philshiu/Drosophila_brain_model): underlying whole-brain modeling reference associated with selected experimentally evaluated feeding/grooming behaviors. Its publication does not validate unrelated viral game tasks.
- [amazedsaint/duckfly](https://github.com/amazedsaint/duckfly) and [DenisSergeevitch/desktop-fly](https://github.com/DenisSergeevitch/desktop-fly): related smaller-circuit work encountered during discovery, not fully audited here. Notes identified a 668-neuron FlyWire circuit with 18,968 edges and a separate 1,045-neuron MaleCNS locomotor circuit with 17,224 edges; large displayed point clouds should not be mistaken for the size of the active circuit. Do not conflate these projects with Microfly.
- [lyramakesmusic/qwensaber](https://github.com/lyramakesmusic/qwensaber): encountered while searching for the Beat Saber demonstration; this is Qwen/beatmap work, not verified source for a fly-controlled Beat Saber model.

## Viral clips: hypotheses, not source-verified implementations

The supplied screenshots showed Beat Saber, a Rubik's cube, döner slicing, and the wireheading scene. Source code was identified for fly-wirehead, but not for the specific Beat Saber, Rubik's cube, or döner clips. The shared fly/brain/grid presentation in the latter examples suggests scene reuse or remixing; that is an inference from appearance only.

Possible implementations that can produce such videos include:

- An external cube solver or fixed action sequence, with the fly animation executing its moves.
- Neural spikes controlling action timing or triggering a predefined swing/slice, while conventional code chooses targets and trajectories.
- An external learned readout fitted to a prerecorded sequence, without plasticity in the connectome.
- A trained policy that generalizes to new tasks or layouts; this is a stronger possibility that needs source and held-out evidence.

A knife stroke could be an animated or inverse-kinematics path with slice meshes spawned at contact. A rhythm-game demo could use chart timestamps, a replay, visual input, or some combination. A short clip cannot distinguish these mechanisms. No specific one is asserted to be the actual implementation. Secondary claims about replay overfitting were not primary-source verified and are not treated as findings.

To audit a future demo, trace the sensory input, information available to the decoder, action selection, animation, and any training rule. Ask what changes across episodes, what is held out, and what happens with frozen, disconnected, shuffled, and replay controls. Showing an active brain next to successful animation alone establishes none of those causal links.

## Implemented cockpit illustration

`src/pilot.js` adds an original procedural fly with folded wings, segmented abdomen, red eyes, antennae and six legs. Visual inspiration came from [Fly / Wirehead](https://github.com/mattyhempstead/fly-wirehead) and [FlyBrain](https://github.com/Jhongdlp/FlyBrain); no source code or assets were copied. The open cockpit and two levers visualize accepted speed/yaw commands, with analytic two-link foreleg IK. The animation has no control authority and does not model muscle activity, learning, or biological piloting. See [README.md](README.md) for camera and clutch semantics. NeuroMechFly body conversion remains deferred; no external body runtime or model asset is added.

The initial cockpit was superseded by a tapered, banded fly with faceted eyes, bristles and veined wings, seated in a shallow cockpit integrated into the hull. See [latest preview](validation/pilot-redesign-close.png) and [handoff design feedback](HANDOFF.md).

## Implemented assisted cargo task

The delivery task in [DELIVERY_EXPERIMENT.md](DELIVERY_EXPERIMENT.md) originally implemented a two-leg scent protocol around a conventional pickup/placement controller. The follow-up replaces the unreliable box scent leg with explicitly labeled programmed transport and adds mesh-based suction contact and rim clearance. It is engineering evidence that the existing navigation loop can be composed with explicit task assistance, not evidence for neural gripping, goal representation, odor recognition, or route planning. The initial browser trial validated nearby coordinates; the follow-up tests a distant box. Neural pickup success across layouts and seeds remains unevaluated.

## Deferred engineering directions and revisit criteria

The full decision table is in [ALTERNATIVES.md](ALTERNATIVES.md). The research questions behind it remain:

| Direction | First evidence needed |
| --- | --- |
| Odor-specific navigation and aversion | Measured chemical inputs, selective pathway responses, and a validated behavioral readout; no odor-label-to-action shortcut. |
| Learned readout | Repeatable fixed-weight baseline, separate training/evaluation layouts and seeds, and comparison with simple controllers. Report that learning is outside the brain. |
| Synaptic learning | Explicit plasticity/neuromodulation mechanism, paired/unpaired and frozen controls, memory erasure, and held-out behavior. |
| Neural altitude | Defined vertical sensing and decoding with elevation-reversal tests while conventional stabilization remains visible. |
| Direct rotor control | A flight-physics model and conventional stabilization baseline before training or assigning neural outputs. |
| Rigid-body flight, wind, collisions | Metrics requiring those dynamics; preserve the speed/yaw interface for comparable controller experiments. |
| Furnished room or garden | First measure one obstacle or one plume change in the open arena. A cosmetic scene change alone supplies no new perception. |
| Source capture and reliable settling | Explicit success/dwell criteria and an identified source of braking commands; no hidden target follower. |
| Runtime replacement | Measured worker throughput/memory limits. Compare JS, WASM, or native execution without silently changing graph/dynamics. |
| Real drone | Separate hardware interfaces, flight control, and staged validation; outside this browser experiment. |

For navigation, expand beyond the existing one-layout/one-seed pilot: use multiple seeds, starting headings, distances, source intensities, and competing-source layouts. Record time to approach, minimum distance, dwell, overshoot, and failures against disconnected controls. Keep any conventional homing baseline explicitly separate. A model that approaches a source but circles it has not solved stable target capture.

The stationary visual-response assay and first engineered avoidance readout are now implemented, with substantial limits recorded in VISION_EXPERIMENT.md. Next research candidates include stronger odor null controls, validated visual retinotopy, and a readout that distinguishes threatening expansion from harmless side posts. These are proposals, not approved implementation commitments. Preserve the fixed-weight baseline and report failures before adding compensating machinery.
