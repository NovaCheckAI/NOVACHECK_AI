import type { Express } from "express";
import { analyseLineEvidence, evidenceInputSchema } from "./line-evidence";

export function registerLineEvidenceRoutes(app: Express) {
  // Separate, intentionally public demonstrator. Never creates a patient scan.
  // Local safeguards, not a substitute for production distributed rate limiting.
  const requests = new Map<string, { count: number; until: number }>();
  let active = 0;
  app.post("/api/development/line-evidence", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const parsed = evidenceInputSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Use a PNG/JPEG/WebP under 3 MB, a valid region, orientation and channel." });
    const now = Date.now();
    for (const [key, value] of Array.from(requests)) if (value.until <= now) requests.delete(key);
    const key = req.ip ?? "unknown";
    const bucket = requests.get(key) ?? { count: 0, until: now + 60_000 };
    if (bucket.count >= 8 || active >= 2 || requests.size >= 1000 && !requests.has(key)) {
      res.set("Retry-After", "60");
      return res.status(429).json({ message: "Measurement limit reached. Please try again in a minute." });
    }
    bucket.count++;
    requests.set(key, bucket);
    active++;
    try {
      const report = await analyseLineEvidence(parsed.data);
      return res.json(report);
    } catch {
      return res.status(422).json({ message: "Image could not be measured. Use a single-frame image below 8 megapixels and a sufficiently large window with background on both sides of the band." });
    } finally { active--; }
  });
}
