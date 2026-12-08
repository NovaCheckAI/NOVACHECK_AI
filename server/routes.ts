import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPatientSchema, insertTestResultSchema, insertPrescriptionSchema, insertDoctorSchema, insertAdminSchema, insertPharmacySchema } from "@shared/schema";
import { seedSampleData } from "./seed-data";
import { readCassetteImageWithMapping, ReadingError } from "./cassette-vision";
import { registerLineEvidenceRoutes } from "./line-evidence-routes";
import { DISEASES, SCANNABLE_DISEASE_KEYS } from "@shared/diseases";
import type { ScanBandEvidence } from "@shared/scan-evidence";
import { SA_PROVINCES, CLINICIAN_WORKFLOW_VERSIONS, municipalityGroupingKey } from "@shared/clinician-workflow";
import { getCassetteKitProfile, getCassetteKitProfileByCode } from "@shared/cassette-kits";
import { decodeKitCodeFromImage } from "./kit-qr";
import multer from "multer";
import nodemailer from "nodemailer";
import bcrypt from "bcrypt";
import { z } from "zod";
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "crypto";

type SignedClaims = Record<string, unknown> & { type: string; exp: number };

function isScanBandEvidence(value: unknown): value is ScanBandEvidence {
  if (!value || typeof value !== "object") return false;
  const evidence = value as Partial<ScanBandEvidence>;
  if (!Number.isInteger(evidence.width) || evidence.width! < 1 || evidence.width! > 2048 ||
      !Number.isInteger(evidence.height) || evidence.height! < 1 || evidence.height! > 2048 ||
      !Array.isArray(evidence.candidates) || evidence.candidates.length > 24) return false;
  return evidence.candidates.every((candidate) => {
    if (!candidate || typeof candidate !== "object") return false;
    const { x0, x1, y0, y1 } = candidate;
    return [x0, x1, y0, y1].every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1) &&
      x0 < x1 && y0 < y1;
  });
}

function signClaims(claims: SignedClaims): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyClaims(token: string, expectedType: string): SignedClaims | null {
  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret) return null;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const expected = createHmac("sha256", secret).update(payload).digest();
    const supplied = Buffer.from(signature, "base64url");
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SignedClaims;
    return claims.type === expectedType && claims.exp > Date.now() ? claims : null;
  } catch {
    return null;
  }
}

const collectedResultSchema = z.object({
  controlLine: z.enum(["valid", "invalid"]),
  kitProfileId: z.string(),
  kitCode: z.string(),
  panelName: z.string().optional(),
  cassetteType: z.enum(["single", "multiplex"]).optional(),
  windowCount: z.number().int().nonnegative().optional(),
  abbreviationCount: z.number().int().nonnegative().optional(),
  lineCount: z.number().int().nonnegative().optional(),
  printedAbbreviations: z.array(z.string()).optional(),
  confidence: z.number().min(0).max(1).optional(),
  detected: z.array(z.string()),
  results: z.record(z.enum(["positive", "negative", "invalid"])),
  notes: z.string().optional(),
  collectionProof: z.string().optional(),
});

const patientScanCollectionSchema = z.object({
  id: z.string().uuid(),
  identity: z.object({
    mode: z.enum(["anonymous", "named"]),
    sex: z.enum(["Male", "Female"]).optional(),
    age: z.number().int().min(1).max(119).optional(),
    province: z.string().max(100).optional(),
    municipality: z.string().max(150).optional(),
    suburb: z.string().max(150).optional(),
    firstName: z.string().max(100).optional(),
    surname: z.string().max(100).optional(),
    idOrPhone: z.string().max(100).optional(),
  }),
  clinicalContext: z.object({
    treatmentStatus: z.enum(["completed", "missed", "untreated"]).optional(),
    stillHasSymptoms: z.boolean().optional(),
    lastDoseDate: z.string().optional(),
    scenario: z.enum(["too-early", "suspected-failure", "routine-rescreen", "proceed", "untreated"]).optional(),
  }),
  selectedDiseaseKeys: z.array(z.string()).min(1).max(10),
  diseaseScanResults: z.record(collectedResultSchema),
  combinedResult: collectedResultSchema,
}).superRefine((value, ctx) => {
  const allowed = new Set(SCANNABLE_DISEASE_KEYS);
  const unique = new Set(value.selectedDiseaseKeys);
  if (unique.size !== value.selectedDiseaseKeys.length || value.selectedDiseaseKeys.some((key) => !allowed.has(key))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Selected disease list is invalid" });
  }
  const detected = value.combinedResult.detected;
  const detectedSet = new Set(detected);
  const resultKeys = Object.keys(value.combinedResult.results);
  if (detectedSet.size !== detected.length || detected.some((key) => !allowed.has(key)) ||
      detectedSet.size !== unique.size || Array.from(unique).some((key) => !detectedSet.has(key)) ||
      resultKeys.length !== detected.length || detected.some((key) => !Object.prototype.hasOwnProperty.call(value.combinedResult.results, key))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["combinedResult"],
      message: "Combined cassette results must exactly match the detected supported windows",
    });
  }
  for (const key of value.selectedDiseaseKeys) {
    const scan = value.diseaseScanResults[key];
    if (!scan || scan.detected.length !== 1 || scan.detected[0] !== key ||
        Object.keys(scan.results).length !== 1 || !scan.results[key] || typeof scan.collectionProof !== "string") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Missing individual scan for ${key}` });
    }
    if (scan?.controlLine === "invalid" && scan.results[key] !== "invalid") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid control cannot have a valid result for ${key}` });
    }
    if (scan && value.combinedResult.results[key] !== scan.results[key]) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["diseaseScanResults", key], message: "Per-window and combined results do not match" });
    }
  }
  if (Object.keys(value.diseaseScanResults).length !== value.selectedDiseaseKeys.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["diseaseScanResults"], message: "Unexpected per-window result entries" });
  }
  const kitProfile = getCassetteKitProfile(value.combinedResult.kitProfileId);
  const selectedKeys = [...value.selectedDiseaseKeys].sort();
  const expectedKeys = kitProfile ? [...kitProfile.diseaseKeys].sort() : [];
  if (!kitProfile || selectedKeys.length !== expectedKeys.length ||
      selectedKeys.some((key, index) => key !== expectedKeys[index]) ||
      value.combinedResult.kitCode !== kitProfile.kitCode ||
      Object.values(value.diseaseScanResults).some((scan) =>
        scan.kitProfileId !== kitProfile.id || scan.kitCode !== kitProfile.kitCode,
      )) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["combinedResult", "kitProfileId"],
      message: "Kit profile and scanned test targets do not match",
    });
  }
});

const clinicianResultsSchema = z.record(z.enum(["positive", "negative", "invalid"])).refine(
  (value) => Object.keys(value).length >= 1 && Object.keys(value).length <= 10,
  "One to ten disease results are required",
);

const clinicianReadingSchema = z.object({
  isCassette: z.literal(true),
  controlLine: z.enum(["valid", "invalid"]),
  panelName: z.string().min(1).max(120),
  cassetteType: z.enum(["single", "multiplex"]),
  windowCount: z.number().int().min(1).max(20),
  abbreviationCount: z.number().int().min(1).max(20),
  lineCount: z.number().int().min(0).max(100),
  printedAbbreviations: z.array(z.string().min(1).max(30)).max(20),
  confidence: z.number().min(0).max(1),
  detected: z.array(z.enum(SCANNABLE_DISEASE_KEYS as [string, ...string[]])).min(1).max(10),
  results: clinicianResultsSchema,
  notes: z.string().max(500).optional(),
});

const clinicianSessionSchema = z.object({
  patientCode: z.string().regex(/^[A-F0-9]{32}$/),
  workflowVersion: z.enum(CLINICIAN_WORKFLOW_VERSIONS),
  kitType: z.enum(["single", "multiplex"]),
  panelName: z.string().trim().min(1).max(120),
  province: z.enum(SA_PROVINCES),
  municipality: z.string().trim().min(2).max(120).refine((value) => !/[\x00-\x1F\x7F]/.test(value), "Municipality contains unsupported characters"),
  results: clinicianResultsSchema,
  manualResults: clinicianResultsSchema.optional(),
  aiReading: clinicianReadingSchema.optional(),
  aiProof: z.string().max(3000).optional(),
  reviewConfirmed: z.boolean().optional(),
  medicationLogged: z.array(z.string().trim().min(1).max(100)).max(12).optional(),
}).superRefine((value, ctx) => {
  const resultKeys = Object.keys(value.results);
  if (resultKeys.some((key) => !SCANNABLE_DISEASE_KEYS.includes(key))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["results"], message: "Unsupported disease key" });
  }
  if (value.manualResults && Object.keys(value.manualResults).some((key) => !SCANNABLE_DISEASE_KEYS.includes(key))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["manualResults"], message: "Unsupported disease key" });
  }
});

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function sameResults(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return Array.from(keys).every((key) => a[key] === b[key]);
}

function hasResultMismatch(a: Record<string, string>, b: Record<string, string>): boolean {
  return !sameResults(a, b);
}

