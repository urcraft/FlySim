# UI decisions — 2026-09-18

The user requested removal of the experiment tabs, more space for the simulation, and a review of the bottom controls. This is a presentation change: graph, sensory mappings, decoder, flight dynamics and scientific protocols are unchanged.

## Decisions

| UI element | Decision and reason | Revisit when |
| --- | --- | --- |
| Scent navigation / odor discrimination tabs | Remove both. Flight is the default page. Preserve the stationary odor experiment at `?experiment=odor`, linked under How it works & credits. It is a separate page visit, which starts a fresh session; save a scene before leaving if it matters. | Multiple experiments become a primary user workflow. |
| Large introduction and experiment banner | Replace the oversized introduction with a compact Flight lab heading and one sentence. | A separate explanatory landing page is needed. |
| Simulation / anatomy split | Give flight about 75% of desktop workspace width and a viewport-dependent height. Keep live anatomy in a smaller companion panel. Stack at narrow widths. | Users need detailed anatomy inspection more often than scene interaction. |
| Pause, Reset, connection, elapsed time | Keep visible below flight. These are immediate run controls and make disconnection observable. | Only with an equally accessible replacement. |
| Environment, overview, ceiling, cameras, scent field | Keep near the viewport: they change the view without changing the experiment. Retain visible building-load status and the no-collisions note. | A compact view menu can improve access without hiding failures. |
| Scene objects: add fruit/block/post, select, emit, intensity, range, X/Z, remove | Retain in collapsed Scene objects. These configure actual sensory inputs; precise coordinates complement dragging. Keep all object types for existing scene files and post assays. | Frequent editing warrants opening it by default or a selected-object inspector. |
| Antennal meters, ALPN/descending fractions, actual/commanded motion, nearest source | Move into collapsed Signals & motion. Valuable for diagnosis but unnecessary for watching flight. Distance is a measurement, never a steering input. | Live comparison becomes the main task. |
| Seed, synaptic ablation | Retain in collapsed Reproducibility & files. These are scientific controls, not routine flight actions. Keep reset semantics and explanations. | A dedicated research workspace supersedes them. |
| Save/load scene and telemetry export | Keep in Reproducibility & files. Required for repeatability and local data ownership; retain import validation. | Files get a dedicated menu. |
| Environment vision, hold, avoidance, trial preset, retina and response readouts | Move the entire panel into collapsed Experimental vision. Keep blank/swapped/disconnected/ablated controls available; default remains constant visual background. | A separately evaluated visual-navigation mode becomes the default. |
| Notices/errors | Keep outside collapsed panels so invalid imports, seed errors and hidden-page pause notices remain visible. | Never hide actionable errors behind a disclosure. |
| Brain slice/reset, counts and legend | Retain with the smaller anatomy view; they explain the visualization and firing counts. | A separate expanded anatomy view is added. |

## Follow-up decisions — 2026-09-18

| UI element | Decision and reason | Revisit when |
| --- | --- | --- |
| Building overview | Remove the control and special camera state. The primary task is flight inside the arena, and the wide overview displaced that focus. Environment selection and ceiling visibility remain available. | Architectural inspection becomes a primary workflow. |
| Cockpit live inset | Show it in orbit, follow, and pilot views. It continuously exposes the accepted command and clutch state while the observer changes camera. | A user-selectable hide control is needed for very small displays or measured rendering cost. |
| Banana representation | Replace the procedural tube with the locally bundled `bananas_b` node from Alexander Shulha's CC0 Poly Haven asset. Preserve the procedural marker only as a load-failure fallback. Rendering provenance is in `public/models/banana/SOURCE.md`; scent semantics remain unchanged. | Asset size or rendering cost becomes material, or a lighter licensed scan is selected. |
| Cargo delivery controls | Keep the four-stage mission strip and start/cancel controls visible below the simulation. Authority changes are part of the experiment and must not be hidden in a collapsed panel. Box coordinates remain editable before a mission. | Delivery becomes secondary to ordinary navigation or several mission types need a shared launcher. |

Native details/summary disclosures support keyboard operation and start closed. Opening a panel does not pause or reset the simulation. Settings remain effective when a panel is closed; the visible run status still indicates hover hold. No scientific capability was deleted merely to simplify the default layout. Odor sources, benchmarks, negative/null results and provenance remain in the repository.

## Restoration map

- `index.html`: compact introduction, tool disclosures, persistent notices and secondary experiment links.
- `src/style.css`: simulation-first layout block, responsive widths/heights.
- `src/vision-panel.js`: experimental vision disclosure.
- `src/main.js` and `src/odor-panel.js`: opt-in odor page without mode tabs.
- Browser scripts open disclosures before exercising existing controls; odor checks use its explicit URL.

See [HANDOFF.md](HANDOFF.md) for the latest state and [VALIDATION.md](VALIDATION.md) for verification evidence.
