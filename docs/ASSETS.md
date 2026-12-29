# Third-party assets

## 3D car model (protected delivery, no public file)

- Source: Sketchfab, "Original Design Concept Car (2006)" by
  **Negitropic** (file supplied by the site owner, 2026-12-29):
  https://sketchfab.com/3d-models/original-design-concept-car-2006-5b182b6c298f4431b0f13175f021679b
- License: Sketchfab **Free Standard** license:
  https://sketchfab.com/licenses
- Credit: the `/credits` page (linked from the footer) credits
  Negitropic with model and license links. The footer itself carries
  only the Credits link.
- The standard license permits commercial and promotional use and
  modification. It does **not** permit making the asset available as a
  stand-alone downloadable or extractable file, and trademark releases
  are not granted.
- Mitigations applied:
  - Only an optimized derivative is in this repository
    (meshopt-compressed GLB, ~2.5 MB, near-original ~547k triangles
    with original smooth vertex normals preserved — no mesh
    simplification, which visibly deformed panels; only
    interior/engine/badge meshes stripped, materials recolored to
    the site palette). The original FBX and source
    textures are never committed or served.
  - The branded tire sidewall texture was removed; tires use plain
    dark rubber material. The badge/logo mesh was removed.
  - The model is served only as part of the site experience
    (background scene), never offered as a download.
  - Site terms on the `/credits` page prohibit extracting,
    republishing or reusing the site's 3D assets.
- Do not redistribute the model, add it to asset packs, or claim
  authorship of the model.

## Extraction protection

- No public model file: there is no `.glb`/`.fbx` URL in `public/` or
  anywhere in the served site. The optimized model exists server-side
  only, split into AES-256-GCM encrypted chunks
  (`src/server/model-data/chunk-*.b64 (base64-encoded encrypted chunks)`, opaque binary container).
- Chunks are served only via `/api/model-chunk/<i>` with a
  short-lived (60 s) HMAC-signed token from `/api/model-token`, bound
  to the requesting user agent, with same-origin/referer checks, rate
  limits and `Cache-Control: no-store`. Direct chunk requests without
  a valid token return 401; cross-origin requests return 403.
- The browser decrypts chunks in memory and parses the model
  directly (no blob/object URL); decrypted buffers are zeroed after
  assembly. Geometry/materials then exist only in GPU memory.
- Canvas right-click/drag is disabled (minor deterrent only).
- **Residual risk, honestly:** client-side rendering can never be
  100% extraction-proof. A determined attacker with devtools or a
  memory dump can recover geometry from the running page, and the
  decryption key material necessarily ships in the JS bundle
  (split/masked obfuscation, not secrecy). What this achieves: no
  direct download link, no usable stand-alone model file visible in
  the network tab (only encrypted chunks behind expiring tokens),
  and no hotlinking. That is the strongest practical bar for a
  browser-rendered asset, and it satisfies the license requirement
  not to make the asset available as a stand-alone downloadable or
  extractable file through normal use.
