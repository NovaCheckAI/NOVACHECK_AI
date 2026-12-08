export const CASSETTE_KIT_PROFILES = [
  {
    id: "vaginal-ca-tv-gv",
    kitCode: "NVC-KIT-V1-001",
    name: "Candida / Trichomonas / Gardnerella antigen combo",
    specimen: "Vaginal swab",
    printedLabels: ["GV", "TV", "CA"],
    diseaseKeys: ["gardnerella", "tv", "candida"],
    physicalWindowCount: 3,
    layout: "separate-target-windows",
    readingInstructions:
      "This kit has three separate target windows labelled GV, TV, and CA. Each window has its own control and target line. Read every window and map each label only to its aligned window.",
  },
  {
    id: "urethral-chlamydia-gonorrhea",
    kitCode: "NVC-KIT-V1-002",
    name: "Chlamydia / Gonorrhoea combo",
    specimen: "Urethral swab (selected app use; insert also lists cervical swab)",
    printedLabels: ["CHL", "GON"],
    diseaseKeys: ["chlamydia", "gonorrhea"],
    physicalWindowCount: 1,
    layout: "shared-control-dual-target",
    readingInstructions:
      "This cassette has ONE physical result window with one shared control marker C and separate target markers CHL and GON. Return two target zones with the same physical windowId. Each target is positive only when C and its own marker band are visible; CHL must not be inferred from GON, or GON from CHL. If C is absent, both targets are invalid.",
  },
  {
    id: "blood-hbsag-hcv-hiv-syphilis",
    kitCode: "NVC-KIT-V1-003",
    name: "HBsAg / HCV / HIV / Syphilis combo",
    specimen: "Whole blood, serum, or plasma",
    printedLabels: ["HBsAg", "HCV", "HIV", "Syphilis"],
    diseaseKeys: ["hbsag", "hcv", "hiv", "syphilis"],
    physicalWindowCount: 4,
    layout: "separate-target-windows",
    readingInstructions:
      "This kit has four separate result windows, labelled HBsAg, HCV, HIV, and Syphilis. Each window has its own C and T positions. Read all four windows and map every label only to its aligned window.",
  },
] as const;

export type CassetteKitProfile = (typeof CASSETTE_KIT_PROFILES)[number];
export type CassetteKitId = CassetteKitProfile["id"];

export function getCassetteKitProfile(id: unknown): CassetteKitProfile | undefined {
  return typeof id === "string"
    ? CASSETTE_KIT_PROFILES.find((profile) => profile.id === id)
    : undefined;
}

export function isCassetteKitId(id: unknown): id is CassetteKitId {
  return Boolean(getCassetteKitProfile(id));
}

export function getCassetteKitProfileByCode(code: unknown): CassetteKitProfile | undefined {
  return typeof code === "string"
    ? CASSETTE_KIT_PROFILES.find((profile) => profile.kitCode === code.trim())
    : undefined;
}
