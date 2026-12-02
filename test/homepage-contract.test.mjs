import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import sharp from "sharp";

import { plans } from "../src/data/plans.js";
import { includeInSitemap } from "../astro.config.mjs";

const caseStudies = JSON.parse(
  readFileSync(new URL("../src/data/caseStudies.json", import.meta.url), "utf8"),
);

const expectedSlugs = [
  "aperio",
  "dentalcaravan",
  "tlc",
  "zorrodms",
  "retrolux",
];

const expectedClients = [
  "Aperio Legal Nurse Services",
  "DentalCaravan",
  "TLC",
  "Food Safety First Inc.",
  "Retrolux",
];

test("the public case-study catalog contains only the five approved stories in order", () => {
  assert.equal(caseStudies.length, 5);
  assert.deepEqual(caseStudies.map(({ slug }) => slug), expectedSlugs);
  assert.deepEqual(caseStudies.map(({ client }) => client), expectedClients);

  for (const study of caseStudies) {
    assert.ok(study.outcome);
    assert.ok(study.results.length >= 1 && study.results.length <= 2);
    assert.ok(study.built.length >= 4 && study.built.length <= 5);
    assert.equal("href" in study, false, `${study.slug} must not expose a live project link`);
  }
});

test("the approved figures and non-numeric result phrases remain exact", () => {
  assert.deepEqual(
    caseStudies.map(({ slug, results }) => [slug, results.map(({ big }) => big)]),
    [
      ["aperio", ["8×/day → on arrival", "No per-user licence"]],
      ["dentalcaravan", ["Verified once", "No retyped claims"]],
      ["tlc", ["Caught before created", "Captured on site"]],
      ["zorrodms", ["Binders → one system", "A daily email"]],
      ["retrolux", ["50%"]],
    ],
  );
});

test("designed panels replace screen media with varied fact-checked compositions", () => {
  assert.deepEqual(
    caseStudies.map((study) => [
      study.slug,
      ...["image", "imageCaption", "alt", "imageWidth", "imageHeight"].map((key) => Object.hasOwn(study, key)),
    ]),
    expectedSlugs.map((slug) => [slug, false, false, false, false, false]),
  );

  assert.deepEqual(
    caseStudies.map(({ slug, visual }) => [slug, visual]),
    [
      ["aperio", {
        type: "comparison",
        items: [
          "spreadsheet dashboard maintained by hand",
          "Reporting builds itself from the case system's hourly exports",
        ],
      }],
      ["dentalcaravan", {
        type: "steps",
        items: [
          "A district sends one roster workbook",
          "reviews it school by school",
          "applies only the rows it accepts",
        ],
      }],
      ["tlc", {
        type: "converge",
        sources: ["phone", "office", "dispatch feed"],
        target: "duplicate bill-of-lading numbers are stopped at every creation path",
      }],
      ["zorrodms", {
        type: "list",
        items: [
          "The calendar shows what is due on a given day",
          "a daily email lists what is coming due and what is late for each company",
          "standard forms are cloned from a central library",
        ],
      }],
      ["retrolux", {
        type: "flow",
        items: [
          "Audit capture inside the building",
          "Field data sync with the web app",
          "Proposal management",
        ],
      }],
    ],
  );

  const mediaDir = new URL("../public/assets/case-studies/", import.meta.url);
  assert.equal(existsSync(mediaDir), false);
});

test("homepage built lists use the approved plain-English copy while detail copy stays concrete", () => {
  assert.deepEqual(
    caseStudies.map(({ slug, homepageBuilt }) => [slug, homepageBuilt]),
    [
      ["aperio", [
        "A client portal with secure sign-in for law firms and marketing vendors",
        "Each client sees only its own leads",
        "Reports built from the case system's hourly exports",
        "Client staff can invite people, change access or cut it off",
        "Clients edit dashboards and export filtered data without a licence per editor",
      ]],
      ["dentalcaravan", [
        "One district roster, reviewed and approved school by school",
        "Verified Medicaid numbers cannot be overwritten",
        "Claims are built from the exam chart and sent to the clearinghouse",
        "Consent packets printed pre-filled and sorted by classroom",
        "Year-end and district reports from the records the field team enters",
      ]],
      ["tlc", [
        "iPhone and Android driver apps with task notifications",
        "Drivers capture statuses, photos and signatures on site",
        "The owner sets rates by the date they start",
        "Duplicates are checked everywhere jobs are created, with one screen for old ones",
        "Invoices are emailed, and every attempt records the reply",
      ]],
      ["zorrodms", [
        "Every document edit becomes a new version",
        "A shared form library for every facility",
        "Recurring records stay tied to the right period",
        "A calendar that shows what is due on a given day",
        "A daily email of what is coming due and what is late",
      ]],
      ["retrolux", [
        "An iPhone app for lighting-retrofit field teams",
        "Audit capture inside the building",
        "Proposals managed in the app",
        "Field data synced with the web app",
      ]],
    ],
  );
});

