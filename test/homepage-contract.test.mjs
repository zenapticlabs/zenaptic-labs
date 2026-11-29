import assert from "node:assert/strict";
import test from "node:test";

import { caseStudies } from "../src/data/caseStudies.js";
import {
  buildHomepageProjects,
  homepageRooms,
} from "../src/data/homepage.js";
import { plans } from "../src/data/plans.js";
import { includeInSitemap } from "../astro.config.mjs";

test("homepage rooms contain every case study once without changing its caption", () => {
  const projects = buildHomepageProjects(caseStudies);

  assert.equal(projects.length, 20);
  assert.deepEqual(
    homepageRooms.map((room) => room.name),
    [
      "AI features & apps",
      "Web & mobile products",
      "Data, document & workflow systems",
      "Products published under our own name",
    ],
  );

  const sourceByName = new Map(
    caseStudies.map((caseStudy) => [caseStudy.heading, caseStudy]),
  );
  assert.equal(new Set(projects.map((project) => project.title)).size, 20);

  for (const project of projects) {
    const source = sourceByName.get(project.title);
    assert.ok(source, `${project.title} must come from caseStudies.js`);
    assert.equal(project.caption, source.subHeading);
    assert.equal(project.href, source.href);
    assert.equal(project.cover, source.caseStudy);
  }
});

test("the evidence shelf keeps the reviewed room order and room washes", () => {
  const projects = buildHomepageProjects(caseStudies);
  const titlesByRoom = Object.fromEntries(
    homepageRooms.map((room) => [
      room.name,
      projects
        .filter((project) => project.room === room.name)
        .map((project) => project.title),
    ]),
  );

  assert.equal(
    homepageRooms.find((room) => room.name === "Data, document & workflow systems")?.wash,
    "#e7eee9",
  );

  assert.deepEqual(titlesByRoom, {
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
  });
});

test("the sitemap omits the permanently redirected Service route", () => {
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/Service/"), false);
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/service"), false);
  assert.equal(includeInSitemap("https://www.zenapticlabs.com/privacy/"), true);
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
