export const SA_PROVINCES = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
] as const;

const municipalitySeparators = new RegExp("[^\\p{L}\\p{N}]+", "gu");

export function municipalityGroupingKey(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en-ZA")
    .replace(/&/g, " and ")
    .replace(municipalitySeparators, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export const CLINICIAN_WORKFLOW_VERSIONS = [
  "v1",
  "v2.0",
  "v2.1",
  "v2.2",
  "v2.3",
] as const;

export const CLINICIAN_PANEL_PRESETS = [
  {
    id: "vaginal-ca-tv-gv",
    label: "Candida / Trichomonas / Gardnerella antigen combo",
    kitType: "multiplex",
    diseaseKeys: ["candida", "tv", "gardnerella"],
  },
  {
    id: "urethral-chlamydia-gonorrhea",
    label: "Chlamydia / Gonorrhoea combo",
    kitType: "multiplex",
    diseaseKeys: ["chlamydia", "gonorrhea"],
  },
  {
    id: "blood-hbsag-hcv-hiv-syphilis",
    label: "HBsAg / HCV / HIV / Syphilis combo",
    kitType: "multiplex",
    diseaseKeys: ["hbsag", "hcv", "hiv", "syphilis"],
  },
] as const;

export type ClinicianWorkflowVersion = (typeof CLINICIAN_WORKFLOW_VERSIONS)[number];