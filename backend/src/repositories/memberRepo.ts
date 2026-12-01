import fs from "node:fs";
import {
  MembersSeedSchema,
  type Member,
  type Role
} from "../schemas/member.js";

export interface MemberRepository {
  getAllMembers(): readonly Member[];
  getMembersByRole(role: Role): readonly Member[];
  getMemberById(id: string): Member | undefined;
}

export function deepFreeze<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === "object") {
    if (Array.isArray(value)) {
      for (const item of value) {
        deepFreeze(item);
      }
    } else {
      for (const key of Object.keys(value)) {
        const prop = (value as Record<string, unknown>)[key];
        deepFreeze(prop);
      }
    }
    Object.freeze(value);
  }
  return value;
}

function readDefaultSeedData(): unknown {
  const seedUrl = new URL("../data/members.seed.json", import.meta.url);
  const rawJson = fs.readFileSync(seedUrl, "utf-8");
  return JSON.parse(rawJson) as unknown;
}

export function createMemberRepository(rawData?: unknown): MemberRepository {
  const input = rawData === undefined ? readDefaultSeedData() : rawData;
  const parsed = MembersSeedSchema.parse(input);
  const frozenMembers = deepFreeze(parsed);

  return {
    getAllMembers(): readonly Member[] {
      return frozenMembers;
    },
    getMembersByRole(role: Role): readonly Member[] {
      return deepFreeze(frozenMembers.filter((member) => member.role === role));
    },
    getMemberById(id: string): Member | undefined {
      return frozenMembers.find((member) => member.id === id);
    }
  };
}

export const defaultMemberRepository = createMemberRepository();