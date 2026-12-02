import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../App";

describe("App Shell (M2)", () => {
  it("renders semantic landmarks, single h1, section h2, and #team-members anchor", () => {
    const { container } = render(<App />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const h2List = screen.getAllByRole("heading", { level: 2 });
    expect(h2List.length).toBeGreaterThanOrEqual(1);

    const teamSection = container.querySelector("#team-members");
    expect(teamSection).not.toBeNull();
  });

  it("renders ZERO hardcoded member names or fake member cards in M2", () => {
    const { container } = render(<App />);

    const forbiddenSeedNames = [
      "Nguyễn Minh Anh",
      "Trần Quốc Bảo",
      "Lê Thảo Vy",
      "Phạm Hoàng Nam"
    ];
    for (const name of forbiddenSeedNames) {
      expect(screen.queryByText(name)).not.toBeInTheDocument();
    }

    expect(container.querySelectorAll("article")).toHaveLength(0);
    expect(
      container.querySelectorAll('[data-testid="member-card"]')
    ).toHaveLength(0);
  });

  it("excludes all Phase 2 out-of-scope forms, team featured projects, and admin/login UI", () => {
    const { container } = render(<App />);

    expect(container.querySelectorAll("form")).toHaveLength(0);
    expect(container.querySelectorAll("textarea")).toHaveLength(0);
    expect(
      container.querySelectorAll('input[type="email"], input[type="password"]')
    ).toHaveLength(0);

    expect(
      screen.queryByRole("heading", {
        name: /dự án tiêu biểu của (team|nhóm)|team.?s? featured projects/i
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: /admin|quản trị|đăng nhập|login/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /admin|quản trị|đăng nhập|login/i })
    ).not.toBeInTheDocument();
  });
});
