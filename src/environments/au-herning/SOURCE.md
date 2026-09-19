# AU Herning interior source

Imported for the requested FlySim integration from [urcraft/au-herning-interior](https://github.com/urcraft/au-herning-interior/tree/c9982d5508bb9340308d95253b83745c80f6c2c3), pinned to `c9982d5508bb9340308d95253b83745c80f6c2c3` on 2026-09-19. [provenance.json](provenance.json) records SHA-256 hashes of the four original Git blobs.

The upstream repository has no LICENSE file or explicit license header in these four files at that revision. This directory retains that separate source status; FlySim's Apache-2.0 license is not a claim to relicense this code. Photographs, municipal plans, comparison screenshots, viewer UI and web fonts were not copied.

Adaptations:

- TypeScript types stripped into JavaScript ES modules; local imports use `.js` extensions.
- Photo references, Vite photo glob, and source-viewer camera presets removed from config.
- Planar floor reflection removed to avoid rendering the building and neural-flight scene twice per frame. The original procedural stone material is retained.
- Geometry, architectural estimates and procedural textures otherwise retained. Lighting, camera controls and environment switching belong to FlySim's [environment adapter](../../environment.js) and [arena](../../arena.js).

One world unit is one metre, with Y up. The building root is translated by `(-0.4, 0, -0.7)`; FlySim's existing origin, object coordinates, flight plane and 0.65 m altitude remain unchanged. The 6 × 6 m source-placement grid fits between central column rows. The building is a visual reconstruction, not a measured survey: the original README gives estimated ceiling height 9.1 m, gallery level 4.15 m and auditorium radius 8.85 m.

Architecture is display only. It does not emit or occlude scent, feed the controlled post-silhouette encoder, constrain motion, provide collisions, or steer the drone. Cameras can pass through architecture. No room-scale navigation performance is claimed. Procedural geometry and textures are generated locally; there are no runtime requests to the source repository.

## Upstream refresh, 2026-09-18

Updated from `b20891b2aea8aa03158e76cc7942398a2d394eb9` to `bb3e1b0384886438abda4dc2333131dcaa29f2e6`. This imports the corrected recessed side facade, revised floor outline and curtain wall end, two relocated pendant fixtures, and the new `surroundings.js` module (grass strips, paving, road and parking context, path lights, and instanced deciduous trees). Landscape positions are upstream visual estimates, not survey data. Original source hashes and the existing local adaptations were checked before replacement. The previously unused Reflector import was also removed.

FlySim's environment offset, lighting adapter, third-person camera and cockpit inset remain unchanged. The outdoor scenery has the same display-only boundary as the building. No source photos, plans, remote assets, or new runtime dependencies are included.

## Upstream refresh, 2026-09-19

Updated from `bb3e1b0384886438abda4dc2333131dcaa29f2e6` to `c9982d5508bb9340308d95253b83745c80f6c2c3`. Integrated the upstream opaque room-window material in the office glazing and upper window band. Verified all four previous original Git-blob hashes before applying the upstream diff. Config, surroundings, local reflection omission, and FlySim adapter are otherwise unchanged. No upstream license was added.
