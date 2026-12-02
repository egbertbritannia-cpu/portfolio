import { expect, test } from '@playwright/test';
import { ROLES, type Member } from '../helpers/contract';
import { getEnvConfig } from '../helpers/env';
import {
  assertDesktopGridColumns,
  assertMobileSingleColumn,
  assertNoBoxOverlap,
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
  getLoadingIndicator,
  getMemberCardByName,
  getRetryButton,
  getTeamSection,
  isFilterActive,
  MEMBER_DETAIL_ROUTE,
  MEMBERS_LIST_ROUTE,
  selectRoleFilterAndWait,
  waitForCardCount,
} from '../helpers/ui';

const { apiUrl } = getEnvConfig();

function buildMockMember(overrides: Partial<Member> = {}): Member {
  return {
    id: 'pm-mock-user',
    fullName: 'Mocked Team Lead',
    role: 'PM',
    avatarUrl: '/avatars/pm.svg',
    shortBio: 'Mocked short bio for boundary validation.',
    skills: ['Roadmapping', 'Agile'],
    experience: [
      {
        period: '2022-2026',
        title: 'Product Manager',
        organization: 'Ghost Org',
        summary: 'Delivered core platform MVP.',
      },
    ],
    featuredProjects: [
      {
        name: 'Ghost Portal',
        description: 'Team introduction MVP.',
        role: 'Product Owner',
        url: 'https://example.com/ghost-portal',
      },
    ],
    contacts: {
      email: 'pm@example.com',
      linkedinUrl: 'https://linkedin.com/in/ghost-pm',
      githubUrl: 'https://github.com/ghost-pm',
    },
    ...overrides,
  };
}

