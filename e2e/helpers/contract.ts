import { z } from 'zod';

export const ROLES = ['PM', 'BA', 'FE', 'BE'] as const;
export type Role = (typeof ROLES)[number];

export interface ExperienceItem {
  period: string;
  title: string;
  organization: string;
  summary: string;
}

export interface FeaturedProject {
  name: string;
  description: string;
  role: string;
  url?: string;
}

export interface MemberContacts {
  email?: string;
  linkedinUrl?: string;
  githubUrl?: string;
}

export interface Member {
  id: string;
  fullName: string;
  role: Role;
  avatarUrl: string;
  shortBio: string;
  skills: string[];
  experience: ExperienceItem[];
  featuredProjects: FeaturedProject[];
  contacts: MemberContacts;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
  };
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidSlug(value: string): boolean {
  return SLUG_REGEX.test(value);
}

export function isValidEmail(value: string): boolean {
  return !value.toLowerCase().startsWith('mailto:') && EMAIL_REGEX.test(value);
}

export function isValidHttpUrl(value: string): boolean {
  if (!value || value.trim() !== value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeAvatarUrl(value: string): boolean {
  if (!value || value.trim().length === 0) return false;
  if (value.includes('..') || value.toLowerCase().startsWith('javascript:')) {
    return false;
  }
  if (value.startsWith('/') && !value.startsWith('//')) {
    return value.length > 1;
  }
  return isValidHttpUrl(value);
}

export const RoleSchema = z.enum(ROLES);

export const ExperienceItemSchema = z
  .object({
    period: z.string().min(1),
    title: z.string().min(1),
    organization: z.string().min(1),
    summary: z.string().min(1),
  })
  .strict();

export const FeaturedProjectSchema = z
  .object({
    name: z.string().min(1),
    description: z.string().min(1),
    role: z.string().min(1),
    url: z
      .string()
      .refine((v) => isValidHttpUrl(v), {
        message: 'featuredProjects[].url must be a valid http(s) URL',
      })
      .optional(),
  })
  .strict();

export const MemberContactsSchema = z
  .object({
    email: z
      .string()
      .refine((v) => isValidEmail(v), {
        message: 'contacts.email must be a valid raw email without mailto:',
      })
      .optional(),
    linkedinUrl: z
      .string()
      .refine((v) => isValidHttpUrl(v), {
        message: 'contacts.linkedinUrl must be a valid http(s) URL',
      })
      .optional(),
    githubUrl: z
      .string()
      .refine((v) => isValidHttpUrl(v), {
        message: 'contacts.githubUrl must be a valid http(s) URL',
      })
      .optional(),
  })
  .strict();

export const MemberSchema: z.ZodType<Member> = z
  .object({
    id: z.string().refine((v) => isValidSlug(v), {
      message: 'id must be a URL-safe lowercase slug (/^[a-z0-9]+(?:-[a-z0-9]+)*$/)',
    }),
    fullName: z.string().min(1),
    role: RoleSchema,
    avatarUrl: z.string().refine((v) => isSafeAvatarUrl(v), {
      message: 'avatarUrl must be a safe root-relative path or http(s) URL',
    }),
    shortBio: z.string().min(1),
    skills: z.array(z.string().min(1)).min(1),
    experience: z.array(ExperienceItemSchema).min(1),
    featuredProjects: z.array(FeaturedProjectSchema).min(1),
    contacts: MemberContactsSchema,
  })
  .strict();

export const MembersListSchema = z.array(MemberSchema);

export const ApiErrorPayloadSchema: z.ZodType<ApiErrorPayload> = z
  .object({
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1),
      })
      .strict(),
  })
  .strict();

export function validateMember(data: unknown): Member {
  return MemberSchema.parse(data);
}

export function validateMembersArray(data: unknown): Member[] {
  return MembersListSchema.parse(data);
}

export function validateApiError(data: unknown, expectedCode?: string): ApiErrorPayload {
  const parsed = ApiErrorPayloadSchema.parse(data);
  if (expectedCode !== undefined && parsed.error.code !== expectedCode) {
    throw new Error(
      `Expected error.code "${expectedCode}", received "${parsed.error.code}"`,
    );
  }
  return parsed;
}
