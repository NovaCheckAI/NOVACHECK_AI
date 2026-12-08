import { test } from "node:test";
import assert from "node:assert/strict";
import {
  consensusReading,
  normaliseReading,
  readHorizontalPanelFromPixelEvidence,
  readingsAgree,
  zoneEvidence,
  ReadingError,
} from "./cassette-vision";
import { CASSETTE_KIT_PROFILES, getCassetteKitProfile } from "@shared/cassette-kits";
import { SCANNABLE_DISEASE_KEYS } from "@shared/diseases";

function fixture(positions = ["C"]) {
  return {
    isCassette: true, controlLine: "valid", confidence: 0.95,
    panelName: "Four-window test", cassetteType: "multiplex",
    windowCount: 4, abbreviationCount: 4, lineCount: 4,
    printedAbbreviations: ["gonorrhea", "tv", "candida", "bv"],
    zones: ["gonorrhea", "tv", "candida", "bv"].map((key) => ({
      printedLabel: key, diseaseKey: key, controlLineVisible: positions.includes("C"),
      visibleLinePositions: [...positions],
      result: positions.some((v) => v !== "C") ? "positive" : "negative",
    })),
  };
}

function fourPanelWithHiv(positions: string[]) {
  const labels = ["HSV1", "HSV2", "HIV", "syphilis"];
  const keys = ["hsv1", "hsv2", "hiv", "syphilis"];
  return {
    isCassette: true,
    controlLine: "valid",
    confidence: 0.95,
    panelName: "Four-window test",
    cassetteType: "multiplex",
    windowCount: 4,
    abbreviationCount: 4,
    lineCount: positions.length + 3,
    printedAbbreviations: labels,
    zones: labels.map((label, index) => {
      const visibleLinePositions = index === 2 ? positions : ["C"];
      return {
        printedLabel: label,
        diseaseKey: keys[index],
        controlLineVisible: true,
        visibleLinePositions,
        result: index === 2 && visibleLinePositions.length > 1 ? "positive" : "negative",
      };
    }),
  };
}

function rejects(data: unknown, code: string) {
  assert.throws(() => normaliseReading(data), (e: unknown) => e instanceof ReadingError && e.code === code);
}

test("only the three supplied kit profiles define the active scan target inventory", () => {
  assert.deepEqual(CASSETTE_KIT_PROFILES.map((profile) => profile.diseaseKeys.length), [3, 2, 4]);
  const profileTargets = [...new Set(CASSETTE_KIT_PROFILES.flatMap((profile) => profile.diseaseKeys))].sort();
  assert.deepEqual(profileTargets, [...SCANNABLE_DISEASE_KEYS].sort());
  assert.equal(profileTargets.length, 9);
});

test("C-only windows retain all four diseases as negative and recount bands", () => {
  const data = fixture();
  data.lineCount = 8;
  const read = normaliseReading(data);
  assert.equal(read.detected.length, 4);
  assert.equal(read.lineCount, 4);
  assert.ok(Object.values(read.results).every((v) => v === "negative"));
});

