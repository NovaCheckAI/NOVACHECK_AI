import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  idNumber: text("id_number").notNull(),
  mobile: text("mobile").notNull(),
  email: text("email").notNull(),
  age: text("age").notNull(),
  gender: text("gender").notNull(),
  address: text("address"), // Physical address
  educationLevel: text("education_level"), // Highest education level
  sexualPartners: text("sexual_partners"), // Number of sexual partners
  consent: text("consent").notNull(),
  medicalHistory: jsonb("medical_history"), // Chronic conditions and current medications
  createdAt: timestamp("created_at").defaultNow(),
});

export const testResults = pgTable("test_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  stdResults: jsonb("std_results"),
  bloodResults: jsonb("blood_results"),
  uploadedImages: jsonb("uploaded_images"),
  createdAt: timestamp("created_at").defaultNow(),
});

// One completed patient scan journey, including every individually selected
// disease and its AI-assisted cassette reading.
export const patientScanSessions = pgTable("patient_scan_sessions", {
  id: varchar("id").primaryKey(),
  payloadHash: text("payload_hash").notNull(),
  identity: jsonb("identity").notNull(),
  clinicalContext: jsonb("clinical_context"),
  selectedDiseaseKeys: jsonb("selected_disease_keys").notNull(),
  diseaseScanResults: jsonb("disease_scan_results").notNull(),
  combinedResult: jsonb("combined_result").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const patientScanProofs = pgTable("patient_scan_proofs", {
  id: varchar("id").primaryKey(),
  sessionId: varchar("session_id").references(() => patientScanSessions.id, { onDelete: "cascade" }).notNull(),
  diseaseKey: text("disease_key").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Anonymous clinician-entered surveillance records. Cassette images are
// deliberately excluded: only structured observations are persisted.
export const clinicianTestSessions = pgTable("clinician_test_sessions", {
  id: varchar("id").primaryKey(),
  patientCode: varchar("patient_code", { length: 32 }).notNull().unique(),
  clinicianId: varchar("clinician_id").references(() => doctors.id).notNull(),
  workflowVersion: text("workflow_version").notNull(),
  kitType: text("kit_type").notNull(),
  panelName: text("panel_name").notNull(),
  province: text("province").notNull(),
  municipality: text("municipality").notNull(),
  results: jsonb("results").$type<Record<string, "positive" | "negative" | "invalid">>().notNull(),
  manualResults: jsonb("manual_results").$type<Record<string, "positive" | "negative" | "invalid">>(),
  aiResults: jsonb("ai_results").$type<Record<string, "positive" | "negative" | "invalid">>(),
  aiReading: jsonb("ai_reading"),
  medicationLogged: jsonb("medication_logged").$type<string[]>(),
  protocolRecommendations: jsonb("protocol_recommendations"),
  verificationMismatch: boolean("verification_mismatch").notNull().default(false),
  retestRecommended: boolean("retest_recommended").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Image storage table
export const images = pgTable("images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  mimetype: text("mimetype").notNull(),
  size: integer("size").notNull(),
  data: text("data").notNull(), // base64 encoded image data
  patientId: varchar("patient_id").references(() => patients.id),
  testType: text("test_type"), // 'std', 'blood'
  createdAt: timestamp("created_at").defaultNow(),
});

// Doctor/Medical Professional table
export const doctors = pgTable("doctors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  idNumber: text("id_number").notNull(),
  practiceNumber: text("practice_number").notNull().unique(),
  specialization: text("specialization").default("General Practice"),
  institution: text("institution"),
  phoneNumber: text("phone_number"),
  passwordHash: text("password_hash").notNull(),
  isActive: text("is_active").default("true"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Admin table
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  username: text("username").notNull().unique(),
  email: text("email"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").default("admin"),
  isActive: text("is_active").default("true"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Prescription Review Queue - holds prescriptions awaiting doctor approval
export const prescriptionReviews = pgTable("prescription_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testResultId: varchar("test_result_id").references(() => testResults.id).notNull(),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  assignedDoctorId: varchar("assigned_doctor_id").references(() => doctors.id),
  status: text("status").default("pending"), // pending, under_review, approved, rejected
  recommendedMedications: jsonb("recommended_medications"), // Auto-generated from test results
  doctorNotes: text("doctor_notes"),
  reviewedAt: timestamp("reviewed_at"),
  storeInfo: jsonb("store_info"), // Store where test kit was purchased
  priority: text("priority").default("normal"), // normal, urgent
  createdAt: timestamp("created_at").defaultNow(),
});

// Pharmacies table
export const pharmacies = pgTable("pharmacies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  province: text("province").notNull(),
  phoneNumber: text("phone_number"),
  email: text("email"),
  operatingHours: text("operating_hours"),
  username: text("username").unique(),
  passwordHash: text("password_hash"),
  isActive: text("is_active").default("true"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Final approved prescriptions
export const prescriptions = pgTable("prescriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  prescriptionReviewId: varchar("prescription_review_id").references(() => prescriptionReviews.id).notNull(),
  testResultId: varchar("test_result_id").references(() => testResults.id).notNull(),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  doctorId: varchar("doctor_id").references(() => doctors.id).notNull(),
  referenceNumber: text("reference_number").notNull().unique(),
  approvedMedications: jsonb("approved_medications"),
  doctorNotes: text("doctor_notes"),
  digitalSignature: text("digital_signature"), // Doctor's digital signature
  status: text("status").default("approved"), // approved, dispensed, completed
  sentToPatient: text("sent_to_patient").default("false"), // WhatsApp/Email/SMS delivery status
  sentToStore: text("sent_to_store").default("false"), // Store notification status
  storeInfo: jsonb("store_info"),
  createdAt: timestamp("created_at").defaultNow(),
  approvedAt: timestamp("approved_at").defaultNow(),
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
  createdAt: true,
}).extend({
  medicalHistory: z.object({
    // Chronic conditions as checkboxes
    highBloodPressure: z.boolean().optional(),
    diabetes: z.boolean().optional(),
    kidneyDisease: z.boolean().optional(),
    hiv: z.boolean().optional(),
    otherConditions: z.string().optional(),
    
    // Medications
    hasMedications: z.enum(["yes", "no"]),
    medicationsDetails: z.string().optional(),
    
    // Allergies
    hasAllergies: z.enum(["yes", "no"]),
    allergiesDetails: z.string().optional(),
    
    // Previous STI history
    previousStiHistory: z.object({
      hasPreviousSti: z.enum(["yes", "no"]),
      stiTypes: z.object({
        gonorrhea: z.boolean().optional(),
        tv: z.boolean().optional(),
        bv: z.boolean().optional(),
        candida: z.boolean().optional(),
        other: z.string().optional(),
      }).optional(),
      receivedAntibiotics: z.enum(["yes", "no", "unsure"]).optional(),
      completedTreatment: z.enum(["completed", "incomplete", "changed_medication", "unsure"]).optional(),
    }).optional(),

    // Recent symptoms (last 2 weeks)
    recentSymptoms: z.enum(["yes", "no"]),
    recentSymptomsDetails: z.string().optional(),
    
    // Pregnancy and breastfeeding
    pregnancy: z.enum(["yes", "no"]),
    pregnancyTrimester: z.string().optional(),
    breastfeeding: z.enum(["yes", "no"]),
    
    // Pre-eclampsia risk factors
    preeclampsiaHistory: z.enum(["yes", "no"]).optional(),
    firstPregnancy: z.enum(["yes", "no"]).optional(),
    maternalAge: z.enum(["yes", "no"]).optional(),
    
    // Autoimmune disorders (for pregnant women)
    autoimmune: z.object({
      antiphospholipidSyndrome: z.boolean().optional(),
      systemicLupusErythematosus: z.boolean().optional(),
      type1DiabetesMellitus: z.boolean().optional(),
      rheumatoidArthritis: z.boolean().optional(),
      sjogrensyndrome: z.boolean().optional(),
      autoimmuneThyroidDisease: z.boolean().optional(),
    }).optional(),
  }),
});

export const insertTestResultSchema = createInsertSchema(testResults).omit({
  id: true,
  createdAt: true,
});

export const insertDoctorSchema = createInsertSchema(doctors).omit({
  id: true,
  createdAt: true,
  passwordHash: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
  passwordHash: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const insertPrescriptionReviewSchema = createInsertSchema(prescriptionReviews).omit({
  id: true,
  createdAt: true,
});

export const insertPrescriptionSchema = createInsertSchema(prescriptions).omit({
  id: true,
  createdAt: true,
  approvedAt: true,
  referenceNumber: true,
});

export const insertPharmacySchema = createInsertSchema(pharmacies).omit({
  id: true,
  createdAt: true,
  passwordHash: true,
}).extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;
export type TestResult = typeof testResults.$inferSelect;
export type InsertDoctor = z.infer<typeof insertDoctorSchema>;
export type Doctor = typeof doctors.$inferSelect;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Admin = typeof admins.$inferSelect;
export type InsertPrescriptionReview = z.infer<typeof insertPrescriptionReviewSchema>;
export type PrescriptionReview = typeof prescriptionReviews.$inferSelect;
export type InsertPrescription = z.infer<typeof insertPrescriptionSchema>;
export type Prescription = typeof prescriptions.$inferSelect;
export type InsertPharmacy = z.infer<typeof insertPharmacySchema>;
export type Pharmacy = typeof pharmacies.$inferSelect;

export const insertImageSchema = createInsertSchema(images).omit({
  id: true,
  createdAt: true,
});
export type InsertImage = z.infer<typeof insertImageSchema>;
export type Image = typeof images.$inferSelect;

export const insertPatientScanSessionSchema = createInsertSchema(patientScanSessions).omit({
  createdAt: true,
});
export type InsertPatientScanSession = z.infer<typeof insertPatientScanSessionSchema>;
export type PatientScanSession = typeof patientScanSessions.$inferSelect;

export const insertClinicianTestSessionSchema = createInsertSchema(clinicianTestSessions).omit({
  createdAt: true,
});
export type InsertClinicianTestSession = z.infer<typeof insertClinicianTestSessionSchema>;
export type ClinicianTestSession = typeof clinicianTestSessions.$inferSelect;

// Test result schemas
export const stdResultSchema = z.object({
  gonorrhea: z.enum(["positive", "negative", "invalid"]),
  tv: z.enum(["positive", "negative", "invalid"]), // Trichomonas Vaginalis
  bv: z.enum(["positive", "negative", "invalid"]), // Bacterial Vaginosis
  candida: z.enum(["positive", "negative", "invalid"]), // Candida / Yeast Infection
});

export const bloodResultSchema = z.object({
  hsv1: z.enum(["positive", "negative", "invalid"]),
  hsv2: z.enum(["positive", "negative", "invalid"]),
  hiv: z.enum(["positive", "negative", "invalid"]),
  syphilis: z.enum(["positive", "negative", "invalid"]),
});

export type StdResult = z.infer<typeof stdResultSchema>;
export type BloodResult = z.infer<typeof bloodResultSchema>;
