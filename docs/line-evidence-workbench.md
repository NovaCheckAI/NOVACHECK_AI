# NovaCheck line-evidence stability workbench

## What now exists

An isolated developmental demonstrator at `/development/line-evidence`, accessible directly for developers and technical assessors, not promoted in routine welcome navigation. It submits actual image pixels to `POST /api/development/line-evidence`. No AI call, patient record write or medication recommendation occurs. Raw metrics are not intended as the clinician-facing result.

An assessor can run labelled synthetic faint-band, isolated-spot and blank images, or upload their own non-identifiable image and select a rectangular window. The server decodes the image itself rather than accepting client-provided band coordinates.

## App-specific algorithm

`server/line-evidence.ts` constructs a darkness or magenta-excess profile over five segments of the selected window. It searches the central area for a localised contrast candidate relative to flanking background regions. It centres a contiguous maximum-score plateau rather than averaging disconnected candidates.

The candidate then undergoes nine offset/width perturbations. A stable-signal label requires support from at least eight variants and four spatial segments, subject to the clipping check. Thresholds are disclosed engineering settings, not learned or clinically validated assay cut-offs. The report includes contrast, background noise, spatial support, every perturbation, limitations, algorithm version, and reproducible SHA-256 fingerprints of the image, settings and report.

The fingerprint is not a signature, proof of physical capture or protection against forgery.

## Demonstration

1. Open the workbench and select **Faint band**.
2. Run the measurement. Inspect the nine variants and five-segment support.
3. Select **Isolated spot**, run again and compare the support.
4. Select **Blank window**, run again. No-localised-signal does not mean negative.
5. Change a measurement setting, rerun, and compare fingerprints.
6. Download the JSON report, which contains no image.

Changing the image, window, orientation or channel invalidates a previous report. Images are transient in browser/server memory; the endpoint does not persist them. Use synthetic or authorised non-identifiable images. API responses are omitted from request logging. Local rate/concurrency limits and decoder limits bound demo work; production deployment needs a separate hardening review.

## What it does not prove

- It is not a kit recogniser, control validator or clinical reader.
- Stable printing, scratches and other optical artifacts can pass.
- It has no labelled clinical evaluation or kit-specific calibration.
- The measurements do not determine infection or treatment.
- Nine perturbations of one image are not nine independent captures.
- Source code and tests establish executable behaviour, not global or South African exclusivity.

## Verification

Run `npx tsx --test server/line-evidence.test.ts`. Tests cover real encoded synthetic images, blank windows, spots, gradients, clipping, orientation, signal channels, determinism, fingerprints, malformed input, decoding limits and the actual Express route.

The existing cassette pipeline remains separate. It must not consume these measurements for clinical decisions without explicit further development and evaluation.

Run `node scripts/test-line-evidence-browser.mjs` with Chromium available to verify separation from welcome navigation, direct workbench access, all three demo submissions, report invalidation, JSON export, upload/error handling and mobile overflow against the running app.