test("the selected urethral kit maps two targets to one shared-control window", () => {
  const profile = getCassetteKitProfile("urethral-chlamydia-gonorrhea");
  assert.ok(profile);
  const makeRead = (positions: string[]) => ({
    isCassette: true,
    controlLine: positions.includes("C") ? "valid" : "invalid",
    confidence: 0.96,
    panelName: "Chlamydia / Gonorrhoea combo",
    cassetteType: "multiplex",
    windowCount: 1,
    abbreviationCount: 2,
    lineCount: new Set(positions).size,
    printedAbbreviations: ["CHL", "GON"],
    zones: ([
      { printedLabel: "CHL", diseaseKey: "chlamydia", targetMarker: "CHL" },
      { printedLabel: "GON", diseaseKey: "gonorrhea", targetMarker: "GON" },
    ] as const).map(({ printedLabel, diseaseKey, targetMarker }) => {
      const zonePositions = positions.filter((position) => position === "C" || position === targetMarker);
      return {
        printedLabel,
        diseaseKey,
        windowId: "shared-window",
        controlLineVisible: positions.includes("C"),
        visibleLinePositions: zonePositions,
        result: !positions.includes("C") ? "invalid" : positions.includes(targetMarker) ? "positive" : "negative",
      };
    }),
  });

  const chlamydiaOnly = normaliseReading(makeRead(["C", "CHL"]), profile);
  assert.equal(chlamydiaOnly.windowCount, 1);
  assert.deepEqual(chlamydiaOnly.results, { chlamydia: "positive", gonorrhea: "negative" });
  assert.equal(chlamydiaOnly.lineCount, 2);

  const both = consensusReading(
    [makeRead(["C", "CHL", "GON"]), makeRead(["C", "CHL", "GON"]), makeRead(["C", "CHL", "GON"])],
    profile,
  );
  assert.deepEqual(both.results, { chlamydia: "positive", gonorrhea: "positive" });
  assert.equal(both.windowCount, 1);
  assert.equal(both.lineCount, 3);

  const noControl = normaliseReading(makeRead(["CHL"]), profile);
  assert.deepEqual(noControl.results, { chlamydia: "invalid", gonorrhea: "invalid" });
  assert.equal(noControl.controlLine, "invalid");
});

test("a cassette cannot be read against a different selected kit profile", () => {
  const wrongProfile = getCassetteKitProfile("blood-hbsag-hcv-hiv-syphilis");
  assert.ok(wrongProfile);
  const read = {
    isCassette: true,
    controlLine: "valid",
    confidence: 0.96,
    panelName: "Chlamydia / Gonorrhoea combo",
    cassetteType: "multiplex",
    windowCount: 1,
    abbreviationCount: 2,
    lineCount: 1,
    printedAbbreviations: ["CHL", "GON"],
    zones: ["chlamydia", "gonorrhea"].map((key, index) => ({
      printedLabel: index === 0 ? "CHL" : "GON",
      diseaseKey: key,
      windowId: "shared-window",
      controlLineVisible: true,
      visibleLinePositions: ["C"],
      result: "negative",
    })),
  };
  assert.throws(
    () => normaliseReading(read, wrongProfile),
    (error: unknown) => error instanceof ReadingError && error.code === "kit_mismatch",
  );
});

test("a recognised test band with control is positive", () => {
  assert.ok(Object.values(normaliseReading(fixture(["C", "T"])).results).every((v) => v === "positive"));
});

test("any visible test-row band is positive and contradictory negative summaries fail closed", () => {
  for (const position of ["T", "IgM", "IgG"]) {
    const reading = normaliseReading(fixture(["C", position]));
    assert.ok(Object.values(reading.results).every((value) => value === "positive"));
  }

  const contradictory = fixture(["C", "T"]);
  contradictory.zones[0].result = "negative";
  rejects(contradictory, "unreadable");
});

test("labels above side-by-side windows preserve left-to-right disease mapping", () => {
  const labels = ["HSV1", "HSV2", "HIV", "syphilis"];
  const keys = ["hsv1", "hsv2", "hiv", "syphilis"];
  const positions = [["C"], ["C"], ["C", "T"], ["C"]];
  const reading = normaliseReading({
    isCassette: true,
    controlLine: "valid",
    panelName: "Four-window cassette",
    cassetteType: "multiplex",
    windowCount: 4,
    abbreviationCount: 4,
    lineCount: 5,
    printedAbbreviations: labels,
    confidence: 0.95,
    zones: labels.map((label, index) => ({
      printedLabel: label,
      diseaseKey: keys[index],
      controlLineVisible: true,
      visibleLinePositions: positions[index],
      result: index === 2 ? "positive" : "negative",
    })),
  });

  assert.deepEqual(reading.printedAbbreviations, labels);
  assert.deepEqual(reading.detected, keys);
  assert.deepEqual(reading.results, {
    hsv1: "negative",
    hsv2: "negative",
    hiv: "positive",
    syphilis: "negative",
  });
});

