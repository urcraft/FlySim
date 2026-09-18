# Odor discrimination experiment

Open **How it works & credits → Open stationary odor experiment** in the app (the `?experiment=odor` URL). The drone resets into hover hold; the flight controller is paused and receives no odor-trial commands. The anatomical view displays the odor worker's actual spikes. Use **Return to flight lab** under the same credits disclosure to start a fresh flight session. Save scene settings before leaving the flight page if you need to restore them.

## Inputs and data

Odor A is **ethyl acetate**; odor B is **ethyl butyrate**. Profiles are drawn from the globally normalized consensus response matrix of [DoOR.data](https://github.com/ropensci/DoOR.data/tree/db323a496577c4b4a72b5c2fcd1859e07521ffb5), not invented response vectors. Scientific source: [Münch & Galizia, 2016](https://www.nature.com/articles/srep21841).

The preparation uses DoOR's canonical `code` → glomerulus mapping. For example, the DA2 channel uses the aggregate ab4B unit, not isolated Or33a data. Only units with a mapped adult fly input population and finite measurements for A, B, and spontaneous activity are included. The shared panel contains **34 channels**. Missing measurements and ambiguous mappings are excluded identically from both odors. This is a restricted panel, not a complete chemical reconstruction of either odor.

Root IDs are joined as strings to the exact graph-order neuron table. The output measurements are **685 ALPN projection neurons**, disjoint from all olfactory sensory inputs. These are downstream of the directly stimulated cells.

The derived profiles, cell indices, excluded units, original source hashes, and pinned revisions are bundled in `public/odor/profiles.json`. DoOR-derived data retain **CC BY-SA 4.0**, attributed to Daniel Münch, C. Giovanni Galizia, and contributors. The license is in `licenses/DoOR-CC-BY-SA-4.0.txt`. Upstream FlyWire annotation provenance is retained separately within the same profile document. New application code does not relicense the scientific datasets.

`npm run prepare:odors` reproducibly fetches the pinned source tables into `.cache/odor-source`, verifies their SHA-256 hashes, and regenerates the prepared profile file. It requires network access; running the experiment does not. An optional directory argument lets the script reuse existing source tables.

## Single pulse

Choose A, B, A+B, or Clean air. Every trial resets neural state with an explicit seed and runs:

1. 40 baseline ticks.
2. 100 stimulus ticks.
3. 60 washout ticks at baseline.

Both antennae receive the same per-channel drive. Each individual cell still has stochastic input events and anatomical left/right differences; no imposed directional scent gradient is present. Manual trial seeds start at 401 and increment; all settings and seeds are exported.

Normalized drive is `clip(SFR + concentration × (response − SFR), 0, 1)`, where SFR is the DoOR normalized spontaneous response. Clean air uses SFR throughout. Thus clean air can evoke ongoing sensory and downstream activity. Responses below SFR reduce input relative to baseline. This is an engineered conversion from consensus measurements to probabilistic stimulation, not calibrated receptor kinetics or physical concentration. Concentration is a multiplier, not ppm. A+B combines A and B response values linearly before this conversion; its mixtures are model assumptions, not measured mixture profiles.

The response chart displays the ten strongest labeled ALPN groups' mean pulse firing fractions (spikes per model tick, shown as percentages). The classifier reads individual neurons, not these display aggregates. The current trace, raw pulse/washout feature vectors, and baseline response are included in exports. Neural timing is in model ticks, not validated biological milliseconds.

Single A/B pulses are initially marked Not fitted. Running the benchmark fits the external measurement classifier; later manual pulses can be identified with the intact-graph reference. Mixtures and air remain unscored probes. The fly model's synaptic weights are not trained.

## Benchmark

**148 trials total:** 48 for each of intact, synapse-disabled, and shuffled connectivity, followed by three mixture ratios and one clean-air probe in the intact graph.

- Training: six seeds (101–106), A and B, concentration 1×: 12 trials per condition.
- Held-out evaluation: six different seeds (201–206), A and B, at 0.5×, 1×, and 1.5×: 36 trials per condition.
- Mixtures: 25%, 50%, and 75% A at 1×; clean air; seed 301. These four are unscored.
- Features: pulse and washout mean firing fractions for each of 685 ALPNs, concatenated into 1,370 dimensions and normalized to unit L2 length.
- Classifier: mean normalized A/B reference vectors from training trials; choose the nearest centroid by squared Euclidean distance. There is no label or seed input to the classifier, and no feature selection using test labels. Each connectivity condition is fitted independently.
- Exact ties select A deterministically. With balanced test labels and identical zero vectors, this produces 50% accuracy; the UI explicitly reports ties.

The shuffled control permutes `(target, weight)` pairs among edges of matching sign. It preserves each source's signed outdegree and each target's signed incoming weight multiset and degree, while changing partners. It allows new self-loops and repeated source-target pairs. One predetermined shuffle seed (7301) is used; this is one null graph, not an ensemble.

Stop cancels at a worker batch boundary and discards stale UI messages. Completed trials remain exportable. Switching experiment modes or hiding the page stops an active odor run. A cancelled benchmark is not scored as a completed benchmark. Starting a new benchmark clears the prior trial history and classifier. Export includes the current history, protocol, provenance, labels, seeds, traces, raw features, predictions/reference model where available, and a completion flag. Files are downloaded locally.

## Measured results

The production browser and offline runner produced identical scores:

| Connectivity | 0.5×, held-out | 1×, held-out | 1.5×, held-out |
| --- | ---: | ---: | ---: |
| Intact | 12/12 (100%) | 12/12 (100%) | 12/12 (100%) |
| Synapses disabled | 6/12 (50%; all ties) | 6/12 (50%; all ties) | 6/12 (50%; all ties) |
| Shuffled | 10/12 (83.3%) | 12/12 (100%) | 12/12 (100%) |

The zero-synapse condition has no downstream response; the classifier's chance score is tie-breaking, not information transfer. The strong shuffled performance is consequential: this experiment shows downstream transmission of distinguishable input patterns, but does **not** establish that the precise fly connectome is necessary or superior in general. The small low-concentration difference is not a demonstrated statistical advantage. Test concentrations reuse the same six seeds, and only two odors and one shuffled graph were evaluated.

The measured signals already differ at the sensory input. The question tested is whether those differences survive downstream processing across seeds and concentration scaling, not whether the network invents odor identities. Neither these scores nor an external classifier establish conscious perception, learned preference, natural aversion, or a validated account of real fly behavior.

Raw reproducible output: `validation/odor-benchmark.json`. Browser verification and screenshots are under `validation/odor-browser.json`, `validation/odor-desktop.png`, and `validation/odor-mobile.png`.

## Reproduce

```sh
npm ci
npm test
npm run experiment:odors
npm run build
npm run preview
```

With preview running, use `npm run test:odor-browser`. The odor browser test defaults to http://127.0.0.1:4173; `FLY_FLIGHT_URL` and `CHROMIUM_PATH` override the URL and Chromium executable. Install the Playwright browser with `npx playwright install chromium` when needed.

The seven original tests and four odor tests pass. The odor browser suite checks pulse recording, hover hold, mixture labeling, cancellation, the complete benchmark, disabled-synapse ties, exact agreement with offline results, complete export, responsive layout, and return to working flight mode. No model gains were tuned against the held-out results.
