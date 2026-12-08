import type { Assembly, LayoutName, PlanItem } from "./types";

export type MassDateChoice = "today" | "sunday" | "custom";
export type CreedChoice = "nicene" | "apostles";

export interface MassOptions {
  date: MassDateChoice;
  creed: CreedChoice;
  kyrie: boolean;
  gloria: boolean;
  faithful: boolean;
  offertory: boolean;
  communion: boolean;
  concluding: boolean;
}

export const DEFAULT_MASS_OPTIONS: MassOptions = {
  date: "sunday",
  creed: "nicene",
  kyrie: true,
  gloria: true,
  faithful: true,
  offertory: true,
  communion: true,
  concluding: true,
};
export type RosaryChoice = "today" | "joyful" | "sorrowful" | "glorious" | "luminous";
export type RosaryVersion = "full" | "simplified";
export type MysterySet = Exclude<RosaryChoice, "today">;

export interface FeaturedDraft {
  title: string;
  activity: string;
  date: string;
  plan: PlanItem[];
  templateId: string;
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

const OPENING_SIGN = "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.";
const OUR_FATHER = [
  "Our Father, who art in heaven, hallowed be thy name;",
  "thy kingdom come; thy will be done on earth as it is in heaven.",
  "Give us this day our daily bread; and forgive us our trespasses",
  "as we forgive those who trespass against us;",
  "and lead us not into temptation, but deliver us from evil. Amen.",
].join("\n");

const LORD_HAVE_MERCY = "Lord, have mercy.\nChrist, have mercy.\nLord, have mercy.";
const GLORIA = [
  "Glory to God in the highest, and on earth peace to people of good will.",
  "We praise you, we bless you, we adore you, we glorify you, we give you thanks for your great glory, Lord God, heavenly King, almighty God and Father.",
  "Lord Jesus Christ, Only Begotten Son, Lord God, Lamb of God, Son of the Father, you take away the sins of the world, have mercy on us; you take away the sins of the world, receive our prayer; you are seated at the right hand of the Father, have mercy on us.",
  "For you alone are the Holy One, you alone are the Lord, you alone are the Most High, Jesus Christ, with the Holy Spirit, in the glory of God the Father. Amen.",
].join("\n\n");
const NICENE_CREED = [
  "I believe in one God, the Father almighty, maker of heaven and earth, of all that is seen and unseen.",
  "I believe in one Lord, Jesus Christ, the only Son of God, eternally begotten of the Father, God from God, Light from Light, true God from true God, begotten, not made, one in Being with the Father. Through him all things were made. For us men and for our salvation he came down from heaven, and by the power of the Holy Spirit was incarnate of the Virgin Mary, and became man.",
  "For our sake he was crucified under Pontius Pilate, he suffered death and was buried, and rose again on the third day in accordance with the Scriptures. He ascended into heaven and is seated at the right hand of the Father. He will come again in glory to judge the living and the dead, and his kingdom will have no end.",
  "I believe in the Holy Spirit, the Lord, the giver of life, who proceeds from the Father and the Son, who with the Father and the Son is adored and glorified, who has spoken through the Prophets. I believe in one, holy, catholic and apostolic Church. I confess one Baptism for the forgiveness of sins and I look forward to the resurrection of the dead and the life of the world to come. Amen.",
].join("\n\n");
const APOSTLES_CREED = [
  "I believe in God, the Father almighty, Creator of heaven and earth,",
  "and in Jesus Christ, his only Son, our Lord, who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died, and was buried; he descended to the dead. On the third day he rose again; he ascended into heaven, and is seated at the right hand of the Father. He will come again to judge the living and the dead.",
  "I believe in the Holy Spirit, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.",
].join("\n\n");
const CREEDS: Record<CreedChoice, { title: string; body: string }> = {
  nicene: { title: "Nicene Creed", body: NICENE_CREED },
  apostles: { title: "Apostles' Creed", body: APOSTLES_CREED },
};
const OFFERTORY_PRAYER = "Pray, brethren, that my sacrifice and yours may be acceptable to God, the almighty Father.\n\nMay the Lord accept the sacrifice at your hands for the praise and glory of his name, for our good and the good of all his Church.";
const PREFACE = "Lift up your hearts.\nWe lift them up to the Lord.\nLet us give thanks to the Lord our God.\nIt is right and just.";
const SANCTUS = "Holy, Holy, Holy Lord God of hosts.\nHeaven and earth are full of your glory.\nHosanna in the highest.\nBlessed is he who comes in the name of the Lord.\nHosanna in the highest.";
const MEMORIAL_ACCLAMATION = "Christ has died, Christ is risen, Christ will come again.";
const LAMB_OF_GOD = "Lamb of God, you take away the sins of the world, have mercy on us.\nLamb of God, you take away the sins of the world, have mercy on us.\nLamb of God, you take away the sins of the world, grant us peace.";
const BEHOLD = "Behold the Lamb of God, behold him who takes away the sins of the world.\nBlessed are those called to the supper of the Lamb.";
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
    item("greeting", "Greeting", "The Lord be with you.\nAnd with your spirit."),
  ];
  if (options.kyrie) items.push(item("kyrie", "Kyrie", LORD_HAVE_MERCY));
  if (options.gloria && gloriaApplies(entry.date, season)) items.push(item("gloria", "Gloria", GLORIA));
  items.push(
    item("first-reading", "First Reading", `${refOf(readings.firstReading)}\n\nThanks be to God.`),
    item("psalm", "Responsorial Psalm", `${refOf(readings.psalm)}\n\nR. ${populate("refrain")}`),
  );
  if (readings.secondReading) {
    items.push(item("second-reading", "Second Reading", `${refOf(readings.secondReading)}\n\nThanks be to God.`));
  }
  items.push(
    item(
      "gospel-acclamation",
      "Gospel Acclamation",
      `${lent ? "Praise to you, Lord Jesus Christ, King of endless glory." : "Alleluia, alleluia."}\n\n${populate("acclamation verse")}`,
    ),
    item("gospel", "Gospel", `Glory to you, O Lord.\n\n${refOf(readings.gospel)}\n\nPraise to you, Lord Jesus Christ.`),
    item("creed", CREEDS[options.creed].title, CREEDS[options.creed].body),
  );
  if (options.faithful) {
    items.push(item("faithful", "Prayer of the Faithful", "Lord, hear our prayer.\n\nAdd the parish intentions."));
  }
  if (options.offertory) {
    items.push(hymn("offertory-hymn", "Offertory Hymn"), item("offertory", "Offertory", OFFERTORY_PRAYER));
  }
  items.push(
    item("preface", "Preface Dialogue", PREFACE),
    item("sanctus", "Holy, Holy, Holy", SANCTUS),
    item("memorial-acclamation", "Memorial Acclamation", MEMORIAL_ACCLAMATION),
    item("great-amen", "Great Amen", "Amen."),
  );
  if (options.communion) {
    items.push(
      item("lords-prayer", "The Lord's Prayer", OUR_FATHER),
      item("lamb-of-god", "Lamb of God", LAMB_OF_GOD),
      item("behold", "Behold the Lamb of God", BEHOLD),
      item("not-worthy", "Lord, I Am Not Worthy", NOT_WORTHY),
      hymn("communion-hymn", "Communion Hymn"),
    );
  }
  if (options.concluding) {
    items.push(
      item("blessing", "Blessing", "May almighty God bless you, the Father, and the Son, and the Holy Spirit.\n\nAmen."),
      item("dismissal", "Dismissal", "Go forth, the Mass is ended.\n\nThanks be to God."),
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

export function rosaryPlan(set: MysterySet, version: RosaryVersion): PlanItem[] {
  const { name, mysteries } = MYSTERIES[set];
  const centered = (id: string, title: string, body: string): PlanItem => ({ id, title, body, layout: "centered" as LayoutName });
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

// The generated plan replaces the prayer, theme, closing and daily Gospel blocks, which would otherwise add empty or full-text slides.
export function applyFeaturedDraft(a: Assembly, draft: FeaturedDraft): Assembly {
  return {
    ...a,
    title: draft.title,
    activity: draft.activity,
    date: draft.date,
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
    title: "Mass of the Day",
    activity: `Mass · ${entry.season}`,
    date,
    plan: massPlan(entry, options),
    templateId: "sanctuary",
  };
}

export async function rosaryDraft(choice: RosaryChoice, version: RosaryVersion, now = new Date()): Promise<FeaturedDraft> {
  const date = todayIso(now);
  let set: MysterySet;
  if (choice === "today") {
    const season = new Date(`${date}T00:00:00`).getDay() === 0 ? (await loadReadings()).entries[date]?.season : undefined;
    set = rosarySetFor(date, season);
  } else {
    set = choice;
  }
  return {
    title: `Rosary · ${MYSTERIES[set].name}`,
    activity: `Rosary · ${version === "full" ? "Full" : "Simplified"}`,
    date,
    plan: rosaryPlan(set, version),
    templateId: "vigil",
  };
}
