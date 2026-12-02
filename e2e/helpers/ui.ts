import { expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { ROLES, validateMembersArray, type Member, type Role } from './contract';

export type FilterOption = 'All' | Role;
export const FILTER_OPTIONS: readonly FilterOption[] = ['All', ...ROLES];
export const MEMBERS_LIST_ROUTE = /\/api\/members(\?.*)?$/;
export const MEMBER_DETAIL_ROUTE = /\/api\/members\/[^/?]+(\?.*)?$/;

export interface CardBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export async function fetchLiveMembers(
  request: APIRequestContext,
  apiUrl: string,
): Promise<Member[]> {
  const response = await request.get(`${apiUrl}/api/members`);
  expect(response.status()).toBe(200);
  const body: unknown = await response.json();
  const members = validateMembersArray(body);
  expect(members.length).toBe(4);
  return members;
}

export function attachRuntimeErrorTrackers(page: Page): {
  pageErrors: Error[];
  consoleErrors: string[];
  failedHttpResponses: Array<{ url: string; status: number }>;
} {
  const pageErrors: Error[] = [];
  const consoleErrors: string[] = [];
  const failedHttpResponses: Array<{ url: string; status: number }> = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      failedHttpResponses.push({ url: res.url(), status: res.status() });
    }
  });

  return { pageErrors, consoleErrors, failedHttpResponses };
}

export function getHeroHeading(page: Page): Locator {
  return page.getByRole('heading', { level: 1 }).first();
}

export function getHeroSection(page: Page): Locator {
  const h1 = getHeroHeading(page);
  return h1
    .locator(
      'xpath=ancestor::*[self::section or self::header][1] | ancestor::div[not(ancestor::section or ancestor::header) and not(.//section or .//header) and not(@id="root") and (.//p or .//a or .//button)][1]',
    )
    .first();
}

export function getHeroCta(page: Page): Locator {
  const hero = getHeroSection(page);
  const ctaPattern =
    /thành viên|đội ngũ|khám phá|liên hệ|xem team|xem ngay|team|members|explore|discover/i;
  return hero
    .getByRole('link', { name: ctaPattern })
    .or(hero.getByRole('button', { name: ctaPattern }))
    .or(hero.locator('a[href^="#"], button').first())
    .first();
}

export function getFilterControl(page: Page, option: FilterOption): Locator {
  const pattern = new RegExp(`^${option}$`, 'i');
  return page
    .getByRole('button', { name: pattern })
    .or(page.getByRole('tab', { name: pattern }))
    .first();
}

export function getTeamSection(page: Page): Locator {
  const allFilter = getFilterControl(page, 'All');
  return page
    .locator('#team-members')
    .or(allFilter.locator('xpath=ancestor::section[1]'))
    .first();
}

export async function isFilterActive(locator: Locator): Promise<boolean> {
  const ariaPressed = await locator.getAttribute('aria-pressed');
  const ariaSelected = await locator.getAttribute('aria-selected');
  const ariaCurrent = await locator.getAttribute('aria-current');
  const dataActive = await locator.getAttribute('data-active');
  return (
    ariaPressed === 'true' ||
    ariaSelected === 'true' ||
    ariaCurrent === 'true' ||
    ariaCurrent === 'page' ||
    dataActive === 'true'
  );
}

export function getDetailButtons(page: Page): Locator {
  return page.getByRole('button', {
    name: /xem chi tiết|chi tiết|view details|details/i,
  });
}

export function getMemberCardByName(page: Page, fullName: string): Locator {
  const headingOrText = page.getByText(fullName, { exact: true }).first();
  const semanticCard = page
    .locator('article, [role="listitem"], [data-testid="member-card"]')
    .filter({ hasText: fullName })
    .first();

  return semanticCard
    .or(
      headingOrText.locator(
        'xpath=ancestor::*[.//button[contains(translate(., "XEMCHITIET", "xemchitiet"), "chi tiết") or contains(translate(., "DETAILS", "details"), "details")]][1]',
      ),
    )
    .first();
}

export function getVisibleMemberCardContainers(page: Page): Locator {
  const semanticCards = page.locator(
    'main article, #team-members article, [role="list"] > [role="listitem"], [data-testid="member-card"]',
  );
  return semanticCards;
}

export async function getActiveCardLocators(page: Page): Promise<Locator[]> {
  const semantic = getVisibleMemberCardContainers(page);
  const semanticCount = await semantic.count();
  if (semanticCount > 0) {
    const visible: Locator[] = [];
    for (let i = 0; i < semanticCount; i++) {
      const card = semantic.nth(i);
      if (await card.isVisible()) {
        visible.push(card);
      }
    }
    if (visible.length > 0) return visible;
  }

  // Opaque fallback: derive card containers from visible "Xem chi tiết" triggers.
  const buttons = getDetailButtons(page);
  const btnCount = await buttons.count();
  const fallbackCards: Locator[] = [];
  for (let i = 0; i < btnCount; i++) {
    const btn = buttons.nth(i);
    if (await btn.isVisible()) {
      fallbackCards.push(
        btn.locator('xpath=ancestor::*[.//img or .//h2 or .//h3][1]'),
      );
    }
  }
  return fallbackCards;
}

