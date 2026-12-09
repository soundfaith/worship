import type { Assembly, FeaturedId, LayoutName, PlanItem, Song } from "./types";
import massSlides from "../data/mass-slides.json";

export type MassDateChoice = "today" | "sunday" | "custom";
export type CreedChoice = "nicene" | "apostles";
export type PenitentialChoice = "confiteor" | "kyrie" | "omit";
export type DeckTheme = "light" | "dark";

// Template ids for each featured deck in light and dark versions.
const DECK_TEMPLATE_IDS: Record<FeaturedId, Record<DeckTheme, string>> = {
  mass: { light: "sanctuary", dark: "sanctuary-dark" },
  rosary: { light: "vigil-light", dark: "vigil" },
  "divine-mercy": { light: "mercy-light", dark: "mercy-dark" },
};

export function deckTemplateIds(featured: FeaturedId): Record<DeckTheme, string> {
  return DECK_TEMPLATE_IDS[featured];
}

export interface MassOptions {
  date: MassDateChoice;
  creed: CreedChoice;
  theme: DeckTheme;
  penitential: PenitentialChoice;
  gloria: boolean;
  faithful: boolean;
  offertory: boolean;
  communion: boolean;
  concluding: boolean;
}

export const DEFAULT_MASS_OPTIONS: MassOptions = {
  date: "sunday",
  creed: "nicene",
  theme: "light",
  penitential: "confiteor",
  gloria: true,
  faithful: true,
  offertory: true,
  communion: true,
  concluding: true,
};

// Each hymn slot in the Mass plan. `tag` is the gallery tag that suggests songs for the slot.
export const HYMN_SLOTS = [
  { id: "entrance", label: "Entrance Hymn", tag: "entrance" },
  { id: "offertory-hymn", label: "Offertory Hymn", tag: "offertory" },
  { id: "communion-hymn", label: "Communion Hymn", tag: "communion" },
  { id: "recessional", label: "Recessional Hymn", tag: "recessional" },
] as const;
export type HymnSlot = (typeof HYMN_SLOTS)[number];
// Links a song to a hymn slot (or clears the slot when `song` is null) and returns the assembly patch.
export function assignHymn(a: Assembly, slotId: string, song: Song | null, songUid: string): Partial<Assembly> {
  const plan = a.plan ?? [];
  const previous = plan.find((item) => item.id === slotId)?.songUid;
  const songs = a.songs.filter((selected) => selected.uid !== previous);
  return {
    plan: plan.map((item) => (item.id === slotId ? { ...item, songUid: song ? songUid : undefined } : item)),
    songs: song ? [...songs, { uid: songUid, songId: song.id, title: song.title, slides: song.slides }] : songs,
  };
}
export type RosaryChoice = "today" | "joyful" | "sorrowful" | "glorious" | "luminous";
export type RosaryVersion = "full" | "simplified";
export type MysterySet = Exclude<RosaryChoice, "today">;

export interface FeaturedDraft {
  featured: FeaturedId;
  title: string;
  activity: string;
  date: string;
  plan: PlanItem[];
  templateId: string;
}

export const EDITOR_STEPS = ["Template", "Content", "Songs", "Slides"] as const;
export type EditorStep = (typeof EDITOR_STEPS)[number];

// Featured Mass starts at Songs (hymn slots) and Slides; featured Rosary and Divine Mercy only need Slides.
export function editorStepsFor(featured?: FeaturedId): EditorStep[] {
  if (featured === "mass") return ["Songs", "Slides"];
  if (featured === "rosary" || featured === "divine-mercy") return ["Slides"];
  return [...EDITOR_STEPS];
}

interface ReadingRef {
  reference?: string;
}

export interface ReadingsEntry {
  date: string;
  season: string;
  readings: {
    firstReading?: ReadingRef;
    psalm?: ReadingRef;
    secondReading?: ReadingRef;
    gospel?: ReadingRef;
  };
}

