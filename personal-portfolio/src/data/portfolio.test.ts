import assert from "node:assert/strict";
import test from "node:test";
import { portfolioData } from "./portfolio.ts";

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
