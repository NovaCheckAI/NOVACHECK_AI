# Automatic cassette mapping — developmental stage

## Runs in the background

The existing patient analysis and authenticated clinician read/verification endpoints now call `readCassetteImageWithMapping()`. No manual crop, measurement control or new clinician screen is added.

The existing three model calls also request optional spatial observations. No separate OCR API calls are added. Larger structured responses can increase latency and token use. The three calls use the same model, not independent sensing systems.

## Implemented processing

1. Request the outer cassette corners, exact printed disease labels, label outlines, result-window borders, exposed-strip outlines and printed C/T/IgM/IgG marker locations.
2. Require at least two complete mapping observations and reject conflicting supplied observations.
3. Match the complete ordered OCR inventory to the reading's labels. Validate convex geometry, strips inside windows, windows/labels inside the cassette, non-overlapping windows and unambiguous text-to-window associations.
4. Keep printed marker glyphs distinct from coloured bands: glyph centres must be beside the strip and their projections must be separated and within its longitudinal bounds.
5. Solve a projective transform to normalise the strip. Sample original pixels with bilinear interpolation, including rotated photographs.
6. Measure local image evidence around the mapped printed positions using the stability module. Store no image or patient record in this module.
7. Return a `developmentalMapping` sidecar, separate from the clinical reading and its signed proof.

Control and test positions are retained separately even when either coloured band is absent. Each marker has an explicit control/test role, a disjoint measurement region in the rectified strip, and a separate `seen`/`not-seen`/`uncertain` vision observation. These observations are not diagnoses. A test-only window retains its empty C location rather than moving C to the visible T band; the existing clinical rule makes a missing-control window invalid, never positive. Disagreeing visibility observations stay uncertain. No-band windows keep both printed positions when the geometry is readable.

Insufficient, malformed, inconsistent or low-resolution mapping evidence returns `unavailable`, never inferred geometry or a fabricated infection result.

## Calibration boundary

Implemented: per-image coordinate normalisation, perspective rectification and image-margin calculation.

Not established: actual dimensions, manufacturer-verified layouts, supplied-device optical calibration, illumination reference values, lot-specific behaviour or clinical thresholds. The report explicitly marks optical calibration as `not-calibrated` and the manufacturer profile as `not-verified`.

The geometric module must not be described as a clinically calibrated reader.

## Verification and current limitation

`npx tsx --test server/cassette-mapping.test.ts server/cassette-vision.test.ts server/line-evidence.test.ts`

The mapping tests use supplied synthetic geometry and real encoded synthetic pixels, alongside the existing reader and measurement tests. Cases include separate C/T regions for C-only, T-only, both-band and no-band images; nearby-marker isolation; and rejection of a positive model summary when C is absent. They establish software behaviour, not real-image OCR accuracy.

A live background smoke test using a correctly cropped older uploaded cassette photo returned a successful existing reading but `developmentalMapping.status = unavailable`. Thus the integration is working and failing closed, but successful automatic mapping on that real photo has NOT been demonstrated. Do not present this as ready for clinical use.

Next required evidence: clear full-cassette photographs of each exact new kit, all printed labels/markers readable, captured in the intended holder/light setup; full manufacturer instructions; and suitable authorised calibration/reference captures.

## Code evidence

- `server/cassette-mapping.ts`: OCR geometry schema, agreement, identity association, automatic marker projection and measurements.
- `server/cassette-mapping-geometry.ts`: quadrilateral validation and projective transformation.
- `server/cassette-vision.ts`: background observation requests and mapping envelope.
- `server/routes.ts`: integrated routes with mapping outside the signed clinical reading.
- `shared/cassette-mapping.ts`: explicit developmental report and calibration status.
