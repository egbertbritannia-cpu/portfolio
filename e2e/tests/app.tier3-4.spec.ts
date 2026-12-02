import { expect, test } from '@playwright/test';
import { ROLES, validateMember, validateMembersArray } from '../helpers/contract';
import { getEnvConfig } from '../helpers/env';
import {
  assertDesktopGridColumns,
  assertMobileSingleColumn,
  assertNoHorizontalOverflow,
  attachRuntimeErrorTrackers,
  collectVisibleCardBoxes,
  fetchLiveMembers,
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

const { apiUrl, baseUrl } = getEnvConfig();

test.describe('Tier 3 — Cross-Feature Pairwise Interactions', () => {
  test('T3-01: F5 x F6 — Hero CTA navigates to dynamic 4-card grid', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);
    for (const m of members) {
      await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
    }

    await getHeroCta(page).click();
    await expect
      .poll(async () =>
        getTeamSection(page).evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        }),
      )
      .toBe(true);
    await waitForCardCount(page, 4);
  });

  test('T3-02: F5 x F7 — Hero CTA preserves active BE filter', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const be = members.find((m) => m.role === 'BE');
    expect(be).toBeDefined();
    if (!be) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    await selectRoleFilterAndWait(page, 'BE', 1);
    await expect(getMemberCardByName(page, be.fullName)).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 0));
    await getHeroCta(page).click();

    await expect
      .poll(async () => isFilterActive(getFilterControl(page, 'BE')))
      .toBe(true);
    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, be.fullName)).toBeVisible();
  });

  test('T3-03: F7 x F8 — Filter FE + Detail Modal preserves FE filter on close', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const fe = members.find((m) => m.role === 'FE');
    expect(fe).toBeDefined();
    if (!fe) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    await selectRoleFilterAndWait(page, 'FE', 1);
    const card = getMemberCardByName(page, fe.fullName);
    await expect(card).toBeVisible();

    await getCardDetailTrigger(card).click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();

    await expect
      .poll(async () => isFilterActive(getFilterControl(page, 'FE')))
      .toBe(true);
    await waitForCardCount(page, 1);
  });

  test('T3-04: F2 x F7 — API ?role= and UI Filter parity across all roles', async ({
    page,
    request,
  }) => {
    await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const role of ROLES) {
      const responsePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/members?role=${role}`) &&
          res.status() === 200,
      );
      await getFilterControl(page, role).click();
      const res = await responsePromise;
      const payload = validateMembersArray(await res.json());
      await waitForCardCount(page, payload.length);
      for (const m of payload) {
        await expect(getMemberCardByName(page, m.fullName)).toBeVisible();
      }
    }

    const allPromise = page.waitForResponse(
      (res) =>
        MEMBERS_LIST_ROUTE.test(res.url()) &&
        !res.url().includes('role=') &&
        res.status() === 200,
    );
    await getFilterControl(page, 'All').click();
    const allRes = await allPromise;
    const allMembers = validateMembersArray(await allRes.json());
    await waitForCardCount(page, allMembers.length);
  });

  test('T3-05: F3 x F8 — Detail API and Modal content parity for all 4 members', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    await page.goto('/');
    await waitForCardCount(page, 4);

    for (const m of members) {
      const detailPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/members/${m.id}`) && res.status() === 200,
      );
      await getCardDetailTrigger(getMemberCardByName(page, m.fullName)).click();
      const detailRes = await detailPromise;
      const detail = validateMember(await detailRes.json());

      const dialog = getDetailDialog(page);
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(detail.fullName);
      await expect(dialog).toContainText(detail.experience[0]?.title ?? '');
      await expect(dialog).toContainText(detail.featuredProjects[0]?.name ?? '');
      if (detail.contacts.email) {
        await expect(
          dialog.locator(`a[href="mailto:${detail.contacts.email}"]`),
        ).toBeVisible();
      }
      await getDialogCloseButton(dialog).click();
      await expect(dialog).toBeHidden();
    }
  });

  test('T3-06: F7 x F9 — Filter PM error (500) then Retry recovery', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.filter((m) => m.role === 'PM');
    let pmAttempts = 0;

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes('role=PM')) {
        pmAttempts += 1;
        if (pmAttempts === 1) {
          await route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({
              error: { code: 'INTERNAL_ERROR', message: 'PM filter failed' },
            }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(pm),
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

    const retryPromise = page.waitForResponse(
      (res) => res.url().includes('/api/members?role=PM') && res.status() === 200,
    );
    await getRetryButton(page).click();
    await retryPromise;
    await expect(getErrorAlert(page)).toBeHidden();
    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, pm[0]?.fullName ?? '')).toBeVisible();
  });

  test('T3-07: F8 x F9 — Detail modal error preserves 4-card list after close', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const ba = members.find((m) => m.role === 'BA');
    expect(ba).toBeDefined();
    if (!ba) return;

    await page.route(MEMBER_DETAIL_ROUTE, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'INTERNAL_ERROR', message: 'Detail failed' },
        }),
      }),
    );

    await page.goto('/');
    await waitForCardCount(page, 4);
    await getCardDetailTrigger(getMemberCardByName(page, ba.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(getErrorAlert(dialog)).toBeVisible();
    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();

    await waitForCardCount(page, 4);
  });

  test('T3-08: F8 x F10 — Detail modal on Mobile 375x812 fits cleanly', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only 375x812 detail modal check',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const be = members.find((m) => m.role === 'BE');
    expect(be).toBeDefined();
    if (!be) return;

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, be.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await assertNoHorizontalOverflow(page);
    if (be.contacts.email) {
      await expect(
        dialog.locator(`a[href="mailto:${be.contacts.email}"]`),
      ).toBeVisible();
    }
    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();
    await assertNoHorizontalOverflow(page);
  });

  test('T3-09: F7 x F10 — Filter All -> PM -> All preserves responsive grid', async ({
    page,
    request,
  }, testInfo) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    expect(pm).toBeDefined();
    if (!pm) return;

    const isMobile = testInfo.project.name === 'mobile-chromium';
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    if (isMobile) {
      assertMobileSingleColumn(await collectVisibleCardBoxes(page, 4), 375, 4);
    } else {
      assertDesktopGridColumns(await collectVisibleCardBoxes(page, 4), 4);
    }

    await selectRoleFilterAndWait(page, 'PM', 1);
    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();

    await selectRoleFilterAndWait(page, 'All', 4);

    if (isMobile) {
      assertMobileSingleColumn(await collectVisibleCardBoxes(page, 4), 375, 4);
      await assertNoHorizontalOverflow(page);
    } else {
      assertDesktopGridColumns(await collectVisibleCardBoxes(page, 4), 4);
      await assertNoHorizontalOverflow(page);
    }
  });

  test('T3-10: F6 x F9 — Initial load failure + Retry + Detail flow works cleanly', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    let listAttempts = 0;

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      listAttempts += 1;
      if (listAttempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: 'Initial fail' },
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
    const retryBtn = getRetryButton(page);
    await expect(retryBtn).toBeVisible();
    const retryPromise = page.waitForResponse(
      (res) => MEMBERS_LIST_ROUTE.test(res.url()) && res.status() === 200,
    );
    await retryBtn.click();
    await retryPromise;
    await waitForCardCount(page, 4);

    const first = members[0];
    if (first) {
      await getCardDetailTrigger(getMemberCardByName(page, first.fullName)).click();
      const dialog = getDetailDialog(page);
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(first.experience[0]?.title ?? '');
    }
  });

  test('T3-11: F1 x F8 — Optional contacts/project URL omission hides broken links', async ({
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
          contacts: {
            email: 'kept@example.com',
            githubUrl: 'https://github.com/kept',
          },
          featuredProjects: [
            {
              name: 'Project Without URL',
              description: 'Clean metadata only',
              role: target.role,
            },
          ],
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('a[href="mailto:kept@example.com"]')).toBeVisible();
    await expect(dialog.locator('a[href="https://github.com/kept"]')).toBeVisible();
    expect(await dialog.locator('a[href*="linkedin.com"]').count()).toBe(0);
    expect(await dialog.locator('a[href=""], a[href="#"]').count()).toBe(0);
  });

  test('T3-12: F5 x F10 — Mobile 375x812 Hero wrap + CTA tap + PM filter', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only Hero + CTA + Filter flow',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    expect(pm).toBeDefined();
    if (!pm) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    await assertNoHorizontalOverflow(page);
    await getHeroCta(page).tap();
    await selectRoleFilterAndWait(page, 'PM', 1, 'tap');

    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test('T3-13: F3 x F8 — Sequential modal switching shows no stale PM data for BE', async ({
    page,
    request,
  }) => {
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    const be = members.find((m) => m.role === 'BE');
    expect(pm).toBeDefined();
    expect(be).toBeDefined();
    if (!pm || !be) return;

    await page.route(MEMBER_DETAIL_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes(be.id)) {
        await new Promise((r) => setTimeout(r, 300));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(be),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(pm),
      });
    });

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, pm.fullName)).click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toContainText(pm.fullName);
    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();

    await getCardDetailTrigger(getMemberCardByName(page, be.fullName)).click();
    await expect(dialog).toBeVisible();
    // While BE is loading, PM's experience/fullName must not leak into BE dialog.
    await expect(dialog).not.toContainText(pm.fullName);
    await expect(dialog).toContainText(be.fullName);
    await expect(dialog).toContainText(be.experience[0]?.title ?? '');
  });

  test('T3-14: F4 x F2/F3 — Vite Proxy vs Direct BE parity', async ({
    request,
  }) => {
    const [feListRes, beListRes] = await Promise.all([
      request.get(`${baseUrl}/api/members`),
      request.get(`${apiUrl}/api/members`),
    ]);
    expect(feListRes.status()).toBe(200);
    expect(beListRes.status()).toBe(200);
    const feList = validateMembersArray(await feListRes.json());
    const beList = validateMembersArray(await beListRes.json());
    expect(feList).toEqual(beList);

    const first = beList[0];
    if (first) {
      const [feDetail, beDetail] = await Promise.all([
        request.get(`${baseUrl}/api/members/${first.id}`),
        request.get(`${apiUrl}/api/members/${first.id}`),
      ]);
      expect(feDetail.status()).toBe(200);
      expect(beDetail.status()).toBe(200);
      expect(validateMember(await feDetail.json())).toEqual(
        validateMember(await beDetail.json()),
      );
    }
  });
});

