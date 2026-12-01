import { Router, type Request, type Response } from "express";
import type { MemberRepository } from "../repositories/memberRepo.js";
import { RoleSchema } from "../schemas/member.js";

export function createMembersRouter(repo: MemberRepository): Router {
  const router = Router();

  router.get("/", (req: Request, res: Response) => {
    const hasRoleParam = Object.keys(req.query).some(
      (key) => key === "role" || key.startsWith("role[")
    );
    if (hasRoleParam) {
      const parsed = RoleSchema.safeParse(req.query.role);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "INVALID_ROLE",
            message:
              "Invalid role parameter. Allowed values: PM, BA, FE, BE."
          }
        });
        return;
      }
      res.status(200).json(repo.getMembersByRole(parsed.data));
      return;
    }

    res.status(200).json(repo.getAllMembers());
  });

  router.get("/:id", (req: Request, res: Response) => {
    const id = typeof req.params.id === "string" ? req.params.id : "";
    const member = repo.getMemberById(id);

    if (!member) {
      res.status(404).json({
        error: {
          code: "MEMBER_NOT_FOUND",
          message: "Member not found."
        }
      });
      return;
    }

    res.status(200).json(member);
  });

  return router;
}