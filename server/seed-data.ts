import { db } from "./db";
import { patients, testResults, prescriptionReviews, doctors } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";

const samplePatients = [
  { firstName: "Thabo", lastName: "Mthembu", dateOfBirth: "1992-03-15", mobile: "+27823456789", email: "thabo.mthembu@email.com", idNumber: "9203155678123", gender: "male", language: "en" },
  { firstName: "Nomsa", lastName: "Dlamini", dateOfBirth: "1988-07-22", mobile: "+27834567890", email: "nomsa.dlamini@email.com", idNumber: "8807225432187", gender: "female", language: "zu" },
  { firstName: "Sipho", lastName: "Ndlovu", dateOfBirth: "1995-11-08", mobile: "+27845678901", email: "sipho.ndlovu@email.com", idNumber: "9511085123456", gender: "male", language: "xh" },
  { firstName: "Kagiso", lastName: "Molefe", dateOfBirth: "1990-05-30", mobile: "+27856789012", email: "kagiso.molefe@email.com", idNumber: "9005305987321", gender: "female", language: "st" },
  { firstName: "Lerato", lastName: "Kgomo", dateOfBirth: "1993-09-12", mobile: "+27867890123", email: "lerato.kgomo@email.com", idNumber: "9309125456789", gender: "female", language: "tn" },
  { firstName: "Mpho", lastName: "Sebela", dateOfBirth: "1987-01-25", mobile: "+27878901234", email: "mpho.sebela@email.com", idNumber: "8701255123987", gender: "male", language: "ss" },
  { firstName: "Zanele", lastName: "Mahlangu", dateOfBirth: "1994-12-03", mobile: "+27889012345", email: "zanele.mahlangu@email.com", idNumber: "9412035987456", gender: "female", language: "ve" },
  { firstName: "Tebogo", lastName: "Motaung", dateOfBirth: "1991-08-17", mobile: "+27890123456", email: "tebogo.motaung@email.com", idNumber: "9108175321789", gender: "male", language: "ts" },
  { firstName: "Palesa", lastName: "Mokoena", dateOfBirth: "1996-04-09", mobile: "+27901234567", email: "palesa.mokoena@email.com", idNumber: "9604095678321", gender: "female", language: "nr" },
  { firstName: "Bongani", lastName: "Sithole", dateOfBirth: "1989-10-14", mobile: "+27912345678", email: "bongani.sithole@email.com", idNumber: "8910145987123", gender: "male", language: "nso" },
];

const sampleStores = [
  "Dischem - Sandton City",
  "Clicks - Rosebank Mall", 
  "Pick n Pay - Hyde Park Corner",
  "The Local Choice Pharmacy - Fourways",
  "AlphaPharm - Sandton",
  "Dischem - Eastgate Shopping Centre",
  "Clicks - Southgate Mall",
  "Pick n Pay - Melrose Arch"
];

const generateRandomTestResults = () => {
  const possibleResults = ["positive", "negative", "invalid"];
  const getRandomResult = () => possibleResults[Math.floor(Math.random() * possibleResults.length)];
  
  // 70% chance of having mostly negative results, 30% chance of having some positive results
  const hasPositiveResults = Math.random() < 0.3;
  
  const stdResults = {
    gonorrhea: hasPositiveResults && Math.random() < 0.15 ? "positive" : getRandomResult(),
    gardnerella: hasPositiveResults && Math.random() < 0.2 ? "positive" : getRandomResult(), 
    tv: hasPositiveResults && Math.random() < 0.1 ? "positive" : getRandomResult(),
    candidiasis: hasPositiveResults && Math.random() < 0.25 ? "positive" : getRandomResult(),
    ct: hasPositiveResults && Math.random() < 0.18 ? "positive" : getRandomResult(),
    mg: hasPositiveResults && Math.random() < 0.12 ? "positive" : getRandomResult(),
  };
  
  const bloodResults = {
    hsv1: hasPositiveResults && Math.random() < 0.08 ? "positive" : getRandomResult(),
    hsv2: hasPositiveResults && Math.random() < 0.06 ? "positive" : getRandomResult(),
    hiv: hasPositiveResults && Math.random() < 0.03 ? "positive" : getRandomResult(),
    syphilis: hasPositiveResults && Math.random() < 0.05 ? "positive" : getRandomResult(),
  };
  
  return { stdResults, bloodResults };
};

