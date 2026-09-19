# Assisted cargo delivery

The cargo task combines neural scent approach with explicitly programmed pickup, transport, and placement. It is not evidence that the fixed fly graph understands cargo, destinations, suction, or task goals.

## Protocol

Select a banana, apple, or block and start delivery. The selected cargo becomes the sole artificial scent cue. Its live intensity and range settings feed the encoder (zero-intensity objects receive a unit mission cue); other source settings remain stored. The fixed connectome and decoder navigate until the drone enters a 0.42 m capture zone. A neural approach that does not arrive within 120 simulation seconds stops with a visible failure.

Assistance aligns over a measured mesh surface point, lowers a swivel-mounted suction cup, and dwells for 1.2 simulation seconds to illustrate sealing. The apple contact is on its shoulder, away from the stem. The cup lip and surface normal come from downward mesh raycasts; banana contact searches for an upward-facing patch because its center can be empty space; pickup preserves the cargo pose without snapping it to a generic offset.

Before horizontal transport, assistance retracts the cable to 0.045 m and raises the drone to 0.85 m, at 0.12 m/s. The cargo origin (below the fruit/block geometry) must clear the highest 0.275 m glass rim by at least 0.08 m. A conventional position controller then transports cargo to the box; this leg no longer depends on distant scent response. The box still marks the active artificial cue, but the status and telemetry explicitly identify assistance as having flight authority. The neural decoder and graph are unchanged.

Once centered and settled, assistance lowers the load onto the 0.0455 m box base. It releases at the actual load position, retracts the cup, and holds the drone hovering. Ordinary navigation remains at 0.65 m outside a mission. The altitude readout shows the actual height. Inspect suction cup provides a close camera for checking contact; it has no control authority.

## Mechanics and limits

- Cargo swing is a damped displacement driven by drone acceleration. It does not exert mass, cable tension, or torque on the drone. The swivel keeps cargo orientation stable.
- Mesh contact, seal timing, vertical clearance, and placement are geometric assistance rules, not a general rigid-body or vacuum-pressure simulation. The flexible rim is illustrative. Architecture and other obstacles have no collision enforcement.
- Neural approach still follows objects → scent encoder → neural worker → decoder → drone dynamics. Destination coordinates enter only the separately labeled conventional controller.
- The mission uses the existing single artificial scent identity. Appearance does not choose a chemical odor.
- Reset or Cancel ends the mission and restores ordinary sensing; a carried object returns to its configured source position. Completed cargo retains its deposited X/Z coordinates. Objects centered within the box are displayed on its base, including after Reset and scene import.

## Verification

`npm test` integrates actual damped flight and vertical assistance for apple, banana, and block to opposite far corners, checking contact height, rim clearance, completion, supported placement, and final hover. They also check live scent settings, authority, timeout, reset, and steering bounds.

`node scripts/delivery-experiment.mjs` runs default-layout full-graph missions for all three kinds at seed 23. `node scripts/suction-contact-browser.mjs` checks the rendered banana and block contacts.

The dedicated browser test (`npm run test:delivery-browser`) uses an apple near the start and the distant default box at (2.35, −2.35), captures the paused seal phase, and verifies the rendered surface contact, raised travel, assisted authority, actual placement, and desktop/narrow UI. The initial contact/carry verification used the atrium; the final repeat uses the lighter open arena and switches back to the atrium for desktop/narrow completion views. See [contact photo](validation/suction-contact-apple.png) and [browser evidence](validation/suction-delivery-browser.json). Additional contact photos: [banana](validation/suction-contact-banana.png), [block](validation/suction-contact-block.png). This validates long assisted transport after pickup; neural pickup success across arbitrary layouts and seeds remains unproven.
