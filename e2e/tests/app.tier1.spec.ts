import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  ROLES,
  isValidHttpUrl,
  validateMembersArray,
  type Member,
} from '../helpers/contract';
import { getEnvConfig } from '../helpers/env';
import {
  assertDesktopGridColumns,
  assertMobileSingleColumn,
  assertNoHorizontalOverflow,
  attachRuntimeErrorTrackers,
  collectVisibleCardBoxes,
  fetchLiveMembers,
  FILTER_OPTIONS,
  getCardDetailTrigger,
  getDetailDialog,
  getDialogCloseButton,
  getErrorAlert,
  getFilterControl,
  getHeroCta,
  getHeroHeading,
  getHeroSection,
  getLoadingIndicator,
  getMemberCardByName,
  getRetryButton,
  getTeamSection,
  isFilterActive,
  MEMBER_DETAIL_ROUTE,
  MEMBERS_LIST_ROUTE,
  waitForCardCount,
} from '../helpers/ui';

const { apiUrl, baseUrl, repoRoot } = getEnvConfig();

test.describe('Tier 1 — Frontend Design, Hero, Grid, Filter, Detail, Resilience, Responsive & Scope', () => {
  test('T1-F4-01: Stitch MCP artifacts recorded in repo', () => {
    const stitchDir = path.join(repoRoot, 'docs', 'design', 'stitch');
    expect(
      fs.existsSync(stitchDir),
      `Expected Stitch artifacts directory at ${stitchDir}`,
    ).toBe(true);

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile()) {
          files.push(full);
        }
      }
    };
    walk(stitchDir);

    expect(files.length).toBeGreaterThan(0);
    const hasNonEmpty = files.some((f) => fs.statSync(f).size > 0);
    expect(hasNonEmpty).toBe(true);
  });

  test('T1-F4-02: Frontend serves valid styled HTML shell', async ({
    page,
  }) => {
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    const title = await page.title();
    expect(title.trim().length).toBeGreaterThan(0);

    const styleMetrics = await page.evaluate(() => {
      const root = document.querySelector('#root, main, body');
      const bodyStyle = window.getComputedStyle(document.body);
      return {
        textLength: root?.textContent?.trim().length ?? 0,
        stylesheetCount: document.styleSheets.length,
        fontFamily: bodyStyle.fontFamily,
      };
    });
    expect(styleMetrics.textLength).toBeGreaterThan(0);
    expect(styleMetrics.stylesheetCount).toBeGreaterThan(0);
    expect(styleMetrics.fontFamily.trim().length).toBeGreaterThan(0);
  });

  test('T1-F4-03: Vite /api proxy forwards to Backend', async ({ request }) => {
    const [feHealth, beHealth, feMembers, beMembers] = await Promise.all([
      request.get(`${baseUrl}/api/health`),
      request.get(`${apiUrl}/api/health`),
      request.get(`${baseUrl}/api/members`),
      request.get(`${apiUrl}/api/members`),
    ]);

    expect(feHealth.status()).toBe(200);
    expect(beHealth.status()).toBe(200);
    expect(await feHealth.json()).toEqual(await beHealth.json());

    expect(feMembers.status()).toBe(200);
    expect(beMembers.status()).toBe(200);
    expect(validateMembersArray(await feMembers.json())).toEqual(
      validateMembersArray(await beMembers.json()),
    );
  });

  test('T1-F4-04: Zero runtime console/page errors on boot', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(getHeroHeading(page)).toBeVisible();

    expect(trackers.pageErrors).toEqual([]);
    expect(trackers.consoleErrors).toEqual([]);
    expect(trackers.failedHttpResponses).toEqual([]);
  });

  test('T1-F4-05: Web assets load cleanly with styling', async ({ page }) => {
    const assetResponses: Array<{ url: string; status: number }> = [];
    page.on('response', (res) => {
      if (res.request().resourceType() === 'stylesheet') {
        assetResponses.push({ url: res.url(), status: res.status() });
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    for (const css of assetResponses) {
      expect(css.status, `Stylesheet ${css.url} failed`).toBeLessThan(400);
    }

    const styleAudit = await page.evaluate(() => {
      const sheets = Array.from(document.styleSheets);
      let sameOriginRuleCount = 0;
      for (const sheet of sheets) {
        try {
          sameOriginRuleCount += sheet.cssRules.length;
        } catch {
          // Cross-origin stylesheets do not expose cssRules.
        }
      }
      const nonEmptyInlineStyles = Array.from(
        document.querySelectorAll('style'),
      ).filter((el) => (el.textContent ?? '').trim().length > 0).length;

      const style = window.getComputedStyle(document.body);
      return {
        stylesheetCount: sheets.length,
        sameOriginRuleCount,
        nonEmptyInlineStyles,
        fontFamily: style.fontFamily,
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    });
    expect(styleAudit.stylesheetCount).toBeGreaterThan(0);
    expect(
      styleAudit.sameOriginRuleCount > 0 || styleAudit.nonEmptyInlineStyles > 0,
      'Expected at least one loaded CSS rule or non-empty inline <style> tag',
    ).toBe(true);
    expect(styleAudit.fontFamily.trim().length).toBeGreaterThan(0);
    expect(styleAudit.backgroundColor).toBeTruthy();
    expect(styleAudit.color).toBeTruthy();
  });

  test('T1-F5-01: Hero displays team name and slogan', async ({ page }) => {
    await page.goto('/');
    const h1 = getHeroHeading(page);
    await expect(h1).toBeVisible();
    const h1Text = (await h1.innerText()).trim();
    expect(h1Text.length).toBeGreaterThan(0);

    const hero = getHeroSection(page);
    const heroText = (await hero.innerText()).trim();
    expect(heroText.length).toBeGreaterThan(h1Text.length);
  });

  test('T1-F5-02: Hero displays team orientation description', async ({
    page,
  }) => {
    await page.goto('/');
    const hero = getHeroSection(page);
    const paragraphs = hero.locator('p');
    const count = await paragraphs.count();
    expect(count).toBeGreaterThanOrEqual(1);

    let combinedLength = 0;
    for (let i = 0; i < count; i++) {
      const p = paragraphs.nth(i);
      if (await p.isVisible()) {
        combinedLength += (await p.innerText()).trim().length;
      }
    }
    expect(combinedLength).toBeGreaterThan(20);
  });

  test('T1-F5-03: Hero renders accessible CTA button/link', async ({
    page,
  }) => {
    await page.goto('/');
    const cta = getHeroCta(page);
    await expect(cta).toBeVisible();
    await expect(cta).toBeEnabled();
    expect((await cta.innerText()).trim().length).toBeGreaterThan(0);
  });

  test('T1-F5-04: Clicking CTA scrolls to Member section', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const cta = getHeroCta(page);
    await expect(cta).toBeVisible();

    await cta.click();
    const teamSection = getTeamSection(page);
    await expect(teamSection).toBeVisible();

    await expect
      .poll(async () => {
        return teamSection.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        });
      })
      .toBe(true);

    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('T1-F5-05: Hero layout intact above the fold on Desktop', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only 1280x800 above-the-fold check',
    );
    await page.goto('/');
    const h1 = getHeroHeading(page);
    const cta = getHeroCta(page);
    await expect(h1).toBeVisible();
    await expect(cta).toBeVisible();

    const h1Box = await h1.boundingBox();
    const ctaBox = await cta.boundingBox();
    expect(h1Box).not.toBeNull();
    expect(ctaBox).not.toBeNull();
    if (!h1Box || !ctaBox) return;

    expect(h1Box.width).toBeGreaterThan(0);
    expect(h1Box.x + h1Box.width).toBeLessThanOrEqual(1280);
    expect(ctaBox.width).toBeGreaterThan(0);
    expect(ctaBox.x + ctaBox.width).toBeLessThanOrEqual(1280);
    expect(ctaBox.y + ctaBox.height).toBeLessThanOrEqual(800);
    expect(h1Box.y + h1Box.height).toBeLessThanOrEqual(ctaBox.y + 2);
  });

  test('T1-F6-01: Initial load fetches GET /api/members dynamically', async ({
    page,
    request,
  }) => {
    const liveMembers = await fetchLiveMembers(request, apiUrl);
    const apiPromise = page.waitForResponse(
      (res) =>
        MEMBERS_LIST_ROUTE.test(res.url()) &&
        !res.url().includes('role=') &&
        res.status() === 200,
    );

    await page.goto('/');
    const apiRes = await apiPromise;
    expect(apiRes.status()).toBe(200);

    await waitForCardCount(page, 4);
    for (const m of liveMembers) {
      await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
    }
  });

  test('T1-F6-02: Each card renders fullName and role from API', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const member of members) {
      const card = getMemberCardByName(page, member.fullName);
      await expect(card).toBeVisible();
      await expect(card).toContainText(member.fullName);
      await expect(card).toContainText(member.role);
    }
  });

  test('T1-F6-03: Each card renders valid loaded avatar image', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const member of members) {
      const card = getMemberCardByName(page, member.fullName);
      const img = card.locator('img').first();
      await expect(img).toBeVisible();
      const alt = await img.getAttribute('alt');
      expect((alt ?? '').trim().length).toBeGreaterThan(0);

      await expect
        .poll(async () =>
          img.evaluate(
            (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
  });

  test('T1-F6-04: Each card renders shortBio from API', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const member of members) {
      const card = getMemberCardByName(page, member.fullName);
      await expect(card).toContainText(member.shortBio);
    }
  });

  test('T1-F6-05: Each card renders skills tags & detail trigger', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const member of members) {
      const card = getMemberCardByName(page, member.fullName);
      for (const skill of member.skills) {
        await expect(card).toContainText(skill);
      }
      await expect(getCardDetailTrigger(card)).toBeVisible();
    }
  });

  test('T1-F6-06: Zero hardcoded member data proof via synthetic API payload', async ({
    page,
    request,
  }) => {
    const realMembers = await fetchLiveMembers(request, apiUrl);
    const syntheticMembers: Member[] = ROLES.map((role, i) => ({
      id: `synthetic-${role.toLowerCase()}-${i}`,
      fullName: `Synthetic ${role} Tester ${i + 1}`,
      role,
      avatarUrl: `/avatars/${role.toLowerCase()}.svg`,
      shortBio: `Synthetic bio proof for ${role} role ${i + 1}`,
      skills: [`SynthSkill-${role}-A`, `SynthSkill-${role}-B`],
      experience: [
        {
          period: '2023-2026',
          title: `Lead ${role}`,
          organization: 'Synthetic Org',
          summary: 'Synthetic experience summary',
        },
      ],
      featuredProjects: [
        {
          name: `Synth Project ${role}`,
          description: 'Synthetic project description',
          role,
        },
      ],
      contacts: { email: `synth-${role.toLowerCase()}@example.com` },
    }));

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(syntheticMembers),
      });
    });

    await page.goto('/');
    await waitForCardCount(page, 4);
    for (const synth of syntheticMembers) {
      const card = getMemberCardByName(page, synth.fullName);
      await expect(card).toBeVisible();
      await expect(card).toContainText(synth.role);
      await expect(card).toContainText(synth.shortBio);
      await expect(card).toContainText(synth.skills[0] ?? '');
    }

    for (const real of realMembers) {
      await expect(page.getByText(real.fullName)).toHaveCount(0);
    }
  });

  test('T1-F7-01: Role filter bar displays 5 options with All active', async ({
    page,
    request,
  }) => {
    await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const opt of FILTER_OPTIONS) {
      await expect(getFilterControl(page, opt)).toBeVisible();
    }
    await expect
      .poll(async () => isFilterActive(getFilterControl(page, 'All')))
      .toBe(true);
  });

  for (const [idx, role] of (['PM', 'BA', 'FE'] as const).entries()) {
    const testId = `T1-F7-0${idx + 2}`;
    test(`${testId}: Filter ${role} calls BE ?role=${role} and shows ${role} only`, async ({
      page,
      request,
    }) => {
      const members = await fetchLiveMembers(request, apiUrl);
      const expected = members.find((m) => m.role === role);
      expect(expected).toBeDefined();
      if (!expected) return;

      await page.goto('/');
      await waitForCardCount(page, 4);
      await expect(getMemberCardByName(page, expected.fullName)).toBeVisible();

      const resPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/members?role=${role}`) &&
          res.status() === 200,
      );
      await getFilterControl(page, role).click();
      await resPromise;

      await waitForCardCount(page, 1);
      await expect(getMemberCardByName(page, expected.fullName)).toBeVisible();
      for (const other of members.filter((m) => m.role !== role)) {
        await expect(page.getByText(other.fullName)).toHaveCount(0);
      }
    });
  }

  test('T1-F7-05: Filter BE then reset to All', async ({ page, request }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const beMember = members.find((m) => m.role === 'BE');
    expect(beMember).toBeDefined();
    if (!beMember) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    await expect(getMemberCardByName(page, beMember.fullName)).toBeVisible();

    const bePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/members?role=BE') && res.status() === 200,
    );
    await getFilterControl(page, 'BE').click();
    await bePromise;
    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, beMember.fullName)).toBeVisible();

    const allPromise = page.waitForResponse(
      (res) =>
        MEMBERS_LIST_ROUTE.test(res.url()) &&
        !res.url().includes('role=') &&
        res.status() === 200,
    );
    await getFilterControl(page, 'All').click();
    await allPromise;

    await waitForCardCount(page, 4);
    for (const m of members) {
      await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
    }
  });

  test('T1-F8-01: Clicking Xem chi tiết opens same-page dialog via GET /api/members/:id', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.goto('/');
    const card = getMemberCardByName(page, target.fullName);
    await expect(card).toBeVisible();

    const detailPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/members/${target.id}`) && res.status() === 200,
    );
    await getCardDetailTrigger(card).click();
    await detailPromise;

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    expect(await dialog.getAttribute('aria-modal')).toBe('true');
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('T1-F8-02: Detail dialog displays full experience', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(target.fullName);
    await expect(dialog).toContainText(target.role);

    for (const exp of target.experience) {
      await expect(dialog).toContainText(exp.period);
      await expect(dialog).toContainText(exp.title);
      await expect(dialog).toContainText(exp.organization);
      await expect(dialog).toContainText(exp.summary);
    }
  });

  test('T1-F8-03: Detail dialog displays featuredProjects', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();

    for (const proj of target.featuredProjects) {
      await expect(dialog).toContainText(proj.name);
      await expect(dialog).toContainText(proj.description);
      await expect(dialog).toContainText(proj.role);
      if (proj.url) {
        const link = dialog.locator(`a[href="${proj.url}"]`).first();
        await expect(link).toBeVisible();
        expect(isValidHttpUrl(proj.url)).toBe(true);
      }
    }
  });

  test('T1-F8-04: Detail dialog displays valid contact links', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members.find((m) =>
      Boolean(
        m.contacts.email || m.contacts.linkedinUrl || m.contacts.githubUrl,
      ),
    );
    expect(
      target,
      'Expected at least one seeded member with a populated contact link',
    ).toBeDefined();
    if (!target) return;

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();

    let verifiedLinks = 0;
    if (target.contacts.email) {
      const mailLink = dialog
        .locator(`a[href="mailto:${target.contacts.email}"]`)
        .first();
      await expect(mailLink).toBeVisible();
      verifiedLinks += 1;
    }
    if (target.contacts.linkedinUrl) {
      const linkedin = dialog
        .locator(`a[href="${target.contacts.linkedinUrl}"]`)
        .first();
      await expect(linkedin).toBeVisible();
      verifiedLinks += 1;
    }
    if (target.contacts.githubUrl) {
      const github = dialog
        .locator(`a[href="${target.contacts.githubUrl}"]`)
        .first();
      await expect(github).toBeVisible();
      verifiedLinks += 1;
    }
    expect(verifiedLinks).toBeGreaterThan(0);
  });

  test('T1-F8-05: Closing dialog preserves page & scroll state', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    const card = getMemberCardByName(page, target.fullName);
    await card.scrollIntoViewIfNeeded();

    await getCardDetailTrigger(card).click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();

    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();
    expect(new URL(page.url()).pathname).toBe('/');
    await waitForCardCount(page, 4);
  });

  test('T1-F9-01: List loading indicator shown while API pending', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(members),
      });
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const loading = getLoadingIndicator(page);
    await expect(loading).toBeVisible();

    await expect(getMemberCardByName(page, members[0]?.fullName ?? '')).toBeVisible();
    await expect(loading).toBeHidden();
  });

  test('T1-F9-02: List error message + Retry shown on HTTP 500', async ({
    page,
  }) => {
    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'INTERNAL_ERROR', message: 'Simulated failure' },
        }),
      });
    });

    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await expect(getErrorAlert(page)).toBeVisible();
    await expect(getRetryButton(page)).toBeVisible();
  });

  test('T1-F9-03: Clicking list Retry recovers on subsequent 200', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    let attempts = 0;

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: 'Transient error' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(members),
      });
    });

    await page.goto('/');
    const retry = getRetryButton(page);
    await expect(retry).toBeVisible();
    await retry.click();

    await expect(getErrorAlert(page)).toBeHidden();
    await waitForCardCount(page, 4);
    for (const m of members) {
      await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
    }
  });

  test('T1-F9-04: Detail loading indicator shown while :id pending', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.route(MEMBER_DETAIL_ROUTE, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(target),
      });
    });

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(getLoadingIndicator(dialog)).toBeVisible();
    await expect(dialog).toContainText(target.experience[0]?.title ?? '');
  });

  test('T1-F9-05: Detail error + Retry/Close shown on :id failure', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    let attempts = 0;
    await page.route(MEMBER_DETAIL_ROUTE, async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: 'Detail failure' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(target),
      });
    });

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(getErrorAlert(dialog)).toBeVisible();
    await expect(getDialogCloseButton(dialog)).toBeVisible();

    const retry = getRetryButton(dialog);
    await expect(retry).toBeVisible();
    await retry.click();

    await expect(dialog).toContainText(target.experience[0]?.title ?? '');
    await expect(getErrorAlert(dialog)).toBeHidden();
  });

  test('T1-F10-01: Desktop 1280x800 displays 2 or 4 columns', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only 1280x800 grid test',
    );
    await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const boxes = await collectVisibleCardBoxes(page, 4);
    assertDesktopGridColumns(boxes, 4);
    await assertNoHorizontalOverflow(page);
  });

  test('T1-F10-02: Desktop 1024x768 preserves grid without overflow', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only 1024x768 grid test',
    );
    await fetchLiveMembers(request, apiUrl);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const boxes = await collectVisibleCardBoxes(page, 4);
    assertDesktopGridColumns(boxes, 4);
    await assertNoHorizontalOverflow(page);
  });

  test('T1-F10-03: Mobile 375x812 stacks cards in 1 column', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only 375x812 layout test',
    );
    await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const boxes = await collectVisibleCardBoxes(page, 4);
    assertMobileSingleColumn(boxes, 375, 4);
  });

  test('T1-F10-04: Mobile 375x812 has zero horizontal overflow', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only 375x812 overflow test',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await assertNoHorizontalOverflow(page);

    const first = members[0];
    if (first) {
      await getCardDetailTrigger(getMemberCardByName(page, first.fullName)).click();
      await expect(getDetailDialog(page)).toBeVisible();
      await assertNoHorizontalOverflow(page);
    }
  });

  test('T1-F10-05: Touch targets & lightweight avatar assets', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only touch target & asset size check',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    for (const opt of FILTER_OPTIONS) {
      const box = await getFilterControl(page, opt).boundingBox();
      expect(box).not.toBeNull();
      if (!box) continue;
      expect(box.height).toBeGreaterThanOrEqual(36);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
    }

    const first = members[0];
    expect(first).toBeDefined();
    if (!first) return;

    const trigger = getCardDetailTrigger(
      getMemberCardByName(page, first.fullName),
    );
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    if (triggerBox) {
      expect(triggerBox.height).toBeGreaterThanOrEqual(36);
      expect(triggerBox.x + triggerBox.width).toBeLessThanOrEqual(375);
    }

    await trigger.click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    const closeBox = await getDialogCloseButton(dialog).boundingBox();
    expect(closeBox).not.toBeNull();
    if (closeBox) {
      expect(closeBox.height).toBeGreaterThanOrEqual(36);
    }

    for (const m of members) {
      const url = /^https?:\/\//i.test(m.avatarUrl)
        ? m.avatarUrl
        : `${baseUrl}${m.avatarUrl.startsWith('/') ? '' : '/'}${m.avatarUrl}`;
      const assetRes = await request.get(url);
      expect(assetRes.status()).toBe(200);
      const body = await assetRes.body();
      expect(body.byteLength).toBeLessThan(200 * 1024);
    }
  });

  test('T1-F11-01: MVP Scope — No direct contact message form', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await waitForCardCount(page, 4);
    expect(await page.locator('form textarea').count()).toBe(0);
    expect(
      await page.locator('form input[type="email"], form input[name*="message"]').count(),
    ).toBe(0);

    const first = members[0];
    if (first) {
      await getCardDetailTrigger(getMemberCardByName(page, first.fullName)).click();
      const dialog = getDetailDialog(page);
      await expect(dialog).toBeVisible();
      expect(await dialog.locator('form textarea').count()).toBe(0);
    }
  });

  test('T1-F11-02: MVP Scope — No team-level Featured Projects section on main page', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(getHeroHeading(page)).toBeVisible();

    const teamProjectHeadings = page.getByRole('heading', {
      name: /dự án tiêu biểu của (team|nhóm)|team.?s? featured projects|featured team projects/i,
    });
    expect(await teamProjectHeadings.count()).toBe(0);
  });

  test('T1-F11-03: MVP Scope — No Admin CRUD or Auth UI', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(getHeroHeading(page)).toBeVisible();

    const adminControls = page.getByRole('button', {
      name: /admin|quản trị|thêm thành viên|xóa thành viên|add member|delete member|login|đăng nhập/i,
    });
    expect(await adminControls.count()).toBe(0);

    for (const routePath of ['/admin', '/login']) {
      await page.goto(routePath);
      expect(await page.locator('input[type="password"]').count()).toBe(0);
      expect(
        await page
          .getByRole('button', {
            name: /thêm thành viên|xóa thành viên|create member|delete member/i,
          })
          .count(),
      ).toBe(0);
    }
  });
});