test("retired showcase components and data are deleted", () => {
  for (const path of [
    "../src/components/ClientStrip.astro",
    "../src/components/ProjectShelf.astro",
    "../src/components/ManualWork.astro",
    "../src/components/ProcessAndPrivacy.astro",
    "../src/data/homepage.js",
    "../src/data/caseStudies.js",
  ]) {
    assert.equal(existsSync(new URL(path, import.meta.url)), false, `${path} must be removed`);
  }
});

test("the sitemap omits the permanently redirected Service route", () => {
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/Service/"), false);
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/service"), false);
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/privacy/"), true);
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/case-studies/aperio/"), true);
});

test("the shared social image is a designed card, not the retired homepage screenshot", async () => {
  const image = readFileSync(new URL("../public/assets/og-home.png", import.meta.url));
  const staleScreenshotHash = "0d90b9a1358283c7150284a6a0ddaf70a766004770a5644e67972185745bb65c";

  assert.notEqual(createHash("sha256").update(image).digest("hex"), staleScreenshotHash);

  const metadata = await sharp(image).metadata();
  assert.equal(metadata.format, "png");
  assert.equal(metadata.width, 1200);
  assert.equal(metadata.height, 630);

  const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let lightPixels = 0;
  let darkPixels = 0;
  let orangePixels = 0;

  for (let offset = 0; offset < data.length; offset += info.channels) {
    const [red, green, blue] = data.subarray(offset, offset + 3);
    if (red >= 240 && green >= 240 && blue >= 236) lightPixels += 1;
    if (red <= 48 && green <= 48 && blue <= 52) darkPixels += 1;
    if (red >= 230 && green >= 70 && green <= 155 && blue <= 45) orangePixels += 1;
  }

  assert.ok(lightPixels > 300_000, "the social card should keep the site's light paper field");
  assert.ok(darkPixels > 35_000, "the social card should contain substantial dark type and structure");
  assert.ok(orangePixels > 5_000, "the social card should use the brand orange as an accent");
});

test("the Plans bug fix changes only the two misplaced Expedited Development descriptions", () => {
  assert.deepEqual(plans, [
    {
      title: "Regular Development Plan",
      icon: "/assets/rocketlaunch-light.svg",
      darkIcon: "/assets/rocketlaunch-dark.svg",
      features: [
        ["Dedicated Team", "A team dedicated to your project for consistent progress."],
        ["Weekly Deliverables", "Receive updates and deliverables every week."],
        ["Unlimited Requests & Revisions", "Make as many requests and revisions as needed."],
        ["Transparent Progress Tracking", "Track your project’s progress with full transparency."],
        ["Monthly Strategy Sessions", "Monthly sessions to align on strategy and goals."],
        ["Standard Turnaround Time", "Projects completed within a standard timeframe."],
        ["Detailed Documentation", "Comprehensive documentation for all deliverables."],
      ],
    },
    {
      title: "Expedited Development",
      icon: "/assets/magicwand-light.svg",
      darkIcon: "/assets/magicwand-dark.svg",
      features: [
        ["Priority Queue", "Your requests are prioritized above others."],
        ["Accelerated Turnaround Time", "Faster completion of tasks and deliverables."],
        ["Dedicated Team", "A team dedicated to your project for consistent progress."],
        ["Real-Time Communication", "Communicate with the team in real-time."],
        ["Custom Integrations", "Tailored integrations to meet your specific needs."],
        ["Flexible Strategy Sessions", "Sessions to align on strategy and goals, scheduled when you need them."],
        ["Comprehensive Reporting", "Detailed reports on progress and deliverables."],
      ],
    },
  ]);
});