export function getCardDetailTrigger(card: Locator): Locator {
  return card
    .getByRole('button', {
      name: /xem chi tiết|chi tiết|view details|details/i,
    })
    .first();
}

export function getDetailDialog(page: Page): Locator {
  return page.getByRole('dialog').first();
}

export function getDialogCloseButton(dialog: Locator): Locator {
  return dialog
    .getByRole('button', { name: /đóng|close|thoát|×|✕/i })
    .first();
}

export function getLoadingIndicator(root: Page | Locator): Locator {
  return root
    .locator('[role="status"], [aria-busy="true"], [role="progressbar"]')
    .or(root.getByText(/đang tải|loading/i))
    .first();
}

export function getErrorAlert(root: Page | Locator): Locator {
  return root
    .locator('[role="alert"]')
    .or(root.getByText(/lỗi|không thể tải|thất bại|không tìm thấy|error|failed/i))
    .first();
}

export function getRetryButton(root: Page | Locator): Locator {
  return root.getByRole('button', { name: /thử lại|tải lại|retry/i }).first();
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
}

export async function waitForCardCount(
  page: Page,
  expectedCount: number,
  timeout = 7_500,
): Promise<void> {
  await expect
    .poll(async () => (await getActiveCardLocators(page)).length, { timeout })
    .toBe(expectedCount);
}

export async function selectRoleFilterAndWait(
  page: Page,
  option: FilterOption,
  expectedCount: number,
  action: 'click' | 'tap' | 'enter' = 'click',
): Promise<void> {
  const control = getFilterControl(page, option);
  const responsePromise = page.waitForResponse((res) => {
    if (res.status() !== 200) return false;
    if (option === 'All') {
      return MEMBERS_LIST_ROUTE.test(res.url()) && !res.url().includes('role=');
    }
    return res.url().includes(`/api/members?role=${option}`);
  });

  if (action === 'tap') {
    await control.tap();
  } else if (action === 'enter') {
    await control.focus();
    await expect(control).toBeFocused();
    await page.keyboard.press('Enter');
  } else {
    await control.click();
  }

  await responsePromise;
  await waitForCardCount(page, expectedCount);
}

export async function collectVisibleCardBoxes(
  page: Page,
  expectedCount?: number,
): Promise<CardBox[]> {
  if (expectedCount !== undefined) {
    await waitForCardCount(page, expectedCount);
  }
  const readBoxes = async (): Promise<CardBox[]> => {
    const cards = await getActiveCardLocators(page);
    const boxes: CardBox[] = [];
    for (const card of cards) {
      const box = await card.boundingBox();
      if (box && box.width > 0 && box.height > 0) {
        boxes.push(box);
      }
    }
    return boxes;
  };
  if (expectedCount !== undefined) {
    let latest: CardBox[] = [];
    await expect
      .poll(async () => {
        latest = await readBoxes();
        return latest.length;
      })
      .toBe(expectedCount);
    return latest;
  }
  return readBoxes();
}

export function groupBoxesIntoRows(
  boxes: CardBox[],
  rowTolerancePx = 24,
): CardBox[][] {
  const sorted = [...boxes].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: CardBox[][] = [];

  for (const box of sorted) {
    const lastRow = rows[rows.length - 1];
    if (!lastRow || lastRow.length === 0) {
      rows.push([box]);
      continue;
    }
    const anchor = lastRow[0];
    if (anchor && Math.abs(box.y - anchor.y) <= rowTolerancePx) {
      lastRow.push(box);
    } else {
      rows.push([box]);
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
  }
  return rows;
}

export function assertNoBoxOverlap(boxes: CardBox[]): void {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (!a || !b) continue;
      const separatedHorizontally =
        a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1;
      const separatedVertically =
        a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
      expect(
        separatedHorizontally || separatedVertically,
        `Card boxes overlap: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`,
      ).toBe(true);
    }
  }
}

export function assertDesktopGridColumns(boxes: CardBox[], expectedCount = 4): void {
  expect(boxes.length).toBe(expectedCount);
  assertNoBoxOverlap(boxes);
  const rows = groupBoxesIntoRows(boxes);
  const isFourCol = rows.length === 1 && rows[0]?.length === 4;
  const isTwoCol =
    rows.length === 2 && rows.every((row) => row.length === 2);
  expect(
    isFourCol || isTwoCol,
    `Expected Desktop 2-col or 4-col layout, got row sizes: [${rows.map((r) => r.length).join(', ')}]`,
  ).toBe(true);
}

export function assertMobileSingleColumn(
  boxes: CardBox[],
  maxViewportWidth: number,
  expectedCount = 4,
): void {
  expect(boxes.length).toBe(expectedCount);
  assertNoBoxOverlap(boxes);
  const rows = groupBoxesIntoRows(boxes);
  expect(
    rows.length,
    `Expected 1-column mobile stack (${expectedCount} rows), got ${rows.length} rows`,
  ).toBe(expectedCount);

  let prevY = -1;
  for (const row of rows) {
    expect(row.length).toBe(1);
    const box = row[0];
    expect(box).toBeDefined();
    if (!box) continue;
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(maxViewportWidth + 1);
    expect(box.y).toBeGreaterThan(prevY);
    prevY = box.y;
  }
}
