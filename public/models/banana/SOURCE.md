# Banana model source

`bananas.glb` is the CC0 **Bananas** model by Alexander Shulha, sourced from [Poly Haven](https://polyhaven.com/a/bananas) through the [Image3D GLB package](https://image3d.io/models/bananas/). The source describes ripe single bananas and a bunch with PBR textures. FlySim uses the `bananas_b` single-fruit node, scaled to 0.30 m, and vendors the binary so the simulation remains offline after installation.

- License: CC0 1.0 Universal; see `licenses/CC0-1.0.txt`.
- Download URL: `https://image3d.io/models/files/bananas/bananas.glb`
- Downloaded: 2026-09-18
- Size: 2,475,492 bytes
- SHA-256: `251687640680dbd986e1f91f8dc3b2943475b2c0ceee51a9a01f2969c9c2f5cd`

The model changes only the scene representation of banana objects. Object coordinates, scent intensity/range, selection bounds, hit target, and neural inputs are unchanged. If the model cannot load, the renderer falls back to the earlier procedural curved yellow marker so scene interaction remains available.
