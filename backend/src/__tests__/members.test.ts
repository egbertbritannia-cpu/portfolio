import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import {
  createMemberRepository,
  defaultMemberRepository,
  type MemberRepository
} from "../repositories/memberRepo.js";
import {
  MemberSchema,
  MembersSeedSchema,
  ROLES,
  type Member
} from "../schemas/member.js";

function cloneSeed(): Member[] {
  return structuredClone(defaultMemberRepository.getAllMembers()) as Member[];
}

describe("Member schemas & seed repository", () => {
  it("loads and validates seed data covering all 4 roles with unique IDs", () => {
    const members = defaultMemberRepository.getAllMembers();
    const parsed = MembersSeedSchema.parse(members);

    expect(parsed).toHaveLength(4);
    expect(parsed.map((m) => m.role).sort()).toEqual([...ROLES].sort());

    const ids = new Set(parsed.map((m) => m.id));
    expect(ids.size).toBe(4);

    for (const member of parsed) {
      expect(member.skills.length).toBeGreaterThanOrEqual(1);
      expect(member.experience.length).toBeGreaterThanOrEqual(2);
      expect(member.featuredProjects.length).toBeGreaterThanOrEqual(2);
      expect(member.contacts.email).toBeTruthy();
      expect(member.contacts.linkedinUrl).toMatch(/^https:\/\//);
      expect(member.contacts.githubUrl).toMatch(/^https:\/\//);
    }
  });

  it("rejects invalid role in seed data", () => {
    const badSeed = cloneSeed() as unknown as Array<Record<string, unknown>>;
    const first = badSeed[0];
    if (!first) throw new Error("Seed missing first element");
    first.role = "QA";

    expect(() => createMemberRepository(badSeed)).toThrow();
  });

  it("rejects invalid email and invalid URLs in seed data", () => {
    const badEmailSeed = cloneSeed();
    const m0 = badEmailSeed[0];
    if (!m0) throw new Error("Seed missing element");
    m0.contacts.email = "not-an-email";
    expect(() => createMemberRepository(badEmailSeed)).toThrow();

    const badLinkedinSeed = cloneSeed();
    const m1 = badLinkedinSeed[1];
    if (!m1) throw new Error("Seed missing element");
    m1.contacts.linkedinUrl = "http://linkedin.com/in/insecure";
    expect(() => createMemberRepository(badLinkedinSeed)).toThrow();

    const badProjectUrlSeed = cloneSeed();
    const m2 = badProjectUrlSeed[2];
    if (!m2 || !m2.featuredProjects[0]) throw new Error("Seed missing element");
    m2.featuredProjects[0].url = "javascript:alert(1)";
    expect(() => createMemberRepository(badProjectUrlSeed)).toThrow();

    const badAvatarSeed = cloneSeed();
    const m3 = badAvatarSeed[3];
    if (!m3) throw new Error("Seed missing element");
    m3.avatarUrl = "../etc/passwd";
    expect(() => createMemberRepository(badAvatarSeed)).toThrow();
  });

  it("rejects seed data missing any of the 4 required roles", () => {
    const incompleteSeed = cloneSeed().filter((m) => m.role !== "BE");
    expect(() => createMemberRepository(incompleteSeed)).toThrow();
  });

  it("rejects duplicate member IDs in seed data", () => {
    const dupSeed = cloneSeed();
    const m0 = dupSeed[0];
    const m1 = dupSeed[1];
    if (!m0 || !m1) throw new Error("Seed missing elements");
    m1.id = m0.id;

    expect(() => createMemberRepository(dupSeed)).toThrow();
  });

  it("deep-freezes returned arrays, members, and nested structures", () => {
    const all = defaultMemberRepository.getAllMembers();
    const byRole = defaultMemberRepository.getMembersByRole("PM");
    const single = defaultMemberRepository.getMemberById("pm-minh-anh");

    expect(single).toBeDefined();
    if (!single) throw new Error("Expected pm-minh-anh");

    expect(() => {
      (all as unknown[]).push({});
    }).toThrow(TypeError);

    expect(() => {
      (byRole as unknown[]).push({});
    }).toThrow(TypeError);

    expect(() => {
      (single as { fullName: string }).fullName = "Mutated";
    }).toThrow(TypeError);

    expect(() => {
      (single.skills as string[]).push("Hacking");
    }).toThrow(TypeError);

    const exp0 = single.experience[0];
    expect(exp0).toBeDefined();
    if (!exp0) throw new Error("Expected experience[0]");
    expect(() => {
      (exp0 as { title: string }).title = "Mutated";
    }).toThrow(TypeError);

    const proj0 = single.featuredProjects[0];
    expect(proj0).toBeDefined();
    if (!proj0) throw new Error("Expected featuredProjects[0]");
    expect(() => {
      (proj0 as { name: string }).name = "Mutated";
    }).toThrow(TypeError);

    expect(() => {
      (single.contacts as { email?: string }).email = "hack@example.com";
    }).toThrow(TypeError);
  });
});

describe("HTTP API contract", () => {
  const app = createApp();

  it("GET /api/health returns 200 { status: 'ok' }", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("GET /api/members returns 200 with all 4 valid members", async () => {
    const res = await request(app).get("/api/members");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(4);

    const parsed = MembersSeedSchema.parse(res.body);
    expect(parsed.map((m) => m.role).sort()).toEqual([...ROLES].sort());
  });

  it("GET /api/members?foo=bar ignores unrelated query params", async () => {
    const res = await request(app).get("/api/members?foo=bar");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
  });

  it.each(ROLES)("GET /api/members?role=%s returns 200 filtered members", async (role) => {
    const res = await request(app).get(`/api/members?role=${role}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);

    for (const item of res.body as unknown[]) {
      const member = MemberSchema.parse(item);
      expect(member.role).toBe(role);
    }
  });

  it.each([
    "?role=",
    "?role",
    "?role=pm",
    "?role=Pm",
    "?role=QA",
    "?role=All",
    "?role=%20PM",
    "?role=PM%20",
    "?role=PM&role=BE",
    "?role[a]=PM",
    "?role[]=PM",
    "?role[a][b]=PM"
  ])("GET /api/members%s returns 400 INVALID_ROLE", async (query) => {
    const res = await request(app).get(`/api/members${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: "INVALID_ROLE",
        message: "Invalid role parameter. Allowed values: PM, BA, FE, BE."
      }
    });
  });

  it.each(["pm-minh-anh", "ba-quoc-bao", "fe-thao-vy", "be-hoang-nam"])(
    "GET /api/members/%s returns 200 with full Member payload",
    async (id) => {
      const res = await request(app).get(`/api/members/${id}`);

      expect(res.status).toBe(200);
      const member = MemberSchema.parse(res.body);
      expect(member.id).toBe(id);
    }
  );

  it.each(["unknown-id", "PM-MINH-ANH"])(
    "GET /api/members/%s returns 404 MEMBER_NOT_FOUND",
    async (id) => {
      const res = await request(app).get(`/api/members/${id}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: {
          code: "MEMBER_NOT_FOUND",
          message: "Member not found."
        }
      });
    }
  );

  it.each(["pm.svg", "ba.svg", "fe.svg", "be.svg"])(
    "GET /avatars/%s serves static SVG with 200",
    async (filename) => {
      const res = await request(app).get(`/avatars/${filename}`);

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/image\/svg\+xml/);
    }
  );

  it("returns 404 NOT_FOUND JSON on unknown routes and unsupported methods", async () => {
    const resGet = await request(app).get("/api/unknown");
    expect(resGet.status).toBe(404);
    expect(resGet.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found."
      }
    });

    const resPost = await request(app).post("/api/members").send({});
    expect(resPost.status).toBe(404);
    expect(resPost.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found."
      }
    });
  });

  it("returns 400 INVALID_JSON on malformed JSON body", async () => {
    const res = await request(app)
      .post("/api/members")
      .set("Content-Type", "application/json")
      .send("{malformed");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body."
      }
    });
  });

  it("sets CORS headers and handles OPTIONS preflight", async () => {
    const getRes = await request(app)
      .get("/api/members")
      .set("Origin", "http://localhost:5173");

    expect(getRes.status).toBe(200);
    expect(getRes.headers["access-control-allow-origin"]).toBe("*");

    const preflightRes = await request(app)
      .options("/api/members")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "GET");

    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers["access-control-allow-origin"]).toBe("*");
  });

  it("returns 500 INTERNAL_ERROR without leaking stack trace when repo throws", async () => {
    const throwingRepo: MemberRepository = {
      getAllMembers() {
        throw new Error("secret internal database crash");
      },
      getMembersByRole() {
        throw new Error("secret internal database crash");
      },
      getMemberById() {
        throw new Error("secret internal database crash");
      }
    };

    const failingApp = createApp(throwingRepo);
    const res = await request(failingApp).get("/api/members");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error."
      }
    });
    expect(JSON.stringify(res.body)).not.toContain("secret internal database crash");
  });
});