test.describe('Tier 4 — Real-World End-to-End User Journeys', () => {
  test('T4-01: Desktop Recruiter (1280x800) evaluating team capabilities', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only T4-01 journey',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const fe = members.find((m) => m.role === 'FE');
    const pm = members.find((m) => m.role === 'PM');
    expect(fe).toBeDefined();
    expect(pm).toBeDefined();
    if (!fe || !pm) return;

    const trackers = attachRuntimeErrorTrackers(page);
    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await getHeroCta(page).click();

    assertDesktopGridColumns(await collectVisibleCardBoxes(page, 4), 4);

    await selectRoleFilterAndWait(page, 'FE', 1);
    await expect(getMemberCardByName(page, fe.fullName)).toBeVisible();
    await getCardDetailTrigger(getMemberCardByName(page, fe.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(fe.experience[0]?.title ?? '');
    await expect(dialog).toContainText(fe.featuredProjects[0]?.name ?? '');
    if (fe.contacts.email) {
      await expect(
        dialog.locator(`a[href="mailto:${fe.contacts.email}"]`),
      ).toBeVisible();
    }
    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();

    await selectRoleFilterAndWait(page, 'All', 4);

    await getCardDetailTrigger(getMemberCardByName(page, pm.fullName)).click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(pm.fullName);
    await getDialogCloseButton(dialog).click();

    expect(new URL(page.url()).pathname).toBe('/');
    expect(trackers.pageErrors).toEqual([]);
    expect(trackers.consoleErrors).toEqual([]);
  });

  test('T4-02: Mobile Partner (375x812) checking team on phone', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only T4-02 journey',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const ba = members.find((m) => m.role === 'BA');
    expect(ba).toBeDefined();
    if (!ba) return;

    const trackers = attachRuntimeErrorTrackers(page);
    await page.goto('/');
    await waitForCardCount(page, 4);
    await assertNoHorizontalOverflow(page);

    await getHeroCta(page).tap();
    await assertNoHorizontalOverflow(page);

    await selectRoleFilterAndWait(page, 'BA', 1, 'tap');
    await expect(getMemberCardByName(page, ba.fullName)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await getCardDetailTrigger(getMemberCardByName(page, ba.fullName)).tap();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await assertNoHorizontalOverflow(page);
    if (ba.contacts.email) {
      await expect(
        dialog.locator(`a[href="mailto:${ba.contacts.email}"]`),
      ).toBeVisible();
    }
    await getDialogCloseButton(dialog).tap();
    await expect(dialog).toBeHidden();

    await selectRoleFilterAndWait(page, 'All', 4, 'tap');
    assertMobileSingleColumn(await collectVisibleCardBoxes(page, 4), 375, 4);
    await assertNoHorizontalOverflow(page);

    expect(trackers.pageErrors).toEqual([]);
    expect(trackers.consoleErrors).toEqual([]);
  });

  test('T4-03: Unstable Mobile Network & Recovery (375x812)', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'mobile-chromium',
      'Mobile-only T4-03 journey',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const be = members.find((m) => m.role === 'BE');
    expect(be).toBeDefined();
    if (!be) return;

    let listCalls = 0;
    let detailCalls = 0;

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      listCalls += 1;
      const url = route.request().url();
      if (listCalls === 1) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'UNAVAILABLE', message: 'Service unavailable' },
          }),
        });
        return;
      }
      if (listCalls === 2) {
        await new Promise((r) => setTimeout(r, 500));
      }
      const filtered = url.includes('role=BE') ? [be] : members;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered),
      });
    });

    await page.route(MEMBER_DETAIL_ROUTE, async (route) => {
      detailCalls += 1;
      if (detailCalls === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INTERNAL_ERROR', message: 'Detail timeout' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(be),
      });
    });

    await page.goto('/');
    await expect(getHeroHeading(page)).toBeVisible();
    await expect(getErrorAlert(page)).toBeVisible();

    await getRetryButton(page).tap();
    await expect(getLoadingIndicator(page)).toBeVisible();
    await waitForCardCount(page, 4);
    await assertNoHorizontalOverflow(page);

    await selectRoleFilterAndWait(page, 'BE', 1, 'tap');
    await getCardDetailTrigger(getMemberCardByName(page, be.fullName)).tap();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(getErrorAlert(dialog)).toBeVisible();
    await getRetryButton(dialog).tap();
    await expect(dialog).toContainText(be.experience[0]?.title ?? '');
    await getDialogCloseButton(dialog).tap();
    await expect(dialog).toBeHidden();
    await assertNoHorizontalOverflow(page);
  });

  test('T4-04: Impatient User Rapid Role Switching (1280x800)', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only T4-04 journey',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.filter((m) => m.role === 'PM');
    const ba = members.filter((m) => m.role === 'BA');
    const fe = members.filter((m) => m.role === 'FE');

    await page.route(MEMBERS_LIST_ROUTE, async (route) => {
      const url = route.request().url();
      if (url.includes('role=PM')) {
        await new Promise((r) => setTimeout(r, 700));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(pm),
        });
        return;
      }
      if (url.includes('role=BA')) {
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(ba),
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
    await getFilterControl(page, 'BA').click();
    await getFilterControl(page, 'FE').click();

    await page.waitForTimeout(850);
    await waitForCardCount(page, 1);
    await expect(getMemberCardByName(page, fe[0]?.fullName ?? '')).toBeVisible();

    await getCardDetailTrigger(getMemberCardByName(page, fe[0]?.fullName ?? '')).click();
    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(fe[0]?.fullName ?? '');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await selectRoleFilterAndWait(page, 'All', 4);
  });

  test('T4-05: Partial Profile Deep-Dive (1280x800)', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only T4-05 journey',
    );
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
          contacts: { email: 'partial@example.com' },
          featuredProjects: [
            {
              name: 'Partial Project No URL',
              description: 'Confidential enterprise rollout',
              role: target.role,
            },
          ],
        }),
      }),
    );

    await page.goto('/');
    await getCardDetailTrigger(getMemberCardByName(page, target.fullName)).click();

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Partial Project No URL');
    await expect(dialog.locator('a[href="mailto:partial@example.com"]')).toBeVisible();
    expect(await dialog.locator('a[href*="undefined"], a[href="#"], a[href=""]').count()).toBe(0);
    expect(await dialog.locator('a[href*="linkedin.com"]').count()).toBe(0);
    expect(await dialog.locator('a[href*="github.com"]').count()).toBe(0);

    await getDialogCloseButton(dialog).click();
    await expect(dialog).toBeHidden();
  });

  test('T4-06: Keyboard-Only Accessibility Journey (1280x800)', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile-chromium',
      'Desktop-only T4-06 keyboard journey',
    );
    const members = await fetchLiveMembers(request, apiUrl);
    const pm = members.find((m) => m.role === 'PM');
    expect(pm).toBeDefined();
    if (!pm) return;

    await page.goto('/');
    await waitForCardCount(page, 4);
    const cta = getHeroCta(page);
    await cta.focus();
    await page.keyboard.press('Enter');

    await selectRoleFilterAndWait(page, 'PM', 1, 'enter');
    await expect(getMemberCardByName(page, pm.fullName)).toBeVisible();

    const detailBtn = getCardDetailTrigger(getMemberCardByName(page, pm.fullName));
    await detailBtn.focus();
    await page.keyboard.press('Enter');

    const dialog = getDetailDialog(page);
    await expect(dialog).toBeVisible();
    expect(await dialog.getAttribute('aria-modal')).toBe('true');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});