export interface ReadingsFile {
  entries: Record<string, ReadingsEntry>;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function toIsoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayIso(now = new Date()) {
  return toIsoDate(now);
}

// The next Sunday on or after today.
export function thisSundayIso(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return toIsoDate(d);
}

export const MYSTERIES: Record<MysterySet, { name: string; mysteries: string[] }> = {
  joyful: {
    name: "Joyful Mysteries",
    mysteries: ["The Annunciation", "The Visitation", "The Nativity", "The Presentation in the Temple", "The Finding of Jesus in the Temple"],
  },
  luminous: {
    name: "Luminous Mysteries",
    mysteries: ["The Baptism of Jesus", "The Wedding at Cana", "The Proclamation of the Kingdom", "The Transfiguration", "The Institution of the Eucharist"],
  },
  sorrowful: {
    name: "Sorrowful Mysteries",
    mysteries: ["The Agony in the Garden", "The Scourging at the Pillar", "The Crowning with Thorns", "The Carrying of the Cross", "The Crucifixion"],
  },
  glorious: {
    name: "Glorious Mysteries",
    mysteries: ["The Resurrection", "The Ascension", "The Descent of the Holy Spirit", "The Assumption", "The Coronation of Mary"],
  },
};

// Traditional weekday assignment, indexed by Date.getDay() (Sunday = 0).
const WEEKDAY_SETS: MysterySet[] = ["glorious", "joyful", "sorrowful", "glorious", "luminous", "sorrowful", "joyful"];

// Sundays follow the season: Joyful in Advent and Christmas, Sorrowful in Lent, Glorious otherwise.
export function rosarySetFor(dateIso: string, season?: string): MysterySet {
  const day = new Date(`${dateIso}T00:00:00`).getDay();
  if (day !== 0) return WEEKDAY_SETS[day];
  if (season === "Advent" || season === "Christmas") return "joyful";
  if (season === "Lent" || season === "Holy Week") return "sorrowful";
  return "glorious";
}

const populate = (what: string) => `Populate the ${what} from the Lectionary.`;

const refOf = (r?: ReadingRef) => r?.reference || "Reference not listed";
const item = (id: string, title: string, body: string): PlanItem => ({ id, title, body, layout: "centered" as LayoutName });
const hymn = (id: string, title: string) => item(id, title, "Add hymn");
// A plan item whose slides are the given pages. Each page is one slide.
const paged = (id: string, title: string, pages: string[]): PlanItem => ({ ...item(id, title, pages.join("\n\n")), pages });

const OPENING_SIGN = "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.";
// Our Father lives in mass-slides.json so its slide breaks can be edited there.
const OUR_FATHER = massSlides["lords-prayer"].join("\n");

const KYRIE_RESPONSES = ["Lord, have mercy.", "Christ, have mercy.", "Lord, have mercy."];
const CREEDS: Record<CreedChoice, { title: string; pages: string[] }> = {
  nicene: { title: "Nicene Creed", pages: massSlides["creed-nicene"] },
  apostles: { title: "Apostles' Creed", pages: massSlides["creed-apostles"] },
};
const OFFERTORY_RESPONSE = "May the Lord accept the sacrifice at your hands for the praise and glory of his name, for our good and the good of all his Church.";
const PREFACE_RESPONSES = ["And with your spirit.","We lift them up to the Lord.", "It is right and just."];
const SANCTUS = "Holy, Holy, Holy Lord God of hosts.\nHeaven and earth are full of your glory.\nHosanna in the highest.\nBlessed is he who comes in the name of the Lord.\nHosanna in the highest.";
const MEMORIAL_ACCLAMATION = "Christ has died, Christ is risen, Christ will come again.";
const LAMB_OF_GOD = "Lamb of God, you take away the sins of the world, have mercy on us.\nLamb of God, you take away the sins of the world, have mercy on us.\nLamb of God, you take away the sins of the world, grant us peace.";
const NOT_WORTHY = "Lord, I am not worthy that you should enter under my roof.\nBut only say the word and my soul shall be healed.";

// Gloria is omitted on Sundays of Advent and Lent. Solemnities and feasts on weekdays are not detected from the dataset.
export function gloriaApplies(dateIso: string, season: string) {
  const isSunday = new Date(`${dateIso}T00:00:00`).getDay() === 0;
  return isSunday && season !== "Advent" && season !== "Lent";
}

// Builds the Mass deck from the dataset references and the standard responses. Readings show a message where the Lectionary text is needed.
export function massPlan(entry: ReadingsEntry, options: MassOptions): PlanItem[] {
  const { readings, season } = entry;
  const lent = season === "Lent" || season === "Holy Week";
  const items: PlanItem[] = [
    item("celebration", "Celebration", `${populate("celebration title")}\nLiturgical season: ${season}`),
    hymn("entrance", "Entrance Hymn"),
    item("greeting", "Greeting", "And with your spirit."),
  ];
  if (options.penitential === "confiteor") items.push(paged("penitential", "Penitential Act", massSlides.confiteor));
  if (options.penitential === "kyrie") items.push(paged("kyrie", "Kyrie", KYRIE_RESPONSES));
  if (options.gloria && gloriaApplies(entry.date, season)) items.push(paged("gloria", "Gloria", massSlides.gloria));
  items.push(
    item("first-reading", "First Reading", `${refOf(readings.firstReading)}\n\nThanks be to God.`),
    item("psalm", "Responsorial Psalm", `${refOf(readings.psalm)}\n\nR. ${populate("refrain")}`),
  );
  if (readings.secondReading) {
    items.push(item("second-reading", "Second Reading", `${refOf(readings.secondReading)}\n\nThanks be to God.`));
  }
  items.push(
    paged("gospel-acclamation", "Gospel Acclamation", [
      lent ? "Praise to you, Lord Jesus Christ, King of endless glory." : "Alleluia, alleluia.",
      populate("acclamation verse"),
    ]),
    paged("gospel", "Gospel", ["Glory to you, O Lord.", refOf(readings.gospel), "Praise to you, Lord Jesus Christ."]),
    paged("creed", CREEDS[options.creed].title, CREEDS[options.creed].pages),
  );
  if (options.faithful) {
    items.push(item("faithful", "Prayer of the Faithful", "Lord, hear our prayer.\n\nAdd the parish intentions."));
  }
  if (options.offertory) {
    items.push(hymn("offertory-hymn", "Offertory Hymn"), item("offertory", "Offertory", OFFERTORY_RESPONSE));
  }
  items.push(
    paged("preface", "Preface Dialogue", PREFACE_RESPONSES),
    item("sanctus", "Holy, Holy, Holy", SANCTUS),
    item("memorial-acclamation", "Memorial Acclamation", MEMORIAL_ACCLAMATION),
    item("great-amen", "Great Amen", "Amen."),
  );
  if (options.communion) {
    items.push(
      paged("lords-prayer", "The Lord's Prayer", massSlides["lords-prayer"]),
      item("lamb-of-god", "Lamb of God", LAMB_OF_GOD),
      item("not-worthy", "Lord, I Am Not Worthy", NOT_WORTHY),
      hymn("communion-hymn", "Communion Hymn"),
    );
  }
  if (options.concluding) {
    items.push(
      item("blessing", "Blessing", "Amen."),
      item("dismissal", "Dismissal", "Thanks be to God."),
      hymn("recessional", "Recessional Hymn"),
    );
  }
  return items;
}

const HAIL_MARY = [
  "Hail Mary, full of grace, the Lord is with thee.",
  "Blessed art thou among women, and blessed is the fruit of thy womb, Jesus.",
  "Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
].join("\n");
const GLORY_BE = "Glory be to the Father, and to the Son, and to the Holy Spirit.\nAs it was in the beginning, is now, and ever shall be, world without end. Amen.";
const O_MY_JESUS = "O my Jesus, forgive us our sins, save us from the fires of hell, and lead all souls to heaven, especially those most in need of thy mercy. Amen.";
const HAIL_HOLY_QUEEN = [
  "Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope.",
  "To thee do we cry, poor banished children of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears.",
  "Turn then, most gracious advocate, thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit of thy womb, Jesus.",
  "O clement, O loving, O sweet Virgin Mary. Amen.",
].join("\n");
const ORDINALS = ["First", "Second", "Third", "Fourth", "Fifth"];

// Divine Mercy Chaplet prayers, written out in full here rather than read from the readings dataset.
const MERCY_OPENING = "You expired, Jesus, but the source of life gushed forth for souls, and the ocean of mercy opened for the whole world. O Fount of Life, unfathomable Divine Mercy, envelop the whole world and pour Yourself out upon us.";
const ETERNAL_FATHER = "Eternal Father, I offer You the Body and Blood, Soul and Divinity of Your dearly beloved Son, our Lord Jesus Christ, in atonement for our sins and those of the whole world.";
const SORROWFUL_PASSION = "For the sake of His sorrowful Passion, have mercy on us and on the whole world.";
const HOLY_GOD = "Holy God, Holy Mighty One, Holy Immortal One, have mercy on us and on the whole world.";
const MERCY_CLOSING = "Eternal God, in whom mercy is endless and the treasury of compassion inexhaustible, look kindly upon us and increase Your mercy in us, that in difficult moments we may not despair nor become despondent, but with great confidence submit ourselves to Your holy will, which is Love and Mercy itself. Amen.";

const centered = (id: string, title: string, body: string): PlanItem => ({ id, title, body, layout: "centered" as LayoutName });

export function rosaryPlan(set: MysterySet, version: RosaryVersion): PlanItem[] {
  const { name, mysteries } = MYSTERIES[set];
  const items: PlanItem[] = [];

  if (version === "full") {
    items.push(
      centered("sign", "Sign of the Cross", OPENING_SIGN),
      centered("creed", "Apostles' Creed", "Recite the Apostles' Creed"),
      centered("opening-our-father", "Our Father", OUR_FATHER),
      centered("opening-hail-marys", "Hail Mary (×3)", HAIL_MARY),
      centered("opening-glory", "Glory Be", GLORY_BE),
    );
    mysteries.forEach((mystery, i) => {
      const n = i + 1;
      items.push(
        centered(`mystery-${n}`, `${ORDINALS[i]} Mystery: ${mystery}`, name.replace(/s$/, "")),
        centered(`decade-${n}-our-father`, "Our Father", OUR_FATHER),
        centered(`decade-${n}-hail-marys`, "Hail Mary (×10)", HAIL_MARY),
        centered(`decade-${n}-glory`, "Glory Be", GLORY_BE),
        centered(`decade-${n}-fatima`, "O my Jesus", O_MY_JESUS),
      );
    });
  } else {
    items.push(centered("opening", "Opening", `${OPENING_SIGN}\n\nApostles' Creed · Our Father · Hail Mary (×3) · Glory Be`));
    mysteries.forEach((mystery, i) => {
      items.push(centered(`mystery-${i + 1}`, `${ORDINALS[i]} Mystery: ${mystery}`, `${name.replace(/s$/, "")}\nOur Father · 10 Hail Marys · Glory Be`));
    });
  }
  items.push(centered("closing", "Hail Holy Queen", HAIL_HOLY_QUEEN));
  return items;
}

export function divineMercyPlan(version: RosaryVersion): PlanItem[] {
  const items: PlanItem[] = [
    centered("sign", "Sign of the Cross", OPENING_SIGN),
    centered("opening", "Opening Prayer", MERCY_OPENING),
    centered("opening-our-father", "Our Father", OUR_FATHER),
    centered("opening-hail-mary", "Hail Mary", HAIL_MARY),
    centered("creed", "Apostles' Creed", "Recite the Apostles' Creed"),
  ];
  for (let i = 0; i < 5; i++) {
    const n = i + 1;
    if (version === "full") {
      items.push(
        centered(`decade-${n}-eternal-father`, `${ORDINALS[i]} Decade: Eternal Father`, ETERNAL_FATHER),
        centered(`decade-${n}-mercy`, "For the Sake of His Passion (×10)", SORROWFUL_PASSION),
      );
    } else {
      items.push(centered(`decade-${n}`, `${ORDINALS[i]} Decade`, `${ETERNAL_FATHER}\n\n${SORROWFUL_PASSION} (×10)`));
    }
  }
  items.push(
    centered("closing-holy-god", "Holy God (×3)", HOLY_GOD),
    centered("closing", "Closing Prayer", MERCY_CLOSING),
  );
  return items;
}

// The generated plan replaces the prayer, theme, closing and daily Gospel blocks, which would otherwise add empty or full-text slides.
export function applyFeaturedDraft(a: Assembly, draft: FeaturedDraft): Assembly {
  return {
    ...a,
    title: draft.title,
    activity: draft.activity,
    date: draft.date,
    featured: draft.featured,
    plan: draft.plan,
    templateId: draft.templateId,
    includeTheme: false,
    includeClosing: false,
    openingPrayerText: "",
    gospel: { include: false },
  };
}

let readingsPromise: Promise<ReadingsFile> | undefined;

// Loaded on demand so the readings dataset is only fetched when a Mass is generated.
export function loadReadings(): Promise<ReadingsFile> {
  if (!readingsPromise) {
    readingsPromise = import("../data/mass-readings.json").then(
      (m) => ((m as { default?: unknown }).default ?? m) as unknown as ReadingsFile,
    );
  }
  return readingsPromise;
}

export async function massDraft(options: MassOptions, customDate: string, now = new Date()): Promise<FeaturedDraft> {
  const date = options.date === "today" ? todayIso(now) : options.date === "sunday" ? thisSundayIso(now) : customDate;
  const entry = (await loadReadings()).entries[date];
  if (!entry) throw new Error(`No Mass readings are listed for ${date}.`);
  return {
    featured: "mass",
    title: "Mass of the Day",
    activity: `Mass · ${entry.season}`,
    date,
    plan: massPlan(entry, options),
    templateId: DECK_TEMPLATE_IDS.mass[options.theme],
  };
}

export function divineMercyDraft(version: RosaryVersion, theme: DeckTheme = "dark", now = new Date()): FeaturedDraft {
  return {
    featured: "divine-mercy",
    title: "Divine Mercy Chaplet",
    activity: `Divine Mercy · ${version === "full" ? "Full" : "Simplified"}`,
    date: todayIso(now),
    plan: divineMercyPlan(version),
    templateId: DECK_TEMPLATE_IDS["divine-mercy"][theme],
  };
}

export async function rosaryDraft(
choice: RosaryChoice, version: RosaryVersion, theme: DeckTheme = "dark", now = new Date()): Promise<FeaturedDraft> {
  const date = todayIso(now);
  let set: MysterySet;
  if (choice === "today") {
    const season = new Date(`${date}T00:00:00`).getDay() === 0 ? (await loadReadings()).entries[date]?.season : undefined;
    set = rosarySetFor(date, season);
  } else {
    set = choice;
  }
  return {
    featured: "rosary",
    title: `Rosary · ${MYSTERIES[set].name}`,
    activity: `Rosary · ${version === "full" ? "Full" : "Simplified"}`,
    date,
    plan: rosaryPlan(set, version),
    templateId: DECK_TEMPLATE_IDS.rosary[theme],
  };
}
