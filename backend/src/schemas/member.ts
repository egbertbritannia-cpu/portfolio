import { z } from "zod";

export const ROLES = ["PM", "BA", "FE", "BE"] as const;

export const RoleSchema = z.enum(ROLES);

export const ExperienceItemSchema = z.object({
  period: z.string().trim().min(1),
  title: z.string().trim().min(1),
  organization: z.string().trim().min(1),
  summary: z.string().trim().min(1)
});

export const FeaturedProjectSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  role: z.string().trim().min(1),
  url: z.url({ protocol: /^https?$/ }).optional()
});

export const MemberContactsSchema = z.object({
  email: z.email().optional(),
  linkedinUrl: z.url({ protocol: /^https$/ }).optional(),
  githubUrl: z.url({ protocol: /^https$/ }).optional()
});

const AvatarPathRegex = /^\/avatars\/[a-z0-9._-]+\.(svg|png|webp|jpe?g)$/i;

export const AvatarUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) =>
      AvatarPathRegex.test(value) ||
      z.url({ protocol: /^https?$/ }).safeParse(value).success,
    {
      message:
        "avatarUrl must be a safe /avatars/<file> path or an http(s) URL"
    }
  );

export const MemberSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id must be a lowercase URL-safe slug"),
  fullName: z.string().trim().min(1),
  role: RoleSchema,
  avatarUrl: AvatarUrlSchema,
  shortBio: z.string().trim().min(1),
  skills: z.array(z.string().trim().min(1)).min(1),
  experience: z.array(ExperienceItemSchema).min(1),
  featuredProjects: z.array(FeaturedProjectSchema).min(1),
  contacts: MemberContactsSchema
});

export const MembersSeedSchema = z
  .array(MemberSchema)
  .superRefine((members, ctx) => {
    const seenIds = new Set<string>();
    const seenRoles = new Set<Role>();

    members.forEach((member, index) => {
      if (seenIds.has(member.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate member id: "${member.id}"`
        });
      }
      seenIds.add(member.id);
      seenRoles.add(member.role);
    });

    for (const requiredRole of ROLES) {
      if (!seenRoles.has(requiredRole)) {
        ctx.addIssue({
          code: "custom",
          message: `Seed data must include at least one member with role "${requiredRole}"`
        });
      }
    }
  });

export type Role = z.infer<typeof RoleSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type FeaturedProject = z.infer<typeof FeaturedProjectSchema>;
export type MemberContacts = z.infer<typeof MemberContactsSchema>;
export type Member = z.infer<typeof MemberSchema>;