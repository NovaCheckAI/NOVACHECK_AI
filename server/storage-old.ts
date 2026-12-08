import {
  type Patient,
  type InsertPatient,
  type TestResult,
  type InsertTestResult,
  type Prescription,
  type InsertPrescription,
} from "@shared/schema";
import { randomUUID } from "crypto";

// Legacy in-memory store retained for compatibility with older experiments.
// The active application uses DatabaseStorage from ./storage.
export class MemStorage {
  private patients: Map<string, Patient>;
  private testResults: Map<string, TestResult>;
  private prescriptions: Map<string, Prescription>;

  constructor() {
    this.patients = new Map();
    this.testResults = new Map();
    this.prescriptions = new Map();
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    return this.patients.get(id);
  }

  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const id = randomUUID();
    const patient: Patient = { 
      ...insertPatient,
      id,
      address: insertPatient.address ?? null,
      educationLevel: insertPatient.educationLevel ?? null,
      sexualPartners: insertPatient.sexualPartners ?? null,
      createdAt: new Date()
    };
    this.patients.set(id, patient);
    return patient;
  }

  async getTestResult(id: string): Promise<TestResult | undefined> {
    return this.testResults.get(id);
  }

  async getTestResultsByPatient(patientId: string): Promise<TestResult[]> {
    return Array.from(this.testResults.values()).filter(
      (result) => result.patientId === patientId,
    );
  }

  async createTestResult(insertTestResult: InsertTestResult): Promise<TestResult> {
    const id = randomUUID();
    const testResult: TestResult = { 
      id,
      patientId: insertTestResult.patientId,
      stdResults: insertTestResult.stdResults ?? null,
      bloodResults: insertTestResult.bloodResults || null,
      uploadedImages: insertTestResult.uploadedImages ?? null,
      createdAt: new Date()
    };
    this.testResults.set(id, testResult);
    return testResult;
  }

  async getPrescription(id: string): Promise<Prescription | undefined> {
    return this.prescriptions.get(id);
  }

  async getPrescriptionByTestResult(testResultId: string): Promise<Prescription | undefined> {
    return Array.from(this.prescriptions.values()).find(
      (prescription) => prescription.testResultId === testResultId,
    );
  }

  async createPrescription(insertPrescription: InsertPrescription): Promise<Prescription> {
    const id = randomUUID();
    const referenceNumber = `NL-${new Date().getFullYear()}-${id.slice(0, 6).toUpperCase()}`;
    const prescription: Prescription = { 
      id,
      prescriptionReviewId: insertPrescription.prescriptionReviewId,
      testResultId: insertPrescription.testResultId,
      patientId: insertPrescription.patientId,
      doctorId: insertPrescription.doctorId,
      referenceNumber,
      approvedMedications: insertPrescription.approvedMedications ?? null,
      doctorNotes: insertPrescription.doctorNotes ?? null,
      digitalSignature: insertPrescription.digitalSignature ?? null,
      status: insertPrescription.status ?? "approved",
      sentToPatient: insertPrescription.sentToPatient ?? "false",
      sentToStore: insertPrescription.sentToStore ?? "false",
      storeInfo: insertPrescription.storeInfo ?? null,
      createdAt: new Date(),
      approvedAt: new Date(),
    };
    this.prescriptions.set(id, prescription);
    return prescription;
  }

  async updatePrescriptionStatus(id: string, status: string): Promise<Prescription | undefined> {
    const prescription = this.prescriptions.get(id);
    if (prescription) {
      prescription.status = status;
      this.prescriptions.set(id, prescription);
      return prescription;
    }
    return undefined;
  }

  async generateQRCode(): Promise<string> {
    const qrId = randomUUID();
    // In a real implementation, this would generate a QR code that links to the app
    return `https://novalabs-dx.app/test/${qrId}`;
  }
}

export const storage = new MemStorage();
