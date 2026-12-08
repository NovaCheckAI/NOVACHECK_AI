import { 
  type Patient, 
  type InsertPatient, 
  type TestResult, 
  type InsertTestResult, 
  type Prescription, 
  type InsertPrescription,
  type PrescriptionReview,
  type InsertPrescriptionReview,
  type Doctor,
  type InsertDoctor,
  type Admin,
  type InsertAdmin,
  type Image,
  type InsertImage,
  type PatientScanSession,
  type InsertPatientScanSession,
  type Pharmacy,
  type InsertPharmacy,
  type ClinicianTestSession,
  type InsertClinicianTestSession,
  patients,
  testResults,
  prescriptions,
  prescriptionReviews,
  doctors,
  admins,
  images,
  pharmacies,
  patientScanSessions
  ,patientScanProofs,
  clinicianTestSessions
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, desc, gte, lt } from "drizzle-orm";
import QRCode from "qrcode";

export interface IStorage {
  // Patient operations
  getPatient(id: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  
  // Test result operations
  getTestResult(id: string): Promise<TestResult | undefined>;
  getTestResultsByPatient(patientId: string): Promise<TestResult[]>;
  createTestResult(testResult: InsertTestResult): Promise<TestResult>;
  
  // Doctor operations
  getDoctor(id: string): Promise<Doctor | undefined>;
  getDoctorByPracticeNumber(practiceNumber: string): Promise<Doctor | undefined>;
  createDoctor(doctor: Omit<InsertDoctor, 'password'> & { passwordHash: string }): Promise<Doctor>;
  getAllDoctors(): Promise<Doctor[]>;
  updateDoctorPassword(practiceNumber: string, passwordHash: string): Promise<void>;
  
  // Admin operations
  getAdmin(id: string): Promise<Admin | undefined>;
  getAdminByUsername(username: string): Promise<Admin | undefined>;
  createAdmin(admin: Omit<InsertAdmin, 'password'> & { passwordHash: string }): Promise<Admin>;
  
  // Prescription Review operations (Doctor Portal)
  createPrescriptionReview(review: InsertPrescriptionReview): Promise<PrescriptionReview>;
  getPrescriptionReview(id: string): Promise<PrescriptionReview | undefined>;
  getPendingReviews(doctorId?: string): Promise<PrescriptionReview[]>;
  updateReviewStatus(id: string, status: string, doctorId?: string, notes?: string): Promise<PrescriptionReview | undefined>;
  
  // Final Prescription operations
  getPrescription(id: string): Promise<Prescription | undefined>;
  getPrescriptionByTestResult(testResultId: string): Promise<Prescription | undefined>;
  createPrescription(prescription: InsertPrescription): Promise<Prescription>;
  updatePrescriptionStatus(id: string, status: string): Promise<Prescription | undefined>;
  
  // QR code operations
  generateQRCode(): Promise<string>;
  
  // Image operations
  storeImage(image: InsertImage): Promise<string>;
  getImage(id: string): Promise<Image | undefined>;

  // Patient individual disease scan collection
  createPatientScanSession(session: InsertPatientScanSession, proofIds: { id: string; diseaseKey: string }[]): Promise<PatientScanSession>;
  updatePatientScanClinicalContext(id: string, updates: Record<string, unknown>): Promise<PatientScanSession | undefined>;
  getPatientScanSession(id: string): Promise<PatientScanSession | undefined>;
  getPendingPatientScanReviews(): Promise<PatientScanSession[]>;
  approvePatientScanReview(
    id: string,
    doctorId: string,
    approvedMedications: { name: string; dose: string; route: string }[],
    patientInstructions: string,
  ): Promise<PatientScanSession | undefined>;
  getDiseaseScanStats(filters?: any): Promise<any>;

  // Anonymous clinician aggregation workflow
  createClinicianTestSession(session: InsertClinicianTestSession): Promise<ClinicianTestSession>;
  getClinicianTestSessions(startDate?: Date, endDate?: Date): Promise<ClinicianTestSession[]>;
  
  // Admin Analytics operations
  getTotalTestsCount(filters?: any): Promise<number>;
  getTotalPatientsCount(filters?: any): Promise<number>;
  getPositiveCasesCount(filters?: any): Promise<number>;
  getThisMonthTestsCount(filters?: any): Promise<number>;
  getMonthlyStats(filters?: any): Promise<any[]>;
  getYearlyStats(filters?: any): Promise<any[]>;
  getPreEclampsiaRisk(filters?: any): Promise<any>;
  
  // Geographic Analytics operations
  getGeographicStats(filters?: any): Promise<any>;
  getProvinceStats(filters?: any): Promise<any[]>;
  getCityStats(province?: string, filters?: any): Promise<any[]>;
  
  // Pharmacy operations
  getAllPharmacies(): Promise<Pharmacy[]>;
  getActivePharmacies(): Promise<Pharmacy[]>;
  getPharmacy(id: string): Promise<Pharmacy | undefined>;
  getPharmacyByUsername(username: string): Promise<Pharmacy | undefined>;
  createPharmacy(pharmacy: Omit<InsertPharmacy, 'password'> & { passwordHash: string }): Promise<Pharmacy>;
  updatePharmacy(id: string, pharmacy: Partial<InsertPharmacy>): Promise<Pharmacy | undefined>;
  deactivatePharmacy(id: string): Promise<Pharmacy | undefined>;
  
  // Pharmacy prescription operations
  getPrescriptionsByPharmacy(pharmacyId: string): Promise<Prescription[]>;
  getAllPrescriptions(): Promise<Prescription[]>;
  fulfillPrescription(id: string): Promise<Prescription | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Patient operations
  async getPatient(id: string): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient || undefined;
  }

  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const [patient] = await db.insert(patients).values(insertPatient).returning();
    return patient;
  }

  // Test result operations
  async getTestResult(id: string): Promise<TestResult | undefined> {
    const [testResult] = await db.select().from(testResults).where(eq(testResults.id, id));
    return testResult || undefined;
  }

  async getTestResultsByPatient(patientId: string): Promise<TestResult[]> {
    return await db.select().from(testResults).where(eq(testResults.patientId, patientId));
  }

  async createTestResult(insertTestResult: InsertTestResult): Promise<TestResult> {
    const [testResult] = await db.insert(testResults).values(insertTestResult).returning();
    
    // Automatically create prescription review for positive results
    const hasPositiveResults = this.checkForPositiveResults(testResult);
    if (hasPositiveResults) {
      // Get patient medical history for review
      const patient = await this.getPatient(testResult.patientId);
      const medicalHistory = patient?.medicalHistory || {};
      
      // Assign to first available active doctor
      const availableDoctors = await db.select().from(doctors).where(eq(doctors.isActive, "true"));
      const assignedDoctorId = availableDoctors.length > 0 ? availableDoctors[0].id : undefined;
      
      await this.createPrescriptionReview({
        testResultId: testResult.id,
        patientId: testResult.patientId,
        assignedDoctorId,
        status: "pending",
        recommendedMedications: this.generateRecommendedMedications(testResult, medicalHistory),
        priority: this.determinePriority(testResult, medicalHistory),
        storeInfo: null
      });
    }
    
    return testResult;
  }

  async createPatientScanSession(insertSession: InsertPatientScanSession, proofIds: { id: string; diseaseKey: string }[]): Promise<PatientScanSession> {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(patientScanSessions)
        .where(eq(patientScanSessions.id, insertSession.id));
      if (existing) {
        if (existing.payloadHash !== insertSession.payloadHash) throw new Error("scan_session_conflict");
        return existing;
      }

      const [created] = await tx.insert(patientScanSessions).values(insertSession).returning();
      await tx.insert(patientScanProofs).values(
        proofIds.map((proof) => ({ ...proof, sessionId: created.id })),
      );
      return created;
    });
  }

  async updatePatientScanClinicalContext(id: string, updates: Record<string, unknown>): Promise<PatientScanSession | undefined> {
    const [current] = await db
      .select()
      .from(patientScanSessions)
      .where(eq(patientScanSessions.id, id));
    if (!current) return undefined;
    const [updated] = await db
      .update(patientScanSessions)
      .set({ clinicalContext: { ...((current.clinicalContext ?? {}) as Record<string, unknown>), ...updates } })
      .where(eq(patientScanSessions.id, id))
      .returning();
    return updated;
  }

  async getPatientScanSession(id: string): Promise<PatientScanSession | undefined> {
    const [session] = await db
      .select()
      .from(patientScanSessions)
      .where(eq(patientScanSessions.id, id));
    return session;
  }

  async getPendingPatientScanReviews(): Promise<PatientScanSession[]> {
    return db
      .select()
      .from(patientScanSessions)
      .where(sql`${patientScanSessions.combinedResult}->'review'->>'status' = 'pending'`)
      .orderBy(desc(patientScanSessions.createdAt))
      .limit(100);
  }

  async approvePatientScanReview(
    id: string,
    doctorId: string,
    approvedMedications: { name: string; dose: string; route: string }[],
    patientInstructions: string,
  ): Promise<PatientScanSession | undefined> {
    const [current] = await db
      .select()
      .from(patientScanSessions)
      .where(eq(patientScanSessions.id, id));
    if (!current) return undefined;

    const combinedResult = (current.combinedResult ?? {}) as Record<string, unknown>;
    const review = combinedResult.review as Record<string, unknown> | undefined;
    if (review?.status !== "pending") return undefined;

    const updatedResult = {
      ...combinedResult,
      review: {
        status: "approved",
        doctorId,
        approvedAt: new Date().toISOString(),
        approvedMedications,
        patientInstructions,
      },
    };
    const [updated] = await db
      .update(patientScanSessions)
      .set({ combinedResult: updatedResult })
      .where(and(
        eq(patientScanSessions.id, id),
        sql`${patientScanSessions.combinedResult}->'review'->>'status' = 'pending'`,
      ))
      .returning();
    return updated;
  }

  async createClinicianTestSession(session: InsertClinicianTestSession): Promise<ClinicianTestSession> {
    const [created] = await db.insert(clinicianTestSessions).values(session).returning();
    return created;
  }

  async getClinicianTestSessions(startDate?: Date, endDate?: Date): Promise<ClinicianTestSession[]> {
    const conditions = [];
    if (startDate) conditions.push(gte(clinicianTestSessions.createdAt, startDate));
    if (endDate) conditions.push(lt(clinicianTestSessions.createdAt, endDate));
    return conditions.length
      ? db.select().from(clinicianTestSessions).where(and(...conditions)).orderBy(desc(clinicianTestSessions.createdAt))
      : db.select().from(clinicianTestSessions).orderBy(desc(clinicianTestSessions.createdAt));
  }

  // Doctor operations
  async getDoctor(id: string): Promise<Doctor | undefined> {
    const [doctor] = await db.select().from(doctors).where(eq(doctors.id, id));
    return doctor || undefined;
  }

  async getDoctorByPracticeNumber(practiceNumber: string): Promise<Doctor | undefined> {
    const [doctor] = await db.select().from(doctors).where(eq(doctors.practiceNumber, practiceNumber));
    return doctor || undefined;
  }

  async createDoctor(insertDoctor: Omit<InsertDoctor, 'password'> & { passwordHash: string }): Promise<Doctor> {
    const [doctor] = await db.insert(doctors).values(insertDoctor).returning();
    return doctor;
  }

  async getAllDoctors(): Promise<Doctor[]> {
    return await db.select().from(doctors);
  }

  async updateDoctorPassword(practiceNumber: string, passwordHash: string): Promise<void> {
    await db.update(doctors)
      .set({ passwordHash })
      .where(eq(doctors.practiceNumber, practiceNumber));
  }

  // Admin operations
  async getAdmin(id: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.id, id));
    return admin || undefined;
  }

  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.username, username));
    return admin || undefined;
  }

  async createAdmin(insertAdmin: Omit<InsertAdmin, 'password'> & { passwordHash: string }): Promise<Admin> {
    const [admin] = await db.insert(admins).values(insertAdmin).returning();
    return admin;
  }

  // Prescription Review operations (Doctor Portal)
  async createPrescriptionReview(insertReview: InsertPrescriptionReview): Promise<PrescriptionReview> {
    const [review] = await db.insert(prescriptionReviews).values(insertReview).returning();
    return review;
  }

  async getPrescriptionReview(id: string): Promise<PrescriptionReview | undefined> {
    const [review] = await db.select().from(prescriptionReviews).where(eq(prescriptionReviews.id, id));
    return review || undefined;
  }

  async getPendingReviews(doctorId?: string): Promise<PrescriptionReview[]> {
    if (doctorId) {
      return await db.select().from(prescriptionReviews)
        .where(and(
          eq(prescriptionReviews.status, "pending"),
          eq(prescriptionReviews.assignedDoctorId, doctorId)
        ));
    }
    return await db.select().from(prescriptionReviews)
      .where(eq(prescriptionReviews.status, "pending"));
  }

  async updateReviewStatus(id: string, status: string, doctorId?: string, notes?: string): Promise<PrescriptionReview | undefined> {
    const updateData: any = { status };
    if (doctorId) updateData.assignedDoctorId = doctorId;
    if (notes) updateData.doctorNotes = notes;
    if (status === "approved" || status === "rejected") {
      updateData.reviewedAt = new Date();
    }

    const [review] = await db.update(prescriptionReviews)
      .set(updateData)
      .where(eq(prescriptionReviews.id, id))
      .returning();
    
    return review || undefined;
  }

  // Final Prescription operations
  async getPrescription(id: string): Promise<Prescription | undefined> {
    const [prescription] = await db.select().from(prescriptions).where(eq(prescriptions.id, id));
    return prescription || undefined;
  }

  async getPrescriptionByTestResult(testResultId: string): Promise<Prescription | undefined> {
    const [prescription] = await db.select().from(prescriptions).where(eq(prescriptions.testResultId, testResultId));
    return prescription || undefined;
  }

  async createPrescription(insertPrescription: InsertPrescription): Promise<Prescription> {
    const referenceNumber = 'NL' + Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    const [prescription] = await db.insert(prescriptions).values({
      ...insertPrescription,
      referenceNumber
    }).returning();
    
    return prescription;
  }

  async updatePrescriptionStatus(id: string, status: string): Promise<Prescription | undefined> {
    const [prescription] = await db.update(prescriptions)
      .set({ status })
      .where(eq(prescriptions.id, id))
      .returning();
    
    return prescription || undefined;
  }

  async generateQRCode(): Promise<string> {
    const qrData = `${process.env.REPLIT_DEV_DOMAIN || 'https://novacheckai.replit.app'}`;
    return await QRCode.toDataURL(qrData);
  }

  // Image operations
  async storeImage(insertImage: InsertImage): Promise<string> {
    const [image] = await db.insert(images).values(insertImage).returning();
    return image.id;
  }

  async getImage(id: string): Promise<Image | undefined> {
    const [image] = await db.select().from(images).where(eq(images.id, id));
    return image || undefined;
  }

  // Helper methods
  private checkForPositiveResults(testResult: TestResult): boolean {
    const std = testResult.stdResults as any;
    const blood = testResult.bloodResults as any;
    
    return (
      (std && (std.gonorrhea === 'positive' || std.gardnerella === 'positive' || std.trichomonas === 'positive' ||
               std.candidiasis === 'positive' || std.chlamydia === 'positive' || std.mycoplasma === 'positive')) ||
      (blood && (blood.hsv1 === 'positive' || blood.hsv2 === 'positive' || blood.hiv === 'positive' || blood.syphilis === 'positive'))
    );
  }

  private determinePriority(testResult: TestResult, medicalHistory?: any): string {
    // Check for high-risk conditions that require immediate attention
    if (medicalHistory?.chronicConditions?.hiv_positive || 
        medicalHistory?.chronicConditions?.immunocompromised ||
        medicalHistory?.pregnancy === "yes") {
      return "high";
    }

    // Pre-eclampsia risk assessment for pregnant patients
    if (medicalHistory?.pregnancy === "yes") {
      let preeclampsiaRisk = 0;
      if (medicalHistory?.preeclampsiaHistory === "yes") preeclampsiaRisk += 5;
      if (medicalHistory?.firstPregnancy === "yes") preeclampsiaRisk += 2;
      if (medicalHistory?.maternalAge === "yes") preeclampsiaRisk += 2;
      
      // High pre-eclampsia risk elevates priority
      if (preeclampsiaRisk >= 5) {
        return "high";
      }
    }
    
    // Check for serious infections
    const blood = testResult.bloodResults as any;
    if (blood?.hiv === 'positive' || blood?.syphilis === 'positive') {
      return "high";
    }
    
    return "normal";
  }

  private generateRecommendedMedications(testResult: TestResult, medicalHistory?: any): any {
    const medications: any[] = [];
    const std = testResult.stdResults as any;
    const blood = testResult.bloodResults as any;
    
    // Check if patient is HIV positive
    const isHIVPositive = medicalHistory?.chronicConditions?.hiv_positive || blood?.hiv === 'positive';
    const isPregnant = medicalHistory?.pregnancy;
    const isBreastfeeding = medicalHistory?.breastfeeding;

    // Generate medication recommendations based on positive results
    if (std?.ct === 'positive') {
      if (isHIVPositive || isPregnant) {
        medications.push({
          pathogen: 'Chlamydia trachomatis',
          medication: 'Azithromycin 1g single dose (HIV-safe)',
          instructions: 'Preferred for HIV+ patients - no drug interactions with ARVs. Take with food.',
          hivNote: isHIVPositive ? 'Safe with all ARV regimens. Continue HIV treatment as prescribed.' : null,
          pregnancyNote: isPregnant ? 'Category B - safe in pregnancy' : null
        });
      } else {
        medications.push({
          pathogen: 'Chlamydia trachomatis',
          medication: 'Azithromycin 1g single dose OR Doxycycline 100mg BID x 7 days',
          instructions: 'Single dose therapy preferred, take with food'
        });
      }
    }
    
    if (std?.mg === 'positive') {
      if (isHIVPositive) {
        medications.push({
          pathogen: 'Ureaplasma urealyticum',
          medication: 'Azithromycin 1g single dose then 500mg daily x 4 days',
          instructions: 'Preferred for HIV+ patients - better compliance and no ARV interactions',
          hivNote: 'Continue HIV treatment without interruption. Monitor for opportunistic infections.',
          alternativeMed: 'Alternative: Doxycycline 100mg BID x 14 days (extended course for HIV+)'
        });
      } else if (isPregnant || isBreastfeeding) {
        medications.push({
          pathogen: 'Ureaplasma urealyticum',
          medication: 'Azithromycin 1g single dose then 500mg daily x 4 days',
          instructions: 'Safe in pregnancy and breastfeeding',
          pregnancyNote: 'Avoid doxycycline in pregnancy/breastfeeding'
        });
      } else {
        medications.push({
          pathogen: 'Ureaplasma urealyticum',
          medication: 'Doxycycline 100mg twice daily for 7 days',
          instructions: 'Avoid dairy products, complete full course'
        });
      }
    }

    if (std?.mg === 'positive') {
      medications.push({
        pathogen: 'Mycoplasma genitalium',
        medication: 'Azithromycin 1g single dose then 500mg daily x 4 days',
        instructions: 'Extended course for M. genitalium resistance'
      });
    }

    if (blood?.hiv === 'positive') {
      medications.push({
        pathogen: 'HIV',
        medication: 'URGENT: Immediate ART initiation required',
        instructions: 'Start antiretroviral therapy within 24-48 hours. Refer to HIV clinic immediately.',
        hivNote: 'NEW HIV DIAGNOSIS: Requires immediate counseling, CD4 count, viral load, and ART initiation. Partner notification essential.',
        continuationNote: 'Once started, HIV treatment must be taken daily for life without interruption to maintain viral suppression.',
        followUp: 'Follow-up: 2 weeks, 1 month, then every 3 months for viral load monitoring'
      });
    } else if (isHIVPositive) {
      // Add reminder for existing HIV+ patients
      medications.push({
        pathogen: 'HIV Management',
        medication: 'Continue current ART regimen',
        instructions: 'Maintain adherence to antiretroviral therapy during STI treatment',
        hivNote: 'KNOWN HIV+: Ensure no drug interactions between STI medications and current ARV regimen.',
        continuationNote: 'Continue HIV treatment exactly as prescribed. Do not interrupt ART for STI treatment.',
        monitoring: 'Monitor for drug interactions and side effects'
      });
    }

    if (blood?.hsv2 === 'positive') {
      medications.push({
        pathogen: 'Herpes Simplex Virus 2',
        medication: 'Acyclovir 400mg three times daily for 7-10 days',
        instructions: 'Suppressive therapy: 400mg twice daily'
      });
    }

    if (blood?.syphilis === 'positive') {
      if (isHIVPositive) {
        medications.push({
          pathogen: 'Syphilis',
          medication: 'Benzathine Penicillin G 2.4 million units IM weekly x 3 doses',
          instructions: 'Extended treatment for HIV+ patients - higher failure risk with single dose',
          hivNote: 'HIV+ patients require extended syphilis treatment. Continue ART without interruption.',
          continuationNote: 'Complete all 3 weekly injections. Follow-up serology at 3, 6, 12 months essential.',
          monitoring: 'CSF examination recommended if neurological symptoms present'
        });
      } else {
        medications.push({
          pathogen: 'Syphilis',
          medication: 'Benzathine Penicillin G 2.4 million units IM single dose',
          instructions: 'Gold standard treatment, no resistance'
        });
      }
    }



    if (std?.tv === 'positive') {
      medications.push({
        pathogen: 'Trichomonas vaginalis',
        medication: 'Metronidazole 2g single dose',
        instructions: 'Single dose or 400mg twice daily for 7 days'
      });
    }

    if (std?.gardnerella === 'positive') {
      medications.push({
        pathogen: 'Gardnerella vaginalis',
        medication: 'Metronidazole 400mg twice daily for 7 days',
        instructions: 'First-line oral therapy for bacterial vaginosis'
      });
    }

    if (std?.gonorrhea === 'positive') {
      medications.push({
        pathogen: 'Neisseria gonorrhoeae',
        medication: 'Ceftriaxone 250mg IM single dose + Azithromycin 1g oral',
        instructions: 'Dual therapy to prevent resistance'
      });
    }

    if (std?.candidiasis === 'positive') {
      medications.push({
        pathogen: 'Candida albicans',
        medication: 'Fluconazole 150mg single dose',
        instructions: 'Single dose antifungal treatment'
      });
    }

    if (blood?.hsv1 === 'positive') {
      medications.push({
        pathogen: 'Herpes Simplex Virus 1',
        medication: 'Acyclovir 400mg three times daily for 7-10 days',
        instructions: 'Suppressive therapy: 400mg twice daily'
      });
    }
    
    return medications;
  }

  // Admin Analytics Methods
  async getDiseaseScanStats(filters?: any): Promise<any> {
    const conditions: any[] = [];
    if (filters?.startDate) conditions.push(sql`${patientScanSessions.createdAt} >= ${filters.startDate}`);
    if (filters?.endDate) conditions.push(sql`${patientScanSessions.createdAt} < (${filters.endDate}::date + interval '1 day')`);

    const sessions = conditions.length > 0
      ? await db.select().from(patientScanSessions).where(and(...conditions))
      : await db.select().from(patientScanSessions);

    const diseaseKeys = ["gonorrhea", "bv", "tv", "candida", "chlamydia", "mycoplasma", "hsv1", "hsv2", "hiv", "syphilis"];
    const byDisease: Record<string, { selected: number; scanned: number; positive: number; negative: number; invalid: number }> =
      Object.fromEntries(diseaseKeys.map((key) => [key, { selected: 0, scanned: 0, positive: 0, negative: 0, invalid: 0 }]));

    let completedSessions = 0;
    for (const session of sessions) {
      const identity = (session.identity ?? {}) as Record<string, unknown>;
      if (filters?.gender && String(identity.sex ?? "").toLowerCase() !== String(filters.gender).toLowerCase()) continue;
      if (filters?.province && identity.province !== filters.province) continue;
      if (filters?.city && identity.municipality !== filters.city && identity.suburb !== filters.city) continue;
      const context = (session.clinicalContext ?? {}) as Record<string, unknown>;
      if (filters?.pregnant === "yes" && context.safetyCategory !== "pregnant") continue;
      if (filters?.pregnant === "no" && context.safetyCategory !== "standard" && context.safetyCategory !== "allergy") continue;
      const selected = Array.isArray(session.selectedDiseaseKeys) ? session.selectedDiseaseKeys : [];
      if (filters?.disease && !selected.includes(filters.disease)) continue;
      completedSessions++;

      const scans = (session.diseaseScanResults ?? {}) as Record<string, any>;
      for (const key of selected) {
        if (typeof key !== "string" || !byDisease[key]) continue;
        byDisease[key].selected++;
        const result = scans[key]?.results?.[key];
        if (result === "positive" || result === "negative" || result === "invalid") {
          byDisease[key].scanned++;
          if (result === "positive") byDisease[key].positive++;
          if (result === "negative") byDisease[key].negative++;
          if (result === "invalid") byDisease[key].invalid++;
        }
      }
    }

    const diseaseFilter = typeof filters?.disease === "string" ? filters.disease : undefined;
    const rows = Object.entries(byDisease)
      .filter(([key]) => !diseaseFilter || key === diseaseFilter)
      .map(([key, counts]) => ({ diseaseKey: key, ...counts }));

    return {
      completedSessions,
      totalSelections: rows.reduce((sum, row) => sum + row.selected, 0),
      totalScans: rows.reduce((sum, row) => sum + row.scanned, 0),
      diseases: rows,
    };
  }

  async getTotalTestsCount(filters?: any): Promise<number> {
    const conditions: any[] = [];
    
    if (filters) {
      // Apply filters
      if (filters.startDate || filters.endDate) {
        if (filters.startDate) {
          conditions.push(sql`${testResults.createdAt} >= ${filters.startDate}`);
        }
        if (filters.endDate) {
          conditions.push(sql`${testResults.createdAt} <= ${filters.endDate}`);
        }
      }
    }
    
    const query = conditions.length > 0 
      ? db.select().from(testResults).where(and(...conditions))
      : db.select().from(testResults);
    
    const results = await query;
    return results.length;
  }

  async getTotalPatientsCount(filters?: any): Promise<number> {
    const conditions: any[] = [];
    
    if (filters) {
      if (filters.gender) {
        conditions.push(eq(patients.gender, filters.gender));
      }
      
      if (filters.startDate || filters.endDate) {
        if (filters.startDate) {
          conditions.push(sql`${patients.createdAt} >= ${filters.startDate}`);
        }
        if (filters.endDate) {
          conditions.push(sql`${patients.createdAt} <= ${filters.endDate}`);
        }
      }
    }
    
    const query = conditions.length > 0 
      ? db.select().from(patients).where(and(...conditions))
      : db.select().from(patients);
    
    const results = await query;
    return results.length;
  }

  async getPositiveCasesCount(filters?: any): Promise<number> {
    const results = await db.select().from(testResults);
    
    let count = 0;
    results.forEach(result => {
      const stdResults = result.stdResults as any || {};
      const bloodResults = result.bloodResults as any || {};
      
      const hasPositive = 
        Object.values(stdResults).some(val => val === 'positive') ||
        Object.values(bloodResults).some(val => val === 'positive');
      
      if (hasPositive) {
        // Apply disease filter if specified
        if (filters?.disease) {
          const allResults = { ...stdResults, ...bloodResults };
          if (allResults[filters.disease] === 'positive') {
            count++;
          }
        } else {
          count++;
        }
      }
    });
    
    return count;
  }

  async getThisMonthTestsCount(filters?: any): Promise<number> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    const query = db.select().from(testResults)
      .where(and(
        sql`${testResults.createdAt} >= ${startOfMonth.toISOString()}`,
        sql`${testResults.createdAt} <= ${endOfMonth.toISOString()}`
      ));
    
    const results = await query;
    return results.length;
  }

  async getMonthlyStats(filters?: any): Promise<any[]> {
    const results = await db.select().from(testResults);
    
    // Get filtered patients if needed
    let filteredPatients: any[] = [];
    if (filters?.gender || filters?.pregnant) {
      const conditions: any[] = [];
      
      if (filters.gender) {
        conditions.push(eq(patients.gender, filters.gender));
      }
      
      if (conditions.length > 0) {
        const allPatients = await db.select().from(patients).where(and(...conditions));
        
        // Filter by pregnancy status if specified
        if (filters.pregnant && filters.gender === 'female') {
          filteredPatients = allPatients.filter(patient => {
            const medicalHistory = patient.medicalHistory as any;
            return medicalHistory?.pregnancy === filters.pregnant;
          });
        } else {
          filteredPatients = allPatients;
        }
      }
    }
    
    const monthlyData: { [key: string]: { positive: number; negative: number; month: string } } = {};
    
    results.forEach(result => {
      // Apply patient-based filters
      if (filteredPatients.length > 0) {
        const patientMatch = filteredPatients.find(p => p.id === result.patientId);
        if (!patientMatch) return;
      }
      
      // Apply date filters
      const resultDate = new Date(result.createdAt!);
      if (filters?.startDate && resultDate < new Date(filters.startDate)) return;
      if (filters?.endDate && resultDate > new Date(filters.endDate)) return;
      
      const date = new Date(result.createdAt!);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { positive: 0, negative: 0, month: monthName };
      }
      
      const stdResults = result.stdResults as any || {};
      const bloodResults = result.bloodResults as any || {};
      const allResults = { ...stdResults, ...bloodResults };
      
      // Apply disease filter
      if (filters?.disease) {
        if (allResults[filters.disease] === 'positive') {
          monthlyData[monthKey].positive++;
        } else if (allResults[filters.disease] === 'negative') {
          monthlyData[monthKey].negative++;
        }
        return;
      }
      
      const hasPositive = 
        Object.values(stdResults).some(val => val === 'positive') ||
        Object.values(bloodResults).some(val => val === 'positive');
      
      if (hasPositive) {
        monthlyData[monthKey].positive++;
      } else {
        monthlyData[monthKey].negative++;
      }
    });
    
    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  }

  async getYearlyStats(filters?: any): Promise<any[]> {
    const results = await db.select().from(testResults);
    
    // Get filtered patients if needed
    let filteredPatients: any[] = [];
    if (filters?.gender || filters?.pregnant) {
      const conditions: any[] = [];
      
      if (filters.gender) {
        conditions.push(eq(patients.gender, filters.gender));
      }
      
      if (conditions.length > 0) {
        const allPatients = await db.select().from(patients).where(and(...conditions));
        
        // Filter by pregnancy status if specified
        if (filters.pregnant && filters.gender === 'female') {
          filteredPatients = allPatients.filter(patient => {
            const medicalHistory = patient.medicalHistory as any;
            return medicalHistory?.pregnancy === filters.pregnant;
          });
        } else {
          filteredPatients = allPatients;
        }
      }
    }
    
    const yearlyData: { [key: string]: { totalTests: number; positiveCases: number; year: string } } = {};
    
    results.forEach(result => {
      // Apply patient-based filters
      if (filteredPatients.length > 0) {
        const patientMatch = filteredPatients.find(p => p.id === result.patientId);
        if (!patientMatch) return;
      }
      
      // Apply date filters
      const resultDate = new Date(result.createdAt!);
      if (filters?.startDate && resultDate < new Date(filters.startDate)) return;
      if (filters?.endDate && resultDate > new Date(filters.endDate)) return;
      
      const date = new Date(result.createdAt!);
      const year = date.getFullYear().toString();
      
      if (!yearlyData[year]) {
        yearlyData[year] = { totalTests: 0, positiveCases: 0, year };
      }
      
      const stdResults = result.stdResults as any || {};
      const bloodResults = result.bloodResults as any || {};
      const allResults = { ...stdResults, ...bloodResults };
      
      // Apply disease filter
      if (filters?.disease) {
        if (allResults[filters.disease] === 'positive') {
          yearlyData[year].totalTests++;
          yearlyData[year].positiveCases++;
        } else if (allResults[filters.disease] === 'negative') {
          yearlyData[year].totalTests++;
        }
        return;
      }
      
      yearlyData[year].totalTests++;
      
      const hasPositive = 
        Object.values(stdResults).some(val => val === 'positive') ||
        Object.values(bloodResults).some(val => val === 'positive');
      
      if (hasPositive) {
        yearlyData[year].positiveCases++;
      }
    });
    
    return Object.values(yearlyData).sort((a, b) => a.year.localeCompare(b.year));
  }

  async getPreEclampsiaRisk(filters?: any): Promise<any> {
    const femalePatients = await db.select().from(patients)
      .where(eq(patients.gender, 'female'));
    
    let highRiskCount = 0;
    let mediumRiskCount = 0;
    let lowRiskCount = 0;
    
    femalePatients.forEach(patient => {
      const age = parseInt(patient.age);
      const medicalHistory = patient.medicalHistory as any || {};
      
      let riskScore = 0;
      
      // Age factors
      if (age >= 35) riskScore += 2;
      else if (age <= 18) riskScore += 1;
      
      // Medical history factors
      if (medicalHistory.chronicConditions?.includes('hypertension')) riskScore += 3;
      if (medicalHistory.chronicConditions?.includes('diabetes')) riskScore += 2;
      if (medicalHistory.previousPregnancies === 'multiple') riskScore += 1;
      if (medicalHistory.familyHistory?.includes('preeclampsia')) riskScore += 2;
      
      // Risk classification
      if (riskScore >= 5) {
        highRiskCount++;
      } else if (riskScore >= 3) {
        mediumRiskCount++;
      } else {
        lowRiskCount++;
      }
    });
    
    return {
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      totalAssessed: femalePatients.length
    };
  }

  // Geographic Analytics Methods
  async getGeographicStats(filters?: any): Promise<any> {
    const allPatients = await db.select().from(patients);
    const allTestResults = await db.select().from(testResults);
    
    // Extract province from address field
    const provinceStats: { [key: string]: { totalTests: number; positiveCases: number; totalPatients: number } } = {};
    
    allPatients.forEach(patient => {
      if (patient.address) {
        // Try to extract province from address
        const provinces = [
          'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 
          'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'
        ];
        
        let province = 'Unknown';
        for (const prov of provinces) {
          if (patient.address.toLowerCase().includes(prov.toLowerCase())) {
            province = prov;
            break;
          }
        }
        
        if (!provinceStats[province]) {
          provinceStats[province] = { totalTests: 0, positiveCases: 0, totalPatients: 0 };
        }
        
        provinceStats[province].totalPatients++;
        
        // Get test results for this patient
        const patientTests = allTestResults.filter(test => test.patientId === patient.id);
        provinceStats[province].totalTests += patientTests.length;
        
        // Count positive cases
        patientTests.forEach(test => {
          const stdResults = test.stdResults as any || {};
          const bloodResults = test.bloodResults as any || {};
          const hasPositive = 
            Object.values(stdResults).some(val => val === 'positive') ||
            Object.values(bloodResults).some(val => val === 'positive');
          
          if (hasPositive) {
            provinceStats[province].positiveCases++;
          }
        });
      }
    });
    
    return provinceStats;
  }

  async getProvinceStats(filters?: any): Promise<any[]> {
    const geoStats = await this.getGeographicStats(filters);
    
    return Object.entries(geoStats).map(([province, stats]: [string, any]) => ({
      province,
      totalTests: stats.totalTests,
      positiveCases: stats.positiveCases,
      totalPatients: stats.totalPatients,
      positiveRate: stats.totalTests > 0 ? ((stats.positiveCases / stats.totalTests) * 100).toFixed(2) : '0'
    }));
  }

  async getCityStats(province?: string, filters?: any): Promise<any[]> {
    const allPatients = await db.select().from(patients);
    const allTestResults = await db.select().from(testResults);
    
    const cityStats: { [key: string]: { totalTests: number; positiveCases: number; totalPatients: number; province: string } } = {};
    
    allPatients.forEach(patient => {
      if (patient.address) {
        // Extract province and city from address
        const provinces = [
          'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 
          'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'
        ];
        
        let patientProvince = 'Unknown';
        for (const prov of provinces) {
          if (patient.address.toLowerCase().includes(prov.toLowerCase())) {
            patientProvince = prov;
            break;
          }
        }
        
        // Skip if province filter doesn't match
        if (province && patientProvince !== province) return;
        
        // Extract city (simplified - just take first word)
        const addressParts = patient.address.split(',').map(part => part.trim());
        const city = addressParts[0] || 'Unknown';
        
        const cityKey = `${city}, ${patientProvince}`;
        
        if (!cityStats[cityKey]) {
          cityStats[cityKey] = { totalTests: 0, positiveCases: 0, totalPatients: 0, province: patientProvince };
        }
        
        cityStats[cityKey].totalPatients++;
        
        // Get test results for this patient
        const patientTests = allTestResults.filter(test => test.patientId === patient.id);
        cityStats[cityKey].totalTests += patientTests.length;
        
        // Count positive cases
        patientTests.forEach(test => {
          const stdResults = test.stdResults as any || {};
          const bloodResults = test.bloodResults as any || {};
          const hasPositive = 
            Object.values(stdResults).some(val => val === 'positive') ||
            Object.values(bloodResults).some(val => val === 'positive');
          
          if (hasPositive) {
            cityStats[cityKey].positiveCases++;
          }
        });
      }
    });
    
    return Object.entries(cityStats).map(([cityName, stats]) => ({
      city: cityName.split(',')[0],
      province: stats.province,
      totalTests: stats.totalTests,
      positiveCases: stats.positiveCases,
      totalPatients: stats.totalPatients,
      positiveRate: stats.totalTests > 0 ? ((stats.positiveCases / stats.totalTests) * 100).toFixed(2) : '0'
    }));
  }

  // Pharmacy operations
  async getAllPharmacies(): Promise<Pharmacy[]> {
    return await db.select().from(pharmacies);
  }

  async getActivePharmacies(): Promise<Pharmacy[]> {
    return await db.select().from(pharmacies).where(eq(pharmacies.isActive, "true"));
  }

  async getPharmacyByUsername(username: string): Promise<Pharmacy | undefined> {
    const [pharmacy] = await db.select().from(pharmacies).where(eq(pharmacies.username, username));
    return pharmacy || undefined;
  }

  async getPharmacy(id: string): Promise<Pharmacy | undefined> {
    const [pharmacy] = await db.select().from(pharmacies).where(eq(pharmacies.id, id));
    return pharmacy || undefined;
  }

  async createPharmacy(pharmacy: Omit<InsertPharmacy, 'password'> & { passwordHash: string }): Promise<Pharmacy> {
    const [newPharmacy] = await db.insert(pharmacies).values(pharmacy).returning();
    return newPharmacy;
  }

  async updatePharmacy(id: string, updates: Partial<InsertPharmacy>): Promise<Pharmacy | undefined> {
    const [updated] = await db.update(pharmacies).set(updates).where(eq(pharmacies.id, id)).returning();
    return updated || undefined;
  }

  async deactivatePharmacy(id: string): Promise<Pharmacy | undefined> {
    const [updated] = await db.update(pharmacies).set({ isActive: "false" }).where(eq(pharmacies.id, id)).returning();
    return updated || undefined;
  }

  async getPrescriptionsByPharmacy(pharmacyId: string): Promise<Prescription[]> {
    const allPrescriptions = await db.select().from(prescriptions).orderBy(desc(prescriptions.createdAt));
    return allPrescriptions.filter(p => {
      const storeInfo = p.storeInfo as any;
      return storeInfo?.pharmacyId === pharmacyId;
    });
  }

  async getAllPrescriptions(): Promise<Prescription[]> {
    return await db.select().from(prescriptions).orderBy(desc(prescriptions.createdAt));
  }

  async fulfillPrescription(id: string): Promise<Prescription | undefined> {
    const [updated] = await db.update(prescriptions).set({ status: "dispensed" }).where(eq(prescriptions.id, id)).returning();
    return updated || undefined;
  }
}

export const storage = new DatabaseStorage();