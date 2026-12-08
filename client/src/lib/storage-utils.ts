// Storage utilities to handle large data and prevent localStorage quota issues

export interface StorageData {
  stdResults?: any;
  bloodResults?: any;
  urineResults?: Record<string, string>;
  urethralVaginalResults?: Record<string, string>;
  stdImageIds?: string[];
  bloodImageIds?: string[];
  urineImageIds?: string[];
  urethralVaginalImageIds?: string[];
  storeSelection?: any;
  medicalHistory?: any;
}

// Compress medical history data by removing empty values
export function compressMedicalHistory(medicalHistory: any): any {
  if (!medicalHistory) return null;
  
  const compressed: any = {};
  
  // Only store true values for chronic conditions
  if (medicalHistory.chronicConditions) {
    const activeConditions = Object.entries(medicalHistory.chronicConditions)
      .filter(([_, value]) => value === true)
      .map(([key, _]) => key);
    if (activeConditions.length > 0) {
      compressed.chronicConditions = activeConditions;
    }
  }
  
  // Only store true values for medications
  if (medicalHistory.currentMedications) {
    const activeMedications = Object.entries(medicalHistory.currentMedications)
      .filter(([_, value]) => value === true)
      .map(([key, _]) => key);
    if (activeMedications.length > 0) {
      compressed.currentMedications = activeMedications;
    }
  }
  
  // Only store true values for allergies
  if (medicalHistory.allergies) {
    const activeAllergies = Object.entries(medicalHistory.allergies)
      .filter(([_, value]) => value === true)
      .map(([key, _]) => key);
    if (activeAllergies.length > 0) {
      compressed.allergies = activeAllergies;
    }
  }
  
  // Store boolean values for pregnancy/breastfeeding if true
  if (medicalHistory.pregnancy) compressed.pregnancy = true;
  if (medicalHistory.breastfeeding) compressed.breastfeeding = true;
  
  return Object.keys(compressed).length > 0 ? compressed : null;
}

// Expand compressed medical history back to form format
export function expandMedicalHistory(compressed: any): any {
  if (!compressed) return {
    chronicConditions: {},
    currentMedications: {},
    allergies: {},
    pregnancy: false,
    breastfeeding: false
  };
  
  const expanded = {
    chronicConditions: {},
    currentMedications: {},
    allergies: {},
    pregnancy: compressed.pregnancy || false,
    breastfeeding: compressed.breastfeeding || false
  };
  
  // Expand chronic conditions
  if (compressed.chronicConditions) {
    compressed.chronicConditions.forEach((condition: string) => {
      (expanded.chronicConditions as any)[condition] = true;
    });
  }
  
  // Expand medications
  if (compressed.currentMedications) {
    compressed.currentMedications.forEach((medication: string) => {
      (expanded.currentMedications as any)[medication] = true;
    });
  }
  
  // Expand allergies
  if (compressed.allergies) {
    compressed.allergies.forEach((allergy: string) => {
      (expanded.allergies as any)[allergy] = true;
    });
  }
  
  return expanded;
}

// Safe localStorage operations with quota handling
export function safeSetTestData(data: StorageData): boolean {
  try {
    // Compress medical history
    if (data.medicalHistory) {
      data.medicalHistory = compressMedicalHistory(data.medicalHistory);
    }
    
    const existingData = getTestData();
    const mergedData = { ...existingData, ...data };
    
    localStorage.setItem('testData', JSON.stringify(mergedData));
    return true;
  } catch (error) {
    console.error('localStorage quota exceeded:', error);
    
    // Try to clear old data and retry
    try {
      localStorage.removeItem('testData');
      localStorage.setItem('testData', JSON.stringify(data));
      return true;
    } catch (retryError) {
      console.error('Failed to store data even after clearing:', retryError);
      return false;
    }
  }
}

export function getTestData(): StorageData {
  try {
    const data = localStorage.getItem('testData');
    if (!data) return {};
    
    const parsed = JSON.parse(data);
    
    // Expand medical history if present
    if (parsed.medicalHistory) {
      parsed.medicalHistory = expandMedicalHistory(parsed.medicalHistory);
    }
    
    return parsed;
  } catch (error) {
    console.error('Failed to parse test data:', error);
    return {};
  }
}

export function clearTestData(): void {
  localStorage.removeItem('testData');
  localStorage.removeItem('currentPatientId');
}

// Check localStorage usage
export function getStorageUsage(): { used: number; quota: number; percentage: number } {
  let used = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      used += localStorage[key].length;
    }
  }
  
  // Estimate quota (typically 5-10MB)
  const quota = 5 * 1024 * 1024; // 5MB estimate
  const percentage = (used / quota) * 100;
  
  return { used, quota, percentage };
}