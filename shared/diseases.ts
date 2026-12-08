// Single source of truth for the infections the app can read from a cassette,
// how to display them, and the treatment guidance shown to the patient.
// Used by the AI reader (to constrain output), the results page, the
// patient results page and the processing step.

export type ResultValue = "positive" | "negative" | "invalid";

export interface Medication {
  name: string;
  route: string;
  dose: string;
  warning?: string;
  note?: string;
}

export interface TreatmentContext {
  safety: "standard" | "pregnant" | "allergy";
}

export interface TreatmentPlan {
  // A referral means "do not self-treat, see a clinician" and takes priority
  // over any medication list.
  referral?: { title: string; body: string; color: "red" | "orange" };
  medications?: Medication[];
}

export interface DiseaseInfo {
  key: string;
  label: string; // full patient-facing label
  shortLabel: string; // compact label for badges
  category: "sti" | "vaginal" | "blood";
  // Terms the AI vision model may use for this line; helps us normalise its
  // output back onto our canonical keys.
  aliases: string[];
  getTreatment: (ctx: TreatmentContext) => TreatmentPlan;
}

export interface ScannableDisease {
  key: string;
  selectionLabel: string;
  fullName: string;
  abbreviation: string;
}

// Patient-facing order and terminology for the individual-kit scan flow.
export const SCANNABLE_DISEASES: ScannableDisease[] = [
  { key: "candida", selectionLabel: "Candidiasis", fullName: "Candida albicans (Candidiasis)", abbreviation: "CA" },
  { key: "tv", selectionLabel: "TV", fullName: "Trichomonas vaginalis", abbreviation: "TV" },
  { key: "gardnerella", selectionLabel: "Gardnerella", fullName: "Gardnerella vaginalis", abbreviation: "GV" },
  { key: "chlamydia", selectionLabel: "Chlamydia", fullName: "Chlamydia trachomatis", abbreviation: "CHL" },
  { key: "gonorrhea", selectionLabel: "Gonorrhoea", fullName: "Neisseria gonorrhoeae (Gonorrhoea)", abbreviation: "GON" },
  { key: "hbsag", selectionLabel: "HBsAg", fullName: "Hepatitis B surface antigen", abbreviation: "HBsAg" },
  { key: "hcv", selectionLabel: "HCV", fullName: "Hepatitis C virus antibodies (anti-HCV)", abbreviation: "HCV" },
  { key: "hiv", selectionLabel: "HIV", fullName: "HIV-1/2 antibodies", abbreviation: "HIV" },
  { key: "syphilis", selectionLabel: "Syphilis", fullName: "Treponema pallidum (Syphilis)", abbreviation: "Syphilis" },
];

export const SCANNABLE_DISEASE_KEYS = SCANNABLE_DISEASES.map((d) => d.key);

export function getScannableDisease(key: string): ScannableDisease | undefined {
  return SCANNABLE_DISEASES.find((d) => d.key === key);
}

