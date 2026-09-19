# Assisted cargo delivery

The cargo task combines two neural scent-navigation legs with an explicitly conventional manipulation controller. It is a demonstration and measurement task, not evidence that the fixed fly graph understands cargo, destinations, gripping, or task goals.

## Protocol

Select a banana, apple, or block and start a delivery. The selected cargo becomes the sole artificial scent cue; other configured source settings remain stored but do not enter the encoder during the mission. The existing fixed connectome and decoder steer until the drone enters a 0.42 m cargo capture zone.

Programmed assistance then brakes and aligns over the cargo, lowers a three-finger claw, closes it, and retracts the cable. Once secured, the cargo cue is suppressed and the open glass box becomes the sole source of the same artificial scent identity. Neural steering resumes until the drone enters a 0.48 m box capture zone. Assistance aligns over the box, waits for the simplified load swing to settle, lowers, releases the cargo at the box center, and retracts the claw.

The interface and exported telemetry identify whether `neural` or `assistance` has flight authority. The translucent dome marks the current mission cue; it is a visual indicator, not a plume boundary. A neural approach that does not reach its capture zone within 120 simulation seconds stops in a visible failed state. It does not silently switch to homing.

## Mechanics and limits

- Horizontal drone motion and altitude hold retain the existing simplified dynamics and limits.
- Cargo swing is a damped visual/load model driven by drone acceleration. It does not exert cable tension, mass, or torque on the drone.
- Grip and box contact use explicit capture and placement rules. General rigid-body contact, wall collision, finger contact, and breakable grasps are not simulated.
- The cargo and box use one shared artificial scent identity at different positions. Object appearance does not select a chemical odor.
- The controller receives cargo or box coordinates only while assistance is visibly active. Neural travel still follows objects → scent encoder → neural worker → decoder → drone dynamics.
- Reset or Cancel ends the mission and restores ordinary scene sensing. A completed delivery leaves the cargo at the box and preserves that position across Reset.

## Verification

`npm test` covers cue switching, controller bounds, pickup/placement sequencing, scene validation, and final cargo position. `npm run test:delivery-browser` runs the complete browser mission, checks both authority handoffs, cue switching, rendered gripper state, placement, retraction, browser errors, and narrow layout. Retained views are [carrying](validation/delivery-carrying.png), [placement](validation/delivery-placement.png), [desktop completion](validation/delivery-desktop.png), and [narrow completion](validation/delivery-mobile.png).

The successful scripted mission uses nearby cargo and box positions so that it primarily validates orchestration and manipulation. It is not a broad navigation benchmark. Longer layouts, multiple seeds, approach failures, and competing sources require a separate evaluation protocol.
