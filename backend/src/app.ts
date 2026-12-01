import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response
} from "express";
import {
  defaultMemberRepository,
  type MemberRepository
} from "./repositories/memberRepo.js";
import { createMembersRouter } from "./routes/members.js";

const avatarsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/avatars"
);

export function createApp(
  repo: MemberRepository = defaultMemberRepository
): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("query parser", "extended");
  app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
  app.use(express.json());
  app.use("/avatars", express.static(avatarsDir));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/members", createMembersRouter(repo));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found."
      }
    });
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (
        err instanceof SyntaxError &&
        "status" in err &&
        err.status === 400
      ) {
        res.status(400).json({
          error: {
            code: "INVALID_JSON",
            message: "Malformed JSON request body."
          }
        });
        return;
      }

      res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error."
        }
      });
    }
  );

  return app;
}