const generateMedications = (stdResults: any, bloodResults: any) => {
  const medications: any[] = [];
  
  // Generate medications based on positive results
  if (stdResults.gonorrhea === 'positive') {
    medications.push({
      pathogen: 'Neisseria gonorrhoeae',
      medication: 'Ceftriaxone 500mg IM + Azithromycin 1g oral',
      instructions: 'Single dose combination therapy - administered at clinic'
    });
  }
  
  if (stdResults.gardnerella === 'positive') {
    medications.push({
      pathogen: 'Gardnerella vaginalis',
      medication: 'Metronidazole 500mg twice daily for 7 days',
      instructions: 'Take with food, avoid alcohol during treatment'
    });
  }
  
  if (stdResults.tv === 'positive') {
    medications.push({
      pathogen: 'Trichomonas vaginalis',
      medication: 'Metronidazole 2g single dose',
      instructions: 'Take as single dose, avoid alcohol for 24 hours'
    });
  }
  
  if (stdResults.candidiasis === 'positive') {
    medications.push({
      pathogen: 'Candida albicans',
      medication: 'Fluconazole 150mg single dose',
      instructions: 'Single dose antifungal treatment'
    });
  }
  
  if (stdResults.ct === 'positive') {
    medications.push({
      pathogen: 'Chlamydia trachomatis',
      medication: 'Azithromycin 1g single dose',
      instructions: 'Take as single dose with food'
    });
  }
  
  if (stdResults.mg === 'positive') {
    medications.push({
      pathogen: 'Mycoplasma genitalium',
      medication: 'Azithromycin 500mg day 1, then 250mg daily for 4 days',
      instructions: 'Take with food, complete full course'
    });
  }
  
  if (bloodResults.hsv1 === 'positive') {
    medications.push({
      pathogen: 'Herpes Simplex Virus 1',
      medication: 'Acyclovir 400mg three times daily for 7-10 days',
      instructions: 'Suppressive therapy: 400mg twice daily'
    });
  }
  
  if (bloodResults.hsv2 === 'positive') {
    medications.push({
      pathogen: 'Herpes Simplex Virus 2',
      medication: 'Acyclovir 400mg three times daily for 7-10 days',
      instructions: 'Start treatment immediately, take with plenty of water'
    });
  }
  
  if (bloodResults.hiv === 'positive') {
    medications.push({
      pathogen: 'HIV',
      medication: 'Immediate referral to HIV specialist',
      instructions: 'Contact HIV clinic for immediate consultation and ART initiation'
    });
  }
  
  if (bloodResults.syphilis === 'positive') {
    medications.push({
      pathogen: 'Syphilis',
      medication: 'Benzathine Penicillin G 2.4 million units IM',
      instructions: 'Single intramuscular injection - administered at clinic'
    });
  }
  
  return medications;
};

export async function seedSampleData() {
  try {
    console.log("Starting to seed sample data...");
    
    // Check if sample doctor exists, create if not
    let sampleDoctor;
    const existingDoctors = await db.select().from(doctors).where(eq(doctors.practiceNumber, "MP001234")).limit(1);
    
    if (existingDoctors.length === 0) {
      const hashedPassword = await bcrypt.hash("doctor123", 12);
      [sampleDoctor] = await db.insert(doctors).values({
        firstName: "Dr. Sarah",
        lastName: "Johnson",
        idNumber: "8505125678901",
        practiceNumber: "MP001234",
        specialization: "General Practice",
        institution: "Sandton Medical Centre",
        phoneNumber: "+27115551234",
        passwordHash: hashedPassword,
        isActive: "true"
      }).returning();
      console.log("Created sample doctor:", sampleDoctor.firstName, sampleDoctor.lastName);
    } else {
      sampleDoctor = existingDoctors[0];
      console.log("Using existing sample doctor:", sampleDoctor.firstName, sampleDoctor.lastName);
    }
    
    console.log("Created sample doctor:", sampleDoctor.firstName, sampleDoctor.lastName);
    
    // Create patients and test results
    for (let i = 0; i < 20; i++) {
      // Use sample patients, cycling through them
      const patientData = samplePatients[i % samplePatients.length];
      
      // Create unique data for each iteration
      const uniquePatientData = {
        ...patientData,
        mobile: `+2782${String(i).padStart(7, '0')}`,
        email: `${patientData.firstName.toLowerCase()}.${patientData.lastName.toLowerCase()}${i}@email.com`,
        idNumber: `${patientData.idNumber.slice(0, -3)}${String(i).padStart(3, '0')}`,
        age: String(Math.floor(Math.random() * 40) + 18), // Age between 18-58
        consent: "true"
      };
      
      // Create patient
      const [patient] = await db.insert(patients).values([uniquePatientData]).returning();
      
      // Generate test results
      const { stdResults, bloodResults } = generateRandomTestResults();
      
      // Create test result
      const [testResult] = await db.insert(testResults).values({
        patientId: patient.id,
        stdResults: stdResults as any,
        bloodResults: bloodResults as any,
        uploadedImages: null
      }).returning();
      
      // Check if any results are positive to create prescription review
      const hasPositiveResults = 
        Object.values(stdResults).some(result => result === 'positive') ||
        Object.values(bloodResults).some(result => result === 'positive');
      
      if (hasPositiveResults) {
        const recommendedMedications = generateMedications(stdResults, bloodResults);
        const randomStore = sampleStores[Math.floor(Math.random() * sampleStores.length)];
        
        // Randomly assign review status
        const statuses = ['pending', 'pending', 'pending', 'approved', 'rejected'];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        
        await db.insert(prescriptionReviews).values({
          testResultId: testResult.id,
          patientId: patient.id,
          assignedDoctorId: sampleDoctor.id,
          status,
          recommendedMedications: recommendedMedications as any,
          doctorNotes: status === 'approved' ? 'Standard treatment protocol approved' : 
                      status === 'rejected' ? 'Patient requires additional consultation' : null,
          reviewedAt: status !== 'pending' ? new Date() : null,
          storeInfo: { storeName: randomStore, storeType: "pharmacy" } as any,
          priority: hasPositiveResults && Math.random() < 0.1 ? 'urgent' : 'normal'
        });
      } else {
        // Create review even for negative results (no treatment needed)
        const randomStore = sampleStores[Math.floor(Math.random() * sampleStores.length)];
        
        await db.insert(prescriptionReviews).values({
          testResultId: testResult.id,
          patientId: patient.id,
          assignedDoctorId: sampleDoctor.id,
          status: 'approved',
          recommendedMedications: [] as any,
          doctorNotes: 'All tests negative - no treatment required',
          reviewedAt: new Date(),
          storeInfo: { storeName: randomStore, storeType: "pharmacy" } as any,
          priority: 'normal'
        });
      }
      
      if ((i + 1) % 5 === 0) {
        console.log(`Created ${i + 1} sample records...`);
      }
    }
    
    console.log("Successfully seeded 20 sample test results and prescription reviews!");
    
  } catch (error) {
    console.error("Error seeding sample data:", error);
    throw error;
  }
}