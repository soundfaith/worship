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
const massSlidesJson = require(path.join(root, "src", "data", "mass-slides.json"));
const plain = (value) => JSON.parse(JSON.stringify(value));
const featured = load("featured.ts", { "../data/mass-slides.json": massSlidesJson });
const slideMerge = load("slide-merge.ts", {});
let uidCount = 0;
const slides = load("slides.ts", {
  "./store": { uid: () => `s${++uidCount}` },
  "./lyrics": { chunkLines: () => [], DEFAULT_LINES: 4 },
  "./gospel": { gospelForAssembly: () => ({ include: false, text: "", reference: "" }), paginateReading: (text) => [text] },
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
  const options = { ...featured.DEFAULT_MASS_OPTIONS, penitential: "omit", faithful: false, offertory: false, communion: false, concluding: false };
  const plan = featured.massPlan(readings["2026-12-13"], options);
  for (const title of ["Penitential Act", "Kyrie", "Prayer of the Faithful", "Offertory Hymn", "Communion Hymn", "Recessional Hymn"]) {
    assert.ok(!plan.some((item) => item.title === title), title);
  }
});

test("penitential choice selects Confiteor, Kyrie only, or neither", () => {
  const plan = (penitential) => featured.massPlan(readings["2026-12-13"], { ...featured.DEFAULT_MASS_OPTIONS, penitential });
  const confiteor = plan("confiteor").find((item) => item.id === "penitential");
  assert.deepEqual(plain(confiteor.pages), massSlidesJson.confiteor);
  const kyrie = plan("kyrie").find((item) => item.id === "kyrie");
  assert.deepEqual(plain(kyrie.pages), ["Lord, have mercy.", "Christ, have mercy.", "Lord, have mercy."]);
  assert.ok(!plan("kyrie").some((item) => item.id === "penitential"));
  assert.ok(!plan("omit").some((item) => item.id === "penitential" || item.id === "kyrie"));
});

test("Mass plan has no priest-only lines and keeps only the congregation responses", () => {
  const plan = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  const text = plan.map((item) => [item.body, ...(item.pages ?? [])].join("\n")).join("\n");
  assert.ok(!/Lord be with you|Behold the Lamb|Pray, brethren|Go forth|may almighty God bless/i.test(text));
  assert.equal(plan.find((item) => item.id === "greeting").body, "And with your spirit.");
  assert.ok(plan.find((item) => item.id === "offertory").body.startsWith("May the Lord accept"));
  assert.equal(plan.find((item) => item.id === "blessing").body, "Amen.");
  assert.equal(plan.find((item) => item.id === "dismissal").body, "Thanks be to God.");
});

test("Mass plan takes Creed and Lord's Prayer slide breaks from mass-slides.json", () => {
  const plan = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  assert.deepEqual(plain(plan.find((item) => item.id === "creed").pages), massSlidesJson["creed-nicene"]);
  assert.deepEqual(plain(plan.find((item) => item.id === "lords-prayer").pages), massSlidesJson["lords-prayer"]);
});

test("Kyrie, Gospel and Preface responses each become their own slide", () => {
  const plan = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  const base = { id: "a4", title: "", activity: "", date: "2026-12-13", theme: "x", includeWelcome: false, includeTheme: false, includeClosing: false, openingPrayerText: "", closingPrayerText: "", announcements: [], birthdays: [], anniversaries: [], songs: [], slides: null, prayerLeader: "" };
  const built = slides.buildSlides(featured.applyFeaturedDraft(base, { featured: "mass", title: "Mass", activity: "Mass", date: "2026-12-13", plan, templateId: "ivory" }));
  const gospel = built.filter((s) => s.groupId === "gospel");
  assert.deepEqual(plain(gospel.map((s) => s.body)), plain(plan.find((item) => item.id === "gospel").pages));
  assert.equal(gospel.length, 3);
  const preface = built.filter((s) => s.groupId === "preface");
  assert.deepEqual(plain(preface.map((s) => s.body)), ["And with your spirit.", "We lift them up to the Lord.", "It is right and just."]);
  const kyrie = featured.massPlan(readings["2026-12-13"], { ...featured.DEFAULT_MASS_OPTIONS, penitential: "kyrie" });
  const kyrieSlides = slides.buildSlides(featured.applyFeaturedDraft(base, { featured: "mass", title: "Mass", activity: "Mass", date: "2026-12-13", plan: kyrie, templateId: "ivory" })).filter((s) => s.groupId === "kyrie");
  assert.equal(kyrieSlides.length, 3);
});

