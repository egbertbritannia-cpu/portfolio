import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  MemberSchema,
  ROLES,
  isValidEmail,
  isValidHttpUrl,
  isValidSlug,
  validateApiError,
  validateMember,
  validateMembersArray,
  type Member,
} from '../helpers/contract';
import { getEnvConfig } from '../helpers/env';

const { apiUrl, baseUrl, repoRoot, e2eRoot, openSdlcRoot } = getEnvConfig();

function checkOpenSdlcClean(): void {
  const tracked = execFileSync(
    'git',
    ['-C', openSdlcRoot, 'status', '-s', '-uno'],
    { encoding: 'utf8' },
  ).trim();
  expect(
    tracked,
    `Expected tracked files in ${openSdlcRoot} to be unmodified`,
  ).toBe('');

  const porcelain = execFileSync(
    'git',
    ['-C', openSdlcRoot, 'status', '--porcelain'],
    { encoding: 'utf8' },
  );
  const nonDesktopIni = porcelain
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/desktop\.ini$/i.test(line));
  expect(
    nonDesktopIni,
    `Unexpected untracked/modified files in ${openSdlcRoot}: ${nonDesktopIni.join('; ')}`,
  ).toEqual([]);
}

function resolveAssetUrl(avatarUrl: string): string {
  if (/^https?:\/\//i.test(avatarUrl)) {
    return avatarUrl;
  }
  const normalized = avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`;
  return `${apiUrl}${normalized}`;
}

test.describe('Tier 1 — Backend API Contract & Isolation', () => {
  test('T1-F1-01: Health check endpoint returns OK', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/health`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type'] ?? '').toContain('application/json');
    const body: unknown = await res.json();
    expect(body).toEqual({ status: 'ok' });
  });

  test('T1-F1-02: Seeded store contains exactly 4 distinct roles', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const body: unknown = await res.json();
    const members = validateMembersArray(body);
    expect(members.length).toBe(4);

    const roles = members.map((m) => m.role).sort();
    expect(roles).toEqual([...ROLES].sort());

    const uniqueIds = new Set(members.map((m) => m.id));
    expect(uniqueIds.size).toBe(4);
  });

  test('T1-F1-03: Seeded records satisfy locked Member schema', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const body: unknown = await res.json();
    const members = validateMembersArray(body);
    expect(members.length).toBe(4);

    for (const member of members) {
      expect(member.id.length).toBeGreaterThan(0);
      expect(member.fullName.length).toBeGreaterThan(0);
      expect(ROLES).toContain(member.role);
      expect(member.avatarUrl.length).toBeGreaterThan(0);
      expect(member.shortBio.length).toBeGreaterThan(0);
      expect(member.skills.length).toBeGreaterThan(0);
      expect(member.experience.length).toBeGreaterThan(0);
      expect(member.featuredProjects.length).toBeGreaterThan(0);
      expect(typeof member.contacts).toBe('object');
      expect(member.contacts).not.toBeNull();
    }
  });

  test('T1-F1-04: Seeded avatar assets resolve cleanly', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());

    for (const member of members) {
      const assetRes = await request.get(resolveAssetUrl(member.avatarUrl));
      expect(
        assetRes.status(),
        `Avatar asset ${member.avatarUrl} failed`,
      ).toBe(200);
      const contentType = assetRes.headers()['content-type'] ?? '';
      expect(contentType.toLowerCase()).toMatch(/^image\//);
      const buf = await assetRes.body();
      expect(buf.byteLength).toBeGreaterThan(0);
    }
  });

  test('T1-F1-05: Seeded contact & project URL formats valid', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());

    let populatedContactCount = 0;
    for (const member of members) {
      if (member.contacts.email !== undefined) {
        expect(isValidEmail(member.contacts.email)).toBe(true);
        populatedContactCount += 1;
      }
      if (member.contacts.linkedinUrl !== undefined) {
        expect(isValidHttpUrl(member.contacts.linkedinUrl)).toBe(true);
        populatedContactCount += 1;
      }
      if (member.contacts.githubUrl !== undefined) {
        expect(isValidHttpUrl(member.contacts.githubUrl)).toBe(true);
        populatedContactCount += 1;
      }
      for (const project of member.featuredProjects) {
        if (project.url !== undefined) {
          expect(isValidHttpUrl(project.url)).toBe(true);
        }
      }
    }
    expect(
      populatedContactCount,
      'Expected at least one populated contact link across seeded members',
    ).toBeGreaterThan(0);
  });

  test('T1-F2-01: List all members without query param', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type'] ?? '').toContain('application/json');
    const members = validateMembersArray(await res.json());
    expect(members.length).toBe(4);
  });

  test('T1-F2-02: Filter members by role=PM', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members?role=PM`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());
    expect(members.length).toBeGreaterThanOrEqual(1);
    expect(members.every((m) => m.role === 'PM')).toBe(true);
  });

  test('T1-F2-03: Filter members by role=BA', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members?role=BA`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());
    expect(members.length).toBeGreaterThanOrEqual(1);
    expect(members.every((m) => m.role === 'BA')).toBe(true);
  });

  test('T1-F2-04: Filter members by role=FE', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members?role=FE`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());
    expect(members.length).toBeGreaterThanOrEqual(1);
    expect(members.every((m) => m.role === 'FE')).toBe(true);
  });

  test('T1-F2-05: Filter members by role=BE + CORS header', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=BE`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(res.status()).toBe(200);
    expect(res.headers()['access-control-allow-origin']).toBeTruthy();
    const members = validateMembersArray(await res.json());
    expect(members.length).toBeGreaterThanOrEqual(1);
    expect(members.every((m) => m.role === 'BE')).toBe(true);
  });

  for (const [idx, role] of ROLES.entries()) {
    const testId = `T1-F3-0${idx + 1}`;
    test(`${testId}: Get detail for seeded ${role} member`, async ({
      request,
    }) => {
      const listRes = await request.get(`${apiUrl}/api/members`);
      expect(listRes.status()).toBe(200);
      const members = validateMembersArray(await listRes.json());
      const target = members.find((m) => m.role === role);
      expect(target, `No seeded member with role ${role}`).toBeDefined();
      if (!target) return;

      const detailRes = await request.get(`${apiUrl}/api/members/${target.id}`);
      expect(detailRes.status()).toBe(200);
      const detail = validateMember(await detailRes.json());
      expect(detail).toEqual(target);
    });
  }

  test('T1-F3-05: Detail endpoint JSON headers & CORS', async ({ request }) => {
    const listRes = await request.get(`${apiUrl}/api/members`);
    expect(listRes.status()).toBe(200);
    const members = validateMembersArray(await listRes.json());
    const first = members[0];
    expect(first).toBeDefined();
    if (!first) return;

    const detailRes = await request.get(`${apiUrl}/api/members/${first.id}`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(detailRes.status()).toBe(200);
    expect(detailRes.headers()['content-type'] ?? '').toContain(
      'application/json',
    );
    expect(detailRes.headers()['access-control-allow-origin']).toBeTruthy();
  });

  test('T1-F11-04: Workspace isolation — open-sdlc-skills clean', () => {
    checkOpenSdlcClean();
  });

  test('T1-F11-05: Automated suite & E2E infrastructure verification', () => {
    const pkgRaw = fs.readFileSync(path.join(e2eRoot, 'package.json'), 'utf8');
    const pkg = JSON.parse(pkgRaw) as { scripts?: Record<string, string> };
    expect(pkg.scripts?.typecheck).toBeTruthy();
    expect(pkg.scripts?.list).toBeTruthy();
    expect(pkg.scripts?.test).toBeTruthy();
    expect(pkg.scripts?.['test:api']).toBeTruthy();
    expect(pkg.scripts?.['test:ui']).toBeTruthy();

    const configPath = path.join(e2eRoot, 'playwright.config.ts');
    expect(fs.existsSync(configPath)).toBe(true);
    const configContent = fs.readFileSync(configPath, 'utf8');
    expect(configContent.trim().length).toBeGreaterThan(0);
    expect(configContent).toContain("open: 'never'");

    for (const spec of [
      'api.spec.ts',
      'app.tier1.spec.ts',
      'app.tier2.spec.ts',
      'app.tier3-4.spec.ts',
    ]) {
      const specPath = path.join(e2eRoot, 'tests', spec);
      expect(fs.existsSync(specPath)).toBe(true);
      expect(fs.readFileSync(specPath, 'utf8').trim().length).toBeGreaterThan(0);
    }

    const reportPath = path.join(e2eRoot, 'E2E-REPORT.md');
    const requireReport = process.env.E2E_REQUIRE_REPORT === '1';
    if (requireReport) {
      expect(
        fs.existsSync(reportPath),
        `Expected ${reportPath} when E2E_REQUIRE_REPORT=1`,
      ).toBe(true);
    }
    if (requireReport || fs.existsSync(reportPath)) {
      expect(fs.readFileSync(reportPath, 'utf8').trim().length).toBeGreaterThan(
        0,
      );
    }
  });
});

