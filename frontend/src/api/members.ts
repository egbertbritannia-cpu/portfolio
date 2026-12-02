import { z } from "zod";
import {
  MemberSchema,
  MembersListSchema,
  RoleSchema,
  type Member,
  type Role
} from "../types/member";

const ApiErrorPayloadSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string()
  })
});

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function getApiBaseUrl(): string {
  const rawBase = import.meta.env.VITE_API_BASE_URL;
  if (typeof rawBase !== "string") {
    return "";
  }
  return rawBase.trim().replace(/\/+$/, "");
}

function buildApiUrl(path: string): string {
  const baseUrl = getApiBaseUrl();
  return baseUrl ? `${baseUrl}${path}` : path;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const json: unknown = await response.json();
    const parsed = ApiErrorPayloadSchema.safeParse(json);
    if (parsed.success) {
      return new ApiError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message
      );
    }
  } catch {
    // Ignore non-JSON error payloads and fall back to status-based error.
  }

  return new ApiError(
    response.status,
    `HTTP_${response.status}`,
    `Yêu cầu thất bại với mã lỗi ${response.status}.`
  );
}

export async function fetchMembers(
  role?: Role,
  signal?: AbortSignal
): Promise<Member[]> {
  let path = "/api/members";
  if (role !== undefined) {
    const validRole = RoleSchema.parse(role);
    const params = new URLSearchParams({ role: validRole });
    path = `${path}?${params.toString()}`;
  }

  const response = await fetch(buildApiUrl(path), {
    method: "GET",
    headers: { Accept: "application/json" },
    signal
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const payload: unknown = await response.json();
  return MembersListSchema.parse(payload);
}

export async function fetchMemberById(
  id: string,
  signal?: AbortSignal
): Promise<Member> {
  const trimmedId = id.trim();
  if (!trimmedId) {
    throw new ApiError(400, "INVALID_ID", "Mã thành viên không hợp lệ.");
  }

  const response = await fetch(
    buildApiUrl(`/api/members/${encodeURIComponent(trimmedId)}`),
    {
      method: "GET",
      headers: { Accept: "application/json" },
      signal
    }
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const payload: unknown = await response.json();
  return MemberSchema.parse(payload);
}