test("a hymn linked to a Mass slot appears once, at that slot, and shows a lyrics placeholder when empty", () => {
  const plan = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  const base = { id: "a2", title: "", activity: "", date: "2026-12-13", theme: "x", includeWelcome: false, includeTheme: false, includeClosing: false, openingPrayerText: "", closingPrayerText: "", announcements: [], birthdays: [], anniversaries: [], songs: [], slides: null, prayerLeader: "" };
  const a = featured.applyFeaturedDraft(base, { featured: "mass", title: "Mass", activity: "Mass", date: "2026-12-13", plan, templateId: "ivory" });
  const song = { id: "gather-us-in", title: "GATHER US IN", slides: [] };
  const linked = { ...a, ...featured.assignHymn(a, "entrance", song, "u-gather") };
  const built = slides.buildSlides(linked);
  const linkedSlides = built.filter((s) => s.songUid === "u-gather");
  assert.equal(linkedSlides.filter((s) => s.body === "").length, 1, "one title slide");
  assert.equal(linkedSlides.find((s) => s.body).body, "Lyrics to be added");
  assert.ok(built.indexOf(linkedSlides[0]) < built.findIndex((s) => s.title === "Offertory Hymn"), "placed before the offertory");
});

test("clearing a Mass hymn slot removes its song from the assembly", () => {
  const plan = featured.massPlan(readings["2026-12-13"], featured.DEFAULT_MASS_OPTIONS);
  const base = { id: "a3", title: "", activity: "", date: "2026-12-13", theme: "x", includeWelcome: false, includeTheme: false, includeClosing: false, openingPrayerText: "", closingPrayerText: "", announcements: [], birthdays: [], anniversaries: [], songs: [], slides: null, prayerLeader: "" };
  const a = featured.applyFeaturedDraft(base, { featured: "mass", title: "Mass", activity: "Mass", date: "2026-12-13", plan, templateId: "ivory" });
  const linked = { ...a, ...featured.assignHymn(a, "entrance", { id: "x", title: "X", slides: [] }, "u-x") };
  const cleared = { ...linked, ...featured.assignHymn(linked, "entrance", null, "") };
  assert.equal(cleared.songs.length, 0);
  assert.equal(cleared.plan.find((item) => item.id === "entrance").songUid, undefined);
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
  const assembly = featured.applyFeaturedDraft({ ...base, prayerLeader: "" }, { featured: "rosary", title: "Rosary", activity: "Rosary", date: "2026-12-13", plan: draft, templateId: "basilica" });
  assert.equal(assembly.templateId, "basilica");
  assert.equal(assembly.featured, "rosary");
  const built = slides.buildSlides(assembly);
  assert.ok(built.every((s) => s.kind !== "prayer" && s.kind !== "gospel" && s.kind !== "theme" && s.kind !== "closing"));
  assert.equal(built.filter((s) => s.kind === "custom").length, draft.length);
  assert.ok(built.filter((s) => s.kind === "custom").every((s) => s.source?.id.startsWith("plan:")));
});

test("featured Mass opens on Songs and Slides, featured Rosary only on Slides", () => {
  assert.deepEqual([...featured.editorStepsFor("mass")], ["Template", "Songs", "Slides"]);
  assert.deepEqual([...featured.editorStepsFor("rosary")], ["Template", "Slides"]);
  assert.deepEqual([...featured.editorStepsFor("divine-mercy")], ["Template", "Slides"]);
  assert.deepEqual([...featured.editorStepsFor(undefined)], ["Template", "Content", "Songs", "Slides"]);
});

test("divine mercy chaplet has five decades and ends with Holy God and the closing prayer", () => {
  const full = featured.divineMercyPlan("full");
  assert.equal(full.filter((item) => item.id.includes("-eternal-father")).length, 5);
  assert.deepEqual(plain(full.slice(-2).map((item) => item.id)), ["closing-holy-god", "closing"]);
  const simplified = featured.divineMercyPlan("simplified");
  assert.equal(simplified.filter((item) => /^decade-\d$/.test(item.id)).length, 5);
  assert.ok(simplified.length < full.length);
});

test("divine mercy chaplet prints the Apostles' Creed text rather than a cue", () => {
  const creed = featured.divineMercyPlan("full").find((item) => item.id === "creed");
  assert.ok(creed.pages[0].startsWith("I believe in God, the Father almighty"));
}); 

test("full rosary has five decades of prayers and ends with Hail Holy Queen", () => {
  const full = featured.rosaryPlan("sorrowful", "full");
  assert.equal(full.filter((item) => item.id.startsWith("mystery-")).length, 5);
  assert.equal(full.filter((item) => item.id.endsWith("-hail-marys")).length, 5 + 1);
  assert.equal(full.at(-1).title, "Hail Holy Queen");
  const simplified = featured.rosaryPlan("sorrowful", "simplified");
  assert.ok(simplified.length < full.length);
});