export const DISEASES: DiseaseInfo[] = [
  {
    key: "gonorrhea",
    label: "Gonorrhea",
    shortLabel: "Gonorrhea",
    category: "sti",
    aliases: ["gonorrhoea", "neisseria gonorrhoeae", "ng", "gc", "gon"],
    getTreatment: (ctx) => {
      if (ctx.safety === "allergy") {
        return {
          medications: [
            { name: "Gentamicin 240 mg", route: "IM injection (single dose at clinic)", dose: "One single injection" },
            { name: "Azithromycin 2 g (2000 mg)", route: "Oral tablets", dose: "Swallow as a single oral dose" },
          ],
        };
      }
      return {
        medications: [
          { name: "Ceftriaxone 250 mg", route: "IM injection (single dose at clinic)", dose: "One single injection" },
          { name: "Azithromycin 1 g (1000 mg)", route: "Oral tablets", dose: "Swallow as a single oral dose" },
        ],
      };
    },
  },
  {
    key: "chlamydia",
    label: "Chlamydia",
    shortLabel: "Chlamydia",
    category: "sti",
    aliases: ["chlamydia trachomatis", "ct", "chl"],
    getTreatment: (ctx) => ({
      medications: [
        ctx.safety === "pregnant"
          ? { name: "Amoxicillin 500 mg", route: "Oral tablets", dose: "Three times daily for 7 days", note: "🤰 Preferred in pregnancy." }
          : { name: "Azithromycin 1 g (1000 mg)", route: "Oral tablets", dose: "Swallow as a single oral dose", note: "Doxycycline 100 mg twice daily for 7 days is an alternative (not in pregnancy)." },
      ],
    }),
  },
  {
    key: "tv",
    label: "Trichomonas Vaginalis (TV)",
    shortLabel: "TV",
    category: "sti",
    aliases: ["trichomonas", "trichomoniasis", "trichomonas vaginalis", "tv"],
    getTreatment: () => ({
      medications: [
        {
          name: "Metronidazole 2 g (2000 mg)",
          route: "Oral tablets",
          dose: "Swallow as a single oral dose",
          warning: "⚠️ Do not drink any alcohol for 24 hours after taking Metronidazole.",
        },
      ],
    }),
  },
  {
    key: "gardnerella",
    label: "Gardnerella vaginalis antigen",
    shortLabel: "Gardnerella",
    category: "vaginal",
    aliases: ["gardnerella", "gardnerella vaginalis", "gv"],
    getTreatment: () => ({
      referral: {
        title: "Clinician interpretation required",
        body: "A positive Gardnerella antigen screen should be interpreted with the patient's symptoms and applicable clinical guidance. Do not select treatment from this screening result alone.",
        color: "red",
      },
    }),
  },
  {
    key: "bv",
    label: "Bacterial Vaginosis (BV)",
    shortLabel: "BV",
    category: "vaginal",
    aliases: ["bacterial vaginosis"],
    getTreatment: () => ({
      medications: [
        {
          name: "Metronidazole 400 mg",
          route: "Oral tablets",
          dose: "Take twice daily for 7 days",
          warning: "⚠️ Do not drink alcohol during the full 7-day course.",
        },
      ],
    }),
  },
  {
    key: "candida",
    label: "Candidiasis (Thrush)",
    shortLabel: "Candida",
    category: "vaginal",
    aliases: ["candida", "candidiasis", "thrush", "candida albicans", "yeast", "ca"],
    getTreatment: (ctx) => {
      if (ctx.safety === "pregnant") {
        return {
          medications: [
            {
              name: "Clotrimazole vaginal pessary",
              route: "Insert vaginally — fingers only, no applicator",
              dose: "1 pessary per night for 6 nights",
              note: "🤰 Pregnancy Care: Do NOT use the plastic applicator. Insert gently using your fingers only to protect your pregnancy.",
            },
          ],
        };
      }
      return { medications: [{ name: "Fluconazole 150 mg", route: "Oral tablet", dose: "Swallow as a single oral dose" }] };
    },
  },
  {
    key: "mycoplasma",
    label: "Mycoplasma Genitalium (MG)",
    shortLabel: "MG",
    category: "sti",
    aliases: ["mycoplasma", "mycoplasma genitalium", "mg", "m. genitalium"],
    getTreatment: () => ({
      medications: [
        { name: "Doxycycline 100 mg", route: "Oral tablets", dose: "Twice daily for 7 days", note: "Often followed by resistance-guided azithromycin or moxifloxacin — confirm at clinic." },
      ],
    }),
  },
  {
    key: "ureaplasma",
    label: "Ureaplasma Urealyticum",
    shortLabel: "Ureaplasma",
    category: "sti",
    aliases: ["ureaplasma", "ureaplasma urealyticum", "uu"],
    getTreatment: () => ({
      medications: [
        { name: "Doxycycline 100 mg", route: "Oral tablets", dose: "Twice daily for 7 days", note: "Azithromycin 1 g single dose is an alternative." },
      ],
    }),
  },
  {
    key: "syphilis",
    label: "Syphilis",
    shortLabel: "Syphilis",
    category: "blood",
    aliases: ["treponema pallidum", "tp", "rpr"],
    getTreatment: (ctx) => {
      if (ctx.safety === "allergy") {
        return {
          medications: [
            { name: "Doxycycline 100 mg", route: "Oral tablets", dose: "Twice daily for 14 days", note: "Penicillin-allergy alternative — clinic should confirm staging." },
          ],
        };
      }
      return {
        medications: [
          { name: "Benzathine penicillin G 2.4 MU", route: "IM injection at clinic", dose: "Single dose (early syphilis)", note: "Dose/duration depends on staging — confirm at clinic." },
        ],
      };
    },
  },
  {
    key: "hiv",
    label: "HIV",
    shortLabel: "HIV",
    category: "blood",
    aliases: ["hiv-1", "hiv-2", "human immunodeficiency virus"],
    getTreatment: () => ({
      referral: {
        title: "🩺 Clinic Referral Required",
        body: "A reactive HIV screening result must be confirmed with a laboratory test at a clinic. Please visit your nearest clinic as soon as possible — they will confirm the result and, if needed, start you on treatment (ART). Do not self-treat.",
        color: "red",
      },
    }),
  },
  {
    key: "hbsag",
    label: "Hepatitis B surface antigen (HBsAg)",
    shortLabel: "HBsAg",
    category: "blood",
    aliases: ["hepatitis b surface antigen", "hepatitis b", "hbv"],
    getTreatment: () => ({
      referral: {
        title: "Clinical confirmation required",
        body: "A reactive HBsAg screening result needs clinician review and confirmatory assessment. Do not use this screening result alone to select treatment.",
        color: "red",
      },
    }),
  },
  {
    key: "hcv",
    label: "Hepatitis C antibody (HCV)",
    shortLabel: "HCV antibody",
    category: "blood",
    aliases: ["hepatitis c", "hepatitis c virus", "hcv antibodies"],
    getTreatment: () => ({
      referral: {
        title: "Clinical confirmation required",
        body: "A reactive HCV antibody screening result needs clinician review and confirmatory testing before diagnosis or treatment decisions.",
        color: "red",
      },
    }),
  },
  {
    key: "hsv1",
    label: "Herpes Simplex Virus 1 (HSV-1)",
    shortLabel: "HSV-1",
    category: "blood",
    aliases: ["hsv 1", "herpes simplex 1", "herpes-1"],
    getTreatment: () => ({
      medications: [
        { name: "Aciclovir 400 mg", route: "Oral tablets", dose: "Three times daily for 7–10 days", note: "For a first episode. Confirm with your clinician." },
      ],
    }),
  },
  {
    key: "hsv2",
    label: "Herpes Simplex Virus 2 (HSV-2)",
    shortLabel: "HSV-2",
    category: "blood",
    aliases: ["hsv 2", "herpes simplex 2", "herpes-2", "genital herpes"],
    getTreatment: () => ({
      medications: [
        { name: "Aciclovir 400 mg", route: "Oral tablets", dose: "Three times daily for 7–10 days", note: "For a first episode. Confirm with your clinician." },
      ],
    }),
  },
];

export const DISEASE_KEYS = DISEASES.map((d) => d.key);

const DISEASE_BY_KEY: Record<string, DiseaseInfo> = Object.fromEntries(DISEASES.map((d) => [d.key, d]));

export function getDisease(key: string): DiseaseInfo | undefined {
  return DISEASE_BY_KEY[key];
}

// Normalise a free-text disease name from the AI back onto a canonical key.
export function normaliseDiseaseKey(raw: string): string | undefined {
  const v = raw.trim().toLowerCase();
  if (DISEASE_BY_KEY[v]) return v;
  for (const d of DISEASES) {
    if (d.label.toLowerCase() === v || d.shortLabel.toLowerCase() === v) return d.key;
    if (d.aliases.some((a) => a === v)) return d.key;
  }
  // loose contains match as a fallback
  for (const d of DISEASES) {
    if (d.aliases.some((a) => v.includes(a)) || v.includes(d.key)) return d.key;
  }
  return undefined;
}
