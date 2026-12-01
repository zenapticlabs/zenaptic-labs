import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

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

test("the panel variant replaces screen media with fact-checked before and after fragments", () => {
  assert.deepEqual(
    caseStudies.map(({ slug, image, imageCaption, alt, imageWidth, imageHeight }) => [
      slug,
      image,
      imageCaption,
      alt,
      imageWidth,
      imageHeight,
    ]),
    expectedSlugs.map((slug) => [slug, null, null, null, null, null]),
  );

  assert.deepEqual(
    caseStudies.map(({ slug, change }) => [slug, change]),
    [
      ["aperio", {
        before: "spreadsheet dashboard maintained by hand",
        after: "Reporting builds itself from the case system's hourly exports",
      }],
      ["dentalcaravan", {
        before: "one roster spreadsheet per school",
        after: "A district sends one roster workbook",
      }],
      ["tlc", {
        before: "The owner adjusted the fuel rate by hand every week",
        after: "Drivers run the day from the phone",
      }],
      ["zorrodms", {
        before: "paper binders and a person who remembers what is due",
        after: "Every document edit becomes a new version",
      }],
      ["retrolux", {
        before: "field data entry",
        after: "Field data entry time is cut by half.",
      }],
    ],
  );

  const mediaDir = new URL("../public/assets/case-studies/", import.meta.url);
  assert.equal(existsSync(mediaDir), false);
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

test("plans remain byte-for-byte equivalent to origin master", () => {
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
        ["Flexible Strategy Sessions", "Your requests are prioritized above others."],
        ["Comprehensive Reporting", "Faster completion of tasks and deliverables."],
      ],
    },
  ]);
});