test.describe('Tier 2 — API Boundary, Negative & Hygiene Cases', () => {
  test('T2-F1-01: POST /api/members is rejected and store remains unchanged', async ({
    request,
  }) => {
    const beforeRes = await request.get(`${apiUrl}/api/members`);
    expect(beforeRes.status()).toBe(200);
    const before = validateMembersArray(await beforeRes.json());
    const sample = before[0];
    expect(sample).toBeDefined();
    if (!sample) return;

    const postRes = await request.post(`${apiUrl}/api/members`, {
      data: { ...sample, id: 'injected-member', fullName: 'Injected User' },
    });
    expect([404, 405]).toContain(postRes.status());

    const afterRes = await request.get(`${apiUrl}/api/members`);
    expect(afterRes.status()).toBe(200);
    const after = validateMembersArray(await afterRes.json());
    expect(after).toEqual(before);
  });

  test('T2-F1-02: PUT and PATCH /api/members/:id are rejected without mutating data', async ({
    request,
  }) => {
    const beforeRes = await request.get(`${apiUrl}/api/members`);
    const before = validateMembersArray(await beforeRes.json());
    const target = before[0];
    expect(target).toBeDefined();
    if (!target) return;

    const putRes = await request.put(`${apiUrl}/api/members/${target.id}`, {
      data: { ...target, fullName: 'Mutated Name' },
    });
    expect([404, 405]).toContain(putRes.status());

    const patchRes = await request.patch(`${apiUrl}/api/members/${target.id}`, {
      data: { fullName: 'Patched Name' },
    });
    expect([404, 405]).toContain(patchRes.status());

    const afterRes = await request.get(`${apiUrl}/api/members/${target.id}`);
    expect(afterRes.status()).toBe(200);
    expect(validateMember(await afterRes.json())).toEqual(target);
  });

  test('T2-F1-03: DELETE /api/members/:id is rejected without deleting record', async ({
    request,
  }) => {
    const beforeRes = await request.get(`${apiUrl}/api/members`);
    const before = validateMembersArray(await beforeRes.json());
    const target = before[0];
    expect(target).toBeDefined();
    if (!target) return;

    const delRes = await request.delete(`${apiUrl}/api/members/${target.id}`);
    expect([404, 405]).toContain(delRes.status());

    const afterRes = await request.get(`${apiUrl}/api/members`);
    expect(afterRes.status()).toBe(200);
    const after = validateMembersArray(await afterRes.json());
    expect(after).toEqual(before);
  });

  test('T2-F1-04: Uniqueness & completeness boundary across all 4 records', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());

    const ids = new Set(members.map((m) => m.id));
    const roles = new Set(members.map((m) => m.role));
    expect(ids.size).toBe(4);
    expect(roles.size).toBe(4);
    for (const m of members) {
      expect(m.skills.length).toBeGreaterThanOrEqual(1);
      expect(m.experience.length).toBeGreaterThanOrEqual(1);
      expect(m.featuredProjects.length).toBeGreaterThanOrEqual(1);
    }
  });

  test('T2-F1-05: id slug format boundary', async ({ request }) => {
    const res = await request.get(`${apiUrl}/api/members`);
    expect(res.status()).toBe(200);
    const members = validateMembersArray(await res.json());

    for (const m of members) {
      expect(isValidSlug(m.id)).toBe(true);
      expect(m.id).not.toMatch(/[A-Z\s/\\]/);
    }
  });

  test('T2-F2-01: GET /api/members?role= (empty query string) returns 400 INVALID_ROLE', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=`);
    expect(res.status()).toBe(400);
    validateApiError(await res.json(), 'INVALID_ROLE');
  });

  test('T2-F2-02: GET /api/members?role=pm (lowercase) returns 400 INVALID_ROLE', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=pm`);
    expect(res.status()).toBe(400);
    validateApiError(await res.json(), 'INVALID_ROLE');
  });

  test('T2-F2-03: GET /api/members?role=QA (unrecognized role) returns 400 INVALID_ROLE', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=QA`);
    expect(res.status()).toBe(400);
    validateApiError(await res.json(), 'INVALID_ROLE');
  });

  test('T2-F2-04: GET /api/members?role=All returns 400 INVALID_ROLE', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=All`);
    expect(res.status()).toBe(400);
    validateApiError(await res.json(), 'INVALID_ROLE');
  });

  test('T2-F2-05: GET /api/members?role=PM&role=BE (array param) returns 400 INVALID_ROLE', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/members?role=PM&role=BE`);
    expect(res.status()).toBe(400);
    validateApiError(await res.json(), 'INVALID_ROLE');
  });

  test('T2-F2-06: Whitespace padded & XSS role query params return clean 400 JSON error', async ({
    request,
  }) => {
    const resSpace = await request.get(`${apiUrl}/api/members?role=PM%20`);
    expect(resSpace.status()).toBe(400);
    validateApiError(await resSpace.json(), 'INVALID_ROLE');

    const resXss = await request.get(
      `${apiUrl}/api/members?role=${encodeURIComponent('<script>alert(1)</script>')}`,
    );
    expect(resXss.status()).toBe(400);
    const rawText = await resXss.text();
    expect(rawText).not.toContain('<script>');
    expect(rawText).not.toMatch(/at\s+\w+\s+\(/);
    validateApiError(JSON.parse(rawText) as unknown, 'INVALID_ROLE');
  });

  test('T2-F3-01: GET /api/members/nonexistent-member-xyz returns 404 MEMBER_NOT_FOUND', async ({
    request,
  }) => {
    const res = await request.get(
      `${apiUrl}/api/members/nonexistent-member-xyz`,
    );
    expect(res.status()).toBe(404);
    validateApiError(await res.json(), 'MEMBER_NOT_FOUND');
  });

  test('T2-F3-02: Partial or uppercase member ID returns 404 MEMBER_NOT_FOUND', async ({
    request,
  }) => {
    const listRes = await request.get(`${apiUrl}/api/members`);
    const members = validateMembersArray(await listRes.json());
    const first = members[0];
    expect(first).toBeDefined();
    if (!first) return;

    const partialRes = await request.get(`${apiUrl}/api/members/PM`);
    expect(partialRes.status()).toBe(404);
    validateApiError(await partialRes.json(), 'MEMBER_NOT_FOUND');

    const upperRes = await request.get(
      `${apiUrl}/api/members/${first.id.toUpperCase()}`,
    );
    expect(upperRes.status()).toBe(404);
    validateApiError(await upperRes.json(), 'MEMBER_NOT_FOUND');
  });

  test('T2-F3-03: Special/encoded chars in :id never return 500 or leak files', async ({
    request,
  }) => {
    for (const badId of [
      '%20',
      '..%2Fetc%2Fpasswd',
      encodeURIComponent('<script>alert(1)</script>'),
    ]) {
      const res = await request.get(`${apiUrl}/api/members/${badId}`);
      expect([400, 404]).toContain(res.status());
      expect(res.status()).toBeLessThan(500);
      const text = await res.text();
      expect(text).not.toContain('root:x:');
      expect(text).not.toContain('<script>');
    }
  });

  test('T2-F3-04: Extremely long :id (500 chars) never causes 500 crash', async ({
    request,
  }) => {
    const longId = 'a'.repeat(500);
    const res = await request.get(`${apiUrl}/api/members/${longId}`);
    expect([400, 404, 414]).toContain(res.status());
    expect(res.status()).toBeLessThan(500);
  });

  test('T2-F3-05: Unknown API path GET /api/nonexistent returns 404 JSON error', async ({
    request,
  }) => {
    const res = await request.get(`${apiUrl}/api/nonexistent`);
    expect(res.status()).toBe(404);
    const text = await res.text();
    expect(text).not.toMatch(/<!DOCTYPE html>|<html/i);
    expect(text).not.toMatch(/\n\s+at\s+/);
    validateApiError(JSON.parse(text) as unknown);
  });

  test('T2-F4-02: CORS preflight OPTIONS /api/members succeeds with CORS headers', async ({
    request,
  }) => {
    const res = await request.fetch(`${apiUrl}/api/members`, {
      method: 'OPTIONS',
      headers: {
        Origin: baseUrl,
        'Access-Control-Request-Method': 'GET',
      },
    });
    expect([200, 204]).toContain(res.status());
    expect(res.headers()['access-control-allow-origin']).toBeTruthy();
    expect(res.headers()['access-control-allow-methods']).toBeTruthy();
  });

  test('T2-F11-01: Post-test open-sdlc-skills cleanliness', () => {
    checkOpenSdlcClean();
  });

  test('T2-F11-02: Error payload hygiene — structured error without stack traces or file paths', async ({
    request,
  }) => {
    const probes = [
      request.get(`${apiUrl}/api/members?role=INVALID`),
      request.get(`${apiUrl}/api/members/does-not-exist-999`),
      request.get(`${apiUrl}/api/unknown-route`),
    ];
    const responses = await Promise.all(probes);
    for (const res of responses) {
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
      const raw = await res.text();
      expect(raw).not.toMatch(/([A-Za-z]:\\|\/src\/|node_modules)/);
      expect(raw).not.toMatch(/\bat\s+\S+\s+\(/);
      validateApiError(JSON.parse(raw) as unknown);
    }
  });

  test('T2-F11-03: Negative schema contract guard rejects mutated invalid Member shapes', () => {
    const validSample: Member = {
      id: 'pm-sample',
      fullName: 'Sample PM',
      role: 'PM',
      avatarUrl: '/avatars/pm.svg',
      shortBio: 'Product manager bio',
      skills: ['Roadmapping'],
      experience: [
        {
          period: '2022-2025',
          title: 'PM',
          organization: 'Acme',
          summary: 'Led delivery',
        },
      ],
      featuredProjects: [
        { name: 'Proj', description: 'Desc', role: 'Lead' },
      ],
      contacts: { email: 'pm@example.com' },
    };

    expect(MemberSchema.safeParse(validSample).success).toBe(true);

    const missingRole = { ...validSample } as Record<string, unknown>;
    delete missingRole.role;
    expect(MemberSchema.safeParse(missingRole).success).toBe(false);

    expect(
      MemberSchema.safeParse({ ...validSample, role: 'QA' }).success,
    ).toBe(false);
    expect(
      MemberSchema.safeParse({ ...validSample, id: 'PM_Bad' }).success,
    ).toBe(false);
    expect(
      MemberSchema.safeParse({ ...validSample, skills: [] }).success,
    ).toBe(false);
    expect(
      MemberSchema.safeParse({
        ...validSample,
        contacts: { email: 'mailto:pm@example.com' },
      }).success,
    ).toBe(false);
    expect(
      MemberSchema.safeParse({
        ...validSample,
        featuredProjects: [
          {
            name: 'XSS',
            description: 'Desc',
            role: 'Lead',
            url: 'javascript:alert(1)',
          },
        ],
      }).success,
    ).toBe(false);
  });

  test('T2-F11-05: Environment portability — configurable URLs and zero hardcoded user-home paths', () => {
    expect(baseUrl).toMatch(/^https?:\/\//);
    expect(apiUrl).toMatch(/^https?:\/\//);
    expect(fs.existsSync(repoRoot)).toBe(true);
    expect(fs.existsSync(e2eRoot)).toBe(true);

    const filesToScan: string[] = [];
    for (const dir of ['helpers', 'tests']) {
      const fullDir = path.join(e2eRoot, dir);
      for (const entry of fs.readdirSync(fullDir)) {
        if (entry.endsWith('.ts')) {
          filesToScan.push(path.join(fullDir, entry));
        }
      }
    }

    const forbiddenUserHome = new RegExp(
      ['C:', 'Users', 'ThinkPad'].join('[\\\\/]'),
      'i',
    );
    for (const file of filesToScan) {
      const content = fs.readFileSync(file, 'utf8');
      expect(
        forbiddenUserHome.test(content),
        `Hardcoded user-home path found in ${file}`,
      ).toBe(false);
    }
  });
});

test.describe('Tier 4 — API Consumer & Contract Audit', () => {
  test('T4-07: External API consumer & contract + MVP boundary audit', async ({
    request,
  }) => {
    const health = await request.get(`${apiUrl}/api/health`);
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ status: 'ok' });

    const listRes = await request.get(`${apiUrl}/api/members`, {
      headers: { Origin: baseUrl },
    });
    expect(listRes.status()).toBe(200);
    expect(listRes.headers()['access-control-allow-origin']).toBeTruthy();
    const members = validateMembersArray(await listRes.json());
    expect(members.length).toBe(4);

    for (const role of ROLES) {
      const filteredRes = await request.get(
        `${apiUrl}/api/members?role=${role}`,
      );
      expect(filteredRes.status()).toBe(200);
      const filtered = validateMembersArray(await filteredRes.json());
      expect(filtered.length).toBeGreaterThanOrEqual(1);
      expect(filtered.every((m) => m.role === role)).toBe(true);
    }

    for (const member of members) {
      const detailRes = await request.get(`${apiUrl}/api/members/${member.id}`);
      expect(detailRes.status()).toBe(200);
      expect(validateMember(await detailRes.json())).toEqual(member);
    }

    for (const badQuery of ['', 'pm', 'QA', 'All']) {
      const badRes = await request.get(
        `${apiUrl}/api/members?role=${encodeURIComponent(badQuery)}`,
      );
      expect(badRes.status()).toBe(400);
      validateApiError(await badRes.json(), 'INVALID_ROLE');
    }

    const missingRes = await request.get(
      `${apiUrl}/api/members/unknown-audit-id`,
    );
    expect(missingRes.status()).toBe(404);
    validateApiError(await missingRes.json(), 'MEMBER_NOT_FOUND');

    const postProbe = await request.post(`${apiUrl}/api/members`, {
      data: { fullName: 'Audit' },
    });
    expect([404, 405]).toContain(postProbe.status());

    const deleteProbe = await request.delete(
      `${apiUrl}/api/members/${members[0]?.id ?? 'none'}`,
    );
    expect([404, 405]).toContain(deleteProbe.status());

    // Phase 2 endpoints must not exist in MVP
    const adminProbe = await request.get(`${apiUrl}/api/admin`);
    expect(adminProbe.status()).toBe(404);
    const contactProbe = await request.post(`${apiUrl}/api/contact`, {
      data: { email: 'a@b.com', message: 'hi' },
    });
    expect([404, 405]).toContain(contactProbe.status());
  });
});