function weekStartUtc(date: Date): string {
  const day = date.getUTCDay();
  const mondayOffset = (day + 6) % 7;
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - mondayOffset));
  return monday.toISOString().slice(0, 10);
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Email configuration
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER || process.env.GMAIL_USER,
    pass: process.env.EMAIL_PASS || process.env.GMAIL_PASS,
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  registerLineEvidenceRoutes(app);
  const visionHits = new Map<string, number[]>();
  const getActiveDoctorId = async (req: any): Promise<string | undefined> => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const claims = token ? verifyClaims(token, "doctor") : null;
    if (!claims || typeof claims.sub !== "string") return undefined;
    const doctor = await storage.getDoctor(claims.sub);
    return doctor?.isActive === "true" ? doctor.id : undefined;
  };
  const getAnalyticsRole = async (req: any): Promise<"doctor" | "admin" | undefined> => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return undefined;
    const doctorClaims = verifyClaims(token, "doctor");
    if (doctorClaims && typeof doctorClaims.sub === "string") {
      const doctor = await storage.getDoctor(doctorClaims.sub);
      if (doctor?.isActive === "true") return "doctor";
    }
    const adminClaims = verifyClaims(token, "admin");
    if (adminClaims && typeof adminClaims.sub === "string") {
      const admin = await storage.getAdmin(adminClaims.sub);
      if (admin?.isActive === "true") return "admin";
    }
    return undefined;
  };
  const allowVisionRequest = (key: string): boolean => {
    const now = Date.now();
    const recent = (visionHits.get(key) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= 5) return false;
    recent.push(now);
    visionHits.set(key, recent);
    return true;
  };
  const parseVisionImage = (image: unknown): string | null => {
    const match = typeof image === "string"
      ? image.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
      : null;
    if (!match) return null;
    const byteLength = Math.floor((match[2].length * 3) / 4);
    return byteLength > 6 * 1024 * 1024 ? null : image as string;
  };
  
  // Seed sample data route (for development)
  app.post("/api/seed-data", async (req, res) => {
    try {
      await seedSampleData();
      res.json({ message: "Sample data seeded successfully!" });
    } catch (error) {
      console.error("Seeding error:", error);
      res.status(500).json({ message: "Failed to seed sample data" });
    }
  });

  // Generate QR code for test kit
  app.get("/api/qr-code", async (req, res) => {
    try {
      const qrUrl = await storage.generateQRCode();
      res.json({ qrUrl });
    } catch (error) {
      console.error("QR code generation error:", error);
      res.status(500).json({ message: "Failed to generate QR code" });
    }
  });

  // Create patient
  app.post("/api/patients", async (req, res) => {
    try {
      const patientData = insertPatientSchema.parse(req.body);
      const patient = await storage.createPatient(patientData);
      res.json(patient);
    } catch (error) {
      console.error("Patient creation error:", error);
      res.status(400).json({ message: "Invalid patient data" });
    }
  });

  // Get patient by ID
  app.get("/api/patients/:id", async (req, res) => {
    try {
      const patient = await storage.getPatient(req.params.id);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      res.json(patient);
    } catch (error) {
      console.error("Patient retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve patient" });
    }
  });

  // Upload test images - store on server and return IDs
  app.post("/api/upload", upload.array('images', 3), async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files)) {
        return res.status(400).json({ message: "No files uploaded" });
      }

      const imageIds = await Promise.all(
        req.files.map(async (file) => {
          const imageId = await storage.storeImage({
            filename: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            data: file.buffer.toString('base64'),
          });
          return imageId;
        })
      );

      res.json({ imageIds });
    } catch (error) {
      console.error("Image upload error:", error);
      res.status(500).json({ message: "Failed to upload images" });
    }
  });

  // Simple in-memory per-IP rate limiter for the paid vision endpoint.
  const analyzeHits = new Map<string, number[]>();
  const ANALYZE_WINDOW_MS = 60_000;
  const ANALYZE_MAX = 20;
  const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // decoded image size cap

  // Analyse a captured cassette photo with AI vision
  app.post("/api/analyze-cassette", async (req, res) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const hits = (analyzeHits.get(ip) ?? []).filter((t) => now - t < ANALYZE_WINDOW_MS);
      if (hits.length >= ANALYZE_MAX) {
        return res.status(429).json({ message: "Too many attempts. Please wait a minute and try again." });
      }
      hits.push(now);
      analyzeHits.set(ip, hits);

      const { image, targetDiseaseKey, bandEvidence, kitProfileId } = req.body ?? {};
      if (targetDiseaseKey !== undefined) {
        return res.status(400).json({ message: "This scan reads all test windows on the cassette at once" });
      }
      const kitProfile = getCassetteKitProfile(kitProfileId);
      if (!kitProfile) {
        return res.status(400).json({ message: "A supported kit profile is required" });
      }
      if (bandEvidence !== undefined && !isScanBandEvidence(bandEvidence)) {
        return res.status(400).json({ message: "Image band evidence is invalid" });
      }
      const match = typeof image === "string" ? image.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/) : null;
      if (!match) {
        return res.status(400).json({ message: "A JPEG, PNG or WebP image data URL is required" });
      }
      const decodedBytes = Math.floor((match[2].length * 3) / 4);
      if (decodedBytes > MAX_IMAGE_BYTES) {
        return res.status(413).json({ message: "Image is too large. Please retake at a lower resolution." });
      }
      const scannedKitCode = await decodeKitCodeFromImage(image);
      const scannedKitProfile = getCassetteKitProfileByCode(scannedKitCode);
      if (!scannedKitProfile) throw new ReadingError("missing_kit_code");
      if (scannedKitProfile.id !== kitProfile.id) throw new ReadingError("kit_mismatch");
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ message: "AI vision service is not configured" });
      }

      const { reading: visionReading, mapping: developmentalMapping } =
        await readCassetteImageWithMapping(image, bandEvidence, kitProfile);
      const detected = visionReading.detected.filter((key) => SCANNABLE_DISEASE_KEYS.includes(key));
      if (detected.length === 0) throw new ReadingError("no_test_lines");
      const results = Object.fromEntries(detected.map((key) => [key, visionReading.results[key]]));
      const reading = { ...visionReading, detected, results };
      const collectionProofs = Object.fromEntries(detected.map((diseaseKey) => {
        const result = reading.results[diseaseKey];
        const controlLine = result === "invalid" ? "invalid" : "valid";
        const token = signClaims({
          type: "scan",
          exp: Date.now() + 24 * 60 * 60 * 1000,
          nonce: randomUUID(),
          diseaseKey,
          kitProfileId: kitProfile.id,
          kitCode: kitProfile.kitCode,
          controlLine,
          cassetteControlLine: reading.controlLine,
          result,
        });
        return [diseaseKey, token];
      }));
      res.json({
        ...reading,
        kitProfileId: kitProfile.id,
        kitCode: kitProfile.kitCode,
        collectionProofs,
        developmentalMapping,
      });
    } catch (error) {
      if (error instanceof ReadingError) {
        // Expected "cannot trust this photo" outcomes → ask for a retake.
        return res.status(422).json({ message: error.code });
      }
      console.error("Cassette analysis error:", error);
      res.status(502).json({ message: "Failed to analyse the cassette image" });
    }
  });

  app.post("/api/patient-scan-sessions", async (req, res) => {
    try {
      const data = patientScanCollectionSchema.parse(req.body);
      const proofIds = data.selectedDiseaseKeys.map((key) => {
        const scan = data.diseaseScanResults[key];
        const claims = scan.collectionProof ? verifyClaims(scan.collectionProof, "scan") : null;
        if (!claims ||
            claims.diseaseKey !== key ||
            claims.kitProfileId !== data.combinedResult.kitProfileId ||
            claims.kitCode !== data.combinedResult.kitCode ||
            claims.controlLine !== scan.controlLine ||
            claims.cassetteControlLine !== data.combinedResult.controlLine ||
            claims.result !== scan.results[key] ||
            typeof claims.nonce !== "string") {
          throw new z.ZodError([{ code: z.ZodIssueCode.custom, path: ["diseaseScanResults", key], message: "Scan proof is invalid" }]);
        }
        return { id: claims.nonce, diseaseKey: key };
      });
      const payloadHash = createHash("sha256").update(JSON.stringify(data)).digest("hex");
      const allZonesValid = data.combinedResult.detected.every((key) =>
        data.combinedResult.results[key] === "positive" || data.combinedResult.results[key] === "negative",
      );
      const hasReviewablePositive = data.combinedResult.controlLine === "valid" &&
        allZonesValid &&
        data.combinedResult.detected.some((key) => data.combinedResult.results[key] === "positive");
      const saved = await storage.createPatientScanSession({
        ...data,
        payloadHash,
        combinedResult: {
          ...data.combinedResult,
          review: { status: hasReviewablePositive ? "pending" : "not_required" },
        },
      }, proofIds);
      const updateToken = signClaims({
        type: "scan-update",
        exp: Date.now() + 24 * 60 * 60 * 1000,
        sub: saved.id,
      });
      res.status(201).json({ id: saved.id, createdAt: saved.createdAt, updateToken });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid scan collection data", issues: error.issues });
      }
      if (error instanceof Error && (error.message === "scan_session_conflict" || (error as any).code === "23505")) {
        return res.status(409).json({ message: "This scan collection was already saved with different data" });
      }
      console.error("Patient scan collection error:", error);
      res.status(500).json({ message: "Failed to save scan collection" });
    }
  });

  app.get("/api/patient-scan-sessions/:id/summary", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const claims = token ? verifyClaims(token, "scan-update") : null;
    if (!claims || claims.sub !== req.params.id) {
      return res.status(401).json({ message: "Patient scan session access is invalid or expired" });
    }

    try {
      const session = await storage.getPatientScanSession(req.params.id);
      if (!session) return res.status(404).json({ message: "Patient scan session not found" });
      const combinedResult = (session.combinedResult ?? {}) as Record<string, any>;
      const review = combinedResult.review ?? { status: "unavailable" };
      res.json({
        status: review.status,
        approvedMedications: review.status === "approved" ? review.approvedMedications ?? [] : [],
        patientInstructions: review.status === "approved" ? review.patientInstructions ?? "" : "",
        approvedAt: review.status === "approved" ? review.approvedAt : undefined,
      });
    } catch (error) {
      console.error("Patient scan summary error:", error);
      res.status(500).json({ message: "Could not load the doctor review status" });
    }
  });

  const patientScanApprovalSchema = z.object({
    approvedMedications: z.array(z.object({
      name: z.string().trim().min(1).max(160),
      dose: z.string().trim().min(1).max(160),
      route: z.string().trim().min(1).max(120),
    })).max(12),
    patientInstructions: z.string().trim().max(2000),
  }).refine(
    (value) => value.approvedMedications.length > 0 || value.patientInstructions.length > 0,
    { message: "Add an approved medication or patient instructions" },
  );

  app.get("/api/doctor/patient-scan-reviews/pending", async (req, res) => {
    const doctorId = await getActiveDoctorId(req);
    if (!doctorId) return res.status(401).json({ message: "Doctor authentication required" });

    try {
      const pending = await storage.getPendingPatientScanReviews();
      const safeReading = (reading: unknown) => {
        if (!reading || typeof reading !== "object") return reading;
        const { collectionProof: _collectionProof, ...safe } = reading as Record<string, unknown>;
        return safe;
      };
      res.setHeader("Cache-Control", "no-store");
      res.json(pending.map((session) => ({
        id: session.id,
        createdAt: session.createdAt,
        selectedDiseaseKeys: session.selectedDiseaseKeys,
        clinicalContext: session.clinicalContext,
        diseaseScanResults: Object.fromEntries(
          Object.entries((session.diseaseScanResults ?? {}) as Record<string, unknown>)
            .map(([key, reading]) => [key, safeReading(reading)]),
        ),
        combinedResult: safeReading(session.combinedResult),
      })));
    } catch (error) {
      console.error("Pending patient scan review lookup error:", error);
      res.status(500).json({ message: "Could not load patient scan reviews" });
    }
  });

  app.post("/api/doctor/patient-scan-reviews/:id/approve", async (req, res) => {
    const doctorId = await getActiveDoctorId(req);
    if (!doctorId) return res.status(401).json({ message: "Doctor authentication required" });
    const idResult = z.string().uuid().safeParse(req.params.id);
    const bodyResult = patientScanApprovalSchema.safeParse(req.body);
    if (!idResult.success || !bodyResult.success) {
      return res.status(400).json({
        message: "Invalid patient scan approval",
        issues: bodyResult.success ? undefined : bodyResult.error.issues,
      });
    }

    try {
      const approved = await storage.approvePatientScanReview(
        idResult.data,
        doctorId,
        bodyResult.data.approvedMedications,
        bodyResult.data.patientInstructions,
      );
      if (!approved) {
        return res.status(409).json({ message: "This scan is no longer awaiting review" });
      }
      res.json({ status: "approved", approvedAt: (approved.combinedResult as any)?.review?.approvedAt });
    } catch (error) {
      console.error("Patient scan approval error:", error);
      res.status(500).json({ message: "Could not save the doctor approval" });
    }
  });

  // The anonymous surveillance workflow is retired. Keep its historical rows,
  // but prevent old clients from creating or querying workflow records.
  app.use("/api/clinician", (_req, res) => {
    res.status(410).json({ message: "The clinician aggregation workflow has been retired" });
  });

  // The anonymous code is a random identifier, not a hash of personal data.
  app.post("/api/clinician/code", async (req, res) => {
    try {
      const clinicianId = await getActiveDoctorId(req);
      if (!clinicianId) return res.status(401).json({ message: "Clinician authentication required" });
      res.json({ patientCode: randomBytes(16).toString("hex").toUpperCase() });
    } catch (error) {
      console.error("Anonymous patient code generation error:", error);
      res.status(500).json({ message: "Could not create an anonymous patient code" });
    }
  });

  // AI verification/read endpoints accept the image only in the request body.
  // The image is never written to the database, filesystem, or browser storage.
  app.post("/api/clinician/verify", async (req, res) => {
    try {
      const clinicianId = await getActiveDoctorId(req);
      if (!clinicianId) return res.status(401).json({ message: "Clinician authentication required" });
      if (!allowVisionRequest(clinicianId)) {
        return res.status(429).json({ message: "Too many image checks. Wait a minute and try again." });
      }
      const request = z.object({
        image: z.unknown(),
        workflowVersion: z.enum(["v2.0", "v2.1"]),
        manualResults: clinicianResultsSchema,
      }).parse(req.body);
      const image = parseVisionImage(request.image);
      if (!image) return res.status(400).json({ message: "A JPEG, PNG, or WebP image under 6 MB is required" });
      if (Object.keys(request.manualResults).some((key) => !SCANNABLE_DISEASE_KEYS.includes(key))) {
        return res.status(400).json({ message: "Unsupported disease result" });
      }
      if (!process.env.OPENAI_API_KEY) return res.status(503).json({ message: "AI vision service is not configured" });

      const { reading, mapping: developmentalMapping } = await readCassetteImageWithMapping(image);
      const manualHash = createHash("sha256").update(stableStringify(request.manualResults)).digest("hex");
      const aiProof = signClaims({
        type: "clinician-reading",
        exp: Date.now() + 15 * 60 * 1000,
        sub: clinicianId,
        workflowVersion: request.workflowVersion,
        readingHash: createHash("sha256").update(stableStringify(reading)).digest("hex"),
        manualHash,
      });
      res.json({
        reading,
        aiProof,
        developmentalMapping,
        mismatch: hasResultMismatch(request.manualResults, reading.results),
        retestRecommended: hasResultMismatch(request.manualResults, reading.results) || reading.controlLine === "invalid",
      });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid image verification request" });
      if (error instanceof ReadingError) return res.status(422).json({ message: error.code });
      console.error("Clinician cassette verification error:", error);
      res.status(502).json({ message: "Could not verify this cassette image" });
    }
  });

  app.post("/api/clinician/read", async (req, res) => {
    try {
      const clinicianId = await getActiveDoctorId(req);
      if (!clinicianId) return res.status(401).json({ message: "Clinician authentication required" });
      if (!allowVisionRequest(clinicianId)) {
        return res.status(429).json({ message: "Too many image checks. Wait a minute and try again." });
      }
      const request = z.object({
        image: z.unknown(),
        workflowVersion: z.enum(["v2.2", "v2.3"]),
      }).parse(req.body);
      const image = parseVisionImage(request.image);
      if (!image) return res.status(400).json({ message: "A JPEG, PNG, or WebP image under 6 MB is required" });
      if (!process.env.OPENAI_API_KEY) return res.status(503).json({ message: "AI vision service is not configured" });

      const { reading, mapping: developmentalMapping } = await readCassetteImageWithMapping(image);
      const aiProof = signClaims({
        type: "clinician-reading",
        exp: Date.now() + 15 * 60 * 1000,
        sub: clinicianId,
        workflowVersion: request.workflowVersion,
        readingHash: createHash("sha256").update(stableStringify(reading)).digest("hex"),
      });
      res.json({ reading, aiProof, developmentalMapping });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid image reading request" });
      if (error instanceof ReadingError) return res.status(422).json({ message: error.code });
      console.error("Clinician cassette reading error:", error);
      res.status(502).json({ message: "Could not read this cassette image" });
    }
  });

  app.post("/api/clinician/sessions", async (req, res) => {
    try {
      const clinicianId = await getActiveDoctorId(req);
      if (!clinicianId) return res.status(401).json({ message: "Clinician authentication required" });
      const data = clinicianSessionSchema.parse(req.body);
      const isManualVersion = ["v1", "v2.0", "v2.1"].includes(data.workflowVersion);
      const needsMedication = ["v2.1", "v2.2", "v2.3"].includes(data.workflowVersion);
      const isAiVersion = data.workflowVersion !== "v1";

      if (isManualVersion) {
        if (!data.manualResults || !sameResults(data.results, data.manualResults)) {
          return res.status(400).json({ message: "Manual results must match the recorded clinician results" });
        }
        const count = Object.keys(data.manualResults).length;
        if ((data.kitType === "single" && count !== 1) || (data.kitType === "multiplex" && count < 2)) {
          return res.status(400).json({ message: "Result count does not match the selected kit type" });
        }
      }
      if (needsMedication && (!data.medicationLogged || data.medicationLogged.length < 1)) {
        return res.status(400).json({ message: "Record medication or choose “No medication prescribed”" });
      }
      if (["v2.2", "v2.3"].includes(data.workflowVersion) && data.reviewConfirmed !== true) {
        return res.status(400).json({ message: "Clinician review confirmation is required" });
      }

      let aiReading: z.infer<typeof clinicianReadingSchema> | undefined;
      if (isAiVersion) {
        if (!data.aiReading || !data.aiProof) return res.status(400).json({ message: "Complete image analysis before saving" });
        const proof = verifyClaims(data.aiProof, "clinician-reading");
        const readingHash = createHash("sha256").update(stableStringify(data.aiReading)).digest("hex");
        if (!proof || proof.sub !== clinicianId || proof.workflowVersion !== data.workflowVersion || proof.readingHash !== readingHash) {
          return res.status(401).json({ message: "Image analysis expired or does not match this clinician session" });
        }
        if (data.aiReading.detected.some((key) => !SCANNABLE_DISEASE_KEYS.includes(key)) ||
            !sameResults(data.aiReading.results, Object.fromEntries(data.aiReading.detected.map((key) => [key, data.aiReading!.results[key]])))) {
          return res.status(400).json({ message: "AI disease inventory is invalid" });
        }
        if (["v2.0", "v2.1"].includes(data.workflowVersion)) {
          const manualHash = createHash("sha256").update(stableStringify(data.manualResults)).digest("hex");
          if (proof.manualHash !== manualHash) {
            return res.status(401).json({ message: "Manual results changed after image verification; run verification again" });
          }
        } else {
          if (data.aiReading.cassetteType !== data.kitType) {
            return res.status(400).json({ message: "Kit type must match the AI-identified cassette" });
          }
          if (!sameResults(data.results, data.aiReading.results)) {
            // In automated versions, clinicians can correct a result after review,
            // but the saved AI and clinician records must cover the same windows.
            if (!Object.keys(data.results).every((key) => Object.hasOwn(data.aiReading!.results, key)) ||
                !Object.keys(data.aiReading.results).every((key) => Object.hasOwn(data.results, key))) {
              return res.status(400).json({ message: "Reviewed results must cover the AI-identified disease windows" });
            }
          }
        }
        aiReading = data.aiReading;
      } else if (data.aiReading || data.aiProof || data.manualResults === undefined) {
        return res.status(400).json({ message: "Version 1 requires manual results and does not accept AI output" });
      }

      const mismatch = aiReading
        ? hasResultMismatch(data.manualResults ?? data.results, aiReading.results) ||
          aiReading.cassetteType !== data.kitType ||
          (["v2.2", "v2.3"].includes(data.workflowVersion) && hasResultMismatch(data.results, aiReading.results))
        : false;
      const hasInvalidResult = Object.values(data.results).includes("invalid");
      const retestRecommended = mismatch || hasInvalidResult || aiReading?.controlLine === "invalid";

      let protocolRecommendations: unknown[] = [];
      if (data.workflowVersion === "v2.3" && aiReading?.controlLine === "valid" && !hasInvalidResult) {
        protocolRecommendations = Object.entries(data.results)
          .filter(([, result]) => result === "positive")
          .flatMap(([key]) => {
            const disease = DISEASES.find((entry) => entry.key === key);
            return disease ? [{ diseaseKey: key, diseaseLabel: disease.label, plan: disease.getTreatment({ safety: "standard" }) }] : [];
          });
      }

      const persistedAiReading = aiReading
        ? Object.fromEntries(Object.entries(aiReading).filter(([key]) => key !== "notes"))
        : null;
      const saved = await storage.createClinicianTestSession({
        id: randomUUID(),
        patientCode: data.patientCode,
        clinicianId,
        workflowVersion: data.workflowVersion,
        kitType: data.kitType,
        panelName: ["v2.2", "v2.3"].includes(data.workflowVersion) ? aiReading!.panelName : data.panelName,
        province: data.province,
        municipality: data.municipality.replace(/\s+/g, " "),
        results: data.results,
        manualResults: data.manualResults ?? null,
        aiResults: aiReading?.results ?? null,
        aiReading: persistedAiReading,
        medicationLogged: data.medicationLogged ?? null,
        protocolRecommendations,
        verificationMismatch: mismatch,
        retestRecommended,
      });
      res.status(201).json({
        id: saved.id,
        patientCode: saved.patientCode,
        workflowVersion: saved.workflowVersion,
        panelName: saved.panelName,
        results: saved.results,
        medicationLogged: saved.medicationLogged,
        protocolRecommendations: saved.protocolRecommendations,
        verificationMismatch: saved.verificationMismatch,
        retestRecommended: saved.retestRecommended,
        createdAt: saved.createdAt,
      });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid clinician session data", issues: error.issues });
      if (error instanceof Error && (error as any).code === "23505") {
        return res.status(409).json({ message: "This anonymous patient code was already used" });
      }
      console.error("Clinician test session save error:", error);
      res.status(500).json({ message: "Could not save this clinician record" });
    }
  });

  app.get("/api/clinician/analytics", async (req, res) => {
    try {
      const role = await getAnalyticsRole(req);
      if (!role) return res.status(401).json({ message: "Clinician or administrator authentication required" });
      const daysParam = String(req.query.days ?? "90");
      const days = daysParam === "all" ? null : Number(daysParam);
      if (days !== null && ![30, 90, 365].includes(days)) {
        return res.status(400).json({ message: "days must be 30, 90, 365, or all" });
      }
      const end = new Date();
      const start = days === null ? undefined : new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
      const sessions = await storage.getClinicianTestSessions(start, end);
      const totalTests = sessions.length;
      let validTests = 0;
      let positiveTests = 0;
      let mismatchCount = 0;
      const diseases = new Map<string, { positive: number; negative: number; invalid: number }>();
      const regions = new Map<string, { province: string; municipality: string; tests: number; positiveTests: number; validTests: number }>();
      const weeks = new Map<string, { tests: number; positiveTests: number; validTests: number }>();

      for (const session of sessions) {
        const results = session.results as Record<string, string>;
        const hasInvalid = Object.values(results).includes("invalid");
        const isPositive = Object.values(results).includes("positive");
        if (!hasInvalid) {
          validTests += 1;
          if (isPositive) positiveTests += 1;
        }
        if (session.verificationMismatch) mismatchCount += 1;

        const regionKey = `${session.province}\u0000${municipalityGroupingKey(session.municipality)}`;
        const region = regions.get(regionKey) ?? {
          province: session.province,
          municipality: session.municipality,
          tests: 0,
          positiveTests: 0,
          validTests: 0,
        };
        region.tests += 1;
        if (!hasInvalid) {
          region.validTests += 1;
          if (isPositive) region.positiveTests += 1;
        }
        regions.set(regionKey, region);

        const week = weekStartUtc(session.createdAt ?? new Date());
        const weekData = weeks.get(week) ?? { tests: 0, positiveTests: 0, validTests: 0 };
        weekData.tests += 1;
        if (!hasInvalid) {
          weekData.validTests += 1;
          if (isPositive) weekData.positiveTests += 1;
        }
        weeks.set(week, weekData);

        for (const [key, result] of Object.entries(results)) {
          const counts = diseases.get(key) ?? { positive: 0, negative: 0, invalid: 0 };
          if (result === "positive" || result === "negative" || result === "invalid") counts[result] += 1;
          diseases.set(key, counts);
        }
      }

      const nationalRate = validTests ? positiveTests / validTests : 0;
      const byGeography = Array.from(regions.values())
        // Suppress cells with fewer than five positive or non-positive valid records.
        .filter((entry) => entry.positiveTests >= 5 && entry.validTests - entry.positiveTests >= 5)
        .map((entry) => ({
          province: entry.province,
          municipality: entry.municipality,
          tests: entry.validTests,
          positiveTests: entry.positiveTests,
          positivityRate: entry.validTests ? entry.positiveTests / entry.validTests : 0,
          exploratoryHotspot: entry.validTests >= 10 && entry.positiveTests >= 5 &&
            entry.validTests > 0 && entry.positiveTests / entry.validTests >= nationalRate * 2,
        }))
        .sort((a, b) => b.positiveTests - a.positiveTests || b.positivityRate - a.positivityRate);

      const byDisease = Array.from(diseases.entries())
        .map(([key, counts]) => {
          const observations = counts.positive + counts.negative + counts.invalid;
          return {
            diseaseKey: key,
            diseaseLabel: DISEASES.find((entry) => entry.key === key)?.label ?? key,
            positive: counts.positive,
            negative: counts.negative,
            invalid: counts.invalid >= 5 ? counts.invalid : null,
            positivityRate: counts.positive + counts.negative
              ? counts.positive / (counts.positive + counts.negative)
              : 0,
          };
        })
        // Do not reveal small positive or negative outcome cells via a rate.
        .filter((entry) => entry.positive >= 5 && entry.negative >= 5)
        .sort((a, b) => b.positive - a.positive);

      const weeklyTrend = Array.from(weeks.entries())
        .filter(([, value]) => value.positiveTests >= 5 && value.validTests - value.positiveTests >= 5)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([weekStart, value]) => ({ weekStart, tests: value.validTests, positiveTests: value.positiveTests }));

      res.json({
        days: daysParam,
        totalTests,
        validTests,
        positiveTests,
        overallPositivityRate: validTests ? positiveTests / validTests : 0,
        verificationMismatchCount: mismatchCount >= 5 && totalTests - mismatchCount >= 5 ? mismatchCount : null,
        byGeography,
        exploratoryHotspots: byGeography.filter((entry) => entry.exploratoryHotspot),
        byDisease,
        weeklyTrend,
        privacyNote: "Outcome groups smaller than five are suppressed from geographic, disease, and weekly breakdowns. Exploratory hotspots are not outbreak determinations.",
      });
    } catch (error) {
      console.error("Clinician analytics error:", error);
      res.status(500).json({ message: "Could not load anonymized clinician analytics" });
    }
  });

  app.patch("/api/patient-scan-sessions/:id/clinical-context", async (req, res) => {
    try {
      const id = z.string().uuid().parse(req.params.id);
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
      const claims = token ? verifyClaims(token, "scan-update") : null;
      if (!claims || claims.sub !== id) {
        return res.status(401).json({ message: "Scan update authorization required" });
      }
      const updates = z.object({
        safetyCategory: z.enum(["standard", "pregnant", "allergy"]).optional(),
        redFlags: z.object({
          abdominalPain: z.boolean(),
          swollenJoints: z.boolean(),
        }).optional(),
      }).refine((value) => value.safetyCategory !== undefined || value.redFlags !== undefined, {
        message: "At least one clinical context field is required",
      }).parse(req.body);
      const updated = await storage.updatePatientScanClinicalContext(id, updates);
      if (!updated) return res.status(404).json({ message: "Scan collection not found" });
      res.json({ id: updated.id });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid clinical context" });
      console.error("Patient scan context update error:", error);
      res.status(500).json({ message: "Failed to update clinical context" });
    }
  });

  // Get image by ID
  app.get("/api/images/:id", async (req, res) => {
    try {
      const image = await storage.getImage(req.params.id);
      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }
      
      const buffer = Buffer.from(image.data, 'base64');
      res.set({
        'Content-Type': image.mimetype,
        'Content-Length': buffer.length,
      });
      res.send(buffer);
    } catch (error) {
      console.error("Image retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve image" });
    }
  });

  // Generate PDF report for test results
  app.get("/api/test-results/:id/pdf", async (req, res) => {
    try {
      const testResult = await storage.getTestResult(req.params.id);
      if (!testResult) {
        return res.status(404).json({ message: "Test result not found" });
      }

      const patient = await storage.getPatient(testResult.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }

      // Generate simple text-based PDF content
      const pdfContent = generatePDFContent(patient, testResult);
      
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="test-results-${patient.firstName}-${patient.lastName}.pdf"`,
      });
      
      // For now, return plain text (in a real implementation, you'd use a PDF library)
      res.send(pdfContent);
    } catch (error) {
      console.error("PDF generation error:", error);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  // Create test results
  app.post("/api/test-results", async (req, res) => {
    try {
      const testResultData = insertTestResultSchema.parse(req.body);
      const testResult = await storage.createTestResult(testResultData);
      res.json(testResult);
    } catch (error) {
      console.error("Test result creation error:", error);
      res.status(400).json({ message: "Invalid test result data" });
    }
  });

  // Get test results by patient
  app.get("/api/test-results/patient/:patientId", async (req, res) => {
    try {
      const testResults = await storage.getTestResultsByPatient(req.params.patientId);
      res.json(testResults);
    } catch (error) {
      console.error("Test results retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve test results" });
    }
  });

  // Submit test results for doctor review (replaces direct prescription creation)
  app.post("/api/submit-for-review", async (req, res) => {
    try {
      const { testResultId, storeInfo } = req.body;
      
      const testResult = await storage.getTestResult(testResultId);
      if (!testResult) {
        return res.status(404).json({ message: "Test result not found" });
      }

      // Check if review already exists
      const existingReviews = await storage.getPendingReviews();
      const existingReview = existingReviews.find(r => r.testResultId === testResultId);
      
      if (existingReview) {
        return res.json({ 
          message: "Test results already submitted for review",
          reviewId: existingReview.id,
          status: "submitted"
        });
      }

      // Create prescription review automatically (done in createTestResult)
      res.json({ 
        message: "Test results submitted for doctor review",
        status: "submitted",
        estimatedReviewTime: "30 minutes"
      });
    } catch (error) {
      console.error("Review submission error:", error);
      res.status(400).json({ message: "Failed to submit for review" });
    }
  });

  // Get prescription by test result
  app.get("/api/prescriptions/test-result/:testResultId", async (req, res) => {
    try {
      const prescription = await storage.getPrescriptionByTestResult(req.params.testResultId);
      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }
      res.json(prescription);
    } catch (error) {
      console.error("Prescription retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve prescription" });
    }
  });

  // Prescription review routes for doctors
  app.get("/api/prescription-reviews/pending", async (req, res) => {
    try {
      const doctorId = req.query.doctorId as string;
      // For direct access, get all pending reviews if no specific doctor ID
      const pendingReviews = await storage.getPendingReviews(doctorId || undefined);
      
      // Get patient and test result details for each review
      const reviewsWithDetails = await Promise.all(
        pendingReviews.map(async (review) => {
          const patient = await storage.getPatient(review.patientId);
          const testResult = await storage.getTestResult(review.testResultId);
          return {
            ...review,
            patient,
            testResult
          };
        })
      );
      
      res.json(reviewsWithDetails);
    } catch (error) {
      console.error("Pending reviews retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve pending reviews" });
    }
  });

  app.get("/api/prescription-reviews/:id", async (req, res) => {
    try {
      const review = await storage.getPrescriptionReview(req.params.id);
      if (!review) {
        return res.status(404).json({ message: "Prescription review not found" });
      }
      
      const patient = await storage.getPatient(review.patientId);
      const testResult = await storage.getTestResult(review.testResultId);
      
      res.json({
        ...review,
        patient,
        testResult
      });
    } catch (error) {
      console.error("Prescription review retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve prescription review" });
    }
  });

  app.put("/api/prescription-reviews/:id/approve", async (req, res) => {
    try {
      const { doctorNotes, approvedMedications } = req.body;
      const reviewId = req.params.id;
      
      const review = await storage.getPrescriptionReview(reviewId);
      if (!review) {
        return res.status(404).json({ message: "Prescription review not found" });
      }
      
      // Update review status to approved
      const updatedReview = await storage.updateReviewStatus(reviewId, "approved", review.assignedDoctorId || undefined, doctorNotes);
      
      // Create the actual prescription
      const prescription = await storage.createPrescription({
        prescriptionReviewId: reviewId,
        testResultId: review.testResultId,
        patientId: review.patientId,
        doctorId: review.assignedDoctorId!,
        approvedMedications: (approvedMedications || review.recommendedMedications) as any,
        doctorNotes,
        storeInfo: review.storeInfo as any
      });
      
      // Send emails to patient and store
      try {
        const patient = await storage.getPatient(review.patientId);
        await sendEScriptToPatient(prescription, patient);
        await sendEScriptToStore(prescription, patient, review.storeInfo);
      } catch (emailError) {
        console.error("Email sending error:", emailError);
        // Continue even if email fails
      }

      res.json({ review: updatedReview, prescription });
    } catch (error) {
      console.error("Prescription approval error:", error);
      res.status(500).json({ message: "Failed to approve prescription" });
    }
  });

  app.put("/api/prescription-reviews/:id/reject", async (req, res) => {
    try {
      const { doctorNotes } = req.body;
      const reviewId = req.params.id;
      
      const review = await storage.getPrescriptionReview(reviewId);
      if (!review) {
        return res.status(404).json({ message: "Prescription review not found" });
      }
      
      const updatedReview = await storage.updateReviewStatus(reviewId, "rejected", review.assignedDoctorId || undefined, doctorNotes);
      
      res.json(updatedReview);
    } catch (error) {
      console.error("Prescription rejection error:", error);
      res.status(500).json({ message: "Failed to reject prescription" });
    }
  });

  // Doctor authentication routes
  app.post("/api/doctors/register", async (req, res) => {
    try {
      const doctorData = insertDoctorSchema.parse(req.body);
      const hashedPassword = await bcrypt.hash(doctorData.password, 12);
      
      const doctor = await storage.createDoctor({
        ...doctorData,
        passwordHash: hashedPassword,
      });
      
      // Don't return password hash
      const { passwordHash, ...doctorResponse } = doctor;
      const doctorToken = signClaims({
        type: "doctor",
        exp: Date.now() + 8 * 60 * 60 * 1000,
        sub: doctor.id,
      });
      res.json({ ...doctorResponse, doctorToken });
    } catch (error: any) {
      console.error("Doctor registration error:", error);
      if (error.message && error.message.includes('duplicate')) {
        res.status(400).json({ message: "Practice number already exists" });
      } else {
        res.status(400).json({ message: "Failed to register doctor" });
      }
    }
  });

  app.post("/api/doctors/login", async (req, res) => {
    try {
      const { practiceNumber, password } = req.body;
      
      if (!practiceNumber || !password) {
        return res.status(400).json({ message: "Practice number and password are required" });
      }

      const doctor = await storage.getDoctorByPracticeNumber(practiceNumber);
      if (!doctor || doctor.isActive !== "true") {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, doctor.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Don't return password hash
      const { passwordHash, ...doctorResponse } = doctor;
      const doctorToken = signClaims({
        type: "doctor",
        exp: Date.now() + 8 * 60 * 60 * 1000,
        sub: doctor.id,
      });
      res.json({ ...doctorResponse, doctorToken });
    } catch (error) {
      console.error("Doctor login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Get all doctors for admin management
  app.get("/api/doctors", async (req, res) => {
    try {
      const doctors = await storage.getAllDoctors();
      // Remove password hashes from response
      const doctorsResponse = doctors.map(({ passwordHash, ...doctor }) => doctor);
      res.json(doctorsResponse);
    } catch (error) {
      console.error("Get doctors error:", error);
      res.status(500).json({ message: "Failed to fetch doctors" });
    }
  });

  // Reset doctor password
  app.post("/api/doctors/:practiceNumber/reset-password", async (req, res) => {
    try {
      const { practiceNumber } = req.params;
      const { newPassword } = req.body;
      
      if (!newPassword) {
        return res.status(400).json({ message: "New password is required" });
      }

      const doctor = await storage.getDoctorByPracticeNumber(practiceNumber);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateDoctorPassword(practiceNumber, hashedPassword);
      
      res.json({ 
        message: "Password reset successfully",
        practiceNumber,
        newPassword // Return the plain password for admin reference
      });
    } catch (error) {
      console.error("Password reset error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Send E-Script emails manually
  app.post("/api/send-escript", async (req, res) => {
    try {
      const { prescriptionId } = req.body;
      
      const prescription = await storage.getPrescription(prescriptionId);
      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }
      
      const patient = await storage.getPatient(prescription.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      
      // Send emails
      await sendEScriptToPatient(prescription, patient);
      await sendEScriptToStore(prescription, patient, prescription.storeInfo);
      
      res.json({ message: "E-Script sent successfully to patient and store" });
    } catch (error) {
      console.error("E-Script sending error:", error);
      res.status(500).json({ message: "Failed to send E-Script" });
    }
  });

  // Admin authentication routes with master admin support
  app.post("/api/admins/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      const admin = await storage.getAdminByUsername(username);
      if (!admin || admin.isActive !== "true") {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, admin.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Don't return password hash
      const { passwordHash, ...adminResponse } = admin;
      const adminToken = signClaims({ type: "admin", exp: Date.now() + 8 * 60 * 60 * 1000, sub: admin.id });
      res.json({ ...adminResponse, adminToken });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Admin Analytics Routes
  app.get("/api/admin/analytics", async (req, res) => {
    try {
      const filters = req.query;
      
      // Get total tests
      const totalTests = await storage.getTotalTestsCount(filters);
      
      // Get total patients
      const totalPatients = await storage.getTotalPatientsCount(filters);
      
      // Get positive cases
      const positiveCases = await storage.getPositiveCasesCount(filters);
      
      // Get this month's tests
      const thisMonthTests = await storage.getThisMonthTestsCount(filters);
      
      res.json({
        totalTests,
        totalPatients,
        positiveCases,
        thisMonthTests
      });
    } catch (error) {
      console.error("Admin analytics error:", error);
      res.status(500).json({ message: "Failed to fetch analytics data" });
    }
  });

  app.get("/api/admin/disease-scan-stats", async (req, res) => {
    try {
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (!token || !verifyClaims(token, "admin")) {
        return res.status(401).json({ message: "Admin authentication required" });
      }
      const statistics = await storage.getDiseaseScanStats(req.query);
      res.json(statistics);
    } catch (error) {
      console.error("Disease scan statistics error:", error);
      res.status(500).json({ message: "Failed to fetch disease scan statistics" });
    }
  });

  app.get("/api/admin/monthly-stats", async (req, res) => {
    try {
      const filters = req.query;
      const monthlyStats = await storage.getMonthlyStats(filters);
      res.json(monthlyStats);
    } catch (error) {
      console.error("Monthly stats error:", error);
      res.status(500).json({ message: "Failed to fetch monthly statistics" });
    }
  });

  app.get("/api/admin/yearly-stats", async (req, res) => {
    try {
      const filters = req.query;
      const yearlyStats = await storage.getYearlyStats(filters);
      res.json(yearlyStats);
    } catch (error) {
      console.error("Yearly stats error:", error);
      res.status(500).json({ message: "Failed to fetch yearly statistics" });
    }
  });

  app.get("/api/admin/preeclampsia-risk", async (req, res) => {
    try {
      const filters = req.query;
      const preEclampsiaData = await storage.getPreEclampsiaRisk(filters);
      res.json(preEclampsiaData);
    } catch (error) {
      console.error("Pre-eclampsia risk error:", error);
      res.status(500).json({ message: "Failed to fetch pre-eclampsia risk data" });
    }
  });

  // Geographic Analytics Routes
  app.get("/api/admin/geographic-stats", async (req, res) => {
    try {
      const filters = req.query;
      const geoStats = await storage.getGeographicStats(filters);
      res.json(geoStats);
    } catch (error) {
      console.error("Geographic stats error:", error);
      res.status(500).json({ message: "Failed to fetch geographic data" });
    }
  });

  app.get("/api/admin/province-stats", async (req, res) => {
    try {
      const filters = req.query;
      const provinceStats = await storage.getProvinceStats(filters);
      res.json(provinceStats);
    } catch (error) {
      console.error("Province stats error:", error);
      res.status(500).json({ message: "Failed to fetch province data" });
    }
  });

  app.get("/api/admin/city-stats", async (req, res) => {
    try {
      const filters = req.query;
      const province = req.query.province as string;
      const cityStats = await storage.getCityStats(province, filters);
      res.json(cityStats);
    } catch (error) {
      console.error("City stats error:", error);
      res.status(500).json({ message: "Failed to fetch city data" });
    }
  });

  // Admin creation endpoint (for initial setup)
  app.post("/api/admins/create", async (req, res) => {
    try {
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (!token || !verifyClaims(token, "admin")) {
        return res.status(401).json({ message: "Admin authentication required" });
      }
      const { firstName, lastName, username, email, password } = req.body;
      
      if (!firstName || !lastName || !username || !password) {
        return res.status(400).json({ message: "All fields are required" });
      }

      // Check if admin already exists
      const existingAdmin = await storage.getAdminByUsername(username);
      if (existingAdmin) {
        return res.status(409).json({ message: "Admin already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);
      
      // Create admin
      const admin = await storage.createAdmin({
        firstName,
        lastName,
        username,
        email,
        passwordHash: hashedPassword,
        role: "admin",
        isActive: "true"
      });

      // Don't return password hash
      const { passwordHash, ...adminResponse } = admin;
      res.json(adminResponse);
    } catch (error) {
      console.error("Admin creation error:", error);
      res.status(500).json({ message: "Failed to create admin" });
    }
  });

  // Public endpoint for pharmacies (for patient store selection)
  app.get("/api/public/pharmacies", async (req, res) => {
    try {
      const pharmacies = await storage.getActivePharmacies();
      // Return only necessary fields for public use
      const publicPharmacies = pharmacies.map(p => ({
        id: p.id,
        name: p.name,
        address: p.address,
        city: p.city,
        province: p.province,
        phoneNumber: p.phoneNumber,
        email: p.email,
        operatingHours: p.operatingHours
      }));
      res.json(publicPharmacies);
    } catch (error) {
      console.error("Get public pharmacies error:", error);
      res.status(500).json({ message: "Failed to get pharmacies" });
    }
  });

  // Pharmacy admin authentication
  const PHARMACY_ADMIN_TOKEN = "pharmacy_admin_token_nexus2024";
  
  app.post("/api/pharmacy/auth", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      // Pharmacy management portal is operated by the admin
      if (username === "Admin1" && password === "NovaCheck1") {
        res.json({ 
          success: true, 
          message: "Authentication successful",
          token: PHARMACY_ADMIN_TOKEN,
          user: { username: "Admin1", role: "pharmacy_admin" }
        });
      } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
      }
    } catch (error) {
      console.error("Pharmacy auth error:", error);
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  // Middleware to verify pharmacy admin access
  const verifyPharmacyAdmin = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader !== `Bearer ${PHARMACY_ADMIN_TOKEN}`) {
      return res.status(401).json({ message: "Unauthorized - Admin access required" });
    }
    next();
  };

  // Get all active pharmacies (protected)
  app.get("/api/pharmacies", verifyPharmacyAdmin, async (req, res) => {
    try {
      const pharmacies = await storage.getActivePharmacies();
      res.json(pharmacies.map(({ passwordHash, ...p }) => p));
    } catch (error) {
      console.error("Get pharmacies error:", error);
      res.status(500).json({ message: "Failed to get pharmacies" });
    }
  });

  // Get single pharmacy (protected)
  app.get("/api/pharmacies/:id", verifyPharmacyAdmin, async (req, res) => {
    try {
      const pharmacy = await storage.getPharmacy(req.params.id);
      if (!pharmacy) {
        return res.status(404).json({ message: "Pharmacy not found" });
      }
      const { passwordHash, ...pharmacyResponse } = pharmacy;
      res.json(pharmacyResponse);
    } catch (error) {
      console.error("Get pharmacy error:", error);
      res.status(500).json({ message: "Failed to get pharmacy" });
    }
  });

  // Create new pharmacy with its own login credentials (protected — admin only)
  app.post("/api/pharmacies", verifyPharmacyAdmin, async (req, res) => {
    try {
      const { password, ...pharmacyData } = insertPharmacySchema.parse(req.body);

      if (!pharmacyData.username) {
        return res.status(400).json({ message: "A username is required for the pharmacy login" });
      }
      const existing = await storage.getPharmacyByUsername(pharmacyData.username);
      if (existing) {
        return res.status(409).json({ message: "That username is already taken" });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const pharmacy = await storage.createPharmacy({ ...pharmacyData, passwordHash });
      const { passwordHash: _omit, ...pharmacyResponse } = pharmacy;
      res.json(pharmacyResponse);
    } catch (error) {
      console.error("Create pharmacy error:", error);
      res.status(400).json({ message: "Invalid pharmacy data" });
    }
  });

  // Per-pharmacy login — each pharmacy signs in with its own credentials
  app.post("/api/pharmacies/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      const pharmacy = await storage.getPharmacyByUsername(username);
      if (!pharmacy || !pharmacy.passwordHash || pharmacy.isActive !== "true") {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      const isValidPassword = await bcrypt.compare(password, pharmacy.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      const { passwordHash, ...pharmacyResponse } = pharmacy;
      res.json({ success: true, token: PHARMACY_ADMIN_TOKEN, pharmacy: pharmacyResponse });
    } catch (error) {
      console.error("Pharmacy login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Update pharmacy (protected)
  app.patch("/api/pharmacies/:id", verifyPharmacyAdmin, async (req, res) => {
    try {
      const { password, ...updateData } = insertPharmacySchema.partial().parse(req.body);
      const updates: Record<string, unknown> = { ...updateData };
      if (password) {
        updates.passwordHash = await bcrypt.hash(password, 12);
      }
      const pharmacy = await storage.updatePharmacy(req.params.id, updates as any);
      if (!pharmacy) {
        return res.status(404).json({ message: "Pharmacy not found" });
      }
      const { passwordHash, ...pharmacyResponse } = pharmacy;
      res.json(pharmacyResponse);
    } catch (error) {
      console.error("Update pharmacy error:", error);
      res.status(500).json({ message: "Failed to update pharmacy" });
    }
  });

  // Get prescriptions for a specific pharmacy
  app.get("/api/pharmacies/:id/prescriptions", verifyPharmacyAdmin, async (req, res) => {
    try {
      const pharmacyId = req.params.id;
      const prescriptions = await storage.getPrescriptionsByPharmacy(pharmacyId);
      res.json(prescriptions);
    } catch (error) {
      console.error("Get pharmacy prescriptions error:", error);
      res.status(500).json({ message: "Failed to get prescriptions" });
    }
  });

  // Mark prescription as fulfilled by pharmacy
  app.patch("/api/prescriptions/:id/fulfill", verifyPharmacyAdmin, async (req, res) => {
    try {
      const prescriptionId = req.params.id;
      const prescription = await storage.fulfillPrescription(prescriptionId);
      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }
      res.json(prescription);
    } catch (error) {
      console.error("Fulfill prescription error:", error);
      res.status(500).json({ message: "Failed to fulfill prescription" });
    }
  });

  // Get all prescriptions for admin dashboard (statistics)
  app.get("/api/pharmacy-admin/prescriptions", verifyPharmacyAdmin, async (req, res) => {
    try {
      const prescriptions = await storage.getAllPrescriptions();
      res.json(prescriptions);
    } catch (error) {
      console.error("Get all prescriptions error:", error);
      res.status(500).json({ message: "Failed to get prescriptions" });
    }
  });

  // Deactivate pharmacy (protected)
  app.delete("/api/pharmacies/:id", verifyPharmacyAdmin, async (req, res) => {
    try {
      const pharmacy = await storage.deactivatePharmacy(req.params.id);
      if (!pharmacy) {
        return res.status(404).json({ message: "Pharmacy not found" });
      }
      res.json({ message: "Pharmacy deactivated successfully" });
    } catch (error) {
      console.error("Deactivate pharmacy error:", error);
      res.status(500).json({ message: "Failed to deactivate pharmacy" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to generate PDF content
function generatePDFContent(patient: any, testResult: any): string {
  const formatResult = (result: string) => {
    if (result === 'positive') return 'POSITIVE';
    if (result === 'negative') return 'NEGATIVE';
    if (result === 'invalid') return 'INVALID';
    return 'NOT SET';
  };

  let content = `
NOVACHECK AI - STI TEST RESULTS
Test. Know. Treat.
===============================

PATIENT INFORMATION:
Name: ${patient.firstName} ${patient.lastName}
Date of Birth: ${patient.dateOfBirth}
Phone: ${patient.phoneNumber}
Email: ${patient.email}
Test Date: ${new Date(testResult.createdAt).toLocaleDateString()}

STD BLOOD PANEL 1 RESULTS:
`;

  if (testResult.stdResults) {
    const std = testResult.stdResults;
    content += `
- Gonorrhea: ${formatResult(std.gonorrhea)}
- Gardnerella: ${formatResult(std.gardnerella)}
- TV (Trichomonas): ${formatResult(std.tv)}
- Candidiasis: ${formatResult(std.candidiasis)}
- CT (Chlamydia): ${formatResult(std.ct)}
- MG (Mycoplasma): ${formatResult(std.mg)}
`;
  }

  content += `
STD BLOOD PANEL 2 RESULTS:
`;

  if (testResult.bloodResults) {
    const blood = testResult.bloodResults;
    content += `
- HSV1: ${formatResult(blood.hsv1)}
- HSV2: ${formatResult(blood.hsv2)}
- HIV: ${formatResult(blood.hiv)}
- Syphilis: ${formatResult(blood.syphilis)}
`;
  }

  content += `

IMPORTANT NOTES:
- These results are for informational purposes only
- Consult with a healthcare provider for medical advice
- Complete any prescribed treatments as directed
- Partner notification may be required for positive results

Generated on: ${new Date().toLocaleString()}
Reference: ${testResult.id}

===============================
NOVACHECK AI - Confidential Medical Report
`;

  return content;
}

function generateMedications(testResult: any) {
  const medications = [];
  
  // Check urine results
  if (testResult.urineResults) {
    if (testResult.urineResults.ct === 'positive') {
      medications.push({
        pathogen: 'Chlamydia Trachomatis',
        medication: 'Azithromycin 1g single dose',
        instructions: 'Take as single dose with food'
      });
    }
    if (testResult.urineResults.uu === 'positive') {
      medications.push({
        pathogen: 'Ureaplasma Urealyticum',
        medication: 'Doxycycline 100mg twice daily for 7 days',
        instructions: 'Take with food, avoid dairy products'
      });
    }
    if (testResult.urineResults.mh === 'positive') {
      medications.push({
        pathogen: 'Mycoplasma Hominis',
        medication: 'Doxycycline 100mg twice daily for 7 days',
        instructions: 'Take with food, avoid dairy products'
      });
    }
  }

  // Check blood results
  if (testResult.bloodResults) {
    if (testResult.bloodResults.hiv === 'positive') {
      medications.push({
        pathogen: 'HIV',
        medication: 'Immediate referral to HIV specialist',
        instructions: 'Contact HIV clinic for immediate consultation'
      });
    }
    if (testResult.bloodResults.hsv2 === 'positive') {
      medications.push({
        pathogen: 'Herpes Simplex Virus 2',
        medication: 'Acyclovir 400mg three times daily for 7-10 days',
        instructions: 'Start treatment immediately, take with plenty of water'
      });
    }
    if (testResult.bloodResults.tp === 'positive') {
      medications.push({
        pathogen: 'Syphilis',
        medication: 'Benzathine Penicillin G 2.4 million units IM',
        instructions: 'Single intramuscular injection - administered at clinic'
      });
    }
  }

  // Check urethral/vaginal results
  if (testResult.urethralVaginalResults) {
    if (testResult.urethralVaginalResults.ca === 'positive') {
      medications.push({
        pathogen: 'Candida Albicans',
        medication: 'Fluconazole 150mg single dose',
        instructions: 'Take as single dose, may repeat in 3 days if needed'
      });
    }
    if (testResult.urethralVaginalResults.mg === 'positive') {
      medications.push({
        pathogen: 'Mycoplasma Genitalium',
        medication: 'Azithromycin 500mg day 1, then 250mg daily for 4 days',
        instructions: 'Take with food, complete full course'
      });
    }
    if (testResult.urethralVaginalResults.ng === 'positive') {
      medications.push({
        pathogen: 'Neisseria Gonorrhoeae',
        medication: 'Ceftriaxone 500mg IM + Azithromycin 1g oral',
        instructions: 'Single dose combination therapy'
      });
    }
    if (testResult.urethralVaginalResults.tv === 'positive') {
      medications.push({
        pathogen: 'Trichomonas Vaginalis',
        medication: 'Metronidazole 2g single dose',
        instructions: 'Take as single dose, avoid alcohol for 24 hours'
      });
    }
    if (testResult.urethralVaginalResults.bv === 'positive') {
      medications.push({
        pathogen: 'Bacterial Vaginosis',
        medication: 'Metronidazole 500mg twice daily for 7 days',
        instructions: 'Take with food, avoid alcohol during treatment'
      });
    }
  }

  return medications;
}

async function sendPrescriptionToStore(prescription: any, testResult: any) {
  const patient = await storage.getPatient(testResult.patientId);
  
  const emailContent = `
    <h2>NovaLabs DX - New Prescription</h2>
    <p><strong>Reference Number:</strong> ${prescription.referenceNumber}</p>
    <p><strong>Patient:</strong> ${patient?.firstName} ${patient?.lastName}</p>
    <p><strong>ID Number:</strong> ${patient?.idNumber}</p>
    <p><strong>Contact:</strong> ${patient?.mobile}</p>
    
    <h3>Prescribed Medications:</h3>
    <ul>
      ${prescription.medications.map((med: any) => `
        <li>
          <strong>${med.pathogen}:</strong> ${med.medication}<br>
          <em>${med.instructions}</em>
        </li>
      `).join('')}
    </ul>
    
    <p>Please prepare this prescription for patient collection. Patient will present with ID and reference number.</p>
  `;

  // In a real implementation, you would have store email addresses
  const storeEmail = getStoreEmail(prescription.specificStore);
  
  if (storeEmail) {
    await transporter.sendMail({
      from: process.env.EMAIL_USER || 'noreply@novalabs.co.za',
      to: storeEmail,
      subject: `New Prescription - ${prescription.referenceNumber}`,
      html: emailContent,
    });
  }
}

function getStoreEmail(storeName: string): string {
  // In a real implementation, this would be a proper store database lookup
  const storeEmails: { [key: string]: string } = {
    'Dischem - Sandton City': 'pharmacy.sandton@dischem.co.za',
    'Clicks - Rosebank Mall': 'rosebank@clicks.co.za',
    'Pick n Pay - Hyde Park': 'pharmacy.hydepark@pnp.co.za',
    'The Local Choice - Fourways': 'fourways@localpharma.co.za',
  };
  
  return storeEmails[storeName] || 'pharmacy@example.com';
}

// Enhanced E-Script email functions
async function sendEScriptToPatient(prescription: any, patient: any) {
  const emailContent = generatePatientEScriptEmail(prescription, patient);
  
  await transporter.sendMail({
    from: process.env.EMAIL_USER || 'noreply@novalabs.co.za',
    to: patient.email,
    subject: `NovaLabs DX - Your E-Script ${prescription.referenceNumber}`,
    html: emailContent,
  });
}

async function sendEScriptToStore(prescription: any, patient: any, storeInfo: any) {
  const storeName = storeInfo?.storeName || storeInfo?.specificStore || prescription.specificStore;
  
  // First check if storeInfo has a direct pharmacy email (from database pharmacy selection)
  let storeEmail = storeInfo?.pharmacyEmail || storeInfo?.email;
  
  // If no direct email, try the legacy lookup
  if (!storeEmail) {
    storeEmail = getStoreEmail(storeName);
  }
  
  const emailContent = generateStoreEScriptEmail(prescription, patient);
  
  if (storeEmail) {
    await transporter.sendMail({
      from: process.env.EMAIL_USER || 'noreply@novalabs.co.za',
      to: storeEmail,
      subject: `NovaLabs DX - New E-Script ${prescription.referenceNumber}`,
      html: emailContent,
    });
    console.log(`E-Script sent to pharmacy: ${storeName} (${storeEmail})`);
  } else {
    console.log(`No email configured for pharmacy: ${storeName}`);
  }
}

function generatePatientEScriptEmail(prescription: any, patient: any): string {
  const medications = prescription.approvedMedications || [];
  
  return `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #2563EB, #1e40af); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; font-weight: bold;">📋 NovaLabs DX</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 16px;">Your Electronic Prescription</p>
          </div>
          
          <!-- Main Content -->
          <div style="background: white; padding: 25px; border: 1px solid #e9ecef;">
            <h2 style="color: #2563EB; margin-top: 0; border-bottom: 2px solid #e9ecef; padding-bottom: 10px;">📄 Your E-Script is Ready</h2>
            
            <p style="font-size: 16px; margin-bottom: 20px;">Dear <strong>${patient.firstName} ${patient.lastName}</strong>,</p>
            <p>Your electronic prescription has been approved by our medical team and is ready for collection.</p>
            
            <!-- Reference Section -->
            <div style="background: linear-gradient(135deg, #f3f4f6, #e5e7eb); padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563EB;">
              <h3 style="margin-top: 0; color: #2563EB; display: flex; align-items: center;">🔢 Reference Details</h3>
              <div style="background: white; padding: 15px; border-radius: 6px; border: 2px dashed #2563EB;">
                <p style="margin: 0; font-size: 24px; font-weight: bold; color: #2563EB; text-align: center; letter-spacing: 2px;">${prescription.referenceNumber}</p>
                <p style="margin: 5px 0 0 0; text-align: center; color: #6b7280; font-size: 14px;">Present this reference number at the pharmacy</p>
              </div>
            </div>
            
            <!-- Prescribed Medications -->
            ${
              medications.length > 0 
                ? `
                  <div style="margin: 25px 0;">
                    <h3 style="color: #2563EB; display: flex; align-items: center; margin-bottom: 15px;">💊 Prescribed Medications</h3>
                    ${medications.map((med: any, index: number) => `
                      <div style="background: #fef3f3; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin-bottom: 15px;">
                        <div style="display: flex; align-items: center; margin-bottom: 8px;">
                          <span style="background: #dc2626; color: white; border-radius: 50%; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; margin-right: 10px;">${index + 1}</span>
                          <h4 style="margin: 0; color: #dc2626; font-size: 16px;">${med.pathogen}</h4>
                        </div>
                        <p style="margin: 8px 0; font-weight: bold; color: #374151;">📋 <strong>Medication:</strong> ${med.medication}</p>
                        <p style="margin: 8px 0; color: #6b7280;">📝 <strong>Instructions:</strong> ${med.instructions}</p>
                        ${med.hivNote ? `<div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 4px; padding: 10px; margin-top: 10px;"><p style="margin: 0; color: #92400e; font-size: 14px;"><strong>⚠️ Special Note:</strong> ${med.hivNote}</p></div>` : ''}
                        ${med.pregnancyNote ? `<div style="background: #fdf2f8; border: 1px solid #ec4899; border-radius: 4px; padding: 10px; margin-top: 10px;"><p style="margin: 0; color: #be185d; font-size: 14px;"><strong>🤰 Pregnancy Note:</strong> ${med.pregnancyNote}</p></div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                `
                : `
                  <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 20px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0; color: #15803d; font-size: 18px; font-weight: bold;">✅ Good News!</p>
                    <p style="margin: 10px 0 0 0; color: #166534;">All your test results were negative. No medications are required at this time.</p>
                  </div>
                `
            }
            
            <!-- Doctor Notes -->
            ${prescription.doctorNotes ? `
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 15px; margin: 20px 0;">
                <h4 style="margin-top: 0; color: #475569; display: flex; align-items: center;">👨‍⚕️ Doctor's Notes</h4>
                <p style="margin: 0; color: #64748b; font-style: italic;">${prescription.doctorNotes}</p>
              </div>
            ` : ''}
            
            <!-- Collection Instructions -->
            <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 20px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #1d4ed8; display: flex; align-items: center;">🏪 Collection Instructions</h4>
              <ul style="margin: 10px 0; color: #1e40af; padding-left: 20px;">
                <li style="margin-bottom: 8px;"><strong>What to bring:</strong> Valid South African ID and this reference number</li>
                <li style="margin-bottom: 8px;"><strong>Collection period:</strong> Available for 30 days from today</li>
                <li style="margin-bottom: 8px;"><strong>Store location:</strong> Pharmacy/store where you purchased the test kit</li>
                <li style="margin-bottom: 8px;"><strong>Questions:</strong> Contact the pharmacy directly or our support team</li>
              </ul>
            </div>
            
            <!-- Important Reminders -->
            <div style="background: #fef3c7; padding: 15px; border: 1px solid #f59e0b; border-radius: 6px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #92400e; display: flex; align-items: center;">⚠️ Important Reminders</h4>
              <ul style="margin: 0; color: #92400e; padding-left: 20px;">
                <li style="margin-bottom: 5px;">Complete the full course of medication as prescribed</li>
                <li style="margin-bottom: 5px;">Follow-up testing recommended in 2-3 weeks if treatment was required</li>
                <li style="margin-bottom: 5px;">Partner notification and testing advised for positive results</li>
                <li style="margin-bottom: 5px;">Contact healthcare provider if symptoms persist or worsen</li>
                <li style="margin-bottom: 5px;">Keep this email for your records</li>
              </ul>
            </div>
          </div>
          
          <!-- Footer -->
          <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 0 0 8px 8px;">
            <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
              📞 Questions? Contact us at <a href="mailto:support@novalabs.co.za" style="color: #2563EB; text-decoration: none;">support@novalabs.co.za</a>
            </p>
            <p style="margin: 0; color: #9ca3af; font-size: 12px;">
              🔒 Your health information is protected and confidential.<br>
              This is an automated email from NovaLabs DX Health Testing Platform.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}

function generateStoreEScriptEmail(prescription: any, patient: any): string {
  const medications = prescription.approvedMedications || [];
  
  return `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #059669, #047857); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; font-weight: bold;">🏥 NovaLabs DX</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 16px;">New Electronic Prescription</p>
          </div>
          
          <!-- Main Content -->
          <div style="background: white; padding: 25px; border: 1px solid #e9ecef;">
            <h2 style="color: #059669; margin-top: 0; border-bottom: 2px solid #e9ecef; padding-bottom: 10px;">📋 New E-Script for Dispensing</h2>
            
            <p style="font-size: 16px; margin-bottom: 20px;">A new electronic prescription is ready for dispensing at your pharmacy.</p>
            
            <!-- Reference Section -->
            <div style="background: linear-gradient(135deg, #f0fdf4, #dcfce7); padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
              <h3 style="margin-top: 0; color: #059669; display: flex; align-items: center;">🔢 Reference Number</h3>
              <div style="background: white; padding: 15px; border-radius: 6px; border: 2px dashed #059669;">
                <p style="margin: 0; font-size: 24px; font-weight: bold; color: #059669; text-align: center; letter-spacing: 2px;">${prescription.referenceNumber}</p>
              </div>
            </div>
            
            <!-- Patient Information -->
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 20px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #475569; display: flex; align-items: center;">👤 Patient Information</h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                  <p style="margin: 5px 0; color: #64748b;"><strong>Name:</strong> ${patient.firstName} ${patient.lastName}</p>
                  <p style="margin: 5px 0; color: #64748b;"><strong>ID Number:</strong> ${patient.idNumber}</p>
                </div>
                <div>
                  <p style="margin: 5px 0; color: #64748b;"><strong>Phone:</strong> ${patient.mobile}</p>
                  <p style="margin: 5px 0; color: #64748b;"><strong>Email:</strong> ${patient.email}</p>
                </div>
              </div>
            </div>
            
            <!-- Prescribed Medications -->
            ${
              medications.length > 0 
                ? `
                  <div style="margin: 25px 0;">
                    <h3 style="color: #059669; display: flex; align-items: center; margin-bottom: 15px;">💊 Medications to Dispense</h3>
                    ${medications.map((med: any, index: number) => `
                      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin-bottom: 15px;">
                        <div style="display: flex; align-items: center; margin-bottom: 8px;">
                          <span style="background: #dc2626; color: white; border-radius: 50%; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; margin-right: 10px;">${index + 1}</span>
                          <h4 style="margin: 0; color: #dc2626; font-size: 16px;">${med.pathogen}</h4>
                        </div>
                        <p style="margin: 8px 0; font-weight: bold; color: #374151; background: white; padding: 10px; border-radius: 4px;">📋 <strong>Medication:</strong> ${med.medication}</p>
                        <p style="margin: 8px 0; color: #6b7280; background: white; padding: 10px; border-radius: 4px;">📝 <strong>Instructions:</strong> ${med.instructions}</p>
                        ${med.hivNote ? `<div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 4px; padding: 10px; margin-top: 10px;"><p style="margin: 0; color: #92400e; font-size: 14px;"><strong>⚠️ HIV Patient Note:</strong> ${med.hivNote}</p></div>` : ''}
                        ${med.pregnancyNote ? `<div style="background: #fdf2f8; border: 1px solid #ec4899; border-radius: 4px; padding: 10px; margin-top: 10px;"><p style="margin: 0; color: #be185d; font-size: 14px;"><strong>🤰 Pregnancy Note:</strong> ${med.pregnancyNote}</p></div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                `
                : `
                  <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 20px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0; color: #15803d; font-size: 18px; font-weight: bold;">✅ No Medications Required</p>
                    <p style="margin: 10px 0 0 0; color: #166534;">All test results were negative. Patient consultation for information only.</p>
                  </div>
                `
            }
            
            <!-- Doctor Notes -->
            ${prescription.doctorNotes ? `
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 15px; margin: 20px 0;">
                <h4 style="margin-top: 0; color: #1d4ed8; display: flex; align-items: center;">👨‍⚕️ Doctor's Notes</h4>
                <p style="margin: 0; color: #1e40af; font-style: italic; background: white; padding: 10px; border-radius: 4px;">${prescription.doctorNotes}</p>
              </div>
            ` : ''}
            
            <!-- Dispensing Instructions -->
            <div style="background: #fefce8; border: 1px solid #fde047; border-radius: 6px; padding: 20px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #a16207; display: flex; align-items: center;">📋 Dispensing Instructions</h4>
              <ul style="margin: 10px 0; color: #a16207; padding-left: 20px;">
                <li style="margin-bottom: 8px;"><strong>Verification:</strong> Check patient ID matches prescription details</li>
                <li style="margin-bottom: 8px;"><strong>Reference Number:</strong> Patient must provide the reference number above</li>
                <li style="margin-bottom: 8px;"><strong>Counseling:</strong> Provide medication counseling as per standard protocol</li>
                <li style="margin-bottom: 8px;"><strong>Documentation:</strong> Record dispensing in your pharmacy management system</li>
                <li style="margin-bottom: 8px;"><strong>Follow-up:</strong> Advise patient to return if any adverse reactions occur</li>
              </ul>
            </div>
            
            <!-- Contact Information -->
            <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 15px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #475569;">📞 Need Assistance?</h4>
              <p style="margin: 0; color: #64748b;">For any questions about this prescription, contact NovaLabs DX at:</p>
              <p style="margin: 5px 0; color: #64748b;"><strong>Email:</strong> pharmacy-support@novalabs.co.za</p>
              <p style="margin: 5px 0; color: #64748b;"><strong>Phone:</strong> +27 11 555 0123</p>
            </div>
          </div>
          
          <!-- Footer -->
          <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 0 0 8px 8px;">
            <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
              This prescription was generated on: ${new Date().toLocaleString()}
            </p>
            <p style="margin: 0; color: #9ca3af; font-size: 12px;">
              🔒 Confidential medical information - for authorized pharmacy use only.<br>
              NovaLabs DX Electronic Prescription System.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}