test("three-read consensus accepts matching band evidence but never votes away a seen HIV test band", () => {
  const positive = fourPanelWithHiv(["C", "T"]);
  const negative = fourPanelWithHiv(["C"]);

  assert.equal(consensusReading([positive, positive, negative]).results.hiv, "positive");
  rejectsForConsensus([negative, negative, positive], "low_confidence");

  const uncertainPositive = { ...positive, confidence: 0.2 };
  rejectsForConsensus([negative, negative, uncertainPositive], "low_confidence");
});

test("image-derived horizontal band locations resolve noisy result reads only after labels and controls agree", () => {
  const labels = ["HSV1", "HSV2", "HIV", "syphilis"];
  const keys = ["hsv1", "hsv2", "hiv", "syphilis"];
  const makePass = (positions: string[][]) => ({
    isCassette: true,
    controlLine: positions.every((lines) => lines.includes("C")) ? "valid" : "invalid",
    confidence: 0.95,
    panelName: "Four-window test",
    cassetteType: "multiplex",
    windowCount: 4,
    abbreviationCount: 4,
    lineCount: positions.reduce((sum, lines) => sum + lines.length, 0),
    printedAbbreviations: labels,
    zones: labels.map((label, index) => ({
      printedLabel: label,
      diseaseKey: keys[index],
      controlLineVisible: positions[index].includes("C"),
      visibleLinePositions: positions[index],
      result: !positions[index].includes("C")
        ? "invalid"
        : positions[index].length > 1 ? "positive" : "negative",
    })),
  });
  const noisyPasses = [
    makePass([["C"], ["C"], ["C", "T"], ["T"]]),
    makePass([["C", "IgG"], ["C"], ["C"], ["C"]]),
    makePass([["C", "IgM"], ["C", "IgM"], ["C"], ["C"]]),
  ];
  const evidence = {
    width: 634,
    height: 761,
    candidates: [
      { x0: 0.2019, x1: 0.2319, y0: 0.4481, y1: 0.4823 },
      { x0: 0.3833, x1: 0.4180, y0: 0.4481, y1: 0.4823 },
      { x0: 0.5678, x1: 0.6009, y0: 0.4481, y1: 0.4823 },
      { x0: 0.7508, x1: 0.7823, y0: 0.4481, y1: 0.4823 },
      { x0: 0.5647, x1: 0.6104, y0: 0.5335, y1: 0.5532 },
    ],
  };

  const reading = readHorizontalPanelFromPixelEvidence(noisyPasses, evidence);
  assert.ok(reading);
  assert.deepEqual(reading.results, {
    hsv1: "negative",
    hsv2: "negative",
    hiv: "positive",
    syphilis: "negative",
  });
  assert.equal(reading.lineCount, 5);

  const inconsistentInventory = [...noisyPasses];
  inconsistentInventory[2] = {
    ...noisyPasses[2],
    printedAbbreviations: ["HSV2", "HSV1", "HIV", "syphilis"],
  };
  assert.equal(readHorizontalPanelFromPixelEvidence(inconsistentInventory, evidence), undefined);
});

test("pixel-derived test bands remain positive when vision reads miss them", () => {
  const negative = fourPanelWithHiv(["C"]);
  const evidence = {
    width: 634,
    height: 761,
    candidates: [
      { x0: 0.20, x1: 0.23, y0: 0.44, y1: 0.48 },
      { x0: 0.38, x1: 0.42, y0: 0.44, y1: 0.48 },
      { x0: 0.57, x1: 0.60, y0: 0.44, y1: 0.48 },
      { x0: 0.75, x1: 0.78, y0: 0.44, y1: 0.48 },
      { x0: 0.57, x1: 0.61, y0: 0.53, y1: 0.55 },
    ],
  };
  const reading = readHorizontalPanelFromPixelEvidence([negative, negative, negative], evidence);
  assert.equal(reading?.results.hiv, "positive");

  const missingOneControl = {
    ...evidence,
    candidates: evidence.candidates.filter((candidate) => candidate.x0 < 0.7 || candidate.y0 > 0.5),
  };
  assert.equal(readHorizontalPanelFromPixelEvidence([negative, negative, negative], missingOneControl), undefined);
});

