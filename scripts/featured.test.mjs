import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
function load(file, imports) {
  const source = fs.readFileSync(path.join(root, "src", "lib", file), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: (name) => name in imports ? imports[name] : require(name) });
  return exports;
}

const readings = require(path.join(root, "src", "data", "mass-readings.json")).entries;
const featured = load("featured.ts", {});
const slideMerge = load("slide-merge.ts", {});
let uidCount = 0;
const slides = load("slides.ts", {
  "./store": { uid: () => `s${++uidCount}` },
  "./lyrics": { chunkLines: () => [], DEFAULT_LINES: 4 },
  "./gospel": { gospelForAssembly: () => ({ include: false, text: "", reference: "" }), paginateReading: () => [] },
  "./slide-merge": slideMerge,
});

test("this Sunday is the next Sunday on or after today", () => {
  assert.equal(featured.thisSundayIso(new Date(2026, 11, 9)), "2026-12-13");
  assert.equal(featured.thisSundayIso(new Date(2026, 11, 13)), "2026-12-13");
});

test("rosary sets follow the weekday and Sunday season rules", () => {
  assert.equal(featured.rosarySetFor("2026-12-10", "Advent"), "luminous");
  assert.equal(featured.rosarySetFor("2026-12-13", "Advent"), "joyful");
  assert.equal(featured.rosarySetFor("2026-03-15", "Lent"), "sorrowful");
  assert.equal(featured.rosarySetFor("2026-05-17"), "glorious");
});

test("Mass plan lists references only, with the second reading when the dataset has one", () => {
  const sunday = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  const first = sunday.find((item) => item.id === "first-reading");
  assert.equal(first.body.split("\n")[0], "Isaiah 61:1-2a, 10-11");
  assert.ok(sunday.some((item) => item.id === "second-reading"));
  const readingItems = sunday.filter((item) => ["first-reading", "second-reading", "psalm"].includes(item.id));
  assert.ok(readingItems.every((item) => item.body.length < 300), "no full reading text");
  assert.ok(sunday.some((item) => item.title === "Offertory Hymn"));

  const weekday = featured.massPlan(readings["2026-12-14"], featured.DEFAULT_MASS_OPTIONS);
  assert.ok(!weekday.some((item) => item.id === "second-reading"));
});

test("dataset keeps references only, with no full reading text", () => {
  const json = JSON.stringify(readings);
  assert.ok(!json.includes('"text"'));
});

test("Mass plan uses the selected creed and skips Gloria outside Sundays", () => {
  const sunday = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  assert.ok(sunday.some((item) => item.title === "Nicene Creed"));
  const apostles = featured.massPlan(readings["2026-12-13"], { ...featured.DEFAULT_MASS_OPTIONS, creed: "apostles" });
  assert.ok(apostles.some((item) => item.title === "Apostles' Creed"));
  assert.ok(!apostles.some((item) => item.title === "Nicene Creed"));
  const weekday = featured.massPlan(readings["2026-12-14"], featured.DEFAULT_MASS_OPTIONS);
  assert.ok(!weekday.some((item) => item.title === "Gloria"));
});

test("Mass plan omits sections switched off in the configuration", () => {
  const options = { ...featured.DEFAULT_MASS_OPTIONS, kyrie: false, faithful: false, offertory: false, communion: false, concluding: false };
  const plan = featured.massPlan(readings["2026-12-13"], options);
  for (const title of ["Kyrie", "Prayer of the Faithful", "Offertory Hymn", "Communion Hymn", "Recessional Hymn"]) {
    assert.ok(!plan.some((item) => item.title === title), title);
  }
});

test("Lent gospel acclamation uses the Lenten text instead of Alleluia", () => {
  const lent = Object.values(readings).find((entry) => entry.season === "Lent");
  const plan = featured.massPlan(lent, featured.DEFAULT_MASS_OPTIONS);
  const acclamation = plan.find((item) => item.id === "gospel-acclamation");
  assert.ok(acclamation.body.startsWith("Praise to you, Lord Jesus Christ"));
  assert.ok(!acclamation.body.startsWith("Alleluia"));
});


test("featured assemblies generate plan slides and skip full-text blocks", () => {
  const base = { id: "a1", title: "", activity: "", date: "", theme: "x", includeWelcome: true, includeTheme: true, includeClosing: true, openingPrayerText: "", closingPrayerText: "", songs: [], announcements: [], birthdays: [], anniversaries: [], slides: null, gospel: undefined };
  const draft = featured.rosaryPlan("joyful", "simplified");
  const assembly = featured.applyFeaturedDraft({ ...base, prayerLeader: "" }, { title: "Rosary", activity: "Rosary", date: "2026-12-13", plan: draft, templateId: "vigil" });
  assert.equal(assembly.templateId, "vigil");
  const built = slides.buildSlides(assembly);
  assert.ok(built.every((s) => s.kind !== "prayer" && s.kind !== "gospel" && s.kind !== "theme" && s.kind !== "closing"));
  assert.equal(built.filter((s) => s.kind === "custom").length, draft.length);
  assert.ok(built.filter((s) => s.kind === "custom").every((s) => s.source?.id.startsWith("plan:")));
});

test("full rosary has five decades of prayers and ends with Hail Holy Queen", () => {
  const full = featured.rosaryPlan("sorrowful", "full");
  assert.equal(full.filter((item) => item.id.startsWith("mystery-")).length, 5);
  assert.equal(full.filter((item) => item.id.endsWith("-hail-marys")).length, 5 + 1);
  assert.equal(full.at(-1).title, "Hail Holy Queen");
  const simplified = featured.rosaryPlan("sorrowful", "simplified");
  assert.ok(simplified.length < full.length);
});
