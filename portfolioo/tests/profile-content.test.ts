import assert from "node:assert/strict";
import { test } from "vitest";
import { portfolioData } from "../src/portfolio/profile-content.js";
import {
  answerPortfolioQuestion,
  buildCraftYearDays,
  DEFAULT_PORTFOLIO_STATE,
} from "../src/portfolio/portfolio-data.js";

test("portfolioData has required profile fields", () => {
  assert.ok(portfolioData.profile.name.trim().length > 0);
  assert.ok(portfolioData.profile.headline.trim().length > 0);
  assert.match(portfolioData.profile.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  assert.ok(portfolioData.profile.socials.length > 0);
  for (const social of portfolioData.profile.socials) {
    assert.ok(social.label.trim().length > 0);
    assert.ok(social.handle.trim().length > 0);
    assert.doesNotThrow(() => new URL(social.href));
  }
});

test("portfolioData projects have unique slugs and valid URLs", () => {
  assert.ok(portfolioData.projects.length > 0);
  const slugs = new Set<string>();

  for (const project of portfolioData.projects) {
    assert.ok(project.slug.trim().length > 0);
    assert.ok(!slugs.has(project.slug), `Duplicate slug: ${project.slug}`);
    slugs.add(project.slug);
    assert.ok(project.stack.length > 0);
    assert.ok(project.highlights.length > 0);
    if (project.repoUrl) {
      assert.doesNotThrow(() => new URL(project.repoUrl!));
    }
    if (project.liveUrl) {
      assert.doesNotThrow(() => new URL(project.liveUrl!));
    }
  }
});

test("portfolioData about, experience, and skills are populated", () => {
  assert.ok(portfolioData.about.paragraphs.length > 0);
  assert.ok(portfolioData.about.focusAreas.length > 0);
  assert.ok(portfolioData.experience.length > 0);
  for (const item of portfolioData.experience) {
    assert.ok(item.role.trim().length > 0);
    assert.ok(item.company.trim().length > 0);
    assert.ok(item.highlights.length > 0);
  }
  assert.ok(portfolioData.skills.length > 0);
  for (const group of portfolioData.skills) {
    assert.ok(group.category.trim().length > 0);
    assert.ok(group.items.length > 0);
  }
});

test("the portfolio's research answers point to its published project cards", () => {
  assert.deepEqual(
    DEFAULT_PORTFOLIO_STATE.projects.map((project) => project.id),
    portfolioData.projects.map((project) => project.slug),
  );
  const answer = answerPortfolioQuestion("What research projects are featured?", DEFAULT_PORTFOLIO_STATE);
  const research = portfolioData.projects.filter((project) => project.category === "Research");
  assert.equal(answer.formattedMetric, String(research.length));
  assert.deepEqual(answer.evidenceRows.map((row) => row.label), research.map((project) => project.title));
});

test("the craft grid generates a complete sample year without a stored dataset", () => {
  const days = buildCraftYearDays();
  assert.equal(days.length, 365);
  assert.equal(days[0]?.isoDate, "2026-01-01");
  assert.equal(days.at(-1)?.isoDate, "2026-12-31");
  assert.ok(days.some((day) => day.isReleaseDay));
});