function rejectsForConsensus(data: unknown[], code: string) {
  assert.throws(
    () => consensusReading(data),
    (error: unknown) => error instanceof ReadingError && error.code === code,
  );
}

test("recognised empty kit and T-only kit are accepted with every disease invalid", () => {
  for (const positions of [[], ["T"]]) {
    const read = normaliseReading(fixture(positions));
    assert.equal(read.isCassette, true);
    assert.equal(read.controlLine, "invalid");
    assert.deepEqual(read.detected, ["gonorrhea", "tv", "candida", "bv"]);
    assert.ok(Object.values(read.results).every((v) => v === "invalid"));
    assert.equal(read.lineCount, positions.length * 4);
  }
});

test("missing control stays invalid even when a model incorrectly calls its test band positive", () => {
  for (const positions of [["T"], ["IgM"], ["IgG"], ["IgM", "IgG"]]) {
    const raw = {
      isCassette: true, controlLine: "valid", confidence: .95,
      panelName: "Single window", cassetteType: "single", windowCount: 1, abbreviationCount: 1,
      lineCount: positions.length, printedAbbreviations: [positions.includes("T") ? "HIV" : "HSV1"],
      zones: [{ printedLabel: positions.includes("T") ? "HIV" : "HSV1",
        diseaseKey: positions.includes("T") ? "hiv" : "hsv1", controlLineVisible: false,
        visibleLinePositions: positions, result: "positive" }],
    };
    const reading = normaliseReading(raw);
    assert.equal(reading.controlLine, "invalid");
    assert.equal(reading.results[positions.includes("T") ? "hiv" : "hsv1"], "invalid");
    assert.equal(reading.lineCount, positions.length);
  }
});

test("invented or repeated positions never create positives", () => {
  for (const position of ["shadow", "printed C", "unknown", "C"]) {
    rejects(fixture(["C", position]), "unreadable");
  }
});

test("missing disease windows are rejected", () => {
  const data = fixture();
  data.zones.pop();
  rejects(data, "unreadable");
});

test("printed abbreviations must match their spatially ordered result zones", () => {
  const mismatchedLabel = fixture();
  mismatchedLabel.printedAbbreviations[0] = "HSV1";
  rejects(mismatchedLabel, "unreadable");

  const outOfOrderZones = fixture();
  outOfOrderZones.zones.reverse();
  rejects(outOfOrderZones, "unreadable");
});

test("independent reads must agree on the exact abbreviation text, not only its disease key", () => {
  const first = normaliseReading(fixture());
  const alias = fixture();
  alias.printedAbbreviations[0] = "NG";
  alias.zones[0].printedLabel = "NG";
  assert.equal(readingsAgree(first, normaliseReading(alias)), false);
});

test("contradictory positive results reject, but C-only evidence stays negative", () => {
  const data = fixture();
  data.zones[0].result = "positive";
  rejects(data, "unreadable");
  data.zones[0].result = "invalid";
  const read = normaliseReading(data);
  assert.equal(read.results.gonorrhea, "negative");
  assert.equal(read.controlLine, "valid");
});

test("C-only HIV and syphilis windows stay negative when the model overcalls them invalid", () => {
  const labels = ["hsv1", "hsv2", "hiv", "syphilis"];
  const data = {
    ...fixture(),
    controlLine: "invalid",
    printedAbbreviations: labels,
    zones: labels.map((key) => ({
      printedLabel: key,
      diseaseKey: key,
      controlLineVisible: true,
      visibleLinePositions: ["C"],
      result: key === "hiv" || key === "syphilis" ? "invalid" : "negative",
    })),
  };
  const reading = normaliseReading(data);
  assert.deepEqual(reading.results, { hsv1: "negative", hsv2: "negative", hiv: "negative", syphilis: "negative" });
  assert.equal(reading.controlLine, "valid");

  const otherPass = normaliseReading({
    ...data,
    controlLine: "valid",
    zones: data.zones.map((zone) => ({ ...zone, result: "negative" })),
  });
  assert.equal(readingsAgree(reading, otherPass), true);
  assert.equal(zoneEvidence(data), zoneEvidence({
    ...data,
    zones: data.zones.map((zone) => ({ ...zone, result: "negative" })),
  }));
});

