const projectPresentation = {
  Smartcite: { room: "AI features & apps", statuses: ["CLIENT PROJECT"] },
  "AI Doc Maker": { room: "AI features & apps", statuses: ["OPEN ↗", "CLIENT PROJECT"] },
  MMHP: { room: "AI features & apps", statuses: ["REDACTED", "OPEN ↗", "CLIENT PROJECT"] },
  NEO: {
    room: "AI features & apps",
    statuses: ["DESIGN EXPORT", "CLIENT PROJECT"],
    note: "Shown as UI/UX design exports with placeholder data, by client-side choice.",
  },
  bidmill: { room: "Web & mobile products", statuses: ["OPEN ↗", "OWN PRODUCT"] },
  Retrolux: { room: "Web & mobile products", statuses: ["OPEN ↗", "CLIENT PROJECT"] },
  "MRP Renovation": { room: "Web & mobile products", statuses: ["CLIENT PROJECT"] },
  TLC: {
    room: "Web & mobile products",
    statuses: ["TEXT-ONLY", "CLIENT PROJECT"],
    textOnly: true,
    note: "Text-only because product screens hold driver pickup and delivery addresses.",
  },
  DentalCaravan: { room: "Web & mobile products", statuses: ["REDACTED", "CLIENT PROJECT"] },
  Advocus: { room: "Web & mobile products", statuses: ["LOGO ONLY", "CLIENT PROJECT"] },
  Washbuddy: { room: "Web & mobile products", statuses: ["CLIENT PROJECT"] },
  "AI-Driven Expense Processing": {
    room: "Data, document & workflow systems",
    statuses: ["CLIENT PROJECT"],
  },
  "Hoops To College": {
    room: "Data, document & workflow systems",
    statuses: ["CLIENT PROJECT"],
  },
  pdfmill: {
    room: "Data, document & workflow systems",
    statuses: ["OPEN ↗", "OWN PRODUCT"],
  },
  "Global Weather Data Pipeline": {
    room: "Data, document & workflow systems",
    statuses: ["CLIENT PROJECT"],
  },
  "Customer Account License Management (CALM)": {
    room: "Data, document & workflow systems",
    statuses: ["CLIENT PROJECT"],
  },
  Aperio: {
    room: "Data, document & workflow systems",
    statuses: ["SYNTHETIC DATA", "CLIENT PROJECT"],
  },
  ZorroDMS: {
    room: "Data, document & workflow systems",
    statuses: ["REDACTED", "CLIENT PROJECT"],
    client: "Food Safety First Inc.",
  },
  "Sortle — The Daily Edition": {
    room: "Products published under our own name",
    statuses: ["OPEN ↗", "OWN PRODUCT"],
  },
  "Waybill: Daily Routing Puzzle": {
    room: "Products published under our own name",
    statuses: ["OPEN ↗", "OWN PRODUCT"],
  },
};

const roomOrder = {
  "AI features & apps": ["Smartcite", "AI Doc Maker", "MMHP", "NEO"],
  "Web & mobile products": [
    "bidmill",
    "Retrolux",
    "MRP Renovation",
    "TLC",
    "DentalCaravan",
    "Advocus",
    "Washbuddy",
  ],
  "Data, document & workflow systems": [
    "AI-Driven Expense Processing",
    "Hoops To College",
    "pdfmill",
    "Global Weather Data Pipeline",
    "Customer Account License Management (CALM)",
    "Aperio",
    "ZorroDMS",
  ],
  "Products published under our own name": [
    "Sortle — The Daily Edition",
    "Waybill: Daily Routing Puzzle",
  ],
};

export const homepageRooms = [
  {
    name: "AI features & apps",
    description: "Voice, generation, retrieval and guided support built into usable software.",
    className: "navy ai-room",
    wash: "#020a21",
  },
  {
    name: "Web & mobile products",
    description: "Products for quotes, fieldwork, care, logistics and everyday tasks.",
    wash: "#e7eee9",
  },
  {
    name: "Data, document & workflow systems",
    description: "Documents, pipelines, integrations and reporting underneath the product.",
    wash: "#e7eee9",
  },
  {
    name: "Products published under our own name",
    description: "Our own games, live on Google Play.",
    className: "games-shelf",
    wash: "#ebe3d9",
  },
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/—/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildHomepageProjects(caseStudies) {
  const sourceByName = new Map(
    caseStudies.map((caseStudy) => [caseStudy.heading, caseStudy]),
  );

  return homepageRooms.flatMap((room) =>
    roomOrder[room.name].map((title) => {
      const source = sourceByName.get(title);
      const presentation = projectPresentation[title];

      if (!source || !presentation) {
        throw new Error(`Missing homepage presentation data for ${title}`);
      }

      return {
        id: slugify(title),
        title: source.heading,
        caption: source.subHeading,
        href: source.href,
        cover: source.caseStudy,
        ...presentation,
      };
    }),
  );
}