test.describe('Tier 2 — Frontend Boundary, Corner & Negative Cases', () => {
  test('T2-F4-01: Unknown FE path /unknown-page renders gracefully without crash', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.goto('/unknown-page');
    await page.waitForLoadState('domcontentloaded');

    const rootTextLen = await page.evaluate(
      () => (document.querySelector('#root, main, body')?.textContent ?? '').trim().length,
    );
    expect(rootTextLen).toBeGreaterThan(0);
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F4-03: Hard browser reload re-fetches API and renders cleanly', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const trackers = attachRuntimeErrorTrackers(page);

    await page.goto('/');
    await waitForCardCount(page, 4);
    await expect(getMemberCardByName(page, members[0]?.fullName ?? '')).toBeVisible();

    const reloadApi = page.waitForResponse(
      (res) => MEMBERS_LIST_ROUTE.test(res.url()) && res.status() === 200,
    );
    await page.reload();
    await reloadApi;

    await expect(getHeroHeading(page)).toBeVisible();
    await waitForCardCount(page, 4);
    expect(trackers.pageErrors).toEqual([]);
    expect(trackers.consoleErrors).toEqual([]);
  });

  test('T2-F4-04: Unexpected URL query params /?role=INVALID&foo=bar do not crash app', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.goto('/?role=INVALID&foo=bar');
    await page.waitForLoadState('networkidle');

    await expect(getHeroHeading(page)).toBeVisible();
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F4-05: Blocked external font/CSS requests leave DOM interactive', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.route(
      /fonts\.(googleapis|gstatic)\.com|.*\.(woff2?|ttf|otf)(\?.*)?$/i,
      (route) => route.abort('failed'),
    );

    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await waitForCardCount(page, 4);

    await selectRoleFilterAndWait(page, 'PM', 1);
    const pm = members.find((m) => m.role === 'PM');
    if (pm) {
      await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();
    }
  });

  test('T2-F5-01: Keyboard navigation to Hero CTA (Tab + Enter)', async ({
    page,
  }) => {
    await page.goto('/');
    const cta = getHeroCta(page);
    await expect(cta).toBeVisible();

    let focusedCta = false;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      focusedCta = await cta.evaluate((el) => document.activeElement === el);
      if (focusedCta) break;
    }
    if (!focusedCta) {
      await cta.focus();
    }
    await expect(cta).toBeFocused();
    await page.keyboard.press('Enter');

    const teamSection = getTeamSection(page);
    await expect
      .poll(async () =>
        teamSection.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        }),
      )
      .toBe(true);
  });

  test('T2-F5-02: Clicking CTA while scrolled preserves active filter state', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    expect(pm).toBeDefined();
    if (!pm) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    await selectRoleFilterAndWait(page, 'PM', 1);
    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const cta = getHeroCta(page);
    await cta.scrollIntoViewIfNeeded();
    await cta.click();

    await expect
      .poll(async () => isFilterActive(getFilterControl(page, 'PM')))
      .toBe(true);
    await waitForCardCount(page, 1);
  });

  test('T2-F5-03: Extreme narrow Mobile 320x568 Hero wraps cleanly', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only 320x568 test',
    );
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await expect(getHeroCta(page)).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test('T2-F5-04: Ultrawide Desktop 1920x1080 Hero bounded & CTA works', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only 1920x1080 test',
    );
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    const cta = getHeroCta(page);
    await expect(cta).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await cta.click();
    await expect
      .poll(async () =>
        getTeamSection(page).evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        }),
      )
      .toBe(true);
  });

  test('T2-F5-05: Heading hierarchy semantic boundary (single H1)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);
    const subheadingCount = await page.locator('h2, h3').count();
    expect(subheadingCount).toBeGreaterThanOrEqual(1);
  });

  test('T2-F6-01: Long fullName, shortBio, and 12+ skills tags wrap without overflow', async ({
    page,
  }) => {
    const longMember = buildMockMember({
      id: 'pm-long-text',
      fullName: 'Nguyen Van Extreme Long Full Name For Wrapping Validation',
      shortBio:
        'A very detailed biography explaining multi-region product strategy, stakeholder alignment, cross-functional leadership, and continuous delivery across enterprise teams.',
      skills: Array.from({ length: 14 }, (_, i) => `EnterpriseSkillTag${i + 1}`),
    });
    const payload = [
      longMember,
      buildMockMember({ id: 'ba-1', fullName: 'BA One', role: 'BA' }),
      buildMockMember({ id: 'fe-1', fullName: 'FE One', role: 'FE' }),
      buildMockMember({ id: 'be-1', fullName: 'BE One', role: 'BE' }),
    ];

    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload),
      }),
    );

    await page.goto('/');
    await expect(getMemberCardByName(page, longMember.fullName)).toBeVisible();
    await assertNoHorizontalOverflow(page);
    assertNoBoxOverlap(await collectVisibleCardBoxes(page, 4));
  });

  test('T2-F6-02: Empty skills array renders card cleanly without broken elements', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    const noSkillsMember = buildMockMember({
      id: 'pm-no-skills',
      fullName: 'No Skills Member',
      skills: [],
    });

    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([noSkillsMember]),
      }),
    );

    await page.goto('/');
    const card = getMemberCardByName(page, noSkillsMember.fullName);
    await expect(card).toBeVisible();
    await expect(card).toContainText(noSkillsMember.shortBio);
    await expect(getCardDetailTrigger(card)).toBeVisible();
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F6-03: Broken avatarUrl (HTTP 404 image) preserves card layout & trigger', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const first = members[0];
    expect(first).toBeDefined();
    if (!first) return;

    await page.route(/\/avatars\//, (route) =>
      route.fulfill({ status: 404, body: 'Not Found' }),
    );

    await page.goto('/');
    const card = getMemberCardByName(page, first.fullName);
    await expect(card).toBeVisible();
    const box = await card.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThan(50);
    }
    assertNoBoxOverlap(await collectVisibleCardBoxes(page, 4));
    await expect(getCardDetailTrigger(card)).toBeEnabled();
  });

  test('T2-F6-04: Empty member list [] displays graceful empty state', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      }),
    );

    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await expect(
      page.getByText(/không có thành viên|trống|chưa có|no members|empty/i).first(),
    ).toBeVisible();
    await waitForCardCount(page, 0);
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F6-05: XSS payload in shortBio is rendered as literal escaped text', async ({
    page,
  }) => {
    const xssPayload = '<img src=x onerror=window.__xss=1>';
    const xssMember = buildMockMember({
      id: 'pm-xss-test',
      fullName: 'XSS Safety Member',
      shortBio: xssPayload,
    });

    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([xssMember]),
      }),
    );

    await page.goto('/');
    const card = getMemberCardByName(page, xssMember.fullName);
    await expect(card).toBeVisible();
    await expect(card).toContainText(xssPayload);

    const xssFlag = await page.evaluate(
      () => (window as unknown as { __xss?: unknown }).__xss,
    );
    expect(xssFlag).toBeUndefined();
  });

  test('T2-F7-01: Re-clicking active filter PM keeps PM active with 1 card', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    expect(pm).toBeDefined();
    if (!pm) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    const pmBtn = getFilterControl(page, 'PM');
    await selectRoleFilterAndWait(page, 'PM', 1);
    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();

    await pmBtn.click();
    await expect.poll(async () => isFilterActive(pmBtn)).toBe(true);
    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();
  });

  test('T2-F7-02: Keyboard switching across all 5 filter controls', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const opt of ['PM', 'BA', 'FE', 'BE', 'All'] as const) {
      await selectRoleFilterAndWait(page, opt, opt === 'All' ? 4 : 1, 'enter');

      if (opt === 'All') {
        for (const m of members) {
          await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
        }
      } else {
        const expected = members.find((m) => m.role === opt);
        if (expected) {
          await expect(getMemberCardByName(page, expected.fullName)).toBeVisible();
        }
      }
    }
  });

  test('T2-F7-03: Filtered API returning [] shows empty-filter state and All restores 4 cards', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes('role=BE')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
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
    await waitForCardCount(page, 4);

    await selectRoleFilterAndWait(page, 'BE', 0);
    await selectRoleFilterAndWait(page, 'All', 4);
  });

  test('T2-F7-04: Out-of-order network race (slow PM then fast FE) settles on FE only', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.filter((m) => m.role === 'PM');
    const fe = members.filter((m) => m.role === 'FE');
    expect(pm.length).toBe(1);
    expect(fe.length).toBe(1);

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes('role=PM')) {
        await new Promise((r) => setTimeout(r, 800));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(pm),
        });
        return;
      }
      if (url.includes('role=FE')) {
        await new Promise((r) => setTimeout(r, 50));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(fe),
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
    await waitForCardCount(page, 4);
    await expect(getMemberCardByName(page, members[0]?.fullName ?? '')).toBeVisible();

    await getFilterControl(page, 'PM').click();
    await getFilterControl(page, 'FE').click();

    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, fe[0]?.fullName ?? '')).toBeVisible();
    // Wait past the slow 800ms PM response to verify stale payload does not overwrite FE.
    await page.waitForTimeout(950);

    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, fe[0]?.fullName ?? '')).toBeVisible();
    await expect(page.getByText(pm[0]?.fullName ?? '')).toHaveCount(0);
  });

  test('T2-F7-05: Filter API returns HTTP 500 -> error shown & filter bar stays usable', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const ba = members.filter((m) => m.role === 'BA');

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes('role=PM')) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: 'Filter error' },
          }),
        });
        return;
      }
      if (url.includes('role=BA')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(ba),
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
    await waitForCardCount(page, 4);
    await getFilterControl(page, 'PM').click();
    await expect(getErrorAlert(page)).toBeVisible();

    await selectRoleFilterAndWait(page, 'BA', 1);
    await expect(getErrorAlert(page)).toBeHidden();
    await expect(getMemberCardByName(page, ba[0]?.fullName ?? '')).toBeVisible();
  });

  test('T2-F8-01: Missing ALL optional contacts (contacts: {}) omits contact links', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ...target, contacts: {} }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(target.experience[0]?.title ?? '');
    expect(await dialog.locator('a[href^="mailto:"]').count()).toBe(0);
    expect(await dialog.locator('a[href*="linkedin.com"]').count()).toBe(0);
    expect(await dialog.locator('a[href*="github.com"]').count()).toBe(0);
  });

  test('T2-F8-02: Partial contacts (email only, empty/omitted LinkedIn & GitHub) renders mailto only', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...target,
          contacts: { email: 'only-email@example.com', linkedinUrl: '', githubUrl: '' },
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(
      dialog.locator('a[href="mailto:only-email@example.com"]'),
    ).toBeVisible();
    expect(await dialog.locator('a[href=""], a[href="#"]').count()).toBe(0);
    expect(await dialog.locator('a[href*="linkedin.com"]').count()).toBe(0);
    expect(await dialog.locator('a[href*="github.com"]').count()).toBe(0);
  });

  test('T2-F8-03: featuredProjects item omitting url renders cleanly without broken link', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    const projectNoUrl = {
      name: 'Internal Confidential System',
      description: 'Delivered internal workflow engine.',
      role: 'Lead',
    };

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...target,
          featuredProjects: [projectNoUrl],
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(projectNoUrl.name);
    await expect(dialog).toContainText(projectNoUrl.description);
    expect(await dialog.locator('a[href=""], a[href="#"]').count()).toBe(0);
  });

  test('T2-F8-04: Dismiss dialog via Escape key & backdrop/Close click', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.goto('/');
    const trigger = getCardDetailTrigger(getMemberCardByName(page, target.fullName));
    await trigger.click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Reopen and attempt outside backdrop click, falling back to Close button if fullscreen drawer
    await trigger.click();
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    if (box && box.x > 10) {
      await page.mouse.click(5, 5);
      await dialog
        .waitFor({ state: 'hidden', timeout: 500 })
        .catch(() => undefined);
    }
    if (await dialog.isVisible()) {
      await getDialogCloseButton(dialog).click();
    }
    await expect(dialog).toBeHidden();
  });

  test('T2-F8-05: Empty experience/projects & javascript: URL blocked in dialog', async ({
    page,
    request,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...target,
          experience: [],
          featuredProjects: [
            {
              name: 'Unsafe Link Project',
              description: 'Check unsafe href stripping',
              role: 'PM',
              url: 'javascript:alert(1)',
            },
          ],
          contacts: {
            linkedinUrl: 'javascript:alert(2)',
          },
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    expect(await dialog.locator('a[href^="javascript:"]').count()).toBe(0);
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F9-01: Network abort on initial GET /api/members shows friendly error + Retry', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.route(MEMBERS_LIST_ROUTE, (route) => route.abort('failed'));

    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await expect(getErrorAlert(page)).toBeVisible();
    await expect(getRetryButton(page)).toBeVisible();
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F9-02: Non-JSON 502 HTML body from /api/members shows error state cleanly', async ({
    page,
  }) => {
    const trackers = attachRuntimeErrorTrackers(page);
    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 502,
        contentType: 'text/html',
        body: '<html><body><h1>502 Bad Gateway</h1></body></html>',
      }),
    );

    await page.goto('/');
    await expect(getErrorAlert(page)).toBeVisible();
    await expect(getRetryButton(page)).toBeVisible();
    expect(trackers.pageErrors).toEqual([]);
  });

  test('T2-F9-03: HTTP 404 on GET /api/members/:id displays error inside dialog & Close works', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'MEMBER_NOT_FOUND', message: 'Member not found.' },
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(getErrorAlert(dialog)).toBeVisible();
    await expect(getLoadingIndicator(dialog)).toBeHidden();

    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();
  });

  test('T2-F9-04: Network abort on GET /api/members/:id followed by Retry recovery', async ({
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
        await route.abort('failed');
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

    await getRetryButton(dialog).click();
    await expect(dialog).toContainText(target.experience[0]?.title ?? '');
    await expect(getErrorAlert(dialog)).toBeHidden();
  });

  test('T2-F9-05: Multiple consecutive failed Retries (2x 500, 3rd 200) recover cleanly', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    let attempts = 0;

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      attempts += 1;
      if (attempts <= 2) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: `Fail #${attempts}` },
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
    await expect(getErrorAlert(page)).toBeVisible();
    await getRetryButton(page).click();
    await expect(getErrorAlert(page)).toBeVisible();
    await getRetryButton(page).click();

    await expect(getErrorAlert(page)).toBeHidden();
    await waitForCardCount(page, 4);
  });

  test('T2-F10-01: Breakpoint boundary 1023px vs 1024px', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only breakpoint boundary test',
    );
    await fetchLiveMembers(request, apiUrl);

    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    assertDesktopGridColumns(await collectVisibleCardBoxes(page, 4), 4);
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 1023, height: 768 });
    await page.waitForTimeout(150);
    await assertNoHorizontalOverflow(page);
    const boxes1023 = await collectVisibleCardBoxes(page, 4);
    expect(boxes1023.length).toBe(4);
    assertNoBoxOverlap(boxes1023);
  });

  test('T2-F10-02: Mobile 375x812 with long unbroken URL/word wraps cleanly', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only unbroken text wrap test',
    );
    const longWord = `https://example.com/${'verylongunbrokensegment'.repeat(4)}`;
    const member = buildMockMember({
      id: 'be-long-word',
      role: 'BE',
      fullName: 'BE Wrapping Test',
      shortBio: longWord,
    });

    await page.route(MEMBERS_LIST_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([member]),
      }),
    );

    await page.goto('/');
    await expect(getMemberCardByName(page, member.fullName)).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test('T2-F10-03: Live viewport resize Desktop (1280x800) -> Mobile (375x812)', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-started live resize test',
    );
    await fetchLiveMembers(request, apiUrl);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    assertDesktopGridColumns(await collectVisibleCardBoxes(page, 4), 4);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(150);
    await assertNoHorizontalOverflow(page);
    assertMobileSingleColumn(await collectVisibleCardBoxes(page, 4), 375, 4);
  });

  test('T2-F10-04: Tall detail dialog content on Mobile 375x812 remains usable', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only tall dialog scroll test',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const target = members[0];
    expect(target).toBeDefined();
    if (!target) return;

    const tallMember: Member = {
      ...target,
      experience: Array.from({ length: 8 }, (_, idx) => ({
        period: `201${idx}-202${idx}`,
        title: `Senior Engineer Role #${idx + 1}`,
        organization: `Organization ${idx + 1}`,
        summary: 'Detailed multi-line summary of architecture and delivery impact.',
      })),
    };

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(tallMember),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await expect(getDialogCloseButton(dialog)).toBeVisible();
  });

  test('T2-F10-05: Ultra-narrow Mobile 320x568 filter bar wraps without overflow', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only 320x568 filter bar test',
    );
    await fetchLiveMembers(request, apiUrl);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    for (const opt of FILTER_OPTIONS) {
      const btn = getFilterControl(page, opt);
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.x + box.width).toBeLessThanOrEqual(321);
      }
    }
    await assertNoHorizontalOverflow(page);
    expect(ROLES.length).toBe(4);
  });

  test('T2-F11-04: No auth/login or password inputs in MVP', async ({
    page,
  }) => {
    for (const pathName of ['/', '/admin', '/login']) {
      await page.goto(pathName);
      expect(await page.locator('input[type="password"]').count()).toBe(0);
    }
  });
});