test("a target-only crop reads a visible HIV or syphilis C band as negative", () => {
  for (const [key, label] of [["hiv", "HIV"], ["syphilis", "syphilis"]]) {
    const reading = normaliseReading({
      ...fixture(),
      controlLine: "invalid",
      panelName: "Target window crop",
      cassetteType: "single",
      windowCount: 1,
      abbreviationCount: 1,
      lineCount: 1,
      printedAbbreviations: [label],
      zones: [{
        printedLabel: label,
        diseaseKey: key,
        controlLineVisible: true,
        visibleLinePositions: ["C"],
        result: "invalid",
      }],
    });
    assert.deepEqual(reading.detected, [key]);
    assert.equal(reading.results[key], "negative");
    assert.equal(reading.controlLine, "valid");
  }
});

test("a known disease label cannot silently map to another disease", () => {
  const data = fixture();
  data.zones[0].diseaseKey = "hiv";
  rejects(data, "unreadable");
});

test("non-cassettes and invalid confidence fail closed", () => {
  rejects({ isCassette: false }, "not_a_cassette");
  for (const confidence of [Infinity, NaN, -0.1, 1.1]) {
    rejects({ ...fixture(), confidence }, "unreadable");
  }
  rejects({ ...fixture(), confidence: 0.1 }, "low_confidence");
});

test("verification detects result and band-position disagreements", () => {
  assert.equal(readingsAgree(normaliseReading(fixture()), normaliseReading(fixture(["C", "T"]))), false);
  assert.notEqual(zoneEvidence(fixture(["C", "IgM"])), zoneEvidence(fixture(["C", "IgG"])));
  const reordered = fixture();
  reordered.zones.reverse();
  assert.equal(zoneEvidence(fixture()), zoneEvidence(reordered));
  assert.equal(readingsAgree(normaliseReading(fixture([])), normaliseReading(fixture())), false);
  assert.equal(readingsAgree(normaliseReading(fixture([])), normaliseReading(fixture([]))), true);
});

test("mixed kit preserves valid window observations and marks only affected disease invalid", () => {
  const data = fixture();
  data.controlLine = "invalid";
  data.zones[0] = { ...data.zones[0], controlLineVisible: false, visibleLinePositions: [], result: "invalid" };
  data.zones[1] = { ...data.zones[1], visibleLinePositions: ["C", "T"], result: "positive" };
  const read = normaliseReading(data);
  assert.equal(read.controlLine, "invalid");
  assert.deepEqual(read.results, { gonorrhea: "invalid", tv: "positive", candida: "negative", bv: "negative" });
});

test("single recognised test with no bands retains its tested disease", () => {
  const data = fixture([]);
  data.controlLine = "invalid";
  data.cassetteType = "single";
  data.windowCount = data.abbreviationCount = 1;
  data.printedAbbreviations = data.printedAbbreviations.slice(0, 1);
  data.zones = data.zones.slice(0, 1);
  data.zones[0].result = "invalid";
  assert.deepEqual(normaliseReading(data).results, { gonorrhea: "invalid" });
});

test("low-confidence kit identity is still rejected even when no bands exist", () => {
  rejects({ ...fixture([]), confidence: 0.1 }, "low_confidence");
});

test("per-window C evidence overrides a contradictory global invalid summary", () => {
  const read = normaliseReading({ ...fixture(), controlLine: "invalid" });
  assert.equal(read.controlLine, "valid");
  assert.ok(Object.values(read.results).every((value) => value === "negative"));
});