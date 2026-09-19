# Alternatives to revisit

The first version isolates a simple question: can a fixed connectome-derived model turn artificial scent inputs into commands that move a hovering drone toward a source? We chose a browser-only open lab, one shared odor channel, fixed neural weights, and conventional altitude holding to make that loop observable and repeatable.

**Update:** the distinct-odor option has now been revisited as a separate, stationary discrimination experiment. It uses two measured DoOR profiles, a downstream classifier, and null controls; it does not add odor-specific preference or avoidance to drone navigation. See [ODOR_EXPERIMENT.md](ODOR_EXPERIMENT.md). The table below preserves the original alternatives and their rationale.

**Visual update:** a controlled two-field post-silhouette encoder and stationary assay are implemented in [VISION_EXPERIMENT.md](VISION_EXPERIMENT.md). An optional downstream avoidance readout now slows and turns around posts, with retained approach failures and unnecessary responses to side posts. Visual target recognition and validated retinotopic/looming circuits remain deferred.

**Cargo update:** assisted cargo delivery is implemented in [DELIVERY_EXPERIMENT.md](DELIVERY_EXPERIMENT.md). Neural activity controls the cargo scent approach; an explicitly labeled conventional controller performs suction pickup, raised transport to the destination, and placement. This replaces the unreliable distant box scent leg. Neural manipulation and general contact physics remain deferred.

These options are deferred, not ruled out. They should be evaluated against the current connected/disconnected and synapse-ablation baselines. Supporting literature, repository findings, and proposed protocols are preserved in [RESEARCH.md](RESEARCH.md).

| Alternative | Why we deferred it | What would justify revisiting it / first experiment |
| --- | --- | --- |
| Visual target navigation | Camera frames need a new neural input mapping, with explicit retinotopy and preprocessing assumptions. | Add a single visual beacon after scent controls are stable. Test left/right beacon reversal and blank/shuffled visual-input controls before obstacles. |
| Distinct odor identities | All objects currently stimulate the same broad left/right olfactory groups; appearance is only visual. | Map two odor identities to documented receptor or projection-neuron populations. Validate distinct downstream responses at matched total input before claiming recognition or preference. |
| Attraction and repulsion | A sign flip in a steering formula would not establish an aversive neural pathway. | Identify and isolate a defensible aversive population. Compare activation, silencing, and matched-stimulation controls with an attractive source. |
| Learned flight behavior | Training would conflate whether the fixed graph transmits useful signals with whether an added optimizer learns a controller. | First train an explicitly separate neural readout and evaluate unseen source layouts/seeds. Treat selective synaptic plasticity as a different experiment; compare frozen, shuffled, and ablated controls. |
| Neural altitude control | Climb/descent requires an extra sensory representation and neural readout; the current model only supplies speed and yaw. | Add sources at different elevations and an explicitly engineered vertical channel. Verify vertical reversals while conventional stabilization remains active. |
| Direct rotor control | Four motor outputs must coordinate thrust and attitude; arbitrary neuron-to-motor assignment is unlikely to stabilize a quadcopter. | Introduce flight physics and establish a conventional controller baseline. Then test a trained neural decoder in simulation with rotor limits and failure metrics. |
| Full rigid-body flight physics | The initial experiment concerns neural steering, not aerodynamics. Current motion uses damped velocity and yaw with exact altitude hold. | Use a dedicated rigid-body engine when testing wind, tilt limits, thrust, collisions, or controller robustness. Keep the speed/yaw interface to compare controllers fairly. |
| Furnished room | Walls and furniture introduce collision handling and route planning that the current decoder does not provide. | Begin with one obstacle in a validated open-arena approach and distinguish genuine avoidance from wall clamping or scripted detours. |
| Outdoor garden | Visual richness, vegetation, wind, and odor plumes add complexity before a baseline is established. | First reskin the same open experiment; separately introduce a wind-driven scent field and quantify its effect. |
| Real-drone integration | The browser model contains no hardware transport, rotor controller, or hardware validation. | Only after a separate simulator/controller effort, define hardware interfaces and staged physical testing. This is a separate project, not a deployment toggle. |

## Other boundaries worth preserving

- **Browser versus backend:** keep the current full supplied graph in a worker. Revisit native/WASM/server computation only when measured throughput or memory prevents the desired experiment. Record model changes separately from runtime changes.
- **No hidden target follower:** do not add target coordinates to the speed/turn decoder to improve a demo. If a conventional target-following baseline is added, expose it as a separate, labeled mode.
- **No automatic “learned” claim:** a successful approach with fixed weights is control behavior. An engineered readout, trained readout, and biologically motivated plasticity mechanism are distinct claims.
- **No implicit source collection:** the cargo experiment defines capture zones and visibly hands braking/manipulation to assistance. Ordinary navigation still has no automatic collection, terminal braking, or respawning.
- **No silent boundary steering:** the current floor has no invisible steering force. Add collisions or a boundary controller only with an explicit indication of which controller is acting.

This document records design options and proposed tests, not commitments or a ranked research roadmap.
